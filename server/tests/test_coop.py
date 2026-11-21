"""Co-op hub and Lock-in engine, driven with fake sockets (no network)."""
import asyncio
import random

import pytest

from app.content import load
from app.coop import config as C
from app.coop.hub import Hub


class FakeWs:
    def __init__(self):
        self.inbox: list[dict] = []

    async def send_json(self, data):
        self.inbox.append(data)

    def of(self, t):
        return [m for m in self.inbox if m["t"] == t]

    def last(self, t):
        got = self.of(t)
        assert got, f"no {t!r} in {[m['t'] for m in self.inbox]}"
        return got[-1]


class FakeStore:
    def __init__(self):
        self.credits: list[tuple] = []
        self.unreached: set[str] = set()

    async def reached(self, pid, area):
        return area not in self.unreached

    async def credit(self, pid, sid, embers, event):
        self.credits.append((pid, embers, event))


@pytest.fixture
def fast(monkeypatch):
    monkeypatch.setattr(C, "SUMMON_TIMEOUT", 0.05)
    monkeypatch.setattr(C, "QUESTION_TIME", 0.2)
    monkeypatch.setattr(C, "QUESTION_TIME_CODE", 0.2)
    monkeypatch.setattr(C, "DEBATE_TIME", 0.1)
    monkeypatch.setattr(C, "RECONNECT_GRACE", 0.1)


async def pair(hub: Hub, area="python-core"):
    h, p = FakeWs(), FakeWs()
    await hub.connect("host", h)
    await hub.connect("ph", p)
    await hub.handle("ph", {"t": "plant", "area": area, "handle": "Ghost<script>", "look": {"body": 1}, "level": 3, "max_hp": 100})
    await hub.handle("host", {"t": "mirror", "area": area})
    return h, p


async def summoned(hub: Hub, area="python-core"):
    h, p = await pair(hub, area)
    await hub.handle("host", {"t": "summon", "target": "ph", "handle": "Stan", "look": {}, "world": {"quests": {}}})
    await hub.handle("ph", {"t": "summon_reply", "from": "host", "accept": True})
    return h, p


def answer_of(qid: str) -> int:
    for f in [*load().quests.values(), *load().bosses.values()]:
        for q in [*f.pool, *f.hard]:
            if q.id == qid:
                return q.answer
    raise KeyError(qid)


async def test_flames_listed_only_through_a_mirror(fast):
    hub = Hub(FakeStore())
    h, p = await pair(hub)
    flames = h.last("flames")
    assert flames["list"] == [{"id": "ph", "handle": "Ghostscript", "look": {"body": 1}, "level": 3}]
    assert not p.of("flames")  # the flame owner has no mirror up


async def test_cannot_plant_in_unreached_land(fast):
    store = FakeStore()
    store.unreached.add("data-platform")
    hub = Hub(store)
    ws = FakeWs()
    await hub.connect("a", ws)
    await hub.handle("a", {"t": "plant", "area": "data-platform"})
    assert ws.last("error")["code"] in ("unreached", "area")
    assert not hub.flames.get("data-platform")


async def test_summon_accept_starts_session_and_removes_flame(fast):
    hub = Hub(FakeStore())
    h, p = await summoned(hub)
    assert p.of("summon_req")[0]["handle"] == "Stan"
    hs, ps = h.last("session"), p.last("session")
    assert hs["role"] == "host" and ps["role"] == "phantom" and hs["id"] == ps["id"]
    assert ps["world"] == {"quests": {}}
    assert ps["phantom_max"] == 70  # 100 * 0.7
    assert not hub.flames["python-core"]


async def test_summon_decline_and_timeout(fast):
    hub = Hub(FakeStore())
    h, p = await pair(hub)
    await hub.handle("host", {"t": "summon", "target": "ph"})
    await hub.handle("ph", {"t": "summon_reply", "from": "host", "accept": False})
    assert h.last("summon_fail")["reason"] == "declined"
    await hub.handle("host", {"t": "summon", "target": "ph"})
    await asyncio.sleep(0.1)
    assert h.last("summon_fail")["reason"] == "timeout"
    assert "ph" in hub.flames["python-core"]  # the flame stays lit


async def test_positions_and_presets_are_relayed(fast):
    hub = Hub(FakeStore())
    h, p = await summoned(hub)
    await hub.handle("host", {"t": "pos", "x": 10.5, "y": 20, "f": "left", "m": True})
    assert p.last("peer_pos") == {"t": "peer_pos", "x": 10.5, "y": 20.0, "f": "left", "m": True}
    await hub.handle("ph", {"t": "quick", "preset": 1})
    assert h.last("quick")["preset"] == 1 and h.last("quick")["role"] == "phantom"
    await hub.handle("ph", {"t": "quick", "preset": 999})
    assert len(h.of("quick")) == 1


async def start_quest(hub, h):
    await hub.handle("host", {"t": "enc_start", "kind": "quest", "ref": "pc-zen", "hp": 100, "max": 100})
    return h.last("phase")


