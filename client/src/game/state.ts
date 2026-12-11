import { regions, MANIFEST, PATH_IDS, type PathId } from '../content';

export interface PhantomEntry { box: number; due: number; misses: number }

export interface SaveState {
  version: 1;
  updatedAt: number;
  level: number;
  embers: number;
  vigor: number;
  strength: number;
  weapon: number;
  hp: number;
  flasks: number;
  maxFlasks: number;
  items: { fifty: number; ward: number; scroll: number };
  pos: { x: number; y: number };
  quests: Record<string, { cleared: boolean; best: number; attempts: number }>;
  bosses: Record<string, { defeated: boolean; attempts: number; at?: number }>;
  /** when this save began (shown on the leaderboard) */
  startedAt: number;
  /** opt-in leaderboard: off unless the player turns it on */
  leaderboard: { on: boolean; handle: string };
  forges: Record<string, boolean>;
  phantoms: Record<string, PhantomEntry>;
  drop: { x: number; y: number; embers: number; region?: string } | null;
  stats: { answered: number; correct: number; deaths: number; rested?: number; coop?: number; pair?: boolean };
  seenIntro: boolean;
  /** Skip Flasks by level (1 entry, 2 specialist, 3 expert) */
  skip: { 1: number; 2: number; 3: number };
  /** permanently broken tiles ("x,y") */
  broken: string[];
  /** bushes cut since the last rest (they grow back) */
  cutBushes: string[];
  /** opened chest ids */
  chests: Record<string, boolean>;
  /** tip ids collected in the Tome */
  tome: string[];
  /** gear earned on the Path of the Full-Stack */
  gear: Record<string, boolean>;
  /** survival arena records: quest id -> most monsters slain in one run */
  arena: Record<string, number>;
  /** cosmetics found in the Proving Tower */
  towerDrops?: Record<string, boolean>;
  /** the ending has been shown (every great enemy felled) */
  finale?: boolean;
  /** gear the player chose not to show (it still works): pack mule, satchel, shield */
  hiddenGear?: Record<string, boolean>;
  /** hidden places beyond the Cradle: trial crossed (per land) */
  secrets?: Record<string, { trial?: boolean }>;
  /** key items (co-op: pyre, mirror) */
  keyItems?: Record<string, boolean>;
  /** Hearthwood: burrow pieces you own (furniture, plants, pictures; game/decor.ts). Starting items are implicit */
  decor?: Record<string, true>;
  /** Hearthwood: where each owned piece stands in your burrow (spot id -> item id) */
  burrow?: { placed: Record<string, string> };
  /** Hearthwood: best stars per helped camp, grump or spirit (3 = no slips) */
  helpStars?: Record<string, number>;
  /** Hearthwood: right answers left with "Well rested" (+10% embers) */
  wellRested?: number;
  /** question id -> when it was last asked; recently asked questions wait before any other enemy asks them */
  recent?: Record<string, number>;
  /** which learning path this save follows */
  path?: PathId;
  /** Hearthwood only: which animal you walk as (fox, rabbit, badger…; see art/critters.ts). Stays with the forest save */
  critter?: string;
  /** the other paths' progress, asleep while you walk this one (nothing carries over between paths) */
  paths?: Partial<Record<string, SaveState>>;
  /** found the Rootway: hidden roads between every land, under each land's hidden way */
  roots?: boolean;
  /** heralds who have greeted you, by land */
  heralds?: Record<string, boolean>;
  /** mini-game bests and medals (0-3) */
  minis: Record<string, { best: number; medal: number }>;
  /** wanderers: met, done (rewarded) or dead */
  npcs: Record<string, 'met' | 'done' | 'dead' | 'looted'>;
  /** charms found and the one equipped */
  charms: Record<string, boolean>;
  /** legacy single-slot fields (kept for old saves; see wornCharms / wornAmulets) */
  charm: string | null;
  charm2?: string | null;
  /** charms and amulets currently worn, oldest first */
  wornCharms: string[];
  wornAmulets: string[];
  /** each great enemy felled grants one more slot: here is which kind you chose for it */
  slotPicks: Record<string, 'charm' | 'amulet'>;
  /** map sections revealed by reading their stele: "region:section" */
  maps: Record<string, boolean>;
  /** map steles you have passed near ("region:territory"): only these show on the fogged map */
  seenSteles: Record<string, boolean>;
  /** the Duel Pit: record against the rival knights */
  duels: { wins: number; losses: number; beaten: Record<string, boolean>; answered?: number; correct?: number; secs?: number };
  /** amulets found and the one worn (risk-for-reward trinkets, see content/amulets.ts) */
  amulets: Record<string, boolean>;
  amulet: string | null;
  /** the daily ember: grows by one for each day you face the omen, dims by one for each day you miss */
  ember: { level: number; lastDay: string | null };
  /** the Eternal City below the Cradle: wardens beaten */
  legacy: { wardens: Record<string, boolean>; chest?: boolean };
  /** current region and the regions you've visited (for fast travel) */
  region: string;
  visited: Record<string, boolean>;
  /** cosmetic look (purely visual) */
  look: { base?: string; head: string; chest: string; legs: string; shield?: string; skin?: string; hair?: string; hairColor?: string; /** weapon art for the swing (game/weapons.ts) */ weapon?: string };
}

