"""Co-op bugs found in review: races between the two players, reconnects, cleanup and unchecked message fields."""
import asyncio
import math
import random

from app.coop import config as C
from app.coop.hub import Hub

from tests.test_coop import FakeStore, FakeWs, answer_of, fast, start_quest, summoned  # noqa: F401  (fast is a fixture)


class SlowWs(FakeWs):
    """A socket whose send yields to the event loop, like a real one does."""

    async def send_json(self, data):
        await asyncio.sleep(0)
        self.inbox.append(data)


async def slow_pair(hub: Hub):
    h, p = SlowWs(), SlowWs()
    await hub.connect("host", h)
    await hub.connect("ph", p)
    await hub.handle("ph", {"t": "plant", "area": "python-core", "handle": "Ghost", "max_hp": 100})
    await hub.handle("host", {"t": "mirror", "area": "python-core"})
    await hub.handle("host", {"t": "summon", "target": "ph", "handle": "Stan"})
    await hub.handle("ph", {"t": "summon_reply", "from": "host", "accept": True})
    return h, p


async def test_both_lock_in_at_the_same_moment_resolves_once(fast):
    store = FakeStore()
    hub = Hub(store, random.Random(1))
    h, p = await slow_pair(hub)
    ph = await start_quest(hub, h)
    a = answer_of(ph["q"]["id"])
    await asyncio.gather(hub.handle("host", {"t": "answer", "n": ph["n"], "option": a}),
                         hub.handle("ph", {"t": "answer", "n": ph["n"], "option": a}))
    assert len(h.of("result")) == 1
    assert hub.sessions["host"].encounter.enemy == 10 - 2  # one Resonance hit, not two
    assert len(store.credits) == 1  # the phantom is paid once


async def test_both_ready_at_the_same_moment_in_debate_resolves_once(fast):
    store = FakeStore()
    hub = Hub(store, random.Random(2))
    h, p = await slow_pair(hub)
    ph = await start_quest(hub, h)
    a = answer_of(ph["q"]["id"])
    wrong = (a + 1) % len(ph["q"]["options"])
    await hub.handle("host", {"t": "answer", "n": ph["n"], "option": a})
    await hub.handle("ph", {"t": "answer", "n": ph["n"], "option": wrong})
    assert h.last("debate")
    await asyncio.gather(hub.handle("host", {"t": "ready", "n": ph["n"]}), hub.handle("ph", {"t": "ready", "n": ph["n"]}))
    assert len(h.of("result")) == 1


async def test_a_replaced_socket_can_no_longer_act_for_the_player(fast):
    store = FakeStore()
    hub = Hub(store, random.Random(4))
    h, p = await summoned(hub)
    ph = await start_quest(hub, h)
    p2 = FakeWs()
    await hub.connect("ph", p2)  # a second tab took over
    assert p.last("replaced")
    a = answer_of(ph["q"]["id"])
    await hub.handle("ph", {"t": "answer", "n": ph["n"], "option": a}, ws=p)  # the old tab
    assert not h.of("peer_locked")
    await hub.handle("ph", {"t": "answer", "n": ph["n"], "option": a}, ws=p2)
    assert h.last("peer_locked")


async def test_a_host_who_joined_a_session_cannot_also_become_a_phantom(fast):
    hub = Hub(FakeStore())
    a, b, c = FakeWs(), FakeWs(), FakeWs()
    for pid, ws in (("a", a), ("b", b), ("c", c)):
        await hub.connect(pid, ws)
    await hub.handle("a", {"t": "presence", "on": True, "area": "python-core", "pyre": True})
    await hub.handle("c", {"t": "presence", "on": True, "area": "python-core", "pyre": True})
    await hub.handle("b", {"t": "plant", "area": "python-core", "handle": "Bee"})
    await hub.handle("c", {"t": "mirror", "area": "python-core"})
    await hub.handle("c", {"t": "summon", "target": "b"})  # c summons b ...
    await hub.handle("a", {"t": "call", "target": "c"})  # ... while a calls c
    await hub.handle("b", {"t": "summon_reply", "from": "c", "accept": True})
    first = hub.sessions["c"]
    assert first.host == "c" and first.phantom == "b"
    await hub.handle("c", {"t": "summon_reply", "from": "a", "accept": True})
    assert hub.sessions["c"] is first and "a" not in hub.sessions
    assert a.last("summon_fail")["target"] == "c"


