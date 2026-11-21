"""Game content for the server: public questions (as the client sees them) plus the private answers.
Both are generated from client/src/content by `npm run export` (in client/)."""
import json
import random
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "content"


@dataclass
class Mcq:
    id: str
    q: str
    options: list[str]
    answer: int
    explain: str
    code: str | None = None
    level: str | None = None

    def public(self) -> dict:
        d = {"id": self.id, "q": self.q, "options": self.options}
        if self.code:
            d["code"] = self.code
        return d


@dataclass
class Fight:
    """What the server needs to run a quiz fight: a pool of questions (and a harder pool for boss phase II)."""
    id: str
    name: str
    pool: list[Mcq]
    hard: list[Mcq] = field(default_factory=list)
    region: str = ""
    hp: int = 0
    final: bool = False


@dataclass
class Write:
    """A write-it-yourself question. The host's game grades it (it runs the code); the server only relays it."""
    id: str
    q: str
    starter: str
    mode: str

    def public(self) -> dict:
        return {"id": self.id, "q": self.q, "starter": self.starter, "mode": self.mode}


@dataclass
class Content:
    quests: dict[str, Fight]
    bosses: dict[str, Fight]
    region_of_quest: dict[str, str]
    mcq: dict[str, Mcq] = field(default_factory=dict)
    writes: dict[str, Write] = field(default_factory=dict)
    quest_writes: dict[str, list[str]] = field(default_factory=dict)
    region_mcq: dict[str, list[Mcq]] = field(default_factory=dict)


def _mcq(pub: dict, answers: dict) -> Mcq | None:
    if pub.get("type") != "mcq":
        return None
    a = answers.get(pub["id"], {})
    if "answer" not in a:
        return None
    return Mcq(id=pub["id"], q=pub["q"], options=list(pub["options"]), answer=int(a["answer"]), explain=a.get("explain", ""),
               code=pub.get("code"), level=pub.get("level"))


@lru_cache
def load() -> Content:
    regions = json.loads((ROOT / "public" / "regions.json").read_text())
    answers = json.loads((ROOT / "private" / "answers.json").read_text())
    quests: dict[str, Fight] = {}
    bosses: dict[str, Fight] = {}
    region_of: dict[str, str] = {}
    mcq: dict[str, Mcq] = {}
    writes: dict[str, Write] = {}
    quest_writes: dict[str, list[str]] = {}
    region_mcq: dict[str, list[Mcq]] = {}

    def index(items: list[dict], region: str | None = None) -> list[Mcq]:
        out = []
        for x in items:
            if x.get("type") == "write":
                writes[x["id"]] = Write(x["id"], x["q"], x.get("starter", ""), x.get("mode", "py"))
                continue
            m = _mcq(x, answers)
            if m:
                mcq[m.id] = m
                out.append(m)
                if region:
                    region_mcq.setdefault(region, []).append(m)
        return out

    secrets = json.loads((ROOT / "public" / "secrets.json").read_text())
    legacy = json.loads((ROOT / "public" / "legacy.json").read_text())
    for sp in secrets:
        index([*sp["qs"], *sp["hard"]])
    index([*legacy["questions"], *legacy["hard"], *legacy.get("writes", [])])
    for r in regions:
        for q in r["quests"]:
            pool = index(q["questions"], r["id"])
            index(q.get("deep", []), r["id"])
            index(q.get("write", []))
            quest_writes[q["id"]] = [w["id"] for w in q.get("write", [])]
            quests[q["id"]] = Fight(id=q["id"], name=q["enemy"], pool=pool, region=r["id"])
            region_of[q["id"]] = r["id"]
        for b in r["bosses"]:
            pool = [m for qid in b["pools"] for m in quests.get(qid, Fight(qid, "", [])).pool]
            hard = index([*b["hard"], *b.get("brutal", [])])
            bosses[b["id"]] = Fight(id=b["id"], name=b["name"], pool=pool, hard=hard, region=r["id"], hp=int(b.get("hp", 100)),
                                   final=not b.get("field") and not b.get("hidden"))
    return Content(quests=quests, bosses=bosses, region_of_quest=region_of, mcq=mcq, writes=writes,
                   quest_writes=quest_writes, region_mcq=region_mcq)


def deck(questions: list[Mcq], rng: random.Random) -> list[Mcq]:
    d = list(questions)
    rng.shuffle(d)
    return d
