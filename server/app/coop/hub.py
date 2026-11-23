"""Who is online for co-op, whose flames burn where, and the running sessions.

Everything lives in memory on one server process (fine for one Render instance; see docs/implementation-specs/001-coop-phantom-summoning.md 12.1).
The Hub never trusts a client with answers or rewards: it relays positions and chat presets, and runs encounters.

Words used here:
- flame: a Pyre of __init__ planted at a land's entrance; its owner can be summoned there
- mirror: a Mirror of the REPL raised at a land's entrance; it lists the flames there
- session: host + phantom in the host's world, for one land
"""
from __future__ import annotations

import asyncio
import math
import random
import re
import secrets
import time
from dataclasses import dataclass, field
from typing import Any, Protocol

from ..content import Fight, load
from . import config as C
from .encounter import HOST, PHANTOM, Encounter


class Store(Protocol):
    async def reached(self, player_id: str, area: str) -> bool: ...
    async def credit(self, player_id: str, session_id: str, embers: int, event: str) -> None: ...
    async def report(self, reporter: str, reported: str, session_id: str, reason: str, log: list[dict]) -> None: ...


class Sender(Protocol):
    async def send_json(self, data: Any) -> None: ...


@dataclass
class Conn:
    pid: str
    ws: Sender
    session: "Session | None" = None

    async def send(self, msg: dict) -> None:
        try:
            await self.ws.send_json(msg)
        except Exception:  # a closed socket; the disconnect handler cleans up
            pass


@dataclass
class Flame:
    pid: str
    area: str
    handle: str
    look: dict
    level: int
    max_hp: int

    def public(self) -> dict:
        return {"id": self.pid, "handle": self.handle, "look": self.look, "level": self.level}


@dataclass
class Presence:
    """A player who switched themselves Online: listed for everyone else who is online."""
    pid: str
    handle: str
    level: int
    look: dict
    area: str
    max_hp: int
    pyre: bool  # owns the Pyre of __init__, so they can be called into someone's world


@dataclass
class Pending:
    host: str
    target: str
    area: str
    world: dict
    host_profile: dict
    timer: asyncio.Task | None = None
    via: str = "flame"  # flame: summoned through a planted flame; call: called from the online list


