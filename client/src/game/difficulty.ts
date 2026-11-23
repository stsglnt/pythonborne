// Hidden difficulty. Nothing here is shown to the player.
//  - Camps far from the campfire ask harder questions (and write-it-yourself ones) when you rush
//    them before learning the region; the more of the region you've cleared, the gentler they get.
//  - Bosses scale the same way: walk straight in and phase II becomes code you have to write;
//    clear the whole region first and the boss asks easier questions and hits softer.
//  - Clear fewer than half the camps and the great enemy tests every topic of the land with its
//    hardest questions. Clear none at all (or never level up and clear almost nothing) and it opens
//    with ridiculously hard questions (content/brutal.ts) and hits harder. You are meant to fall.
import type { Region, Quest, Boss, Question } from '../content/types';
import { LEVEL_RANK } from '../content/types';
import { type SaveState, campfireOf, mastery, preferFresh } from './state';
import { shuffle } from '../ui/overlay';
import { regions } from '../content';
import { BRUTAL } from '../content/brutal';

/** 1 entry .. 3 expert; untagged questions are rated by their shape */
function rank(q: Question): number {
  if (q.type === 'write') return 3.5;
  const base = q.level ? LEVEL_RANK[q.level] : q.type === 'order' || q.tier === 'hard' ? 2 : 1;
  return base + (q.type === 'order' ? 0.4 : 0) + (q.type === 'mcq' && q.code ? 0.3 : 0);
}

/** pick n questions whose difficulty is closest to `target` (1..3), with some randomness */
function pickNear(pool: Question[], target: number, n: number): Question[] {
  return pool.map(q => ({ q, s: Math.abs(rank(q) - target) + Math.random() * 0.9 }))
    .sort((a, b) => a.s - b.s).slice(0, n).map(x => x.q);
}

/** 0 = everything cleared .. 1 = nothing cleared */
const ignorance = (s: SaveState, r: Region) => 1 - mastery(s, r.id) / Math.max(1, r.quests.length);

/** 0 = next to the campfire .. 1 = the farthest camp of the region */
function remoteness(r: Region, q: Quest): number {
  const cf = campfireOf(r.id);
  const d = (p: { x: number; y: number }) => Math.hypot(p.x - cf.x, p.y - cf.y);
  const all = r.quests.map(d), lo = Math.min(...all), hi = Math.max(...all);
  return hi > lo ? (d(q) - lo) / (hi - lo) : 0;
}

/** How hard a camp is right now (0..1). */
export function campDanger(s: SaveState, r: Region, q: Quest): number {
  return remoteness(r, q) * ignorance(s, r);
}

export function campQuestions(s: SaveState, r: Region, q: Quest, n: number): Question[] {
  const d = campDanger(s, r, q);
  const writes = d >= 0.45 ? preferFresh(s, shuffle(q.write ?? []), 2).slice(0, d >= 0.75 ? 2 : 1) : [];
  // questions another enemy asked in the last day or so are left out while there are enough others
  const rest = pickNear(preferFresh(s, [...q.questions, ...(q.deep ?? [])], n - writes.length), 1 + 2 * d, n - writes.length);
  const out = shuffle(rest);
  // the written challenge comes early, while the monster is still fresh
  writes.forEach(w => out.splice(Math.min(out.length, 1 + Math.floor(Math.random() * 3)), 0, w));
  return out.slice(0, n);
}

/** Never levelled past what this land expects, and cleared (almost) none of it. */
export function unprepared(s: SaveState, r: Region): boolean {
  const idx = Math.max(0, regions.findIndex(x => x.id === r.id));
  const expectedLevel = 2 + 2 * idx; // the Cradle wants at least one level-up, each later land two more
  return s.level < expectedLevel && ignorance(s, r) >= 0.85;
}

export interface BossPlan { pool: Question[]; hard: Question[]; hitMul: number }

export function bossPlan(s: SaveState, r: Region, b: Boss): BossPlan {
  const camps = r.quests.filter(q => b.pools.includes(q.id));
  const all = camps.flatMap(q => q.questions);
  const writes = shuffle(camps.flatMap(q => q.write ?? []));
  if (b.hidden) {
    // the hidden wyrm guards the best reward in the land, so it is harder than the land's great enemy:
    // only the hardest questions, phase II mixes in the brutal set and written code, and it hits harder
    const deep = camps.flatMap(q => q.deep ?? []);
    const main = r.bosses.find(x => !x.field && !x.hidden);
    const brutal = shuffle(main ? BRUTAL[main.id] ?? [] : []).slice(0, 4);
    const pool = shuffle(pickNear([...all, ...deep], 2.8, 30));
    return { pool, hard: shuffle([...b.hard, ...brutal, ...writes.slice(0, 2)]), hitMul: 1.3 };
  }
  const ig = ignorance(s, r);
  let pool = shuffle(pickNear(preferFresh(s, all, Math.max(20, Math.round(all.length * 0.6))), 1 + 2 * ig, Math.max(20, Math.round(all.length * 0.6))));
  if (ig >= 0.5) {
    // most of the land is still unproven: the great enemy tests ALL of it, with the hardest questions
    // from every camp (its deep ones included), taken in turn so no topic is skipped
    const perCamp = camps.map(c => shuffle([...c.questions, ...(c.deep ?? [])]).sort((a, b) => rank(b) - rank(a)).slice(0, 4));
    pool = [];
    for (let k = 0; k < 4; k++) for (const list of shuffle(perCamp)) if (list[k]) pool.push(list[k]);
  }
  const brutal = shuffle(BRUTAL[b.id] ?? []);
  const cleared = r.quests.filter(q => s.quests[q.id]?.cleared).length;
  if (brutal.length && (cleared === 0 || unprepared(s, r))) {
    // not one camp cleared (or no levels and almost nothing cleared): ridiculously hard
    // no levels, no knowledge: open with the brutal questions, and phase II is brutal plus writing
    return { pool: [...brutal.slice(0, 4), ...pool], hard: shuffle([...brutal.slice(4), ...writes.slice(0, 3)]), hitMul: 1.25 };
  }
  if (ig <= 0.001) {
    // the whole region is cleared: a short, gentle phase II, then easy questions until it falls
    return { pool, hard: shuffle(b.hard).slice(0, 3), hitMul: 0.75 };
  }
  let hard = shuffle(b.hard);
  if (ig >= 0.5) {
    // rushed in: phase II is mostly code you write yourself
    const nw = ig >= 0.85 ? 5 : 3;
    hard = shuffle([...writes.slice(0, nw), ...hard.slice(0, Math.max(3, hard.length - nw))]);
    if (ig >= 0.85) pool.splice(2, 0, ...writes.slice(nw, nw + 2));
  }
  return { pool, hard, hitMul: 1 };
}
