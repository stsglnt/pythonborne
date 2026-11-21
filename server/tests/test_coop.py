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

    async def report(self, reporter, reported, sid, reason, log):
        self.reports = getattr(self, "reports", []) + [(reporter, reported, reason, log)]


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
    assert store.credits == [("ph", C.EMBERS_QUEST, f"lock:pc-zen:{ph['q']['id']}")]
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


async def host_down(hub, h, p):
    await hub.handle("host", {"t": "enc_start", "kind": "quest", "ref": "pc-zen", "hp": 10, "max": 100})
    ph = h.last("phase")
    wrong = (answer_of(ph["q"]["id"]) + 1) % len(ph["q"]["options"])
    await hub.handle("host", {"t": "answer", "n": ph["n"], "option": wrong})
    await hub.handle("ph", {"t": "answer", "n": ph["n"], "option": wrong})
    assert h.last("revive")["need"] == C.REVIVE_STREAK
    await hub.handle("host", {"t": "ready", "n": ph["n"]})
    await hub.handle("ph", {"t": "ready", "n": ph["n"]})


async def test_revive_fails_then_host_dies_and_session_ends(fast):
    hub = Hub(FakeStore(), random.Random(5))
    h, p = await summoned(hub)
    await host_down(hub, h, p)
    rq = p.last("phase")
    assert rq["mech"] == "revive" and rq["answerer"] == "phantom" and h.last("phase")["view"] == "watch"
    await hub.handle("host", {"t": "answer", "n": rq["n"], "option": 0})  # the host can't answer for the phantom
    assert h.last("phase")["n"] == rq["n"] and not h.of("revive_failed")
    wrong = (answer_of(rq["q"]["id"]) + 1) % len(rq["q"]["options"])
    await hub.handle("ph", {"t": "answer", "n": rq["n"], "option": wrong})
    assert h.last("revive_failed") and h.last("enc_end")["outcome"] == "lose"
    assert h.last("ended")["reason"] == "host_died" and p.last("ended")["summary"]["fights"] == 1
    assert not hub.sessions


async def test_revive_streak_brings_host_back(fast):
    store = FakeStore()
    hub = Hub(store, random.Random(6))
    h, p = await summoned(hub)
    await host_down(hub, h, p)
    for k in range(C.REVIVE_STREAK):
        rq = p.last("phase")
        assert rq["revive"] == [k + 1, C.REVIVE_STREAK]
        await hub.handle("ph", {"t": "answer", "n": rq["n"], "option": answer_of(rq["q"]["id"])})
        await hub.handle("host", {"t": "ready", "n": rq["n"]})
        await hub.handle("ph", {"t": "ready", "n": rq["n"]})
    assert h.last("revived")["hp"]["host"] == 30
    nxt = h.last("phase")
    assert nxt["mech"] in ("lock", "code") and "revive" not in nxt
    assert len(store.credits) == C.REVIVE_STREAK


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


async def boss(hub, h):
    await hub.handle("host", {"t": "enc_start", "kind": "boss", "ref": "pc-ouroboros", "hp": 300, "max": 300, "dmg": 10, "hit": 5})
    return h.last("enc")