@dataclass
class Session:
    hub: "Hub"
    id: str
    area: str
    host: str
    phantom: str
    host_profile: dict
    phantom_profile: dict
    phantom_max: int
    phantom_hp: int
    phantom_alive: bool = True
    encounter: Encounter | None = None
    embers: int = 0
    ended: bool = False
    world: dict = field(default_factory=dict)
    charges: int = 0
    chat_log: list[dict] = field(default_factory=list)
    stats: dict = field(default_factory=lambda: {"fights": 0, "won": 0, "right": {"host": 0, "phantom": 0}, "answered": 0,
                                                  "resonance": 0, "revives": 0, "started": time.time()})
    gone: dict[str, asyncio.Task] = field(default_factory=dict)

    def pid(self, role: str) -> str:
        return self.host if role == HOST else self.phantom

    def role_of(self, pid: str) -> str | None:
        return HOST if pid == self.host else PHANTOM if pid == self.phantom else None

    async def send_role(self, role: str, msg: dict, remember: bool = True) -> None:
        if role == PHANTOM and not self.phantom_alive:
            return
        if remember and self.encounter is not None:
            self.encounter.remember(role, msg)
        c = self.hub.conns.get(self.pid(role))
        if c and c.session is self:
            await c.send(msg)

    async def send_all(self, msg: dict) -> None:
        await self.send_role(HOST, msg)
        await self.send_role(PHANTOM, msg)

    def stats_answer(self, own: dict) -> None:
        self.stats["answered"] += 1
        for r, ok in own.items():
            if ok:
                self.stats["right"][r] += 1

    def summary(self) -> dict:
        st = self.stats
        return {"fights": st["fights"], "won": st["won"], "answered": st["answered"], "right": st["right"],
                "revives": st["revives"], "embers": self.embers, "minutes": round((time.time() - st["started"]) / 60, 1),
                "host": self.host_profile.get("handle", "Host"), "phantom": self.phantom_profile.get("handle", "Phantom")}

    def log(self, entry: dict) -> None:
        self.chat_log.append({**entry, "at": round(time.time())})
        del self.chat_log[:-40]

    async def reward_phantom(self, embers: int, event: str) -> None:
        self.embers += embers
        await self.hub.store.credit(self.phantom, self.id, embers, event)
        await self.send_role(PHANTOM, {"t": "reward", "embers": embers, "total": self.embers})

    async def phantom_down(self) -> None:
        """The phantom fell: sent home at once, keeping what it earned. The host fights on."""
        await self.send_role(PHANTOM, {"t": "ended", "reason": "phantom_died", "embers": self.embers, "summary": self.summary()})
        await self.send_role(HOST, {"t": "peer_gone", "reason": "phantom_died"})
        self.phantom_alive = False
        t = self.gone.pop(self.phantom, None)  # its reconnect wait, if it was offline: nothing left to wait for
        if t and t is not asyncio.current_task():
            t.cancel()
        self.hub.detach(self.phantom, self)

    async def encounter_over(self, enc: Encounter) -> None:
        self.encounter = None
        self.stats["fights"] += 1
        if enc.outcome == "win":
            self.stats["won"] += 1
        if enc.revived and enc.outcome != "lose":
            self.stats["revives"] += 1
        if enc.outcome == "lose":
            await self.hub.end(self, "host_died")
        elif enc.outcome == "win" and enc.fight.final:
            await self.hub.end(self, "victory")
        elif not self.phantom_alive:
            await self.hub.end(self, "phantom_died")


def as_int(v: Any, default: int) -> int:
    """A number from a client message; anything odd (text, lists, Infinity) gives the default."""
    try:
        return int(v or default)
    except (TypeError, ValueError, OverflowError):
        return default


def as_dict(v: Any) -> dict:
    return dict(v) if isinstance(v, dict) else {}


def clean_handle(h: Any) -> str:
    h = re.sub(r"[^\w .'-]", "", str(h or ""))[:24].strip()
    return h or "Wanderer"


# a light filter: the worst words are masked. Mute and report are the real protection.
_BAD = re.compile(r"\b(fuck\w*|shit\w*|cunt\w*|bitch\w*|nigg\w*|fag\w*|retard\w*|whore\w*|slut\w*)\b", re.I)


def clean_text(t: Any) -> str:
    t = re.sub(r"[\x00-\x08\x0b-\x1f\x7f]", "", str(t or "")).strip()[: C.CHAT_MAX]
    return _BAD.sub(lambda m: m.group(0)[0] + "*" * (len(m.group(0)) - 1), t)