export const CAMPFIRE = { x: 32, y: 43 };
/** The Cradle's campfire sits in the middle of the land; every later land keeps its fire by the
 *  western entrance you arrive through. */
export const ENTRY_CAMPFIRE = { x: 7, y: 26 };
export const campfireOf = (regionId: string) => (regionId === 'python-core' ? CAMPFIRE : ENTRY_CAMPFIRE);

export function freshState(path: PathId = 'python'): SaveState {
  const first = MANIFEST[path]?.[0]?.id ?? 'python-core';
  const fire = campfireOf(first);
  return {
    path,
    version: 1, updatedAt: Date.now(),
    level: 1, embers: 0, vigor: 1, strength: 1, weapon: 0,
    hp: maxHp({ vigor: 1 } as SaveState), flasks: 3, maxFlasks: 3,
    items: { fifty: 1, ward: 1, scroll: 1 },
    pos: { x: fire.x, y: fire.y - 1 },
    quests: {}, bosses: {}, forges: {}, phantoms: {},
    drop: null, stats: { answered: 0, correct: 0, deaths: 0 }, seenIntro: false,
    skip: { 1: 0, 2: 0, 3: 0 }, broken: [], cutBushes: [], chests: {}, tome: [], gear: {}, arena: {}, towerDrops: {}, minis: {}, npcs: {}, charms: {}, charm: null, amulets: {}, amulet: null, wornCharms: [], wornAmulets: [], slotPicks: {}, maps: {}, seenSteles: {}, duels: { wins: 0, losses: 0, beaten: {} }, startedAt: Date.now(), leaderboard: { on: false, handle: '' }, ember: { level: 0, lastDay: null }, legacy: { wardens: {} }, region: first, visited: { [first]: true }, look: { head: 'none', chest: 'crimson', legs: 'charcoal', skin: 'fair', hair: 'short', hairColor: 'brown' },
  };
}

// ---------- rank ----------
/** Your official position on the Path, by how many lands' great enemies you have felled. */
export const RANKS = ['Frontend Wanderer', 'Squire of Syntax', 'Adept of the Deep', 'Courier of the Web', 'Knight of Endpoints',
  'Keeper of Tables', 'Warden of the Cache', 'Artisan of the Workshop', 'Architect of Systems', 'Full-Stack Paladin'];