async def test_boss_rotates_split_lock_elim(fast):
    store = FakeStore()
    hub = Hub(store, random.Random(7))
    h, p = await summoned(hub)
    enc = await boss(hub, h)
    assert enc["enemy_max"] == 360  # 200 * 1.8
    # 1: split. The host holds the options first and answers; the phantom sees only the question.
    hq, pq = h.last("phase"), p.last("phase")
    assert hq["mech"] == "split" and hq["view"] == "options" and pq["view"] == "question"
    assert "options" not in pq["q"] and "q" not in hq["q"]
    assert hq["seconds"] == C.QUESTION_TIME + C.SPLIT_BONUS_TIME or hq["seconds"] == C.QUESTION_TIME_CODE + C.SPLIT_BONUS_TIME
    await hub.handle("ph", {"t": "answer", "n": hq["n"], "option": 0})  # not the answerer: ignored
    assert not h.of("result")
    await hub.handle("host", {"t": "answer", "n": hq["n"], "option": answer_of(hq["q"]["id"])})
    assert h.last("result")["dealt"] == 10
    await hub.handle("host", {"t": "ready", "n": hq["n"]}); await hub.handle("ph", {"t": "ready", "n": hq["n"]})
    # 2: lock
    assert h.last("phase")["mech"] == "lock"
    lq = h.last("phase")
    a = answer_of(lq["q"]["id"])
    await hub.handle("host", {"t": "answer", "n": lq["n"], "option": a}); await hub.handle("ph", {"t": "answer", "n": lq["n"], "option": a})
    assert h.last("result")["resonance"] and h.last("result")["dealt"] == 15
    await hub.handle("host", {"t": "ready", "n": lq["n"]}); await hub.handle("ph", {"t": "ready", "n": lq["n"]})
    # 3: elimination: the phantom answers a shadow question while the host waits
    sh = p.last("shadow")
    assert h.last("shadow_wait")["n"] == sh["n"]
    await hub.handle("ph", {"t": "answer", "n": sh["n"], "option": answer_of(sh["q"]["id"])})
    assert p.last("shadow_result")["correct"] and p.last("shadow_result")["charges"] == 1
    main = h.last("phase")
    assert main["mech"] == "elim" and p.last("phase")["view"] == "watch"
    await hub.handle("host", {"t": "use_charge", "n": main["n"]})  # only the phantom holds charges
    assert not h.of("struck")
    await hub.handle("ph", {"t": "use_charge", "n": main["n"]})
    st = h.last("struck")
    assert st["charges"] == 0 and st["option"] != answer_of(main["q"]["id"])
    await hub.handle("host", {"t": "answer", "n": main["n"], "option": st["option"]})  # struck out: refused
    assert h.last("result")["n"] != main["n"]
    await hub.handle("host", {"t": "answer", "n": main["n"], "option": answer_of(main["q"]["id"])})
    assert h.last("result")["n"] == main["n"] and h.last("result")["correct"]
    assert hub.sessions["host"].charges == 0


async def test_boss_phase_two_is_always_split(fast):
    hub = Hub(FakeStore(), random.Random(8))
    h, p = await summoned(hub)
    await boss(hub, h)
    e = hub.sessions["host"].encounter
    e.enemy = e.enemy_max // 2
    for _ in range(3):
        e.state = "result"
        await e.next_phase()
        assert e.mech == "split" and e.in_phase2


async def test_code_quest_host_types_phantom_watches(fast, monkeypatch):
    hub = Hub(FakeStore(), random.Random(9))
    h, p = await summoned(hub)
    await start_quest(hub, h)
    e = hub.sessions["host"].encounter
    assert e.writes, "pc-zen has a write question"
    e.n = 3  # the next one is the 4th
    e.state = "result"
    await e.next_phase()
    ph = h.last("phase")
    assert ph["mech"] == "code" and ph["write"]["id"].startswith("pc-zen.w") and "check" not in ph["write"]
    await hub.handle("ph", {"t": "editor", "n": ph["n"], "text": "nope"})  # the phantom can't type
    assert not h.of("editor") and not p.of("editor")
    await hub.handle("host", {"t": "editor", "n": ph["n"], "text": "def fizz(n):", "output": ""})
    assert p.last("editor")["text"] == "def fizz(n):"
    await hub.handle("host", {"t": "code_result", "n": ph["n"], "ok": True, "output": "all checks pass"})
    r = h.last("result")
    assert r["mech"] == "code" and r["correct"] and r["output"] == "all checks pass"