async def test_lock_in_agree_right_is_resonance_and_rewards_phantom(fast):
    store = FakeStore()
    hub = Hub(store, random.Random(1))
    h, p = await summoned(hub)
    ph = await start_quest(hub, h)
    assert "answer" not in ph["q"]
    assert h.last("enc")["enemy_max"] == 10  # ceil(6 * 1.6)
    a = answer_of(ph["q"]["id"])
    await hub.handle("host", {"t": "answer", "n": ph["n"], "option": a})
    assert p.last("peer_locked")["n"] == ph["n"]
    assert not h.of("result")
    await hub.handle("ph", {"t": "answer", "n": ph["n"], "option": a})
    r = h.last("result")
    assert r["correct"] and r["resonance"] and r["dealt"] == 2 and r["enemy_hp"] == 8
    assert store.credits == [("ph", C.EMBERS_QUEST, f"quest:pc-zen:{ph['q']['id']}")]
    assert p.last("reward")["total"] == C.EMBERS_QUEST


async def test_disagreement_opens_debate_and_host_pick_counts(fast):
    store = FakeStore()
    hub = Hub(store, random.Random(2))
    h, p = await summoned(hub)
    ph = await start_quest(hub, h)
    a = answer_of(ph["q"]["id"])
    wrong = (a + 1) % len(ph["q"]["options"])
    await hub.handle("host", {"t": "answer", "n": ph["n"], "option": wrong})
    await hub.handle("ph", {"t": "answer", "n": ph["n"], "option": a})
    d = h.last("debate")
    assert d["picks"] == {"host": wrong, "phantom": a} and d["seconds"] == C.DEBATE_TIME
    await hub.handle("host", {"t": "answer", "n": ph["n"], "option": a})  # convinced
    await hub.handle("host", {"t": "ready", "n": ph["n"]})
    await hub.handle("ph", {"t": "ready", "n": ph["n"]})
    r = h.last("result")
    assert r["correct"] and not r["resonance"] and r["dealt"] == 1
    assert len(store.credits) == 1


async def test_wrong_hits_both_and_timeout_uses_the_one_answer(fast):
    hub = Hub(FakeStore(), random.Random(3))
    h, p = await summoned(hub)
    ph = await start_quest(hub, h)
    a = answer_of(ph["q"]["id"])
    wrong = (a + 1) % len(ph["q"]["options"])
    await hub.handle("ph", {"t": "answer", "n": ph["n"], "option": wrong})
    await asyncio.sleep(0.3)  # host never answers
    r = h.last("result")
    assert not r["correct"] and r["final"] == wrong
    assert r["hp"]["host"] == 100 - C.QUEST_HIT and r["hp"]["phantom"] == 70 - C.QUEST_HIT


async def test_phantom_death_sends_it_home_and_host_fights_on(fast):
    hub = Hub(FakeStore(), random.Random(4))
    h, p = await summoned(hub)
    s = hub.sessions["host"]
    s.phantom_hp = 1
    ph = await start_quest(hub, h)
    a = answer_of(ph["q"]["id"])
    wrong = (a + 1) % len(ph["q"]["options"])
    await hub.handle("host", {"t": "answer", "n": ph["n"], "option": wrong})
    await hub.handle("ph", {"t": "answer", "n": ph["n"], "option": wrong})
    assert p.last("ended")["reason"] == "phantom_died"
    assert h.last("peer_gone")
    assert "ph" not in hub.sessions and s.encounter.enemy_max == 6  # back to solo size
    await hub.handle("host", {"t": "ready", "n": ph["n"]})  # only the host needs to be ready now
    assert h.last("phase")["n"] == 2
    await hub.handle("host", {"t": "flee", "n": 2})
    assert h.last("enc_end")["outcome"] == "fled"
    assert h.last("ended")["reason"] == "phantom_died"


async def test_host_death_ends_session(fast):
    hub = Hub(FakeStore(), random.Random(5))
    h, p = await summoned(hub)
    await hub.handle("host", {"t": "enc_start", "kind": "quest", "ref": "pc-zen", "hp": 10, "max": 100})
    ph = h.last("phase")
    wrong = (answer_of(ph["q"]["id"]) + 1) % len(ph["q"]["options"])
    await hub.handle("host", {"t": "answer", "n": ph["n"], "option": wrong})
    await hub.handle("ph", {"t": "answer", "n": ph["n"], "option": wrong})
    assert h.last("enc_end")["outcome"] == "lose"
    assert h.last("ended")["reason"] == "host_died" and p.last("ended")["reason"] == "host_died"
    assert not hub.sessions


async def test_fights_from_another_land_are_refused(fast):
    hub = Hub(FakeStore())
    h, p = await summoned(hub)
    await hub.handle("host", {"t": "enc_start", "kind": "boss", "ref": "dp-boss", "hp": 100, "max": 100, "dmg": 10, "hit": 10})
    assert h.last("error")["code"] == "encounter"


async def test_disconnect_grace_then_end(fast):
    hub = Hub(FakeStore())
    h, p = await summoned(hub)
    await hub.disconnect("ph", p)
    assert h.last("peer_lost")
    p2 = FakeWs()
    await hub.connect("ph", p2)  # back in time
    assert p2.last("session")["role"] == "phantom" and h.last("peer_back")
    await asyncio.sleep(0.15)
    assert hub.sessions
    await hub.disconnect("host", h)
    await asyncio.sleep(0.15)
    assert p2.last("ended")["reason"] == "disconnected" and not hub.sessions