/** the Angular path's ranks: a backend wanderer learning the other half */
export const RANKS_ANGULAR = ['Backend Wanderer', 'Lamplighter of Scope', 'Acolyte of Types', 'Painter of the Quarter', 'Chorister of Components',
  'Watcher of the Tide', 'Wharfmaster of Requests', 'Surgeon of Tests', 'Keeper of the Clocktower', 'Full-Stack Hunter'];
/** the Neon Path's ranks: a full-stack developer becoming an AI engineer */
export const RANKS_LLM = ['Analog Drifter', 'Prompt Tracer', 'Context Runner', 'Neon Engineer'];
/** the Blueprint Path's ranks: from apprentice to system architect (six lands planned) */
export const RANKS_SD = ['Apprentice Draughtsman', 'Keeper of the Cellar', 'Lineman of the Wire', 'Courier of Messages', 'Gatekeeper of Ironvale', 'Engineer of the Engine Room', 'Architect of Ironvale'];
/** Hearthwood's ranks: a gentle journey to software engineer */
export const RANKS_FOREST = ['Curious Sprout', 'Hollow Helper', 'Meadow Maker', 'Burrow Builder', 'Hearthwood Engineer'];
/** the great enemies of the path being played */
export const pathMainBosses = () => regions.flatMap(r => r.bosses.filter(b => !b.field && !b.hidden).map(b => b.id));
export const landsCleared = (s: SaveState) => pathMainBosses().filter(id => s.bosses?.[id]?.defeated).length;
export const rankTitle = (lands: number, path: string = 'python') => {
  const list = path === 'angular' ? RANKS_ANGULAR : path === 'llm' ? RANKS_LLM : path === 'forest' ? RANKS_FOREST : path === 'sd' ? RANKS_SD : RANKS;
  return list[Math.max(0, Math.min(list.length - 1, lands))];
};

// ---------- charms and amulets ----------
// You start able to wear one charm and one amulet. Every great enemy (a land's main boss) you fell
// grants one more slot, and you choose whether it holds a charm or an amulet.
export const MAIN_BOSSES = PATH_IDS.flatMap(p => MANIFEST[p].flatMap(r => r.bosses));
const picks = (s: SaveState, k: 'charm' | 'amulet') => Object.values(s.slotPicks ?? {}).filter(v => v === k).length;
export const charmSlots = (s: SaveState) => 1 + picks(s, 'charm');
export const amuletSlots = (s: SaveState) => 1 + picks(s, 'amulet');
/** great enemies felled whose extra slot hasn't been chosen yet */
/** the camp in each land that drops the Draught of Unhurried Thought (no clock at that land's great enemy); stable per land */
export function draughtCamp(regionId: string): string | null {
  const r = regions.find(rr => rr.id === regionId);
  if (!r || !r.quests.length) return null;
  const h = [...('draught:' + regionId)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 17);
  return r.quests[h % r.quests.length].id;
}
export const hasDraught = (s: SaveState, regionId: string) => { const c = draughtCamp(regionId); return !!c && !!s.quests[c]?.cleared; };
export const pendingSlots = (s: SaveState) => MAIN_BOSSES.filter(id => s.bosses?.[id]?.defeated && !s.slotPicks?.[id]);
export function pickSlot(s: SaveState, kind: 'charm' | 'amulet') {
  const id = pendingSlots(s)[0];
  if (id) s.slotPicks = { ...(s.slotPicks ?? {}), [id]: kind };
}
export const wornCharms = (s: SaveState) => (s.wornCharms ?? []).slice(-charmSlots(s));
export const wornAmulets = (s: SaveState) => (s.wornAmulets ?? []).slice(-amuletSlots(s));
export const wears = (s: SaveState, id: string) => wornCharms(s).includes(id);
export const hasAmulet = (s: Pick<SaveState, 'wornAmulets'>, id: string) => (s.wornAmulets ?? []).includes(id);
/** put an accessory on, or take it off if worn. With every slot full, the oldest one comes off. */
function toggleIn(list: string[], id: string, slots: number): string[] {
  if (list.includes(id)) return list.filter(x => x !== id);
  const next = [...list, id];
  return next.slice(Math.max(0, next.length - slots));
}
export function toggleCharm(s: SaveState, id: string) { s.wornCharms = toggleIn(wornCharms(s), id, charmSlots(s)); }
export function toggleAmulet(s: SaveState, id: string) { s.wornAmulets = toggleIn(wornAmulets(s), id, amuletSlots(s)); s.hp = Math.min(s.hp, maxHp(s)); }
/** put it on if there is a free slot (used when one is found) */
export function wearIfFree(s: SaveState, kind: 'charm' | 'amulet', id: string): boolean {
  const list = kind === 'charm' ? wornCharms(s) : wornAmulets(s), slots = kind === 'charm' ? charmSlots(s) : amuletSlots(s);
  if (list.includes(id) || list.length >= slots) return list.includes(id);
  if (kind === 'charm') s.wornCharms = [...list, id]; else toggleAmulet(s, id);
  return true;
}