class Hub:
    def __init__(self, store: Store, rng: random.Random | None = None):
        self.store = store
        self.rng = rng or random.Random()
        self.conns: dict[str, Conn] = {}
        self.flames: dict[str, dict[str, Flame]] = {}  # area -> owner -> flame
        self.mirrors: dict[str, str] = {}  # player -> area
        self.pending: dict[str, Pending] = {}  # target -> pending summon
        self.sessions: dict[str, Session] = {}  # player -> session
        self.online: dict[str, Presence] = {}
        self.chat_on: dict[str, bool] = {}  # free text with strangers: off unless the player turns it on
        self.last_chat: dict[str, float] = {}

    # ---------- connections ----------
    async def connect(self, pid: str, ws: Sender) -> Conn:
        old = self.conns.get(pid)
        conn = Conn(pid, ws)
        self.conns[pid] = conn
        if old:
            await old.send({"t": "replaced"})
        s = self.sessions.get(pid)
        # in_session false tells a game that came back after its session ended (while it was offline) to let go of it
        await conn.send({"t": "hello", "id": pid, "presets": C.QUICK_CHAT, "in_session": bool(s and not s.ended)})
        if s and not s.ended:
            t = s.gone.pop(pid, None)
            if t:
                t.cancel()
            conn.session = s
            await conn.send(self.session_msg(s, s.role_of(pid)))
            await s.send_role(PHANTOM if s.role_of(pid) == HOST else HOST, {"t": "peer_back"})
            e = s.encounter
            if e:
                async with e.lock:
                    if s.encounter is e:
                        await e.resync(s.role_of(pid))
        return conn

    async def disconnect(self, pid: str, ws: Sender) -> None:
        c = self.conns.get(pid)
        if not c or c.ws is not ws:
            return  # an older socket of a player who reconnected
        del self.conns[pid]
        self.online.pop(pid, None)
        await self.extinguish(pid)
        self.mirrors.pop(pid, None)
        await self.cancel_pending(pid)
        s = self.sessions.get(pid)
        if s and not s.ended:
            await s.send_role(PHANTOM if s.role_of(pid) == HOST else HOST, {"t": "peer_lost", "seconds": C.RECONNECT_GRACE})

            async def give_up():
                await asyncio.sleep(C.RECONNECT_GRACE)
                s.gone.pop(pid, None)
                if pid in self.conns or s.ended:
                    return
                if s.role_of(pid) == PHANTOM:
                    if not s.phantom_alive:
                        return  # already sent home (fell while offline)
                    e = s.encounter
                    if e:
                        # a phantom lost mid-fight goes home like one that leaves: the host fights on alone
                        async with e.lock:
                            if s.encounter is e and not s.ended and s.phantom_alive:
                                e.rescale_for_solo()
                                await s.phantom_down()
                                return
                if not s.ended and (s.role_of(pid) == HOST or s.phantom_alive):
                    await self.end(s, "disconnected")

            s.gone[pid] = asyncio.create_task(give_up())
        await self.push_online()

    # ---------- online / offline ----------
    def status_of(self, pid: str) -> dict:
        if pid in self.sessions:
            return {"status": "session"}
        if pid in self.pending or any(p.host == pid for p in self.pending.values()):
            return {"status": "summoning"}
        for area, fl in self.flames.items():
            if pid in fl:
                return {"status": "flame", "flame": area}
        if pid in self.mirrors:
            return {"status": "mirror"}
        return {"status": "idle"}

    def online_list(self, viewer: str) -> list[dict]:
        return [{"id": p.pid, "handle": p.handle, "level": p.level, "look": p.look, "area": p.area, "pyre": p.pyre, **self.status_of(p.pid)}
                for p in self.online.values() if p.pid != viewer]

    async def push_online(self) -> None:
        for pid in list(self.online):
            c = self.conns.get(pid)
            if c:
                await c.send({"t": "online", "list": self.online_list(pid), "me": self.status_of(pid)})

    async def presence(self, pid: str, msg: dict) -> None:
        if not msg.get("on"):
            if self.online.pop(pid, None):
                await self.conns[pid].send({"t": "online", "list": [], "off": True})
                await self.push_online()
            return
        def num(k: str, d: int) -> int:
            return as_int(msg.get(k), d)
        self.online[pid] = Presence(pid, clean_handle(msg.get("handle")), num("level", 1), as_dict(msg.get("look")),
                                    str(msg.get("area", "python-core"))[:40], max(10, min(2000, num("max_hp", 100))), bool(msg.get("pyre")))
        await self.push_online()

    async def call(self, host: str, msg: dict) -> None:
        """Call an online player straight into your world (they need the Pyre and to have reached your land)."""
        target = str(msg.get("target", ""))
        me, them = self.online.get(host), self.online.get(target)
        if not me:
            return await self.err(host, "offline", "Go online first.")
        if host in self.sessions or host in self.pending or any(p.host == host for p in self.pending.values()):
            return await self.err(host, "busy", "You are already summoning someone.")
        if not them or target not in self.conns or target in self.sessions or target in self.pending:
            return await self.conns[host].send({"t": "summon_fail", "target": target, "reason": "gone"})
        if not them.pyre:
            return await self.conns[host].send({"t": "summon_fail", "target": target, "reason": "no_pyre"})
        if not await self.store.reached(target, me.area):
            return await self.conns[host].send({"t": "summon_fail", "target": target, "reason": "unreached"})
        profile = {"handle": me.handle, "look": me.look, "level": me.level}
        p = Pending(host, target, me.area, as_dict(msg.get("world")), profile, via="call")
        self.pending[target] = p
        await self.conns[target].send({"t": "summon_req", "from": host, "area": me.area, **profile, "seconds": C.SUMMON_TIMEOUT, "via": "call"})
        await self.push_online()

        async def timeout():
            await asyncio.sleep(C.SUMMON_TIMEOUT)
            if self.pending.get(target) is p:
                p.timer = None
                await self.cancel_pending(target, reason="timeout")

        p.timer = asyncio.create_task(timeout())

    # ---------- flames and mirrors ----------
    def flame_list(self, area: str, viewer: str) -> list[dict]:
        return [f.public() for f in self.flames.get(area, {}).values() if f.pid != viewer and f.pid not in self.pending]

    async def push_flames(self, area: str) -> None:
        for pid, a in list(self.mirrors.items()):
            if a == area and pid in self.conns:
                await self.conns[pid].send({"t": "flames", "area": area, "list": self.flame_list(area, pid)})

    async def plant(self, pid: str, msg: dict) -> None:
        area = str(msg.get("area", ""))
        if pid in self.sessions:
            return await self.err(pid, "busy", "You are already in someone's world.")
        if area not in {f.region for f in load().quests.values()}:
            return await self.err(pid, "area", "No such land.")
        if not await self.store.reached(pid, area):
            return await self.err(pid, "unreached", "You can only plant a flame in a land you have reached.")
        await self.extinguish(pid, push=False)
        self.flames.setdefault(area, {})[pid] = Flame(pid, area, clean_handle(msg.get("handle")), as_dict(msg.get("look")),
                                                      as_int(msg.get("level"), 1), max(10, min(2000, as_int(msg.get("max_hp"), 100))))
        await self.conns[pid].send({"t": "planted", "area": area})
        await self.push_flames(area)
        await self.push_online()

    async def extinguish(self, pid: str, push: bool = True) -> None:
        for area, fl in self.flames.items():
            if fl.pop(pid, None):
                if pid in self.conns:
                    await self.conns[pid].send({"t": "extinguished", "area": area})
                if push:
                    await self.push_flames(area)
                    await self.push_online()
                return

    async def mirror(self, pid: str, msg: dict) -> None:
        if pid in self.sessions:
            return await self.err(pid, "busy", "You already have a phantom with you.")
        area = str(msg.get("area", ""))
        self.mirrors[pid] = area
        await self.conns[pid].send({"t": "flames", "area": area, "list": self.flame_list(area, pid)})
        await self.push_online()

    # ---------- summoning ----------
    async def summon(self, host: str, msg: dict) -> None:
        target = str(msg.get("target", ""))
        area = self.mirrors.get(host)
        flame = self.flames.get(area or "", {}).get(target)
        if host in self.sessions or host in self.pending or any(p.host == host for p in self.pending.values()):
            return await self.err(host, "busy", "You are already summoning someone.")
        if not area or not flame or target in self.pending or target in self.sessions or target not in self.conns:
            return await self.conns[host].send({"t": "summon_fail", "target": target, "reason": "gone"})
        profile = {"handle": clean_handle(msg.get("handle")), "look": as_dict(msg.get("look")), "level": as_int(msg.get("level"), 1)}
        p = Pending(host, target, area, as_dict(msg.get("world")), profile)
        self.pending[target] = p
        await self.conns[target].send({"t": "summon_req", "from": host, "area": area, **profile, "seconds": C.SUMMON_TIMEOUT})
        await self.push_flames(area)

        async def timeout():
            await asyncio.sleep(C.SUMMON_TIMEOUT)
            if self.pending.get(target) is p:
                p.timer = None
                await self.cancel_pending(target, reason="timeout")

        p.timer = asyncio.create_task(timeout())

    async def cancel_pending(self, pid: str, reason: str = "gone") -> None:
        """Drop any summon that involves pid (as host or target)."""
        for target, p in list(self.pending.items()):
            if pid not in (p.host, p.target):
                continue
            del self.pending[target]
            if p.timer and p.timer is not asyncio.current_task():
                p.timer.cancel()
            if p.host in self.conns:
                await self.conns[p.host].send({"t": "summon_fail", "target": target, "reason": reason})
            if p.target in self.conns and pid == p.host:
                await self.conns[p.target].send({"t": "summon_cancel", "from": p.host})
            await self.push_flames(p.area)
            await self.push_online()

    async def reply(self, target: str, msg: dict) -> None:
        p = self.pending.get(target)
        if not p or p.host != msg.get("from"):
            return
        if not msg.get("accept"):
            return await self.cancel_pending(target, reason="declined")
        del self.pending[target]
        if p.timer:
            p.timer.cancel()
        flame = self.flames.get(p.area, {}).get(target)
        if p.via == "call" and target in self.online:
            pr = self.online[target]
            flame = Flame(target, p.area, pr.handle, pr.look, pr.level, pr.max_hp)
        # either of them may have joined another session meanwhile (the target can be hosting one of its own)
        if not flame or p.host not in self.conns or target not in self.conns or p.host in self.sessions or target in self.sessions:
            if p.host in self.conns:
                await self.conns[p.host].send({"t": "summon_fail", "target": target, "reason": "gone"})
            return
        await self.extinguish(target)
        await self.extinguish(p.host)
        self.mirrors.pop(p.host, None)
        self.mirrors.pop(target, None)
        phantom_max = max(10, round(flame.max_hp * C.PHANTOM_HP_MULT))
        s = Session(self, secrets.token_hex(8), p.area, p.host, target, host_profile=p.host_profile,
                    phantom_profile=flame.public(), phantom_max=phantom_max, phantom_hp=phantom_max, world=p.world)
        self.sessions[p.host] = self.sessions[target] = s
        for pid in (p.host, target):
            self.conns[pid].session = s
            await self.conns[pid].send(self.session_msg(s, s.role_of(pid)))
        await self.push_online()

    def session_msg(self, s: Session, role: str | None) -> dict:
        peer = s.phantom_profile if role == HOST else {"id": s.host, **s.host_profile}
        return {"t": "session", "id": s.id, "role": role, "area": s.area, "peer": peer, "world": s.world,
                "phantom_hp": s.phantom_hp, "phantom_max": s.phantom_max, "embers": s.embers, "charges": s.charges,
                "encounter": bool(s.encounter), "chat": self.chat_allowed(s), "chat_me": self.chat_on.get(s.host if role == HOST else s.phantom, False),
                "chat_peer": self.chat_on.get(s.phantom if role == HOST else s.host, False)}

    def chat_allowed(self, s: Session) -> bool:
        return self.chat_on.get(s.host, False) and self.chat_on.get(s.phantom, False)

    # ---------- in a session ----------
    def detach(self, pid: str, s: Session) -> None:
        if self.sessions.get(pid) is s:
            del self.sessions[pid]
        c = self.conns.get(pid)
        if c and c.session is s:
            c.session = None

    async def end(self, s: Session, reason: str) -> None:
        if s.ended:
            return
        s.ended = True
        if s.encounter:
            s.encounter.stop()
            s.encounter = None
        for t in s.gone.values():
            t.cancel()
        await s.send_all({"t": "ended", "reason": reason, "embers": s.embers, "summary": s.summary()})
        self.detach(s.host, s)
        self.detach(s.phantom, s)
        await self.push_online()

    async def in_session(self, pid: str, msg: dict) -> None:
        s = self.sessions.get(pid)
        if not s or s.ended:
            return
        role = s.role_of(pid)
        other = PHANTOM if role == HOST else HOST
        t = msg.get("t")
        if t == "pos":
            try:
                pos = {"x": float(msg["x"]), "y": float(msg["y"]), "f": str(msg.get("f", "down"))[:6], "m": bool(msg.get("m"))}
            except (KeyError, TypeError, ValueError):
                return
            if not (math.isfinite(pos["x"]) and math.isfinite(pos["y"])):
                return  # NaN / Infinity would reach the other browser as JSON it can't parse
            await s.send_role(other, {"t": "peer_pos", **pos})
        elif t == "quick":
            i = msg.get("preset")
            if isinstance(i, int) and 0 <= i < len(C.QUICK_CHAT):
                s.log({"role": role, "preset": C.QUICK_CHAT[i]})
                await s.send_all({"t": "quick", "role": role, "preset": i})
        elif t == "chat":
            await self.chat(s, pid, role, msg)
        elif t == "report":
            await self.store.report(pid, s.pid(other), s.id, str(msg.get("reason", ""))[:200], list(s.chat_log))
            await self.conns[pid].send({"t": "reported"})
        elif t == "busy" and role == HOST:
            await s.send_role(PHANTOM, {"t": "host_busy", "on": bool(msg.get("on")), "what": str(msg.get("what", ""))[:60]})
        elif t == "leave":
            if role == PHANTOM and s.encounter:
                # leaving mid-fight is like falling: the host fights on alone
                e = s.encounter
                async with e.lock:
                    if s.encounter is e and s.phantom_alive:
                        e.rescale_for_solo()
                        await s.phantom_down()
                    elif not s.ended and s.phantom_alive:
                        await self.end(s, "phantom_left")
            else:
                await self.end(s, "host_left" if role == HOST else "phantom_left")
        elif t == "enc_start" and role == HOST:
            await self.start_encounter(s, msg)
        elif s.encounter:
            try:
                n = int(msg.get("n") or 0)
            except (TypeError, ValueError, OverflowError):
                return
            e = s.encounter
            async with e.lock:
                if s.encounter is not e:
                    return  # the fight ended while this message waited its turn
                if t == "answer":
                    try:
                        await e.answer(role, n, int(msg.get("option", -1)))
                    except (TypeError, ValueError, OverflowError):
                        return
                elif t == "ready":
                    await e.ready_up(role, n)
                elif t == "use_charge":
                    await e.use_charge(role, n)
                elif t == "editor":
                    await e.editor(role, msg)
                elif t == "code_result":
                    await e.code_result(role, n, bool(msg.get("ok")), str(msg.get("output", "")))
                elif t == "flee" and role == HOST:
                    await e.flee()

    async def start_encounter(self, s: Session, msg: dict) -> None:
        if s.encounter:
            return
        kind, ref = msg.get("kind"), str(msg.get("ref", ""))[:60]
        c = load()

        def num(k: str, default: int = 1) -> int:
            return as_int(msg.get(k), default)

        rng = random.Random(self.rng.random())
        common = dict(host_hp=num("hp"), host_max=num("max"), dmg=num("dmg"), hit=num("hit"))
        if kind in ("quest", "boss"):
            fight = c.quests.get(ref) if kind == "quest" else c.bosses.get(ref)
            if not fight or fight.region != s.area or not fight.pool:
                return await self.err(s.host, "encounter", "That fight can't be shared.")
            writes = [c.writes[w] for w in c.quest_writes.get(ref, []) if w in c.writes] if kind == "quest" else []
            s.encounter = Encounter(s, kind, fight, **common, final=fight.final if kind == "boss" else False, rng=rng, writes=writes)
        elif kind == "custom":
            # any other fight in the land (map guardians, review phantoms, mimics, hidden spirits, wardens):
            # the host's game names the questions, the server owns their answers
            qids, hard_ids = msg.get("qids"), msg.get("hard")
            ids = [str(i) for i in (qids if isinstance(qids, list) else [])][:80]
            hard = [str(i) for i in (hard_ids if isinstance(hard_ids, list) else [])][:80]
            pool = [c.mcq[i] for i in ids if i in c.mcq]
            if not pool:
                return await self.err(s.host, "encounter", "That fight can't be shared.")
            fight = Fight(id=ref or "fight", name=str(msg.get("name", "Enemy"))[:60], pool=pool,
                          hard=[c.mcq[i] for i in hard if i in c.mcq], region=s.area)
            tag = str(msg.get("tag", ""))[:20]
            s.encounter = Encounter(s, "custom", fight, **common, final=False, rng=rng, tag=tag, hearts=bool(msg.get("hearts")),
                                    enemy_hp=num("enemy_hp", 3))
        else:
            return await self.err(s.host, "encounter", "That fight can't be shared.")
        art = msg.get("art")
        s.encounter.look = {
            "art": art if isinstance(art, dict) and len(str(art.get("data", ""))) < 30_000 else None,
            "scene": str(msg.get("scene", ""))[:20], "subtitle": str(msg.get("subtitle", ""))[:80],
        }
        async with s.encounter.lock:
            await s.encounter.start()

    async def chat(self, s: Session, pid: str, role: str | None, msg: dict) -> None:
        if not self.chat_allowed(s):
            return await self.err(pid, "chat", "Free text is off. Both of you have to turn it on.")
        now = time.monotonic()
        if now - self.last_chat.get(pid, 0) < C.CHAT_EVERY:
            return
        text = clean_text(msg.get("text"))
        if not text:
            return
        self.last_chat[pid] = now
        s.log({"role": role, "text": text})
        await s.send_all({"t": "chat", "role": role, "text": text})

    async def chat_pref(self, pid: str, on: bool) -> None:
        self.chat_on[pid] = on
        s = self.sessions.get(pid)
        if s and not s.ended:
            await s.send_all({"t": "chat_state", "on": self.chat_allowed(s), "host": self.chat_on.get(s.host, False),
                              "phantom": self.chat_on.get(s.phantom, False)})

    async def err(self, pid: str, code: str, text: str) -> None:
        if pid in self.conns:
            await self.conns[pid].send({"t": "error", "code": code, "text": text})

    # ---------- dispatch ----------
    async def handle(self, pid: str, msg: dict, ws: Sender | None = None) -> None:
        if ws is not None:
            c = self.conns.get(pid)
            if c is None or c.ws is not ws:
                return  # an older socket of a player who connected again (another tab): it no longer speaks for them
        t = msg.get("t")
        if t == "plant":
            await self.plant(pid, msg)
        elif t == "extinguish":
            await self.extinguish(pid)
        elif t == "mirror":
            await self.mirror(pid, msg)
        elif t == "unmirror":
            self.mirrors.pop(pid, None)
            await self.push_online()
        elif t == "presence":
            await self.presence(pid, msg)
        elif t == "call":
            await self.call(pid, msg)
        elif t == "summon":
            await self.summon(pid, msg)
        elif t == "summon_cancel":
            await self.cancel_pending(pid, reason="cancelled")
        elif t == "summon_reply":
            await self.reply(pid, msg)
        elif t == "chat_pref":
            await self.chat_pref(pid, bool(msg.get("on")))
        elif t == "ping":
            await self.conns[pid].send({"t": "pong"})
        else:
            await self.in_session(pid, msg)
