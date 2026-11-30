// The optional leaderboard. Anyone signed in can look at it; you only appear on it if you turn it on.
// Each player writes one document, leaderboard/<their id>, holding what they've cleared and when they
// began. The database rules let everyone read the collection and each person write only their own entry.
import { PATHS, activePath, type PathId } from '../content';
import { type SaveState } from './state';
import { platform } from '../platform';

export interface Entry {
  handle: string;
  startedAt: number;
  /** great enemies felled, and the furthest land among them (index into regions) */
  lands: number;
  furthest: number;
  /** extra feats */
  wyrm: boolean;
  elderhorn: boolean;
  golds: number;
  level: number;
  /** when the latest great enemy fell (for pace) */
  lastAt: number;
  updatedAt: number;
  /** duel record, so others can race this player's ghost (pace = seconds per answer) */
  duelWins: number;
  duelPace: number;
  duelAcc: number;
}
export interface Row extends Entry { id: string; me: boolean }
/** what is published: the active path's entry at the top level (older readers), plus one entry per path */
export type Published = Entry & { paths: Partial<Record<PathId, Omit<Entry, 'handle'>>> };

const mainBosses = (p: PathId) => PATHS[p].flatMap(r => r.bosses.filter(b => !b.field && !b.hidden).map(b => b.id));
const goldsMax = (p: PathId) => (p === 'angular' ? 16 : p === 'llm' ? 6 : p === 'forest' ? 8 : 18);
/** the save of one path: the one being played, or the one asleep in s.paths */
const saveOf = (s: SaveState, p: PathId): SaveState | undefined => ((s.path ?? 'python') === p ? s : (s.paths?.[p] as SaveState | undefined));

const ctx = async () => { const p = platform(); return p.kind !== 'local' && p.userId ? { id: p.userId } : null; };