// ---------- formulas ----------
/** two wrong answers kill a fresh character; Vigor buys breathing room */
export const maxHp = (s: Pick<SaveState, 'vigor'> & { wornAmulets?: string[] }) => Math.round((40 + 10 * s.vigor) * ((s.wornAmulets ?? []).includes('thread') ? 0.5 : 1));
export const levelCost = (level: number) => Math.round(80 * Math.pow(level, 1.35));

export function mastery(s: SaveState, regionId: string): number {
  const r = regions.find(r => r.id === regionId);
  if (!r) return 0;
  return r.quests.filter(q => s.quests[q.id]?.cleared).length;
}

export function bossDamage(s: SaveState, regionId: string): number {
  const m = mastery(s, regionId);
  return Math.round(8 * (1 + 0.1 * m + 0.08 * (s.strength - 1) + 0.05 * s.weapon + (s.gear?.['decorator-cloak'] ? 0.1 : 0)));
}

export function bossHit(s: SaveState, regionId: string, baseHit: number): number {
  return Math.round(baseHit * (1 - 0.05 * mastery(s, regionId)));
}

export const QUEST_ENEMY_HITS = 6;
export const QUEST_QUESTIONS = 8;
export const QUEST_HIT = 30;
export const PHANTOM_HIT = 20;

export const PHANTOM_DAYS = [1, 3, 7];
const DAY = 24 * 60 * 60 * 1000;

export function recordWrong(s: SaveState, qid: string) {
  const p = s.phantoms[qid];
  s.phantoms[qid] = { box: 0, due: Date.now() + DAY, misses: (p?.misses ?? 0) + 1 };
}

/** Correct answer in a phantom fight moves it up a box; after the last box it is laid to rest. */
export function phantomCorrect(s: SaveState, qid: string) {
  const p = s.phantoms[qid];
  // only a due phantom moves up: answering one early (e.g. in the daily omen) doesn't skip its wait
  if (!p || p.due > Date.now()) return;
  const box = p.box + 1;
  if (box >= PHANTOM_DAYS.length) { delete s.phantoms[qid]; s.stats.rested = (s.stats.rested ?? 0) + 1; }
  else s.phantoms[qid] = { ...p, box, due: Date.now() + PHANTOM_DAYS[box] * DAY };
}

// ---------- recently asked ----------
/** a question asked by one enemy is not asked by another for this long (unless the pool runs dry) */
export const RECENT_MS = 36 * 60 * 60 * 1000;

export function markAsked(s: SaveState, qid: string, now = Date.now()) {
  const r = (s.recent ??= {});
  r[qid] = now;
  // keep the save small: forget entries whose wait is over
  const ids = Object.keys(r);
  if (ids.length > 400) for (const id of ids) if (now - r[id] >= RECENT_MS) delete r[id];
}

