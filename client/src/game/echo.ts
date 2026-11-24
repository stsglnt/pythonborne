// Echoes: other players' footsteps, replayed as faint ghosts. Pure helpers (no Phaser), tested in echo.test.ts.
// A recording is a list of [x, y] pixel positions taken every `every` ms.

export const WALK_EVERY = 200;      // map walks: 5 samples a second
export const RUN_EVERY = 125;       // platformer runs: 8 a second
export const WALK_MAX = 200;        // 40 s per map recording
export const WALK_MIN = 40;         // at least 8 s of walking...
export const WALK_MIN_DIST = 160;   // ...covering at least 10 tiles
export const RUN_MAX = 8000;        // ~16 min of platformer run
export const RUN_MIN = 160;         // at least 20 s
/** a jump bigger than this between two samples is a teleport (respawn, warp): snap, don't glide */
export const JUMP_PX = 48;

export type Pt = number[];

/** total distance walked */
export function pathLength(points: Pt[]): number {
  let d = 0;
  for (let i = 1; i < points.length; i++) {
    const s = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    if (s <= JUMP_PX) d += s;
  }
  return d;
}

/** how many samples at the end are standing still (moved less than 2 px from the last one) */
export function idleTail(points: Pt[]): number {
  if (points.length < 2) return 0;
  const [lx, ly] = points[points.length - 1];
  let n = 0;
  for (let i = points.length - 2; i >= 0; i--) {
    if (Math.hypot(points[i][0] - lx, points[i][1] - ly) >= 2) break;
    n++;
  }
  return n;
}

/** trim standing still at both ends; null if what is left is too short to be worth replaying */
export function finishWalk(points: Pt[]): Pt[] | null {
  let a = 0, b = points.length - 1;
  while (a < b && Math.hypot(points[a + 1][0] - points[a][0], points[a + 1][1] - points[a][1]) < 2) a++;
  while (b > a && Math.hypot(points[b][0] - points[b - 1][0], points[b][1] - points[b - 1][1]) < 2) b--;
  const out = points.slice(a, b + 1).map(p => [Math.round(p[0]), Math.round(p[1])]);
  if (out.length < WALK_MIN || pathLength(out) < WALK_MIN_DIST) return null;
  return out;
}

/** where the ghost is `ms` into a recording: smooth between samples, snapping across teleports */
export function sampleAt(points: Pt[], every: number, ms: number): { x: number; y: number; dx: number; dy: number; done: boolean } {
  const n = points.length;
  if (!n) return { x: 0, y: 0, dx: 0, dy: 0, done: true };
  const f = Math.max(0, ms / every);
  const i = Math.floor(f);
  if (i >= n - 1) { const p = points[n - 1]; return { x: p[0], y: p[1], dx: 0, dy: 0, done: true }; }
  const a = points[i], b = points[i + 1];
  const dx = b[0] - a[0], dy = b[1] - a[1];
  if (Math.hypot(dx, dy) > JUMP_PX) return { x: a[0], y: a[1], dx: 0, dy: 0, done: false };
  const k = f - i;
  return { x: a[0] + dx * k, y: a[1] + dy * k, dx, dy, done: false };
}

/** the first sample within [min, max] px of (px, py), so a ghost shows up near you rather than far off; -1 if none */
export function nearIndex(points: Pt[], px: number, py: number, min: number, max: number): number {
  for (let i = 0; i < points.length - 10; i++) {
    const d = Math.hypot(points[i][0] - px, points[i][1] - py);
    if (d >= min && d <= max) return i;
  }
  return -1;
}

/** cut a recording into the stretches where `keep` holds (used to drop the steps near hidden places) */
export function splitWhere(points: Pt[], keep: (p: Pt) => boolean): Pt[][] {
  const out: Pt[][] = [];
  let cur: Pt[] = [];
  for (const p of points) {
    if (keep(p)) cur.push(p);
    else if (cur.length) { out.push(cur); cur = []; }
  }
  if (cur.length) out.push(cur);
  return out;
}

/** what an echo record must at least have to be picked (the full record lives in platform.ts) */
export interface EchoLike { id?: number; points: Pt[] }

/** drop recordings you uploaded yourself this session (the server already hides yours; this is belt and braces) */
export function othersOnly<T extends EchoLike>(list: T[], mine: ReadonlySet<number>): T[] {
  return list.filter(r => r.id == null || !mine.has(r.id));
}

/**
 * Pick a real recording that passes near (px, py), starting a little way off so it walks into view.
 * Returns null when none does: with an empty pool nothing is ever invented.
 */
export function pickEcho<T extends EchoLike>(pool: T[], used: ReadonlySet<T>, px: number, py: number,
  hidden: (x: number, y: number) => boolean, shuffle: (a: T[]) => T[] = a => a): { rec: T; from: number } | null {
  for (const r of shuffle(pool.filter(r => !used.has(r)))) {
    const i = nearIndex(r.points, px, py, 70, 190);
    if (i >= 0 && !hidden(r.points[i][0], r.points[i][1])) return { rec: r, from: i };
  }
  return null;
}

/** ids remembered with the time they were stored; old ones are forgotten after `days` */
export type IdMemory = Record<string, number>;
export function remember(mem: IdMemory, id: number, now: number, cap = 600): IdMemory {
  const out: IdMemory = { ...mem, [id]: now };
  const keys = Object.keys(out);
  if (keys.length > cap) keys.sort((a, b) => out[a] - out[b]).slice(0, keys.length - cap).forEach(k => delete out[k]);
  return out;
}
export function freshIds(mem: IdMemory, now: number, days: number): Set<number> {
  const out = new Set<number>();
  for (const [k, t] of Object.entries(mem)) if (now - t < days * 86_400_000) out.add(+k);
  return out;
}
/** drop recordings already replayed to you */
export function unseen<T extends EchoLike>(list: T[], seen: ReadonlySet<number>): T[] {
  return list.filter(r => r.id == null || !seen.has(r.id));
}