async def test_odd_message_fields_do_not_break_the_handler(fast):
    hub = Hub(FakeStore(), random.Random(5))
    h, p = await summoned(hub)
    other = FakeWs()
    await hub.connect("x", other)
    for msg in ({"t": "plant", "area": "python-core", "level": "abc"},
                {"t": "plant", "area": "python-core", "max_hp": [1]},
                {"t": "plant", "area": "python-core", "look": [1, 2]},
                {"t": "summon", "target": "y", "level": "high"},
                {"t": "presence", "on": True, "look": "x", "level": math.inf}):
        await hub.handle("x", msg)
    await hub.handle("host", {"t": "enc_start", "kind": "custom", "qids": 5})
    await hub.handle("host", {"t": "enc_start", "kind": "quest", "ref": "pc-zen", "hp": math.inf})
    ph = h.last("phase")
    await hub.handle("ph", {"t": "answer", "n": math.inf, "option": 0})
    await hub.handle("ph", {"t": "answer", "n": ph["n"], "option": math.inf})
    await hub.handle("ph", {"t": "answer", "n": ph["n"], "option": math.nan})
    assert not h.of("peer_locked")
    await hub.handle("host", {"t": "pos", "x": math.nan, "y": math.inf})
    assert not p.of("peer_pos")  # the peer's browser can't parse NaN


async def test_phantom_lost_mid_fight_goes_home_and_host_fights_on(fast):
    hub = Hub(FakeStore(), random.Random(6))
    h, p = await summoned(hub)
    s = hub.sessions["host"]
    await start_quest(hub, h)
    await hub.disconnect("ph", p)
    await asyncio.sleep(C.RECONNECT_GRACE + 0.05)
    assert not s.ended and s.encounter is not None and not s.phantom_alive
    assert s.encounter.enemy_max == 6 and h.last("peer_gone")
    assert not h.of("ended")


async def test_phantom_that_fell_while_offline_does_not_end_the_session_later(fast, monkeypatch):
    monkeypatch.setattr(C, "QUESTION_TIME", 5)
    hub = Hub(FakeStore(), random.Random(7))
    h, p = await summoned(hub)
    s = hub.sessions["host"]
    s.phantom_hp = 1
    ph = await start_quest(hub, h)
    await hub.disconnect("ph", p)  # grace starts
    wrong = (answer_of(ph["q"]["id"]) + 1) % len(ph["q"]["options"])
    await hub.handle("host", {"t": "answer", "n": ph["n"], "option": wrong})
    await s.encounter.lock_timeout()  # the clock runs out without the phantom: wrong, the phantom falls
    assert not s.phantom_alive
    await asyncio.sleep(C.RECONNECT_GRACE + 0.05)
    assert not s.ended and not h.of("ended")


async def test_reconnecting_mid_question_resends_the_fight(fast, monkeypatch):
    monkeypatch.setattr(C, "QUESTION_TIME", 5)
    monkeypatch.setattr(C, "RECONNECT_GRACE", 5)
    hub = Hub(FakeStore(), random.Random(8))
    h, p = await summoned(hub)
    ph = await start_quest(hub, h)
    await hub.disconnect("ph", p)
    await asyncio.sleep(1.05)
    p2 = FakeWs()
    await hub.connect("ph", p2)
    assert p2.last("enc")["ref"] == "pc-zen"
    again = p2.last("phase")
    assert again["n"] == ph["n"] and again["q"]["id"] == ph["q"]["id"] and "answer" not in again["q"]
    assert 0 < again["seconds"] < 5  # what is left of the same clock, not a fresh one


async def test_hello_says_whether_the_session_is_still_there(fast):
    hub = Hub(FakeStore())
    h, p = await summoned(hub)
    await hub.disconnect("host", h)
    h2 = FakeWs()
    await hub.connect("host", h2)
    assert h2.last("hello")["in_session"] is True
    await hub.disconnect("host", h2)
    await asyncio.sleep(C.RECONNECT_GRACE + 0.05)  # gone too long: the session ends while the host is offline
    h3 = FakeWs()
    await hub.connect("host", h3)
    assert h3.last("hello")["in_session"] is False and not h3.of("session")


async def test_two_claims_at_once_hand_out_the_embers_once():
    from types import SimpleNamespace

    from app.coop.store import DbStore
    from app.db import SessionLocal
    from app.models import Player
    from app.routers.coop import claim

    async with SessionLocal() as db:
        db.add(Player(id="u-ph", email="ph@example.com"))
        await db.commit()
    await DbStore().credit("u-ph", "s1", 10, "lock:pc-zen:zen1")
    await DbStore().credit("u-ph", "s1", 20, "split:pc-ouroboros:x")
    me = SimpleNamespace(id="u-ph")
    async with SessionLocal() as a, SessionLocal() as b:
        r1, r2 = await asyncio.gather(claim(me, a), claim(me, b))
    assert r1.embers + r2.embers == 30