export const askedRecently = (s: SaveState, qid: string, now = Date.now()) => {
  const t = s.recent?.[qid];
  return t !== undefined && now - t < RECENT_MS;
};

/** Same questions, fresh ones first (their order kept), then recently asked ones, longest ago first. */
export function freshFirst<T extends { id: string }>(s: SaveState, pool: T[], now = Date.now()): T[] {
  const fresh: T[] = [], stale: T[] = [];
  for (const q of pool) (askedRecently(s, q.id, now) ? stale : fresh).push(q);
  stale.sort((a, b) => s.recent![a.id] - s.recent![b.id]);
  return [...fresh, ...stale];
}

/** Drop recently asked questions, unless that would leave fewer than `min`: then refill with the longest-ago ones. */
export function preferFresh<T extends { id: string }>(s: SaveState, pool: T[], min: number, now = Date.now()): T[] {
  const ordered = freshFirst(s, pool, now);
  const fresh = ordered.filter(q => !askedRecently(s, q.id, now));
  return fresh.length >= min ? fresh : ordered.slice(0, Math.max(min, fresh.length));
}

// ---------- the daily ember ----------
export const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + 'T12:00:00') - Date.parse(a + 'T12:00:00')) / DAY);
export const EMBER_MAX = 7;
/** ember level as of today: each fully missed day dims it by one (never below zero), it never resets */
export function emberNow(s: SaveState): { level: number; doneToday: boolean; dimmed: number } {
  const today = dayKey();
  const e = s.ember ?? { level: 0, lastDay: null };
  if (!e.lastDay) return { level: 0, doneToday: false, dimmed: 0 };
  if (e.lastDay === today) return { level: e.level, doneToday: true, dimmed: 0 };
  const missed = Math.max(0, daysBetween(e.lastDay, today) - 1);
  return { level: Math.max(0, e.level - missed), doneToday: false, dimmed: Math.min(missed, e.level) };
}
export function tendEmber(s: SaveState): number {
  const now = emberNow(s);
  if (now.doneToday) return now.level;
  s.ember = { level: Math.min(EMBER_MAX, now.level + 1), lastDay: dayKey() };
  return s.ember.level;
}

export function duePhantoms(s: SaveState): string[] {
  const now = Date.now();
  return Object.entries(s.phantoms).filter(([, p]) => p.due <= now).map(([id]) => id);
}

// ---------- persistence ----------
// localStorage always; plus the platform's cloud save when there is one (the API when signed in,
// or the artifact db on claude.ai), so progress follows you across devices.
import { platform } from '../platform';
const KEY = 'pythonborne.save.v1';
let cloudOn = false;
let saveTimer: number | undefined;

function readLocal(): SaveState | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function migrate(s: any): SaveState {
  const base = freshState(s?.path === 'angular' || s?.path === 'llm' || s?.path === 'forest' || s?.path === 'sd' ? s.path : 'python');
  const m: SaveState = { ...base, ...s, items: { ...base.items, ...(s?.items ?? {}) }, stats: { ...base.stats, ...(s?.stats ?? {}) }, skip: { ...base.skip, ...(s?.skip ?? {}) }, ember: { ...base.ember, ...(s?.ember ?? {}) }, amulets: { ...(s?.amulets ?? {}) } };
  // single-slot saves move into the worn lists
  if (!Array.isArray(s?.wornCharms)) m.wornCharms = [s?.charm, s?.charm2].filter((x: unknown): x is string => typeof x === 'string');
  if (!Array.isArray(s?.wornAmulets)) m.wornAmulets = typeof s?.amulet === 'string' ? [s.amulet] : [];
  m.slotPicks = { ...(s?.slotPicks ?? {}) };
  m.maps = { ...(s?.maps ?? {}) };
  m.towerDrops = { ...(s?.towerDrops ?? {}) };
  m.secrets = { ...(s?.secrets ?? {}) };
  m.keyItems = { ...(s?.keyItems ?? {}) };
  m.decor = { ...(s?.decor ?? {}) };
  m.burrow = { placed: { ...(s?.burrow?.placed ?? {}) } };
  m.helpStars = { ...(s?.helpStars ?? {}) };
  m.seenSteles = { ...(s?.seenSteles ?? {}) };
  m.duels = { wins: 0, losses: 0, beaten: {}, ...(s?.duels ?? {}) };
  m.startedAt = typeof s?.startedAt === 'number' ? s.startedAt : Date.now();
  m.leaderboard = { on: false, handle: '', ...(s?.leaderboard ?? {}) };
  m.hp = Math.min(m.hp, maxHp(m)); // HP got harsher: old saves keep at most the new maximum
  // a save written mid-fight (tab closed) can hold 0 or less: wake with 1 HP instead of dead
  if (!Number.isFinite(m.hp)) m.hp = maxHp(m); else if (m.hp < 1) m.hp = 1;
  return m;
}

