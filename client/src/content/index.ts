import type { Region, Question } from './types';
import { pythonCore } from './python-core';
import { deepPython } from './deep-python';
import { webServices } from './web-services';
import { fastapiRegion } from './fastapi';
import { rdbms } from './rdbms';
import { nosql } from './nosql';
import { workshop } from './workshop';
import { design } from './design';
import { sky } from './sky';
import { layoutRegion } from './layout';
import { WRITES } from './writes';
import { LEGACY_QS, LEGACY_HARD, LEGACY_WRITES } from './legacy';
import { BRUTAL } from './brutal';
import { SECRET_PLACES } from './secrets';
import { ANGULAR_REGIONS } from './angular';
import { LLM_REGIONS } from './llm';
import { FOREST_REGIONS } from './forest';
import { OW_QS, OW_HARD } from './angular/oldward';

/**
 * Paths: separate worlds with their own lands and their own save progress (nothing carries over).
 * Each path's lands are in travel order: a land's east gate leads to the next one.
 */
export type PathId = 'python' | 'angular' | 'llm' | 'forest';
export const PATHS: Record<PathId, Region[]> = {
  python: [pythonCore, deepPython, webServices, fastapiRegion, rdbms, nosql, workshop, design, sky],
  angular: ANGULAR_REGIONS,
  llm: LLM_REGIONS,
  // Hearthwood: a separate, cosy game in the same engine (see content/forest, docs/hearthwood.md)
  forest: FOREST_REGIONS,
};
export const PATH_IDS = Object.keys(PATHS) as PathId[];
/** every land of every path */
export const ALL_REGIONS: Region[] = PATH_IDS.flatMap(p => PATHS[p]);
/** the lands of the path being played (swapped in place by setActivePath, so every importer sees it) */
export const regions: Region[] = [...PATHS.python];
let active: PathId = 'python';
export function setActivePath(p: PathId | undefined) {
  const next = p && PATHS[p] ? p : 'python';
  if (next === active && regions[0] === PATHS[next][0]) return;
  active = next;
  regions.splice(0, regions.length, ...PATHS[next]);
  // the Angular path wears its own gothic UI skin, the Neon Path a neon one, Hearthwood a storybook one (see ui/overlay.ts)
  if (typeof document !== 'undefined') {
    document.body?.classList.toggle('path-angular', next === 'angular');
    document.body?.classList.toggle('path-llm', next === 'llm');
    document.body?.classList.toggle('path-forest', next === 'forest');
    document.title = next === 'forest' ? 'Hearthwood' : 'Pythonborne';
  }
}
export const activePath = () => active;
/** Pythonborne (the souls-like paths) and Hearthwood (the cosy forest) are two games in one engine */
export type GameId = 'pythonborne' | 'hearthwood';
export const gameOf = (p: PathId | string | undefined): GameId => (p === 'forest' ? 'hearthwood' : 'pythonborne');
/** true while Hearthwood is being played: gentler rules, no lost embers, friends instead of foes */
export const cosy = () => active === 'forest';
/** the starting land of the path being played */
export const firstRegionId = () => regions[0].id;
export const pathOfRegion = (id: string | undefined): PathId => PATH_IDS.find(p => PATHS[p].some(r => r.id === id)) ?? 'python';
/** the first land of every path (always open to plant a co-op flame in) */
export const FIRST_REGIONS = PATH_IDS.map(p => PATHS[p][0].id);

ALL_REGIONS.forEach(layoutRegion);
// a few camps in every land stand in poison lakes: fighting there drains HP while you think (see battle.ts)
ALL_REGIONS.forEach(r => r.quests.forEach((q, i) => { if (i % 4 === 2 && pathOfRegion(r.id) !== 'forest') q.timed = true; }));
// (Hearthwood has no poison lakes: it is a gentler game)
// write-it-yourself questions for players who rush ahead (see game/difficulty.ts)
ALL_REGIONS.forEach(r => r.quests.forEach(q => { q.write = [...(q.write ?? []), ...(WRITES[q.id] ?? []).map(w => ({ ...w, id: `${q.id}.${w.id}` }))]; }));

/** kept for compatibility; every land is now forged */
export const comingSoon: { name: string; note: string }[] = [];

const index = new Map<string, Question>();
const owner = new Map<string, string>();
for (const r of ALL_REGIONS) {
  for (const q of r.quests) for (const x of [...q.questions, ...(q.deep ?? []), ...(q.write ?? [])]) { index.set(x.id, x); owner.set(x.id, r.id); }
  for (const b of r.bosses) for (const x of [...b.hard, ...(BRUTAL[b.id] ?? [])]) { index.set(x.id, x); owner.set(x.id, r.id); }
}
// the Eternal City below the Cradle
for (const x of [...LEGACY_QS, ...LEGACY_HARD, ...LEGACY_WRITES]) { index.set(x.id, x); owner.set(x.id, 'python-core'); }
// the Old Ward below the Lamplit Ward
for (const x of [...OW_QS, ...OW_HARD]) { index.set(x.id, x); owner.set(x.id, 'js-core'); }
// the hidden places of every other land
for (const p of SECRET_PLACES) for (const x of [...p.qs, ...p.hard]) { index.set(x.id, x); owner.set(x.id, p.region); }
export function questionById(id: string): Question | undefined {
  return index.get(id);
}
export function regionOfQuestion(id: string): string | undefined {
  return owner.get(id);
}
export function regionById(id: string | undefined): Region {
  return ALL_REGIONS.find(r => r.id === id) ?? regions[0];
}