async def test_custom_fight_guardian_uses_split_and_validates_ids(fast):
    hub = Hub(FakeStore(), random.Random(10))
    h, p = await summoned(hub)
    await hub.handle("host", {"t": "enc_start", "kind": "custom", "tag": "guardian", "ref": "stele", "name": "Guardian",
                              "qids": ["nope", "zen1", "zen2", "zen3"], "enemy_hp": 3, "hearts": True, "hp": 50, "max": 50, "hit": 15})
    enc = h.last("enc")
    assert enc["enemy_max"] == 5 and enc["hearts"]  # ceil(3 * 1.6)
    assert h.last("phase")["mech"] == "split"
    await hub.handle("host", {"t": "enc_start", "kind": "custom", "qids": ["nope"]})
    hub2 = Hub(FakeStore())
    h2, p2 = await summoned(hub2)
    await hub2.handle("host", {"t": "enc_start", "kind": "custom", "qids": ["nope"]})
    assert h2.last("error")["code"] == "encounter"


async def test_free_text_needs_both_and_is_filtered(fast):
    store = FakeStore()
    hub = Hub(store)
    h, p = await summoned(hub)
    await hub.handle("host", {"t": "chat", "text": "hi"})
    assert h.last("error")["code"] == "chat" and not p.of("chat")
    await hub.handle("host", {"t": "chat_pref", "on": True})
    assert not p.last("chat_state")["on"]
    await hub.handle("ph", {"t": "chat_pref", "on": True})
    assert p.last("chat_state")["on"]
    await hub.handle("host", {"t": "chat", "text": "what the fuck is a dunder " + "x" * 400})
    m = p.last("chat")
    assert m["text"].startswith("what the f*** is") and len(m["text"]) == C.CHAT_MAX
    await hub.handle("host", {"t": "chat", "text": "too fast"})
    assert len(p.of("chat")) == 1
    await hub.handle("ph", {"t": "report", "reason": "rude"})
    assert p.last("reported") and store.reports[0][:3] == ("ph", "host", "rude") and store.reports[0][3][0]["text"].startswith("what")


async def test_online_list_and_call(fast):
    store = FakeStore()
    hub = Hub(store)
    a, b, c = FakeWs(), FakeWs(), FakeWs()
    for pid, ws in (("a", a), ("b", b), ("c", c)):
        await hub.connect(pid, ws)
    await hub.handle("a", {"t": "presence", "on": True, "handle": "Ay", "level": 4, "area": "python-core", "max_hp": 200, "pyre": True})
    await hub.handle("b", {"t": "presence", "on": True, "handle": "Bee", "level": 2, "area": "python-core", "max_hp": 100, "pyre": True})
    # c stays offline: it neither sees the list nor appears in it
    assert [p["handle"] for p in a.last("online")["list"]] == ["Bee"] and not c.of("online")
    await hub.handle("b", {"t": "plant", "area": "python-core", "handle": "Bee", "max_hp": 100})
    assert a.last("online")["list"][0]["status"] == "flame"
    # calling an offline player fails; calling an online one asks them
    await hub.handle("a", {"t": "call", "target": "c"})
    assert a.last("summon_fail")["reason"] == "gone"
    store.unreached.add("python-core")
    await hub.handle("a", {"t": "call", "target": "b"})
    assert a.last("summon_fail")["reason"] == "unreached"
    store.unreached.clear()
    await hub.handle("a", {"t": "call", "target": "b", "world": {"at": {"x": 5, "y": 6}}})
    assert b.last("summon_req")["via"] == "call" and a.last("online")["me"]["status"] == "summoning"
    await hub.handle("b", {"t": "summon_reply", "from": "a", "accept": True})
    assert a.last("session")["peer"]["handle"] == "Bee" and b.last("session")["world"]["at"] == {"x": 5, "y": 6}
    assert b.last("session")["phantom_max"] == 70
    assert a.last("online")["me"]["status"] == "session"
    await hub.handle("b", {"t": "presence", "on": False})
    assert b.last("online").get("off") and a.last("online")["list"] == []


async def test_call_needs_the_pyre(fast):
    hub = Hub(FakeStore())
    a, b = FakeWs(), FakeWs()
    await hub.connect("a", a); await hub.connect("b", b)
    await hub.handle("a", {"t": "presence", "on": True, "area": "python-core"})
    await hub.handle("b", {"t": "presence", "on": True, "area": "python-core", "pyre": False})
    await hub.handle("a", {"t": "call", "target": "b"})
    assert a.last("summon_fail")["reason"] == "no_pyre"
