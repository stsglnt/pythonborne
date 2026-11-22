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

/**
 * An "old" walk for when no other player has walked this land yet: a shortest path over open tiles
 * from near `from` to a random open tile some distance away, sampled at walking pace.
 */
export function synthWalk(blocked: (tx: number, ty: number) => boolean, w: number, h: number, from: { x: number; y: number },
  rand: () => number, ts = 16, speed = 85): Pt[] | null {
  const idx = (x: number, y: number) => y * w + x;
  const prev = new Int32Array(w * h).fill(-1);
  const dist = new Int32Array(w * h).fill(-1);
  if (blocked(from.x, from.y)) return null;
  const q = [idx(from.x, from.y)];
  dist[q[0]] = 0;
  const far: number[] = [];
  for (let qi = 0; qi < q.length; qi++) {
    const c = q[qi], cx = c % w, cy = (c - cx) / w;
    if (dist[c] >= 14 && dist[c] <= 30) far.push(c);
    if (dist[c] > 30) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || blocked(nx, ny)) continue;
      const ni = idx(nx, ny);
      if (dist[ni] >= 0) continue;
      dist[ni] = dist[c] + 1; prev[ni] = c; q.push(ni);
    }
  }
  if (!far.length) return null;
  let c = far[Math.floor(rand() * far.length)];
  const tiles: Pt[] = [];
  while (c >= 0) { const x = c % w; tiles.push([x * ts + 8, ((c - x) / w) * ts + 8]); c = prev[c]; }
  tiles.reverse();
  // walk it at a steady pace, one sample every WALK_EVERY ms
  const stepPx = speed * WALK_EVERY / 1000;
  const out: Pt[] = [[tiles[0][0], tiles[0][1]]];
  let seg = 0, along = 0;
  while (seg < tiles.length - 1) {
    const a = tiles[seg], b = tiles[seg + 1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    along += stepPx;
    while (along > len && seg < tiles.length - 1) { along -= len; seg++; if (seg >= tiles.length - 1) break; }
    if (seg >= tiles.length - 1) break;
    const p = tiles[seg], n = tiles[seg + 1], l = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1;
    out.push([Math.round(p[0] + (n[0] - p[0]) * along / l), Math.round(p[1] + (n[1] - p[1]) * along / l)]);
  }
  out.push(tiles[tiles.length - 1]);
  return out.length >= 10 ? out : null;
}