export async function loadState(): Promise<{ state: SaveState; cloud: boolean }> {
  const local = readLocal();
  const p = platform();
  cloudOn = p.kind !== 'local';
  let remote: SaveState | null = null;
  if (cloudOn) {
    try {
      const d = await p.loadSave();
      if (d) remote = JSON.parse(d.json);
    } catch { /* offline */ }
  }
  const pick = [local, remote].filter(Boolean).sort((a, b) => (b!.updatedAt ?? 0) - (a!.updatedAt ?? 0))[0];
  return { state: pick ? migrate(pick) : freshState(), cloud: cloudOn };
}

/** observer mode switches saving off */
export const saving = { off: false };
export function saveState(s: SaveState, immediate = false) {
  if (saving.off) return;
  s.updatedAt = Date.now();
  const json = JSON.stringify(s);
  try { localStorage.setItem(KEY, json); } catch { /* storage unavailable */ }
  if (!cloudOn) return;
  window.clearTimeout(saveTimer);
  const updatedAt = s.updatedAt;
  const push = () => { void platform().writeSave(json, updatedAt); };
  if (immediate) push(); else saveTimer = window.setTimeout(push, 1500);
}

/** save now and wait for the cloud copy (up to `maxMs`), e.g. before leaving the page for the Study Quest tracker */
export async function flushSave(s: SaveState, maxMs = 8000): Promise<void> {
  if (saving.off) return;
  s.updatedAt = Date.now();
  const json = JSON.stringify(s);
  try { localStorage.setItem(KEY, json); } catch { /* storage unavailable */ }
  if (!cloudOn) return;
  window.clearTimeout(saveTimer);
  await Promise.race([platform().writeSave(json, s.updatedAt), new Promise(r => window.setTimeout(r, maxMs))]);
}

export function exportSave(s: SaveState): string {
  return btoa(unescape(encodeURIComponent(JSON.stringify(s))));
}

export function importSave(code: string): SaveState | null {
  try {
    const s = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
    if (s?.version !== 1) return null;
    return migrate(s);
  } catch { return null; }
}

/**
 * Walk another path: this path's progress goes to sleep inside the save, and the other path's
 * wakes up (or starts fresh). Only your appearance and leaderboard name travel with you.
 */
export function switchPath(s: SaveState, to: PathId): SaveState {
  const from = (s.path ?? 'python') as PathId;
  if (from === to) return s;
  const dormant: Partial<Record<string, SaveState>> = { ...(s.paths ?? {}) };
  const { paths: _drop, ...current } = s;
  void _drop;
  dormant[from] = { ...(current as SaveState), path: from };
  const woke = dormant[to] ? migrate(dormant[to]) : { ...freshState(to), seenIntro: true };
  delete dormant[to];
  return { ...woke, path: to, paths: dormant, look: s.look, leaderboard: s.leaderboard, updatedAt: Date.now() };
}
