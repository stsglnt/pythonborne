"""The co-op encounter engine (docs/implementation-specs/001-coop-phantom-summoning.md section 6), run entirely on the server.

One phase = one question, played with one of these mechanics:
- lock   (6.2) both answer privately; agree+right = Resonance, disagree = 30 s debate, then the host's pick counts
- split  (6.1) one player sees the question, the other the options; only the options holder answers; roles swap
- elim   (6.3) the phantom answers an easier shadow question first (the host's clock waits); a right shadow answer
               is an elimination charge that strikes one wrong option on the host's question; charges last the session
- code   (6.5) a write-it-yourself question: the host types and runs it, the phantom watches a live read-only copy
- revive (6.4) the host fell: the phantom must answer 3 in a row to bring them back at 30 % HP, once per fight
Correct answers never leave the server before a phase is resolved (code questions are graded by the host's game).
"""
from __future__ import annotations

import asyncio
import math
import random
from typing import TYPE_CHECKING, Any

from ..content import Fight, Mcq, Write, deck, load
from . import config as C

if TYPE_CHECKING:
    from .hub import Session

HOST, PHANTOM = "host", "phantom"
OTHER = {HOST: PHANTOM, PHANTOM: HOST}
# what a player who reconnects mid-question is sent again (a result is not: the host's game would count it twice)
RESYNC = {"phase", "shadow", "shadow_wait", "debate", "struck"}