export const cleanHandle = (h: string) => h.replace(/[^\p{L}\p{N} ._\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24);

function pathEntry(s: SaveState, p: PathId): Omit<Entry, 'handle'> {
  const felled = mainBosses(p).filter(id => s.bosses?.[id]?.defeated);
  const furthest = Math.max(-1, ...felled.map(id => PATHS[p].findIndex(r => r.bosses.some(b => b.id === id))));
  return {
    startedAt: s.startedAt ?? Date.now(),
    lands: felled.length,
    furthest,
    wyrm: !!s.bosses?.[p === 'angular' ? 'js-leech' : p === 'llm' ? 'nr-jagged' : p === 'forest' ? 'sx-fw-door' : 'pc-wyrm']?.defeated,
    // the Neon Path has no hidden city: its feat is the spirit at the top of the Ziggurat
    elderhorn: !!s.bosses?.[p === 'angular' ? 'ow-boss' : p === 'llm' ? 'sx-ai-dream' : p === 'forest' ? 'sx-fw-lighthouse' : 'lg-boss']?.defeated,
    golds: Object.values(s.minis ?? {}).filter(m => m.medal >= 3).length,
    level: s.level,
    lastAt: Math.max(0, ...felled.map(id => s.bosses[id]?.at ?? 0)),
    updatedAt: Date.now(),
    duelWins: s.duels?.wins ?? 0,
    duelPace: (s.duels?.answered ?? 0) >= 5 ? Math.round(((s.duels?.secs ?? 0) / (s.duels?.answered ?? 1)) * 10) / 10 : 0,
    duelAcc: (s.duels?.answered ?? 0) >= 5 ? Math.round(((s.duels?.correct ?? 0) / (s.duels?.answered ?? 1)) * 100) / 100 : 0,
  };
}

export function entryFor(s: SaveState, fallbackHandle: string): Published {
  const paths: Published['paths'] = {};
  for (const p of Object.keys(PATHS) as PathId[]) { const sv = saveOf(s, p); if (sv) paths[p] = pathEntry(sv, p); }
  const active = (s.path ?? 'python') as PathId;
  return { handle: cleanHandle(s.leaderboard?.handle || '') || fallbackHandle, ...pathEntry(s, active), paths };
}

export const defaultHandle = (id: string) => `Wanderer-${id.replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase() || '0000'}`;

let lastPublished = '';
/** Write (or refresh) this player's entry, if they opted in. Silently does nothing otherwise. */
export async function publishEntry(s: SaveState): Promise<'ok' | 'off' | 'unavailable' | 'denied'> {
  if (!s.leaderboard?.on) return 'off';
  const c = await ctx();
  if (!c) return 'unavailable';
  const e = entryFor(s, defaultHandle(c.id));
  const key = JSON.stringify({ ...e, updatedAt: 0 });
  if (key === lastPublished) return 'ok';
  const res = await platform().publish(e as unknown as Record<string, unknown>);
  if (res === 'ok') lastPublished = key;
  return res;
}

/** Take this player's entry off the board. */
export async function removeEntry(): Promise<boolean> {
  const c = await ctx();
  if (!c) return false;
  const ok = await platform().unpublish();
  if (ok) lastPublished = '';
  return ok;
}

/**
 * Ranking: more lands cleared first; then more feats (the hidden wyrm, crossing the hidden city, gold shrine medals);
 * then pace, the time from starting to felling your latest great enemy (faster ranks higher);
 * players who haven't felled one yet are ordered by who started earlier.
 */
export function rank(rows: Row[], path: PathId = activePath()): Row[] {
  const feats = (r: Row) => (r.wyrm ? 1 : 0) + (r.elderhorn ? 1 : 0) + r.golds / goldsMax(path);
  const pace = (r: Row) => (r.lands ? Math.max(0, r.lastAt - r.startedAt) : Infinity);
  return [...rows].sort((a, b) => b.lands - a.lands || feats(b) - feats(a) || pace(a) - pace(b) || a.startedAt - b.startedAt);
}

/** Read the whole board once. null = this view can't reach it (not published, signed out, offline). */
export async function fetchBoard(path: PathId = activePath()): Promise<{ rows: Row[]; myId: string } | null> {
  const c = await ctx();
  if (!c) return null;
  try {
    const docs = await platform().boardRows();
    if (!docs) return null;
    const rows: Row[] = [];
    for (const d of docs) {
      const top = d.data as (Partial<Entry> & { paths?: Record<string, Partial<Entry>> }) | undefined;
      if (!top) continue;
      // each path has its own board; entries from before paths existed count as the Python path
      const v: Partial<Entry> | undefined = top.paths ? (top.paths[path] ? { ...top.paths[path], handle: top.handle } : undefined) : path === 'python' ? top : undefined;
      if (!v || typeof v.lands !== 'number') continue; // shared data is untrusted: keep only well-formed rows
      rows.push({
        id: d.id, me: d.id === c.id,
        handle: cleanHandle(String(v.handle ?? '')) || defaultHandle(d.id),
        startedAt: Number(v.startedAt) || 0, lands: Math.max(0, Math.min(mainBosses(path).length, Number(v.lands) || 0)),
        furthest: Number(v.furthest ?? -1), wyrm: !!v.wyrm, elderhorn: !!v.elderhorn,
        golds: Math.max(0, Math.min(goldsMax(path), Number(v.golds) || 0)), level: Number(v.level) || 1,
        lastAt: Number(v.lastAt) || 0, updatedAt: Number(v.updatedAt) || 0,
        duelWins: Math.max(0, Number(v.duelWins) || 0), duelPace: Math.max(0, Math.min(60, Number(v.duelPace) || 0)), duelAcc: Math.max(0, Math.min(1, Number(v.duelAcc) || 0)),
      });
    }
    return { rows: rank(rows, path), myId: c.id };
  } catch { return null; }
}

export async function myId(): Promise<string | null> { return (await ctx())?.id ?? null; }
