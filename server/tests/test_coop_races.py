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
