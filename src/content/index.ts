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

/** Regions in travel order: each region's east gate leads to the next one. */
export const regions: Region[] = [pythonCore, deepPython, webServices, fastapiRegion, rdbms, nosql, workshop, design, sky];
regions.forEach(layoutRegion);
// a few camps in every land stand in poison lakes: fighting there drains HP while you think (see battle.ts)
regions.forEach(r => r.quests.forEach((q, i) => { if (i % 4 === 2) q.timed = true; }));
// write-it-yourself questions for players who rush ahead (see game/difficulty.ts)
regions.forEach(r => r.quests.forEach(q => { q.write = (WRITES[q.id] ?? []).map(w => ({ ...w, id: `${q.id}.${w.id}` })); }));

/** kept for compatibility; every land is now forged */
export const comingSoon: { name: string; note: string }[] = [];

const index = new Map<string, Question>();
const owner = new Map<string, string>();
for (const r of regions) {
  for (const q of r.quests) for (const x of [...q.questions, ...(q.deep ?? []), ...(q.write ?? [])]) { index.set(x.id, x); owner.set(x.id, r.id); }
  for (const b of r.bosses) for (const x of [...b.hard, ...(BRUTAL[b.id] ?? [])]) { index.set(x.id, x); owner.set(x.id, r.id); }
}
// the Eternal City below the Cradle
for (const x of [...LEGACY_QS, ...LEGACY_HARD, ...LEGACY_WRITES]) { index.set(x.id, x); owner.set(x.id, 'python-core'); }
// the hidden places of every other land
for (const p of SECRET_PLACES) for (const x of [...p.qs, ...p.hard]) { index.set(x.id, x); owner.set(x.id, p.region); }
export function questionById(id: string): Question | undefined {
  return index.get(id);
}
export function regionOfQuestion(id: string): string | undefined {
  return owner.get(id);
}
export function regionById(id: string | undefined): Region {
  return regions.find(r => r.id === id) ?? regions[0];
}
