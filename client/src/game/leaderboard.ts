// The optional leaderboard. Anyone signed in can look at it; you only appear on it if you turn it on.
// Each player writes one document, leaderboard/<their id>, holding what they've cleared and when they
// began. The database rules let everyone read the collection and each person write only their own entry.
import { regions } from '../content';
import { type SaveState, MAIN_BOSSES } from './state';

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

type Ctx = { db: any; id: string };
let ctxPromise: Promise<Ctx | null> | null = null;
function ctx(): Promise<Ctx | null> {
  if (ctxPromise) return ctxPromise;
  ctxPromise = (async () => {
    const w = window as any;
    if (!w.claude?.use) return null;
    try {
      const timeout = new Promise<null>(r => setTimeout(() => r(null), 8000));
      const db = await Promise.race([w.claude.use('db'), timeout]);
      const user = await Promise.race([w.claude.use('user'), timeout]);
      if (!db || !user) return null;
      const id = await user.id();
      return id ? { db, id } : null;
    } catch { return null; }
  })();
  return ctxPromise;
}

export const cleanHandle = (h: string) => h.replace(/[^\p{L}\p{N} ._\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24);

export function entryFor(s: SaveState, fallbackHandle: string): Entry {
  const felled = MAIN_BOSSES.filter(id => s.bosses?.[id]?.defeated);
  const furthest = Math.max(-1, ...felled.map(id => regions.findIndex(r => r.bosses.some(b => b.id === id))));
  return {
    handle: cleanHandle(s.leaderboard?.handle || '') || fallbackHandle,
    startedAt: s.startedAt ?? Date.now(),
    lands: felled.length,
    furthest,
    wyrm: !!s.bosses?.['pc-wyrm']?.defeated,
    elderhorn: !!s.bosses?.['lg-boss']?.defeated,
    golds: Object.values(s.minis ?? {}).filter(m => m.medal >= 3).length,
    level: s.level,
    lastAt: Math.max(0, ...felled.map(id => s.bosses[id]?.at ?? 0)),
    updatedAt: Date.now(),
    duelWins: s.duels?.wins ?? 0,
    duelPace: (s.duels?.answered ?? 0) >= 5 ? Math.round(((s.duels?.secs ?? 0) / (s.duels?.answered ?? 1)) * 10) / 10 : 0,
    duelAcc: (s.duels?.answered ?? 0) >= 5 ? Math.round(((s.duels?.correct ?? 0) / (s.duels?.answered ?? 1)) * 100) / 100 : 0,
  };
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
  try {
    await c.db.doc('leaderboard/' + c.id).set(e as unknown as Record<string, unknown>);
    lastPublished = key;
    return 'ok';
  } catch (err: any) {
    return err?.code === 'invalid_argument' ? 'denied' : 'unavailable';
  }
}

/** Take this player's entry off the board. */
export async function removeEntry(): Promise<boolean> {
  const c = await ctx();
  if (!c) return false;
  try { await c.db.doc('leaderboard/' + c.id).delete(); lastPublished = ''; return true; } catch { return false; }
}

/**
 * Ranking: more lands cleared first; then more feats (the hidden wyrm, Elderhorn, gold shrine medals);
 * then pace, the time from starting to felling your latest great enemy (faster ranks higher);
 * players who haven't felled one yet are ordered by who started earlier.
 */
export function rank(rows: Row[]): Row[] {
  const feats = (r: Row) => (r.wyrm ? 1 : 0) + (r.elderhorn ? 1 : 0) + r.golds / 18;
  const pace = (r: Row) => (r.lands ? Math.max(0, r.lastAt - r.startedAt) : Infinity);
  return [...rows].sort((a, b) => b.lands - a.lands || feats(b) - feats(a) || pace(a) - pace(b) || a.startedAt - b.startedAt);
}

/** Read the whole board once. null = this view can't reach it (not published, signed out, offline). */
export async function fetchBoard(): Promise<{ rows: Row[]; myId: string } | null> {
  const c = await ctx();
  if (!c) return null;
  try {
    const snap = await Promise.race([
      c.db.collection('leaderboard').limit(500).get(),
      new Promise<null>(r => setTimeout(() => r(null), 10000)),
    ]) as any;
    if (!snap) return null;
    const rows: Row[] = [];
    for (const d of snap.docs ?? []) {
      const v = d.data?.() as Partial<Entry> | undefined;
      if (!v || typeof v.lands !== 'number') continue; // shared data is untrusted: keep only well-formed rows
      rows.push({
        id: d.id, me: d.id === c.id,
        handle: cleanHandle(String(v.handle ?? '')) || defaultHandle(d.id),
        startedAt: Number(v.startedAt) || 0, lands: Math.max(0, Math.min(MAIN_BOSSES.length, Number(v.lands) || 0)),
        furthest: Number(v.furthest ?? -1), wyrm: !!v.wyrm, elderhorn: !!v.elderhorn,
        golds: Math.max(0, Math.min(18, Number(v.golds) || 0)), level: Number(v.level) || 1,
        lastAt: Number(v.lastAt) || 0, updatedAt: Number(v.updatedAt) || 0,
        duelWins: Math.max(0, Number(v.duelWins) || 0), duelPace: Math.max(0, Math.min(60, Number(v.duelPace) || 0)), duelAcc: Math.max(0, Math.min(1, Number(v.duelAcc) || 0)),
      });
    }
    return { rows: rank(rows), myId: c.id };
  } catch { return null; }
}

export async function myId(): Promise<string | null> { return (await ctx())?.id ?? null; }