class Encounter:
    def __init__(self, session: "Session", kind: str, fight: Fight, host_hp: int, host_max: int, dmg: int, hit: int,
                 final: bool, rng: random.Random | None = None, *, tag: str = "", hearts: bool | None = None,
                 enemy_hp: int | None = None, writes: list[Write] | None = None):
        self.s = session
        self.kind = kind  # quest | boss | custom
        self.tag = tag or kind  # what sort of enemy: decides the mechanics
        self.fight = fight
        self.final = final
        self.rng = rng or random.Random()
        self.hearts = kind == "quest" if hearts is None else hearts
        self.boss = kind == "boss" or (kind == "custom" and not self.hearts)
        if kind == "quest":
            self.dmg, self.hit = 1, C.QUEST_HIT
            self.solo_max = C.QUEST_ENEMY_HITS
        else:
            self.dmg, self.hit = max(1, min(500, dmg)), max(1, min(500, hit))
            self.solo_max = max(1, min(3000, enemy_hp if enemy_hp else (fight.hp or 100)))
        self.mult = C.BOSS_HP_MULT if self.boss else C.ENEMY_HP_MULT
        self.enemy_max = self.scaled(self.solo_max)
        self.enemy = self.enemy_max
        self.host_hp, self.host_max = max(1, host_hp), max(1, host_max)
        self.deck: list[Mcq] = deck(fight.pool, self.rng)
        self.hard: list[Mcq] = deck(fight.hard, self.rng)
        self.writes: list[Write] = list(writes or [])
        self.rng.shuffle(self.writes)
        self.in_phase2 = False
        self.n = 0
        self.mech = "lock"
        self.q: Mcq | None = None
        self.w: Write | None = None
        self.state = "idle"  # asking | shadow | debate | result | over
        self.picks: dict[str, int] = {}
        self.ready: set[str] = set()
        self.timer: asyncio.Task | None = None
        # one thing at a time: both players' messages and the clocks take turns, so two answers (or two
        # "ready"s) arriving together can't resolve a phase twice
        self.lock = asyncio.Lock()
        self._gen = 0  # bumped on every disarm: a clock that went off just before it was replaced does nothing
        self.deadline: float | None = None  # loop time when the running clock goes off
        self.seen: dict[str, list[dict]] = {HOST: [], PHANTOM: []}  # this step's messages per player, for resync
        self.correct = {HOST: 0, PHANTOM: 0}
        self.total = 0
        self.outcome: str | None = None
        self.answerer = HOST  # split / elim / revive: whose answer counts
        self.split_turn = 0
        self.rotation = 0
        self.shadow: Mcq | None = None
        self.phase2_flag = False
        self.struck: set[int] = set()
        self.revived = False
        self.revive_left = 0
        self.look: dict = {}  # how the host's game draws this enemy (picture, scene), passed on to the phantom

    def scaled(self, solo: int) -> int:
        return solo if not self.s.phantom_alive else max(1, math.ceil(solo * self.mult))

    # ---------- helpers ----------
    def roles(self) -> list[str]:
        return [HOST, PHANTOM] if self.s.phantom_alive else [HOST]

    def hp_view(self) -> dict:
        return {"host": self.host_hp, "host_max": self.host_max, "phantom": self.s.phantom_hp if self.s.phantom_alive else 0,
                "phantom_max": self.s.phantom_max}

    def base(self) -> dict:
        return {"n": self.n, "mech": self.mech, "enemy_hp": self.enemy, "enemy_max": self.enemy_max, "hp": self.hp_view(),
                "charges": self.s.charges}

    def seconds_for(self, q: Mcq | None) -> int:
        return C.QUESTION_TIME_CODE if q and q.code else C.QUESTION_TIME

    def _arm(self, seconds: float, fn) -> None:
        self._disarm()
        gen = self._gen
        self.deadline = asyncio.get_running_loop().time() + seconds

        async def run():
            try:
                await asyncio.sleep(seconds)
                await self.lock.acquire()
            except asyncio.CancelledError:
                return
            try:
                if gen != self._gen:
                    return
                self.timer = None
                await fn()
            finally:
                self.lock.release()

        self.timer = asyncio.create_task(run())

    def _disarm(self) -> None:
        self._gen += 1
        self.deadline = None
        if self.timer and not self.timer.done() and self.timer is not asyncio.current_task():
            self.timer.cancel()
        self.timer = None

    def stop(self) -> None:
        self._disarm()
        self.state = "over"

    async def send(self, msg: dict) -> None:
        await self.s.send_all(msg)

    def embers_each(self) -> int:
        return C.EMBERS_BOSS if self.boss else C.EMBERS_QUEST

    # ---------- which mechanic this phase ----------
    def pick_mech(self) -> str:
        if not self.s.phantom_alive:
            return "lock"  # alone: a plain question
        if self.kind == "quest":
            # camps: Lock-in, and every 4th question is a code quest when the camp has one
            return "code" if self.writes and self.n % 4 == 0 else "lock"
        if self.boss:
            if self.in_phase2:
                return "split"  # the final phase is always Split
            self.rotation += 1
            return ("split", "lock", "elim")[(self.rotation - 1) % 3]
        return C.MECHANIC_BY_TAG.get(self.tag, "lock")

    # ---------- flow ----------
    def enc_msg(self) -> dict:
        return {"t": "enc", "kind": self.kind, "tag": self.tag, "ref": self.fight.id, "name": self.fight.name,
                "enemy_hp": self.enemy, "enemy_max": self.enemy_max, "hp": self.hp_view(), "dmg": self.dmg,
                "hit": self.hit, "hearts": self.hearts, "boss": self.boss, "charges": self.s.charges, **self.look}

    async def start(self) -> None:
        await self.send(self.enc_msg())
        await self.next_phase()

    def remember(self, role: str, msg: dict) -> None:
        if msg.get("t") not in RESYNC:
            return
        if msg["t"] in ("phase", "shadow", "shadow_wait"):
            self.seen[role] = []  # a new step
        self.seen[role].append(msg)

    async def resync(self, role: str) -> None:
        """A player came back mid-fight: the fight again, and the running question with what is left of its clock."""
        if self.state == "over" or (role == PHANTOM and not self.s.phantom_alive):
            return
        await self.s.send_role(role, self.enc_msg())
        if self.state not in ("asking", "shadow", "debate"):
            return  # between questions: the next one comes by itself
        left = math.ceil(self.deadline - asyncio.get_running_loop().time()) if self.deadline else None
        for m in self.seen[role]:
            m = dict(m)
            if "seconds" in m and left is not None:
                m["seconds"] = max(1, min(m["seconds"], left))
            await self.s.send_role(role, m, remember=False)

    def _draw(self) -> Mcq | None:
        if self.boss and not self.in_phase2 and self.enemy <= self.enemy_max / 2 and self.hard:
            self.in_phase2 = True
        if self.in_phase2 and self.hard:
            return self.hard.pop()
        return self.deck.pop() if self.deck else (self.hard.pop() if self.hard else None)

    def _shadow(self) -> Mcq | None:
        """An easier question on the same topic for the phantom."""
        used = {self.q.id} if self.q else set()
        pool = [m for m in self.fight.pool if not m.code and m.level in (None, "entry") and m.id not in used]
        if not pool:
            pool = [m for m in load().region_mcq.get(self.fight.region, []) if not m.code and m.id not in used]
        if not pool:
            pool = [m for m in self.fight.pool if m.id not in used]
        return self.rng.choice(pool) if pool else None

    async def next_phase(self) -> None:
        if self.state == "over":
            return
        self.n += 1
        self.picks, self.ready, self.struck = {}, set(), set()
        self.q = self.w = None
        was2 = self.in_phase2
        self.mech = self.pick_mech()
        if self.mech == "code":
            self.w = self.writes.pop()
            self.answerer = HOST
            self.state = "asking"
            await self.send({"t": "phase", **self.base(), "write": self.w.public(), "seconds": C.CODE_TIME, "answerer": HOST})
            self._arm(C.CODE_TIME + 5, self.code_timeout)
            return
        q = self._draw()
        if q is None:
            await self.finish("exhausted")
            return
        self.q = q
        phase2 = self.in_phase2 and not was2
        if self.in_phase2 and self.mech != "split" and self.s.phantom_alive and self.boss:
            self.mech = "split"
        if self.mech == "split":
            await self.start_split(phase2)
        elif self.mech == "elim":
            await self.start_shadow(phase2)
        else:
            self.answerer = HOST
            self.state = "asking"
            await self.send({"t": "phase", **self.base(), "q": q.public(), "seconds": self.seconds_for(q), "phase2": phase2})
            self._arm(self.seconds_for(q), self.lock_timeout)

    # ----- split -----
    async def start_split(self, phase2: bool) -> None:
        q = self.q
        assert q is not None
        self.answerer = (HOST, PHANTOM)[self.split_turn % 2]  # roles swap every split phase
        self.split_turn += 1
        describer = OTHER[self.answerer]
        seconds = self.seconds_for(q) + C.SPLIT_BONUS_TIME
        self.state = "asking"
        holds_q = {"id": q.id, "q": q.q, **({"code": q.code} if q.code else {}), "n_options": len(q.options)}
        holds_o = {"id": q.id, "options": q.options}
        common = {**self.base(), "answerer": self.answerer, "seconds": seconds, "phase2": phase2}
        await self.s.send_role(describer, {"t": "phase", **common, "q": holds_q, "view": "question"})
        await self.s.send_role(self.answerer, {"t": "phase", **common, "q": holds_o, "view": "options"})
        self._arm(seconds, self.single_timeout)

    # ----- elimination -----
    async def start_shadow(self, phase2: bool) -> None:
        self.shadow = self._shadow()
        self.answerer = HOST
        self.phase2_flag = phase2
        if not self.shadow:
            return await self.start_main()
        self.state = "shadow"
        sh = self.shadow
        await self.s.send_role(PHANTOM, {"t": "shadow", **self.base(), "q": sh.public(), "seconds": self.seconds_for(sh)})
        await self.s.send_role(HOST, {"t": "shadow_wait", **self.base(), "seconds": self.seconds_for(sh)})
        self._arm(self.seconds_for(sh), self.shadow_timeout)

    async def shadow_answer(self, option: int | None) -> None:
        if self.state != "shadow" or self.shadow is None:
            return
        self._disarm()
        sh = self.shadow
        right = option is not None and option == sh.answer
        if right:
            self.s.charges = min(C.MAX_CHARGES, self.s.charges + 1)
            self.correct[PHANTOM] += 1
            self.s.stats["right"][PHANTOM] += 1
            await self.s.reward_phantom(self.embers_each(), f"shadow:{self.fight.id}:{sh.id}")
        await self.s.send_role(PHANTOM, {"t": "shadow_result", "n": self.n, "correct": right, "answer": sh.answer, "explain": sh.explain,
                                         "charges": self.s.charges})
        await self.s.send_role(HOST, {"t": "shadow_done", "n": self.n, "correct": right, "charges": self.s.charges})
        await self.start_main()

    async def shadow_timeout(self) -> None:
        await self.shadow_answer(None)

    async def start_main(self) -> None:
        q = self.q
        assert q is not None
        self.state = "asking"
        common = {**self.base(), "q": q.public(), "seconds": self.seconds_for(q), "answerer": HOST, "phase2": self.phase2_flag}
        await self.s.send_role(HOST, {"t": "phase", **common})
        await self.s.send_role(PHANTOM, {"t": "phase", **common, "view": "watch"})
        self._arm(self.seconds_for(q), self.single_timeout)

    async def use_charge(self, role: str, n: int) -> None:
        if role != PHANTOM or n != self.n or self.mech != "elim" or self.state != "asking" or self.q is None or self.s.charges <= 0:
            return
        wrong = [i for i in range(len(self.q.options)) if i != self.q.answer and i not in self.struck]
        if len(wrong) <= 1:
            return  # always leave at least one wrong option
        i = self.rng.choice(wrong)
        self.struck.add(i)
        self.s.charges -= 1
        await self.send({"t": "struck", "n": self.n, "option": i, "charges": self.s.charges})

    # ----- answers -----
    def single(self) -> bool:
        """Only one player's answer counts this phase."""
        return self.mech in ("split", "elim", "revive") or len(self.roles()) == 1

    async def answer(self, role: str, n: int, option: int) -> None:
        if n != self.n or role not in self.roles():
            return
        if self.state == "shadow":
            if role == PHANTOM:
                await self.shadow_answer(option)
            return
        if self.q is None or not (0 <= option < len(self.q.options)):
            return
        if self.single():
            if self.state == "asking" and role == self.answerer and role not in self.picks and option not in self.struck:
                self.picks[role] = option
                await self.resolve_single()
            return
        if self.state == "asking":
            if role in self.picks:
                return  # locked in means locked in
            self.picks[role] = option
            await self.s.send_role(OTHER[role], {"t": "peer_locked", "n": self.n})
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
                await self.after_result()

    async def lock_timeout(self) -> None:
        if self.state == "asking":
            if self.single():
                await self.resolve_single()
            else:
                await self.lock_resolve()

    async def single_timeout(self) -> None:
        if self.state == "asking":
            await self.resolve_single()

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

    # ----- code quests -----
    async def editor(self, role: str, msg: dict) -> None:
        if role == HOST and self.mech == "code" and self.state == "asking":
            await self.s.send_role(PHANTOM, {"t": "editor", "n": self.n, "text": str(msg.get("text", ""))[:6000],
                                             "output": str(msg.get("output", ""))[:2000]})

    async def code_result(self, role: str, n: int, ok: bool, output: str) -> None:
        if role != HOST or n != self.n or self.mech != "code" or self.state != "asking":
            return
        await self.apply(right=bool(ok), resonance=False, picks={}, final=None, own={HOST: bool(ok)}, extra={"output": output[:2000]})

    async def code_timeout(self) -> None:
        if self.state == "asking" and self.mech == "code":
            await self.apply(right=False, resonance=False, picks={}, final=None, own={HOST: False}, extra={"output": "Time ran out."})

    # ----- resolving -----
    async def resolve_single(self) -> None:
        q = self.q
        assert q is not None
        final = self.picks.get(self.answerer)
        right = final is not None and final == q.answer
        await self.apply(right=right, resonance=False, picks=dict(self.picks), final=final, own={self.answerer: right})

    async def resolve(self, debated: bool) -> None:
        q = self.q
        assert q is not None
        final = self.picks.get(HOST, self.picks.get(PHANTOM))
        both = len(self.picks) == 2
        agreed = both and self.picks[HOST] == self.picks[PHANTOM]
        right = final is not None and final == q.answer
        own = {r: (self.picks.get(r) == q.answer) for r in self.roles()}
        await self.apply(right=right, resonance=right and agreed and not debated, picks=dict(self.picks), final=final, own=own)

    async def apply(self, *, right: bool, resonance: bool, picks: dict, final: Any, own: dict, extra: dict | None = None) -> None:
        self._disarm()
        self.state = "result"
        self.total += 1
        reviving = self.mech == "revive"
        dealt = 0
        if reviving:
            pass  # revive answers neither hurt the enemy nor the players
        elif right:
            dealt = math.ceil(self.dmg * C.RESONANCE_MULT) if resonance else self.dmg
            self.enemy = max(0, self.enemy - dealt)
        else:
            self.host_hp = max(0, self.host_hp - self.hit)
            if self.s.phantom_alive:
                self.s.phantom_hp = max(0, self.s.phantom_hp - self.hit)
        for r, ok in own.items():
            if ok:
                self.correct[r] += 1
        q = self.q
        msg = {"t": "result", "n": self.n, "mech": self.mech, "answerer": self.answerer, "correct": right, "picks": picks,
               "final": final, "resonance": resonance, "dealt": dealt, "own": own, "enemy_hp": self.enemy,
               "enemy_max": self.enemy_max, "hp": self.hp_view(), "charges": self.s.charges, **(extra or {})}
        if q is not None and self.mech != "code":
            msg.update({"answer": q.answer, "explain": q.explain, "options": q.options, "q": q.q, **({"code": q.code} if q.code else {})})
        if reviving:
            msg["revive_left"] = self.revive_left - (1 if right else 0)
        await self.send(msg)
        self.s.stats_answer(own)
        if own.get(PHANTOM) and self.s.phantom_alive:
            await self.s.reward_phantom(self.embers_each(), f"{self.mech}:{self.fight.id}:{q.id if q else ''}")
        if reviving:
            return await self.revive_step(right)
        phantom_falls = self.s.phantom_alive and self.s.phantom_hp <= 0
        if self.host_hp <= 0:
            if self.s.phantom_alive and not phantom_falls and not self.revived:
                return await self.start_revive()
            if phantom_falls:
                await self.s.phantom_down()
            await self.finish("lose")
            return
        if phantom_falls:
            self.rescale_for_solo()
            await self.s.phantom_down()
        if self.enemy <= 0:
            await self.finish("win")
            return
        self.ready = set()
        self._arm(C.NEXT_AFTER, self.after_result)

    async def after_result(self) -> None:
        if self.state == "over":
            return
        if self.mech == "revive" and self.revive_left > 0:
            return await self.revive_question()
        await self.next_phase()

    # ----- revive -----
    async def start_revive(self) -> None:
        self.revived = True
        self.revive_left = C.REVIVE_STREAK
        self.mech = "revive"
        self.ready = set()
        await self.send({"t": "revive", "n": self.n, "need": C.REVIVE_STREAK})
        self._arm(C.NEXT_AFTER, self.after_result)

    async def revive_question(self) -> None:
        if self.state == "over":
            return
        q = self._draw()
        if q is None:
            return await self.finish("lose")
        self.n += 1
        self.mech, self.q, self.w, self.picks, self.ready, self.struck = "revive", q, None, {}, set(), set()
        self.answerer = PHANTOM
        self.state = "asking"
        k = C.REVIVE_STREAK - self.revive_left + 1
        common = {**self.base(), "q": q.public(), "seconds": self.seconds_for(q), "answerer": PHANTOM, "revive": [k, C.REVIVE_STREAK]}
        await self.s.send_role(PHANTOM, {"t": "phase", **common})
        await self.s.send_role(HOST, {"t": "phase", **common, "view": "watch"})
        self._arm(self.seconds_for(q), self.single_timeout)

    async def revive_step(self, right: bool) -> None:
        if not right:
            await self.send({"t": "revive_failed", "n": self.n})
            await self.finish("lose")
            return
        self.revive_left -= 1
        if self.revive_left <= 0:
            self.host_hp = max(1, math.ceil(self.host_max * C.REVIVE_HP))
            self.mech = "lock"  # back to the fight after "next"
            await self.send({"t": "revived", "n": self.n, "hp": self.hp_view()})
        self.ready = set()
        self._arm(C.NEXT_AFTER, self.after_result)

    def rescale_for_solo(self) -> None:
        """The phantom fell mid-fight: what is left of the enemy shrinks back to its solo size."""
        frac = self.enemy / self.enemy_max
        self.enemy_max = self.solo_max
        self.enemy = max(1, math.ceil(self.enemy_max * frac))

    async def flee(self) -> None:
        # bosses (and fights with no retreat): abandoning counts as death, like solo
        await self.finish("lose" if self.boss or self.tag == "mimic" else "fled")

    async def finish(self, outcome: str) -> None:
        if self.state == "over":
            return
        self.stop()
        self.outcome = outcome
        await self.send({"t": "enc_end", "outcome": outcome, "kind": self.kind, "tag": self.tag, "ref": self.fight.id,
                         "hp": self.hp_view(), "correct": self.correct, "total": self.total, "charges": self.s.charges})
        await self.s.encounter_over(self)
