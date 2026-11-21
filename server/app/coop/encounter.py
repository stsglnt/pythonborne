"""The Lock-in encounter engine (docs/coop-spec.md 6.2), run entirely on the server.

One phase = one question. Both players answer privately; the peer only learns *that* you locked in.
- agree and right -> Resonance: extra damage
- agree and wrong -> the enemy hits both
- disagree -> both picks are shown, a debate window opens, either may change; when it ends the host's pick counts
- only one answered in time -> that answer counts (no Resonance)
Correct answers never leave the server before a phase is resolved.
"""
from __future__ import annotations

import asyncio
import math
import random
from typing import TYPE_CHECKING

from ..content import Fight, Mcq, deck
from . import config as C

if TYPE_CHECKING:
    from .hub import Session

HOST, PHANTOM = "host", "phantom"


class Encounter:
    def __init__(self, session: "Session", kind: str, fight: Fight, host_hp: int, host_max: int, dmg: int, hit: int,
                 final: bool, rng: random.Random | None = None):
        self.s = session
        self.kind = kind  # 'quest' | 'boss'
        self.fight = fight
        self.final = final
        self.rng = rng or random.Random()
        if kind == "quest":
            self.dmg, self.hit = 1, C.QUEST_HIT
            self.enemy_max = math.ceil(C.QUEST_ENEMY_HITS * C.ENEMY_HP_MULT)
        else:
            self.dmg, self.hit = max(1, dmg), max(1, hit)
            self.enemy_max = math.ceil(self._boss_hp() * C.BOSS_HP_MULT)
        self.enemy = self.enemy_max
        self.host_hp, self.host_max = max(1, host_hp), max(1, host_max)
        self.deck: list[Mcq] = deck(fight.pool, self.rng)
        self.hard: list[Mcq] = deck(fight.hard, self.rng)
        self.in_phase2 = False
        self.n = 0
        self.q: Mcq | None = None
        self.state = "idle"  # asking | debate | result | over
        self.picks: dict[str, int] = {}
        self.ready: set[str] = set()
        self.timer: asyncio.Task | None = None
        self.correct = {HOST: 0, PHANTOM: 0}
        self.total = 0
        self.outcome: str | None = None

    def _boss_hp(self) -> int:
        return self.fight.hp or 100

    # ---------- helpers ----------
    def roles(self) -> list[str]:
        return [HOST, PHANTOM] if self.s.phantom_alive else [HOST]

    def hp_view(self) -> dict:
        return {"host": self.host_hp, "host_max": self.host_max, "phantom": self.s.phantom_hp if self.s.phantom_alive else 0,
                "phantom_max": self.s.phantom_max}

    def seconds(self) -> int:
        return C.QUESTION_TIME_CODE if self.q and self.q.code else C.QUESTION_TIME

    def _arm(self, seconds: float, fn) -> None:
        self._disarm()

        async def run():
            try:
                await asyncio.sleep(seconds)
            except asyncio.CancelledError:
                return
            self.timer = None
            await fn()

        self.timer = asyncio.create_task(run())

    def _disarm(self) -> None:
        if self.timer and not self.timer.done() and self.timer is not asyncio.current_task():
            self.timer.cancel()
        self.timer = None

    def stop(self) -> None:
        self._disarm()
        self.state = "over"

    async def send(self, msg: dict) -> None:
        await self.s.send_all(msg)

    # ---------- flow ----------
    async def start(self) -> None:
        await self.send({"t": "enc", "kind": self.kind, "ref": self.fight.id, "name": self.fight.name, "enemy_hp": self.enemy,
                         "enemy_max": self.enemy_max, "hp": self.hp_view(), "dmg": self.dmg, "hit": self.hit})
        await self.next_phase()

    def _draw(self) -> Mcq | None:
        if self.kind == "boss" and not self.in_phase2 and self.enemy <= self.enemy_max / 2 and self.hard:
            self.in_phase2 = True
        if self.in_phase2 and self.hard:
            return self.hard.pop()
        return self.deck.pop() if self.deck else (self.hard.pop() if self.hard else None)

    async def next_phase(self) -> None:
        if self.state == "over":
            return
        was2 = self.in_phase2
        q = self._draw()
        if q is None:
            await self.finish("exhausted")
            return
        self.n += 1
        self.q, self.picks, self.ready, self.state = q, {}, set(), "asking"
        await self.send({"t": "phase", "n": self.n, "q": q.public(), "seconds": self.seconds(),
                         "phase2": self.in_phase2 and not was2, "enemy_hp": self.enemy, "enemy_max": self.enemy_max, "hp": self.hp_view()})
        self._arm(self.seconds(), self.lock_timeout)

    async def answer(self, role: str, n: int, option: int) -> None:
        if n != self.n or self.q is None or role not in self.roles() or not (0 <= option < len(self.q.options)):
            return
        if self.state == "asking":
            if role in self.picks:
                return  # locked in means locked in
            self.picks[role] = option
            other = PHANTOM if role == HOST else HOST
            if other in self.roles():
                await self.s.send_role(other, {"t": "peer_locked", "n": self.n})
            if all(r in self.picks for r in self.roles()):
                await self.lock_resolve()
        elif self.state == "debate":
            self.picks[role] = option
            await self.send({"t": "debate", "n": self.n, "picks": dict(self.picks), "changed": role})

    async def ready_up(self, role: str, n: int) -> None:
        if n != self.n or role not in self.roles():
            return
        if self.state == "debate":
            self.ready.add(role)
            await self.send({"t": "peer_ready", "n": self.n, "role": role})
            if all(r in self.ready for r in self.roles()):
                self._disarm()
                await self.resolve(debated=True)
        elif self.state == "result":
            self.ready.add(role)
            if all(r in self.ready for r in self.roles()):
                self._disarm()
                await self.next_phase()

    async def lock_timeout(self) -> None:
        if self.state == "asking":
            await self.lock_resolve()

    async def lock_resolve(self) -> None:
        self._disarm()
        if len(self.picks) == 2 and self.picks[HOST] != self.picks[PHANTOM]:
            self.state, self.ready = "debate", set()
            await self.send({"t": "debate", "n": self.n, "picks": dict(self.picks), "seconds": C.DEBATE_TIME})
            self._arm(C.DEBATE_TIME, self.debate_timeout)
            return
        await self.resolve(debated=False)

    async def debate_timeout(self) -> None:
        if self.state == "debate":
            await self.resolve(debated=True)

    async def resolve(self, debated: bool) -> None:
        q = self.q
        assert q is not None
        self._disarm()
        self.state = "result"
        self.total += 1
        final = self.picks.get(HOST, self.picks.get(PHANTOM))
        both = len(self.picks) == 2
        agreed = both and self.picks[HOST] == self.picks[PHANTOM]
        right = final is not None and final == q.answer
        resonance = right and agreed and not debated
        dealt = 0
        if right:
            dealt = math.ceil(self.dmg * C.RESONANCE_MULT) if resonance else self.dmg
            self.enemy = max(0, self.enemy - dealt)
        else:
            self.host_hp = max(0, self.host_hp - self.hit)
            if self.s.phantom_alive:
                self.s.phantom_hp = max(0, self.s.phantom_hp - self.hit)
        own = {r: (self.picks.get(r) == q.answer) for r in self.roles()}
        for r, ok in own.items():
            if ok:
                self.correct[r] += 1
        await self.send({"t": "result", "n": self.n, "correct": right, "answer": q.answer, "explain": q.explain, "picks": dict(self.picks),
                         "final": final, "resonance": resonance, "dealt": dealt, "own": own,
                         "enemy_hp": self.enemy, "enemy_max": self.enemy_max, "hp": self.hp_view()})
        if own.get(PHANTOM):
            await self.s.reward_phantom(C.EMBERS_BOSS if self.kind == "boss" else C.EMBERS_QUEST, f"{self.kind}:{self.fight.id}:{q.id}")
        # deaths
        if self.host_hp <= 0:
            await self.finish("lose")
            return
        if self.s.phantom_alive and self.s.phantom_hp <= 0:
            self.rescale_for_solo()
            await self.s.phantom_down()
        if self.enemy <= 0:
            await self.finish("win")
            return
        self.ready = set()
        self._arm(20, self.next_phase)

    def rescale_for_solo(self) -> None:
        """The phantom fell mid-fight: what is left of the enemy shrinks back to its solo size."""
        frac = self.enemy / self.enemy_max
        self.enemy_max = C.QUEST_ENEMY_HITS if self.kind == "quest" else max(1, math.ceil(self._boss_hp()))
        self.enemy = max(1, math.ceil(self.enemy_max * frac))

    async def flee(self) -> None:
        # bosses: abandoning counts as death, like solo
        await self.finish("lose" if self.kind == "boss" else "fled")

    async def finish(self, outcome: str) -> None:
        if self.state == "over":
            return
        self.stop()
        self.outcome = outcome
        await self.send({"t": "enc_end", "outcome": outcome, "kind": self.kind, "ref": self.fight.id, "hp": self.hp_view(),
                         "correct": self.correct, "total": self.total})
        await self.s.encounter_over(self)
