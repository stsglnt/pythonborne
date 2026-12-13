import type { Region, Question } from './types';
import type { PathBundle } from './bundle';
import type { SecretPlace } from './secrets';
import { layoutRegion } from './layout';
import { MANIFEST, type PathId, type LandInfo } from './manifest';

/**
 * Paths: separate worlds with their own lands and their own save progress (nothing carries over).
 * Each path's lands are in travel order: a land's east gate leads to the next one.
 *
 * Each path's content (lands, questions, brutal sets, hidden places) is its own file, loaded with
 * loadPath() before that path is played; the others follow in the background (see src/lazy.ts).
 * What the game needs to know about every path without loading it (land names, main bosses, camp ids)
 * is in MANIFEST (content/manifest.ts, generated).
 */
export type { PathId, LandInfo };
export { MANIFEST };
export const PATH_IDS = Object.keys(MANIFEST) as PathId[];
/** the loaded lands of each path (empty until loadPath(p) has finished; filled in place) */
export const PATHS: Record<PathId, Region[]> = { python: [], angular: [], llm: [], forest: [], sd: [] };
/** every loaded land of every path (filled in place as paths load) */
export const ALL_REGIONS: Region[] = [];
/** the hidden places of every loaded path */
export const SECRET_PLACES: SecretPlace[] = [];
export const secretFor = (regionId: string) => SECRET_PLACES.find(p => p.region === regionId);
/** the only lands with a hidden city below them: the Cradle (the Eternal City) and the Lamplit Ward (the Old Ward) */
export const CITY_LANDS = ['python-core', 'js-core'];
/** does this land hide a way down at all? (the Blueprint Path has no hidden places of its own yet, and never borrows another path's) */
export const hasHiddenWay = (regionId: string) => CITY_LANDS.includes(regionId) || !!secretFor(regionId);
/** brutal sets of every loaded path, by boss id (see game/difficulty.ts) */
export const BRUTAL: Record<string, Question[]> = {};

const index = new Map<string, Question>();
const owner = new Map<string, string>();
function own(region: string, qs: Question[]) { for (const x of qs) { index.set(x.id, x); owner.set(x.id, region); } }

const LOADERS: Record<PathId, () => Promise<{ bundle: PathBundle }>> = {
  python: () => import('./paths/python'),
  angular: () => import('./paths/angular'),
  llm: () => import('./paths/llm'),
  forest: () => import('./paths/forest'),
  sd: () => import('./paths/sd'),
};
const loading = new Map<PathId, Promise<void>>();
export const pathLoaded = (p: PathId) => PATHS[p].length > 0;
export const allPathsLoaded = () => PATH_IDS.every(pathLoaded);

/** load one path's content (once; later calls return the same promise) */
export function loadPath(p: PathId): Promise<void> {
  const id = MANIFEST[p] ? p : 'python';
  let job = loading.get(id);
  if (!job) {
    job = LOADERS[id]().then(({ bundle }) => register(id, bundle));
    job.catch(() => loading.delete(id)); // a failed download can be retried
    loading.set(id, job);
  }
  return job;
}
export const loadAllPaths = () => Promise.all(PATH_IDS.map(loadPath)).then(() => {});

function register(p: PathId, b: PathBundle) {
  if (pathLoaded(p)) return;
  for (const r of b.regions) {
    layoutRegion(r);
    // a few camps in every land stand in poison lakes: fighting there drains HP while you think (see battle.ts)
    // (Hearthwood has no poison lakes: it is a gentler game)
    if (p !== 'forest') r.quests.forEach((q, i) => { if (i % 4 === 2) q.timed = true; });
    // write-it-yourself questions for players who rush ahead (see game/difficulty.ts)
    r.quests.forEach(q => { q.write = [...(q.write ?? []), ...(b.writes[q.id] ?? []).map(w => ({ ...w, id: `${q.id}.${w.id}` }))]; });
    for (const q of r.quests) own(r.id, [...q.questions, ...(q.deep ?? []), ...(q.write ?? [])]);
    for (const x of r.bosses) own(r.id, [...x.hard, ...(b.brutal[x.id] ?? [])]);
  }
  Object.assign(BRUTAL, b.brutal);
  for (const e of b.extra) own(e.region, e.qs);
  for (const sp of b.secrets) own(sp.region, [...sp.qs, ...sp.hard]);
  SECRET_PLACES.push(...b.secrets);
  PATHS[p].push(...b.regions);
  ALL_REGIONS.push(...b.regions);
}

/** the lands of the path being played (swapped in place by setActivePath, so every importer sees it) */
export const regions: Region[] = [];
let active: PathId = 'python';
/** switch to a path; its content must be loaded first (await loadPath(p)) */
export function setActivePath(p: PathId | undefined) {
  const next = p && MANIFEST[p] ? p : 'python';
  if (!pathLoaded(next)) throw new Error(`content for the ${next} path is not loaded yet (await loadPath first)`);
  if (next === active && regions[0] === PATHS[next][0]) return;
  active = next;
  regions.splice(0, regions.length, ...PATHS[next]);
  // the Angular path wears its own gothic UI skin, the Neon Path a neon one, Hearthwood a storybook one,
  // the Blueprint Path brass and blueprint blue (see ui/overlay.ts)
  if (typeof document !== 'undefined') {
    document.body?.classList.toggle('path-angular', next === 'angular');
    document.body?.classList.toggle('path-llm', next === 'llm');
    document.body?.classList.toggle('path-forest', next === 'forest');
    document.body?.classList.toggle('path-sd', next === 'sd');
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
export const pathOfRegion = (id: string | undefined): PathId => PATH_IDS.find(p => MANIFEST[p].some(r => r.id === id)) ?? 'python';
/** the first land of every path (always open to plant a co-op flame in) */
export const FIRST_REGIONS = PATH_IDS.map(p => MANIFEST[p][0].id);
/** a land's name from any path, loaded or not */
export const landName = (id: string | undefined) => PATH_IDS.flatMap(p => MANIFEST[p]).find(r => r.id === id)?.name;

/** kept for compatibility; every land is now forged */
export const comingSoon: { name: string; note: string }[] = [];

export function questionById(id: string): Question | undefined {
  return index.get(id);
}
export function regionOfQuestion(id: string): string | undefined {
  return owner.get(id);
}
export function regionById(id: string | undefined): Region {
  return ALL_REGIONS.find(r => r.id === id) ?? regions[0];
}
