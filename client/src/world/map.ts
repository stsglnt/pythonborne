import { T, BLOCKED } from '../art/sprites';
import { rng } from '../art/pixel';
import { regionById, hasHiddenWay } from '../content';
import type { Region } from '../content/types';
import { SLOTS, FORGE_SLOT } from '../content/layout';
import { CAMPFIRE, campfireOf } from '../game/state';

export const MAP_W = 64;
export const MAP_H = 48;
export const GATE = { x: 32, y: 9 };
/** Proving Grounds (survival arenas) sits in the open field east of the campfire. */
export const PROVING = { x: 50, y: 39 };
/** Region gates: east leads to the next region, west to the previous one. */
export const GATES = [
  { x: 61, y: 27, dir: 1 },
  { x: 2, y: 30, dir: -1 },
];
const SEALED = GATES;

export type Loot =
  | { kind: 'none' }
  | { kind: 'embers'; n: number }
  | { kind: 'flask'; level: 1 | 2 | 3 }
  | { kind: 'chest'; id: string };
export type ChestContent = 'python' | 'tech' | 'fun' | 'break' | 'mimic';
export interface ChestDef { id: string; x: number; y: number; content: ChestContent; hidden: boolean }
export interface WorldMap {
  grid: number[][];
  /** "x,y" -> what's inside a breakable tile. Bushes aren't listed (random drops, respawn on rest). */
  loot: Record<string, Loot>;
  /** "x,y" of normal-looking trees that can be cut down */
  secret: Set<string>;
  chests: ChestDef[];
  /** a hidden grove behind one breakable (normal-looking) tree */
  grove?: { x: number; y: number; w: number; h: number; door: { x: number; y: number } };
  /** quiet roadside spots for the two shrines and the wanderer (NPC) */
  extras: { x: number; y: number }[];
  /** map steles: reading one lifts the fog from its section of the map (one per section) */
  pillars: { x: number; y: number; sec: number }[];
  /** one ordinary-looking tree with a way down behind it (the Cradle: a lift to the Eternal City); none in a land without a hidden place */
  lift?: { x: number; y: number };
  /** trees that look just like the hidden way (same glimmer) but only talk back when you cut them */
  decoys: { x: number; y: number }[];
}

export const key = (x: number, y: number) => x + ',' + y;

export function buildMap(region: Region): WorldMap {
  const grid = region.id === 'python-core' ? buildCoreGrid() : buildRegionGrid(region);
  placePoison(grid, region);
  const secrets = placeSecrets(grid, region);
  const grove = placeGrove(grid, region, secrets);
  const extras = placeExtras(grid, region, secrets.chests, grove);
  // a land with no hidden place has no shimmering trees either
  const hides = hasHiddenWay(region.id);
  const lift = hides ? placeLift(grid, region, secrets, grove, extras) : undefined;
  const decoys = hides ? placeDecoys(grid, region, secrets, grove, extras, lift) : [];
  const pillars = placePillars(grid, region, secrets.chests, grove, [...extras, ...(lift ? [lift] : [])]);
  const map = { grid, ...secrets, grove, extras, lift, pillars, decoys };
  ensureReachable(map, region);
  return map;
}

/** Tiles the player can clear with a swing (bushes, withered trees, cracked rocks, secret trees). */
const BREAKABLE = [T.BUSH, T.TREE_DEAD, T.ROCK_CRACKED] as number[];
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Everything reachable from the campfire on foot. With `secret`, breakable tiles count as passable too. */
export function reachable(g: number[][], regionId: string, secret?: Set<string>) {
  const c = campfireOf(regionId);
  const pass = (x: number, y: number) => !isBlocked(g, x, y) || (!!secret && (BREAKABLE.includes(g[y][x]) || secret.has(key(x, y))));
  const seen = new Set<string>(); const q: [number, number][] = [];
  for (const [x, y] of [[c.x, c.y - 1], [c.x, c.y + 1], [c.x - 1, c.y], [c.x + 1, c.y]]) if (pass(x, y)) { seen.add(key(x, y)); q.push([x, y]); }
  while (q.length) {
    const [x, y] = q.pop()!;
    for (const [dx, dy] of N4) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (seen.has(k) || !pass(nx, ny)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  return seen;
}

/** Every thing the player is meant to reach (camps, steles, chests, glowing or breakable trees...). */
export function mapTargets(m: WorldMap, reg: Region): { x: number; y: number; solid: boolean }[] {
  const inGrove = (x: number, y: number) => !!m.grove && x >= m.grove.x && x < m.grove.x + m.grove.w && y >= m.grove.y && y < m.grove.y + m.grove.h;
  const out: { x: number; y: number; solid: boolean }[] = [];
  const add = (p: { x: number; y: number }) => { if (!inGrove(p.x, p.y) || (m.grove && p.x === m.grove.door.x && p.y === m.grove.door.y)) out.push({ x: p.x, y: p.y, solid: isBlocked(m.grid, p.x, p.y) }); };
  [...reg.quests, ...reg.forges, ...reg.bosses.filter(b => !b.hidden), PROVING, GATE, ...GATES, ...m.extras, ...m.pillars, ...m.chests, ...m.decoys].forEach(add);
  if (m.lift) add(m.lift);
  if (m.grove) add(m.grove.door);
  for (const k of [...Object.keys(m.loot), ...m.secret]) { const [x, y] = k.split(',').map(Number); add({ x, y }); }
  return out;
}

/**
 * Lakes, rocks and forest must never cut the player off from something they are meant to reach.
 * Anything left unreachable gets a narrow grass path carved to it along the cheapest route
 * (through scenery only: never through walls, the boss arena, the grove ring or other breakables).
 */
function ensureReachable(m: WorldMap, reg: Region) {
  const g = m.grid;
  const inArena = (x: number, y: number) => y <= GATE.y && x >= 21 && x <= 43;
  const inGroveBox = (x: number, y: number) => !!m.grove && x >= m.grove.x && x < m.grove.x + m.grove.w && y >= m.grove.y && y < m.grove.y + m.grove.h;
  const special = new Set<string>([...Object.keys(m.loot), ...m.secret, ...m.decoys.map(d => key(d.x, d.y)), ...(m.lift ? [key(m.lift.x, m.lift.y)] : [])]);
  for (let pass = 0; pass < 40; pass++) {
    const reach = reachable(g, reg.id, m.secret);
    const touch = (t: { x: number; y: number; solid: boolean }) => t.solid
      ? N4.some(([dx, dy]) => reach.has(key(t.x + dx, t.y + dy)))
      : reach.has(key(t.x, t.y));
    const lost = mapTargets(m, reg).filter(t => !touch(t));
    if (!lost.length) return;
    const t = lost[0];
    // cheapest route from the reachable area to the target (0-1 style Dijkstra on a small grid)
    const goal = (x: number, y: number) => t.solid ? N4.some(([dx, dy]) => x + dx === t.x && y + dy === t.y) && !(x === t.x && y === t.y) : x === t.x && y === t.y;
    const dist = new Map<string, number>(); const prev = new Map<string, string>();
    const open: [number, number, number][] = [];
    for (const k of reach) { const [x, y] = k.split(',').map(Number); dist.set(k, 0); open.push([0, x, y]); }
    let end: string | undefined;
    while (open.length) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
      const [d, x, y] = open[bi]; open[bi] = open[open.length - 1]; open.pop();
      const k = key(x, y);
      if (d > (dist.get(k) ?? Infinity)) continue;
      if (goal(x, y)) { end = k; break; }
      for (const [dx, dy] of N4) {
        const nx = x + dx, ny = y + dy;
        if (nx < 2 || ny < 2 || nx >= MAP_W - 2 || ny >= MAP_H - 2) continue;
        if (nx === t.x && ny === t.y && t.solid) continue;
        const tl = g[ny][nx], nk = key(nx, ny);
        let c = 1;
        if (isBlocked(g, nx, ny)) {
          if (tl === T.WALL || inArena(nx, ny) || inGroveBox(nx, ny) || special.has(nk)) continue;
          c = tl === T.WATER || tl === T.WATER2 ? 6 : 4;
        }
        const nd = d + c;
        if (nd < (dist.get(nk) ?? Infinity)) { dist.set(nk, nd); prev.set(nk, k); open.push([nd, nx, ny]); }
      }
    }
    if (!end) { console.warn('map: cannot reach', reg.id, t.x, t.y); return; }
    for (let k: string | undefined = end; k && dist.get(k)! > 0; k = prev.get(k)) {
      const [x, y] = k.split(',').map(Number);
      if (isBlocked(g, x, y) && !special.has(k)) g[y][x] = T.GRASS;
    }
  }
}

/** One deep-forest tree beside a path: cut it and a lift is waiting behind it. */
function placeLift(g: number[][], reg: Region, sec: { loot: Record<string, Loot>; secret: Set<string>; chests: ChestDef[] }, grove: WorldMap['grove'], extras: { x: number; y: number }[]) {
  const r = rng(seedOf(reg.id === 'python-core' ? 'lift' : reg.id + ':hidden-way'));
  const reach = reachable(g, reg.id);
  const avoid = [...reg.quests, ...reg.forges, ...reg.bosses, campfireOf(reg.id), GATE, ...SEALED, PROVING, ...sec.chests, ...extras];
  // well apart from camps and the rest; in a crowded land (the Rainline) a little closer is allowed
  const at = (gap: number) => {
    const cands: [number, number][] = [];
    for (let y = 4; y < MAP_H - 4; y++) for (let x = 4; x < MAP_W - 4; x++) {
      const core = reg.id === 'python-core';
      const ok = core ? g[y][x] === T.TREE : (g[y][x] === T.TREE || g[y][x] === T.TREE2 || g[y][x] === T.ROCK);
      if (!ok || sec.secret.has(key(x, y)) || sec.loot[key(x, y)]) continue;
      if (grove && x >= grove.x - 2 && x <= grove.x + grove.w + 1 && y >= grove.y - 2 && y <= grove.y + grove.h + 1) continue;
      if (y <= GATE.y + 2 && x >= 20 && x <= 44) continue;
      const n4 = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => g[y + dy][x + dx]);
      const open = n4.filter(t => !BLOCKED.includes(t as any)).length;
      const trees = core ? n4.filter(t => t === T.TREE || t === T.TREE2).length : n4.filter(t => BLOCKED.includes(t as any)).length;
      if (open !== 1 || trees < 2) continue; // a tree in the forest's edge, reachable from exactly one side
      if (!N4.some(([dx, dy]) => reach.has(key(x + dx, y + dy)))) continue; // that side must be ground you can walk to
      if (avoid.some(p => Math.abs(p.x - x) <= gap && Math.abs(p.y - y) <= gap)) continue;
      cands.push([x, y]);
    }
    return cands;
  };
  let cands = at(5);
  if (!cands.length) cands = at(3);
  if (!cands.length) return undefined;
  const [x, y] = cands[Math.floor(r() * cands.length)];
  sec.secret.add(key(x, y));
  sec.loot[key(x, y)] = { kind: 'none' };
  return { x, y };
}

/** 5–9 forest-edge trees that shimmer exactly like the hidden way. Cut one and it complains. */
function placeDecoys(g: number[][], reg: Region, sec: { loot: Record<string, Loot>; secret: Set<string>; chests: ChestDef[] }, grove: WorldMap['grove'], extras: { x: number; y: number }[], lift?: { x: number; y: number }) {
  const r = rng(seedOf(reg.id + ':decoys'));
  const reach = reachable(g, reg.id);
  const avoid = [...reg.quests, ...reg.forges, ...reg.bosses, campfireOf(reg.id), GATE, ...SEALED, PROVING, ...sec.chests, ...extras];
  const cands: [number, number][] = [];
  for (let y = 4; y < MAP_H - 4; y++) for (let x = 4; x < MAP_W - 4; x++) {
    if (!(g[y][x] === T.TREE || g[y][x] === T.TREE2) || sec.secret.has(key(x, y)) || sec.loot[key(x, y)]) continue;
    if (grove && x >= grove.x - 2 && x <= grove.x + grove.w + 1 && y >= grove.y - 2 && y <= grove.y + grove.h + 1) continue;
    if (y <= GATE.y + 2 && x >= 20 && x <= 44) continue;
    const n4 = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => g[y + dy][x + dx]);
    const open = n4.filter(t => !BLOCKED.includes(t as any)).length;
    if (open !== 1 || n4.filter(t => BLOCKED.includes(t as any)).length < 2) continue;
    if (!N4.some(([dx, dy]) => reach.has(key(x + dx, y + dy)))) continue;
    if (avoid.some(p => Math.abs(p.x - x) <= 3 && Math.abs(p.y - y) <= 3)) continue;
    cands.push([x, y]);
  }
  const want = 5 + Math.floor(r() * 5);
  const out: { x: number; y: number }[] = [];
  const far = (x: number, y: number) => [...out, ...(lift ? [lift] : [])].every(p => Math.abs(p.x - x) + Math.abs(p.y - y) >= 10);
  for (let tries = 0; tries < 2000 && out.length < want && cands.length; tries++) {
    const [x, y] = cands[Math.floor(r() * cands.length)];
    if (far(x, y)) out.push({ x, y });
  }
  return out;
}

/** Three roadside spots, well apart from camps, chests and each other: shrines and a wanderer. */
function placeExtras(g: number[][], reg: Region, chests: ChestDef[], grove: WorldMap['grove']): { x: number; y: number }[] {
  const r = rng(seedOf(reg.id + ':extras'));
  const roads = [T.DIRT, T.DIRT2, T.STONE, T.STONE2] as number[];
  const seen = new Set<string>(); const q: [number, number][] = [[campfireOf(reg.id).x, campfireOf(reg.id).y - 1]];
  seen.add(key(campfireOf(reg.id).x, campfireOf(reg.id).y - 1));
  while (q.length) {
    const [x, y] = q.pop()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (seen.has(k) || isBlocked(g, nx, ny)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  const avoid = [...reg.quests, ...reg.forges, ...reg.bosses, campfireOf(reg.id), GATE, ...SEALED, PROVING, ...chests];
  const inGrove = (x: number, y: number) => !!grove && x >= grove.x - 1 && x <= grove.x + grove.w && y >= grove.y - 1 && y <= grove.y + grove.h;
  const cands: [number, number][] = [];
  for (let y = 4; y < MAP_H - 4; y++) for (let x = 4; x < MAP_W - 4; x++) {
    const t = g[y][x];
    if (!seen.has(key(x, y)) || roads.includes(t) || t === T.POISON || isBlocked(g, x, y)) continue;
    if (y <= GATE.y + 1 && x >= 20 && x <= 44) continue;
    if (inGrove(x, y)) continue;
    if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => roads.includes(g[y + dy]?.[x + dx]))) continue;
    if (avoid.some(p => Math.abs(p.x - x) <= 4 && Math.abs(p.y - y) <= 4)) continue;
    cands.push([x, y]);
  }
  const out: { x: number; y: number }[] = [];
  for (let i = cands.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cands[i], cands[j]] = [cands[j], cands[i]]; }
  for (const [x, y] of cands) {
    if (out.some(o => Math.hypot(o.x - x, o.y - y) < 11)) continue;
    out.push({ x, y });
    if (out.length === 3) break;
  }
  return out;
}

/** Each land is split into three uneven territories with wavy borders (a warped, weighted Voronoi
 *  around three seeds: one at the campfire, two random). Each stays under fog until its stele is read. */
export interface Territory { id: number; seed: { x: number; y: number }; name: string }
const terrCache = new Map<string, { grid: number[][]; list: Territory[] }>();
export function territories(regionId: string) {
  const hit = terrCache.get(regionId);
  if (hit) return hit;
  const r = rng(seedOf(regionId + ':territories'));
  const home0 = campfireOf(regionId);
  const westCamp = home0.x < 20;
  const seeds = [
    { x: home0.x + Math.round((r() - 0.5) * 8) + (westCamp ? 4 : 0), y: home0.y - (westCamp ? Math.round((r() - 0.5) * 8) : 6 + Math.round(r() * 6)) },
    westCamp ? { x: 24 + Math.round(r() * 14), y: 8 + Math.round(r() * 30) } : { x: 6 + Math.round(r() * 22), y: 6 + Math.round(r() * 26) },
    westCamp ? { x: 44 + Math.round(r() * 14), y: 8 + Math.round(r() * 30) } : { x: 38 + Math.round(r() * 20), y: 6 + Math.round(r() * 26) },
  ];
  const weight = [0.9 + r() * 0.4, 0.75 + r() * 0.6, 0.75 + r() * 0.6];
  const ph = [r() * 6.28, r() * 6.28, r() * 6.28, r() * 6.28];
  const noise = (x: number, y: number) =>
    Math.sin(x * 0.21 + ph[0]) * 2.6 + Math.sin(y * 0.27 + ph[1]) * 2.6 + Math.sin((x + y) * 0.13 + ph[2]) * 3.2 + Math.sin((x - y) * 0.36 + ph[3]) * 1.4;
  const grid: number[][] = [];
  for (let y = 0; y < MAP_H; y++) {
    grid.push([]);
    for (let x = 0; x < MAP_W; x++) {
      let best = 0, bd = Infinity;
      seeds.forEach((s, k) => {
        const d = Math.hypot(x - s.x, y - s.y) / weight[k] + noise(x + k * 17, y - k * 11);
        if (d < bd) { bd = d; best = k; }
      });
      grid[y].push(best);
    }
  }
  // the campfire must sit in the home territory
  const home = grid[campfireOf(regionId).y][campfireOf(regionId).x];
  // named by where they lie on the map; a repeated name gets "far"
  const where = (s: { x: number; y: number }) => {
    const ns = s.y < 18 ? 'northern' : s.y > 32 ? 'southern' : '';
    const ew = s.x < 22 ? 'western' : s.x > 42 ? 'eastern' : 'central';
    return ns && ew !== 'central' ? `${ns.replace('ern', '')}-${ew}` : ns || ew;
  };
  const used = new Set<string>();
  const list: Territory[] = seeds.map((s, id) => {
    if (id === home) return { id, seed: s, name: 'heartland' };
    let n = `${where(s)} reaches`;
    if (used.has(n)) n = `far ${n}`;
    used.add(n);
    return { id, seed: s, name: n };
  });
  const out = { grid, list };
  terrCache.set(regionId, out);
  return out;
}
export const territoryAt = (regionId: string, x: number, y: number) => territories(regionId).grid[Math.max(0, Math.min(MAP_H - 1, y))]?.[Math.max(0, Math.min(MAP_W - 1, x))] ?? 0;

/** One map stele per territory, on reachable ground beside a road, away from everything else. */
function placePillars(g: number[][], reg: Region, chests: ChestDef[], grove: WorldMap['grove'], taken: { x: number; y: number }[]) {
  const r = rng(seedOf(reg.id + ':pillars'));
  const roads = [T.DIRT, T.DIRT2, T.STONE, T.STONE2] as number[];
  const seen = new Set<string>(); const q: [number, number][] = [[campfireOf(reg.id).x, campfireOf(reg.id).y - 1]];
  seen.add(key(campfireOf(reg.id).x, campfireOf(reg.id).y - 1));
  while (q.length) {
    const [x, y] = q.pop()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (seen.has(k) || isBlocked(g, nx, ny)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  const avoid = [...reg.quests, ...reg.forges, ...reg.bosses, campfireOf(reg.id), GATE, ...SEALED, PROVING, ...chests, ...taken];
  const inGrove = (x: number, y: number) => !!grove && x >= grove.x - 1 && x <= grove.x + grove.w && y >= grove.y - 1 && y <= grove.y + grove.h;
  const out: { x: number; y: number; sec: number }[] = [];
  const terr = territories(reg.id);
  terr.list.forEach((_, i) => {
    // first try beside a road, then (if the territory has none) anywhere reachable in it
    const collect = (strict: boolean) => {
      const cands: [number, number][] = [];
      for (let y = 5; y < MAP_H - 4; y++) for (let x = 4; x < MAP_W - 4; x++) {
        if (terr.grid[y][x] !== i) continue;
        const tl = g[y][x];
        if (!seen.has(key(x, y)) || roads.includes(tl) || tl === T.POISON || isBlocked(g, x, y) || inGrove(x, y)) continue;
        if (y <= GATE.y + 1 && x >= 20 && x <= 44) continue;
        if (strict && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => roads.includes(g[y + dy]?.[x + dx]))) continue;
        if (avoid.some(p => Math.abs(p.x - x) <= (strict ? 3 : 2) && Math.abs(p.y - y) <= (strict ? 3 : 2))) continue;
        cands.push([x, y]);
      }
      return cands;
    };
    let cands = collect(true);
    if (!cands.length) cands = collect(false);
    if (!cands.length) return;
    const [x, y] = cands[Math.floor(r() * cands.length)];
    out.push({ x, y, sec: i });
  });
  return out;
}

/** Poison lakes around timed camps: a solid pool (poison is walkable), roads end at its shore. */
function placePoison(g: number[][], reg: Region) {
  const pois = [...reg.quests, ...reg.forges, ...reg.bosses.filter(b => !b.hidden), campfireOf(reg.id), GATE, ...SEALED, PROVING];
  for (const q of reg.quests.filter(q => q.timed)) {
    const rx = 3.1, ry = 2.4;
    for (let y = Math.floor(q.y - ry); y <= q.y + ry; y++) for (let x = Math.floor(q.x - rx); x <= q.x + rx; x++) {
      if (y < 2 || x < 2 || y >= MAP_H - 2 || x >= MAP_W - 2) continue;
      if (((x - q.x) / rx) ** 2 + ((y - q.y) / ry) ** 2 > 1) continue;
      if (g[y][x] === T.WALL) continue;
      if (pois.some(p => p !== q && Math.abs(p.x - x) <= 1 && Math.abs(p.y - y) <= 1)) continue;
      g[y][x] = T.POISON;
    }
  }
}

/**
 * Carves a small walled grove (a ring of ordinary trees) somewhere quiet. One ring tree is
 * breakable and looks exactly like the rest. Inside: chests full of facts and, in some
 * regions, a hidden boss.
 */
function placeGrove(g: number[][], reg: Region, sec: { loot: Record<string, Loot>; secret: Set<string>; chests: ChestDef[] }): WorldMap['grove'] {
  const W = 11, H = 9; // including the tree ring
  const r = rng(seedOf(reg.id + ':grove'));
  const pois = [...reg.quests, ...reg.forges, ...reg.bosses.filter(b => !b.hidden), campfireOf(reg.id), GATE, ...SEALED, PROVING];
  const walkable = (t: number) => !BLOCKED.includes(t as any);
  const reach = (grid: number[][]) => {
    const seen = new Set<string>(); const q: [number, number][] = [[campfireOf(reg.id).x, campfireOf(reg.id).y - 1]];
    seen.add(key(campfireOf(reg.id).x, campfireOf(reg.id).y - 1));
    while (q.length) {
      const [x, y] = q.pop()!;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = key(nx, ny);
        if (seen.has(k) || isBlocked(grid, nx, ny)) continue;
        seen.add(k); q.push([nx, ny]);
      }
    }
    return seen;
  };
  const before = reach(g);
  const cands: [number, number][] = [];
  for (let y = 3; y + H < MAP_H - 2; y++) for (let x = 3; x + W < MAP_W - 2; x++) cands.push([x, y]);
  for (let i = cands.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cands[i], cands[j]] = [cands[j], cands[i]]; }
  const roads = [T.DIRT, T.DIRT2, T.STONE, T.STONE2] as number[];
  for (const [gx, gy] of cands) {
    if (gy <= GATE.y + 2 && gx + W >= 20 && gx <= 44) continue; // boss arena
    if (pois.some(p => p.x >= gx - 3 && p.x <= gx + W + 2 && p.y >= gy - 3 && p.y <= gy + H + 2)) continue;
    let bad = false;
    for (let y = gy; y < gy + H && !bad; y++) for (let x = gx; x < gx + W; x++) if (roads.includes(g[y][x]) || g[y][x] === T.WALL) { bad = true; break; }
    if (bad) continue;
    // stamp on a copy and make sure nothing else got cut off
    const t = g.map(row => row.slice());
    for (let y = gy; y < gy + H; y++) for (let x = gx; x < gx + W; x++) {
      const ring = x === gx || y === gy || x === gx + W - 1 || y === gy + H - 1;
      t[y][x] = ring ? (r() < 0.85 ? T.TREE : T.TREE2) : (r() < 0.12 ? T.FLOWERS : r() < 0.5 ? T.GRASS2 : T.GRASS);
    }
    const after = reach(t);
    const near = (set: Set<string>, p: { x: number; y: number }) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => set.has(key(p.x + dx, p.y + dy)));
    if (pois.some(p => near(before, p) && !near(after, p))) continue; // something got cut off
    // the door: a ring tree (not a corner) with reachable ground outside
    const doors: { x: number; y: number }[] = [];
    for (let x = gx + 2; x < gx + W - 2; x++) { doors.push({ x, y: gy }); doors.push({ x, y: gy + H - 1 }); }
    for (let y = gy + 2; y < gy + H - 2; y++) { doors.push({ x: gx, y }); doors.push({ x: gx + W - 1, y }); }
    const out = (d: { x: number; y: number }) => d.y === gy ? [d.x, d.y - 1] : d.y === gy + H - 1 ? [d.x, d.y + 1] : d.x === gx ? [d.x - 1, d.y] : [d.x + 1, d.y];
    const ok = doors.filter(d => { const [ox, oy] = out(d); return after.has(key(ox, oy)) && walkable(t[oy][ox]); });
    if (!ok.length) continue;
    const door = ok[Math.floor(r() * ok.length)];
    // commit
    for (let y = 0; y < MAP_H; y++) g[y] = t[y];
    t[door.y][door.x] = T.TREE; g[door.y][door.x] = T.TREE;
    for (let y = gy; y < gy + H; y++) for (let x = gx; x < gx + W; x++) { delete sec.loot[key(x, y)]; sec.secret.delete(key(x, y)); }
    for (let i = sec.chests.length - 1; i >= 0; i--) { const c = sec.chests[i]; if (c.x >= gx && c.x < gx + W && c.y >= gy && c.y < gy + H) sec.chests.splice(i, 1); }
    // loot pointing at chests that no longer exist
    for (const [k, l] of Object.entries(sec.loot)) if (l.kind === 'chest' && !sec.chests.some(c => c.id === l.id)) sec.loot[k] = { kind: 'none' };
    sec.secret.add(key(door.x, door.y));
    sec.loot[key(door.x, door.y)] = { kind: 'none' };
    // chests full of facts around the edges of the grove
    const facts: ChestContent[] = ['fun', 'tech', 'python', 'fun', 'tech', 'python', 'fun', 'tech'];
    const spots: [number, number][] = [[gx + 2, gy + 2], [gx + W - 3, gy + 2], [gx + 2, gy + H - 3], [gx + W - 3, gy + H - 3], [gx + 4, gy + 2], [gx + W - 5, gy + 2], [gx + 4, gy + H - 3], [gx + W - 5, gy + H - 3]];
    const pre = reg.id === 'python-core' ? 'g' : reg.id + '-g';
    spots.forEach(([x, y], i) => sec.chests.push({ id: pre + i, x, y, content: facts[i], hidden: false }));
    const hb = reg.bosses.find(b => b.hidden);
    if (hb) { hb.x = gx + Math.floor(W / 2); hb.y = gy + Math.floor(H / 2); }
    return { x: gx, y: gy, w: W, h: H, door };
  }
  return undefined;
}

function seedOf(id: string) { let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

/** Generic region map: border, scenery by style, camps on fixed slots joined by roads, the boss arena in the north. */
function buildRegionGrid(region: Region): number[][] {
  const r = rng(seedOf(region.id));
  const style = region.style ?? 'wild';
  const g: number[][] = [];
  for (let y = 0; y < MAP_H; y++) {
    const row: number[] = [];
    for (let x = 0; x < MAP_W; x++) { const v = r(); row.push(v < 0.72 ? T.GRASS : v < 0.92 ? T.GRASS2 : T.FLOWERS); }
    g.push(row);
  }
  const set = (x: number, y: number, t: number) => { if (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H) g[y][x] = t; };
  const tree = () => (r() < 0.6 ? T.TREE : T.TREE2);
  const borderTile = () => style === 'castle' ? T.WALL : style === 'cavern' ? T.ROCK : tree();
  // border
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    const edge = Math.min(x, y, MAP_W - 1 - x, MAP_H - 1 - y);
    if (edge < 2) set(x, y, borderTile());
    else if (edge < 4 && r() < 0.55) set(x, y, style === 'castle' ? tree() : borderTile());
  }
  // scenery patches
  const patches = style === 'wild' ? 26 : style === 'castle' ? 14 : 22;
  for (let i = 0; i < patches; i++) {
    const cx = 4 + Math.floor(r() * (MAP_W - 8)), cy = 4 + Math.floor(r() * (MAP_H - 8));
    const rad = 1.5 + r() * (style === 'castle' ? 2 : 3);
    const t = () => style === 'cavern' ? (r() < 0.7 ? T.ROCK : tree()) : tree();
    for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++)
      if (x * x + y * y <= rad * rad + r() * 3) set(cx + x, cy + y, t());
  }
  if (style === 'castle') {
    // ruined wall segments and stone courtyards
    for (let i = 0; i < 18; i++) {
      const x0 = 4 + Math.floor(r() * (MAP_W - 10)), y0 = 4 + Math.floor(r() * (MAP_H - 10)), len = 3 + Math.floor(r() * 5);
      const horiz = r() < 0.5;
      for (let k = 0; k < len; k++) if (r() < 0.85) set(horiz ? x0 + k : x0, horiz ? y0 : y0 + k, T.WALL);
    }
    for (let i = 0; i < 8; i++) {
      const x0 = 4 + Math.floor(r() * (MAP_W - 12)), y0 = 10 + Math.floor(r() * (MAP_H - 18));
      for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) set(x0 + x, y0 + y, r() < 0.85 ? T.STONE : T.STONE2);
    }
  }
  for (let i = 0; i < 40; i++) set(3 + Math.floor(r() * (MAP_W - 6)), 3 + Math.floor(r() * (MAP_H - 6)), r() < 0.5 ? T.ROCK : T.BUSH);
  // water / lava pools
  const pool = (cx: number, cy: number, rx: number, ry: number) => {
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy < 1) set(x, y, r() < 0.5 ? T.WATER : T.WATER2);
    }
  };
  pool(55, 44, 7, 3.4);
  pool(5, 21, 3.2, 2.4);
  if (style === 'cavern') { pool(30, 21, 3, 2); pool(46, 30, 2.5, 2); }
  // roads
  const road = () => style === 'castle' ? (r() < 0.85 ? T.STONE : T.STONE2) : (r() < 0.8 ? T.DIRT : T.DIRT2);
  const path = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    let { x, y } = a;
    const horizFirst = r() < 0.5;
    const stepX = () => { while (x !== b.x) { set(x, y, road()); x += Math.sign(b.x - x); } };
    const stepY = () => { while (y !== b.y) { set(x, y, road()); y += Math.sign(b.y - y); } };
    if (horizFirst) { stepX(); stepY(); } else { stepY(); stepX(); }
    set(x, y, road());
  };
  const n = region.quests.length;
  const slot = (i: number) => i < n ? { x: SLOTS[i][0], y: SLOTS[i][1] } : null;
  const camp = campfireOf(region.id), gateFront = { x: GATE.x, y: GATE.y + 1 };
  const chain = (ids: number[]) => {
    const pts = [camp, ...ids.map(slot).filter(Boolean) as { x: number; y: number }[], gateFront];
    for (let i = 0; i < pts.length - 1; i++) path(pts[i], pts[i + 1]);
  };
  chain([0, 2, 5, 7, 9]);
  chain([1, 3, 6, 8]);
  chain([4]);
  const forge = { x: FORGE_SLOT[0], y: FORGE_SLOT[1] };
  path(camp, forge); path(camp, PROVING);
  path(slot(3) ?? slot(1) ?? camp, { x: GATES[0].x - 1, y: GATES[0].y });
  path(slot(2) ?? slot(0) ?? camp, { x: GATES[1].x + 1, y: GATES[1].y });
  // clearings
  const clear = (p: { x: number; y: number }, rad: number) => {
    for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
      const t = g[p.y + y]?.[p.x + x];
      if (t !== undefined && BLOCKED.includes(t as any) && x * x + y * y <= rad * rad + 1) set(p.x + x, p.y + y, T.GRASS);
    }
  };
  // field bosses (outside the arena) stand in a clearing on a road
  const field = region.bosses.filter(b => b.field && !b.hidden);
  for (const b of field) path(slot(0) ?? camp, { x: b.x, y: b.y + 1 });
  [...region.quests, ...region.forges, ...field, camp, PROVING].forEach(p => clear(p, 2));
  // boss arena
  for (let y = 1; y <= GATE.y; y++) for (let x = 22; x <= 42; x++) {
    const wall = y === 1 || y === GATE.y || x === 22 || x === 42;
    set(x, y, wall ? T.WALL : (r() < 0.85 ? T.STONE : T.STONE2));
  }
  set(GATE.x, GATE.y, T.STONE);
  for (const s of GATES) set(s.x, s.y, T.DIRT);
  return g;
}

function buildCoreGrid(): number[][] {
  const r = rng(2026);
  const g: number[][] = [];
  for (let y = 0; y < MAP_H; y++) {
    const row: number[] = [];
    for (let x = 0; x < MAP_W; x++) {
      const v = r();
      row.push(v < 0.72 ? T.GRASS : v < 0.92 ? T.GRASS2 : T.FLOWERS);
    }
    g.push(row);
  }
  const set = (x: number, y: number, t: number) => { if (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H) g[y][x] = t; };
  const tree = () => (r() < 0.6 ? T.TREE : T.TREE2);

  // thick forest border
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    const edge = Math.min(x, y, MAP_W - 1 - x, MAP_H - 1 - y);
    if (edge < 2 || (edge < 4 && r() < 0.55)) set(x, y, tree());
  }
  // forest patches
  for (let i = 0; i < 26; i++) {
    const cx = 4 + Math.floor(r() * (MAP_W - 8)), cy = 4 + Math.floor(r() * (MAP_H - 8));
    const rad = 1.5 + r() * 3;
    for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++)
      if (x * x + y * y <= rad * rad + r() * 3) set(cx + x, cy + y, tree());
  }
  // rocks and bushes
  for (let i = 0; i < 40; i++) set(3 + Math.floor(r() * (MAP_W - 6)), 3 + Math.floor(r() * (MAP_H - 6)), r() < 0.5 ? T.ROCK : T.BUSH);
  // lake
  for (let y = 38; y < MAP_H; y++) for (let x = 46; x < 62; x++) {
    const dx = (x - 54) / 7, dy = (y - 44) / 3.4;
    if (dx * dx + dy * dy < 1) set(x, y, r() < 0.5 ? T.WATER : T.WATER2);
  }
  for (let y = 16; y < 22; y++) for (let x = 2; x < 9; x++) {
    const dx = (x - 5) / 3.2, dy = (y - 19) / 2.4;
    if (dx * dx + dy * dy < 1) set(x, y, r() < 0.5 ? T.WATER : T.WATER2);
  }

  // paths
  const dirt = () => (r() < 0.8 ? T.DIRT : T.DIRT2);
  const path = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    let { x, y } = a;
    const horizFirst = r() < 0.5;
    const stepX = () => { while (x !== b.x) { set(x, y, dirt()); x += Math.sign(b.x - x); } };
    const stepY = () => { while (y !== b.y) { set(x, y, dirt()); y += Math.sign(b.y - y); } };
    if (horizFirst) { stepX(); stepY(); } else { stepY(); stepX(); }
    set(x, y, dirt());
  };
  const reg = regionById('python-core');
  const q = Object.fromEntries(reg.quests.map(qq => [qq.id, { x: qq.x, y: qq.y }]));
  const b = Object.fromEntries(reg.bosses.map(bb => [bb.id, { x: bb.x, y: bb.y }]));
  const f = Object.fromEntries(reg.forges.map(ff => [ff.id, { x: ff.x, y: ff.y }]));
  const camp = CAMPFIRE;
  const gateFront = { x: GATE.x, y: GATE.y + 1 };
  const links: [{ x: number; y: number }, { x: number; y: number }][] = [
    [camp, q['pc-zen']], [q['pc-zen'], q['pc-seq']], [q['pc-seq'], b['pc-hoarder']], [b['pc-hoarder'], q['pc-map']],
    [q['pc-map'], q['pc-comp']], [q['pc-comp'], gateFront],
    [camp, f['pc-forge-1']], [camp, q['pc-std']], [q['pc-std'], q['pc-func']], [q['pc-func'], q['pc-dunder']],
    [q['pc-dunder'], f['pc-forge-2']], [f['pc-forge-2'], gateFront],
    [camp, { x: 32, y: 32 }], [{ x: 32, y: 32 }, q['pc-exc']], [q['pc-exc'], gateFront],
    [q['pc-func'], { x: SEALED[0].x - 1, y: SEALED[0].y }], [q['pc-seq'], { x: SEALED[1].x + 1, y: SEALED[1].y }],
  ];
  for (const [a, c] of links) path(a, c);

  // clearings around points of interest
  const clear = (p: { x: number; y: number }, rad: number) => {
    for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
      const t = g[p.y + y]?.[p.x + x];
      if (t !== undefined && BLOCKED.includes(t as any) && x * x + y * y <= rad * rad + 1) set(p.x + x, p.y + y, T.GRASS);
    }
  };
  [...Object.values(q), ...Object.values(f), b['pc-hoarder'], camp].forEach(p => clear(p, 2));

  // boss arena (stone floor walled in, one entrance with a fog gate)
  for (let y = 1; y <= GATE.y; y++) for (let x = 22; x <= 42; x++) {
    const wall = y === 1 || y === GATE.y || x === 22 || x === 42;
    set(x, y, wall ? T.WALL : (r() < 0.85 ? T.STONE : T.STONE2));
  }
  set(GATE.x, GATE.y, T.STONE);

  // sealed gates sit in the forest edge
  for (const s of SEALED) set(s.x, s.y, T.DIRT);
  return g;
}

/** Breakables, hidden loot and chests. Uses its own seed so the base layout never shifts. */
function placeSecrets(g: number[][], reg: Region) {
  const core = reg.id === 'python-core';
  const r = rng(core ? 777 : seedOf(reg.id) ^ 777);
  const pick = <T,>(arr: T[]) => arr.splice(Math.floor(r() * arr.length), 1)[0];
  // reachable tiles from the campfire
  const seen = new Set<string>();
  const q: [number, number][] = [[campfireOf(reg.id).x, campfireOf(reg.id).y - 1]];
  seen.add(key(campfireOf(reg.id).x, campfireOf(reg.id).y - 1));
  while (q.length) {
    const [x, y] = q.pop()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (seen.has(k) || isBlocked(g, nx, ny)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  const pois = [...reg.quests, ...reg.forges, ...reg.bosses, campfireOf(reg.id), GATE, ...SEALED, ...(core ? [] : [PROVING])];
  const nearPoi = (x: number, y: number, d: number) => pois.some(p => Math.abs(p.x - x) <= d && Math.abs(p.y - y) <= d);
  const inArena = (x: number, y: number) => y <= GATE.y && x >= 22 && x <= 42;
  const touchesReach = (x: number, y: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has(key(x + dx, y + dy)));
  const candidates = (pred: (t: number) => boolean) => {
    const out: [number, number][] = [];
    for (let y = 2; y < MAP_H - 2; y++) for (let x = 2; x < MAP_W - 2; x++)
      if (pred(g[y][x]) && touchesReach(x, y) && !nearPoi(x, y, 2) && !inArena(x, y)) out.push([x, y]);
    return out;
  };

  const trees = candidates(t => t === T.TREE || t === T.TREE2);
  const rocks = candidates(t => t === T.ROCK);
  const dead: [number, number][] = [], cracked: [number, number][] = [], secretTrees: [number, number][] = [];
  for (let i = 0; i < 18 && trees.length; i++) { const [x, y] = pick(trees); g[y][x] = T.TREE_DEAD; dead.push([x, y]); }
  for (let i = 0; i < 5 && rocks.length; i++) { const [x, y] = pick(rocks); g[y][x] = T.ROCK_CRACKED; cracked.push([x, y]); }
  // a few extra cracked boulders in the open
  const open = candidates(t => t === T.GRASS || t === T.GRASS2);
  for (let i = 0; i < 4 && open.length; i++) { const [x, y] = pick(open); g[y][x] = T.ROCK_CRACKED; cracked.push([x, y]); }
  for (let i = 0; i < 5 && trees.length; i++) secretTrees.push(pick(trees));
  // extra bushes along forest edges (cuttable, regrow on rest, small random drops)
  const edges = candidates(t => t === T.GRASS || t === T.GRASS2)
    .filter(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy]?.[x + dx] === T.TREE || g[y + dy]?.[x + dx] === T.TREE2));
  for (let i = 0; i < 26 && edges.length; i++) { const [x, y] = pick(edges); g[y][x] = T.BUSH; }

  const loot: Record<string, Loot> = {};
  const chests: ChestDef[] = [];
  const contents: ChestContent[] = ['python', 'python', 'python', 'python', 'python', 'python', 'tech', 'tech', 'tech', 'fun', 'fun', 'fun', 'break', 'break', 'mimic', 'mimic'];
  let n = 0;
  const chestAt = (x: number, y: number, hidden: boolean) => {
    const id = (core ? 'c' : reg.id + '-c') + n++;
    chests.push({ id, x, y, content: contents.length ? pick(contents) : 'python', hidden });
    return id;
  };
  const embers = () => ({ kind: 'embers' as const, n: 10 + Math.floor(r() * 4) * 5 });
  // withered trees: 4 chests, 4 lvl-1 flasks, 1 lvl-2 flask, the rest embers or nothing
  dead.forEach(([x, y], i) => {
    loot[key(x, y)] = i < 4 ? { kind: 'chest', id: chestAt(x, y, true) } : i < 8 ? { kind: 'flask', level: 1 } : i < 9 ? { kind: 'flask', level: 2 } : r() < 0.6 ? embers() : { kind: 'none' };
  });
  // cracked rocks: 2 chests, 2 lvl-1 flasks, 1 lvl-3 flask, rest embers
  cracked.forEach(([x, y], i) => {
    loot[key(x, y)] = i < 2 ? { kind: 'chest', id: chestAt(x, y, true) } : i < 4 ? { kind: 'flask', level: 1 } : i < 5 ? { kind: 'flask', level: 3 } : embers();
  });
  // secret trees: 3 chests, 1 lvl-2, 1 lvl-3
  const secret = new Set<string>();
  secretTrees.forEach(([x, y], i) => {
    secret.add(key(x, y));
    loot[key(x, y)] = i < 3 ? { kind: 'chest', id: chestAt(x, y, true) } : { kind: 'flask', level: i === 3 ? 2 : 3 };
  });
  // visible chests tucked into quiet corners (grass next to trees, off the paths)
  const nooks = candidates(t => t === T.GRASS || t === T.GRASS2 || t === T.FLOWERS)
    .filter(([x, y]) => seen.has(key(x, y)) && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => isBlocked(g, x + dx, y + dy)).length >= 2);
  for (let i = 0; i < 7 && nooks.length; i++) {
    const [x, y] = pick(nooks);
    if (chests.some(c => Math.abs(c.x - x) + Math.abs(c.y - y) < 6)) { i--; continue; }
    chestAt(x, y, false);
  }
  return { loot, secret, chests };
}

// ---------- biomes ----------
// Harder topics live in harsher lands: the east (functions & classes, magic methods) is a
// scarlet rot, the north around Ouroboros is ash, the west (data structures) autumn.
export const BIOME_INFO = [
  { name: 'Cradle Meadows', sub: 'Where every Pythonista begins' },
  { name: 'Amberwood of Collections', sub: 'Lists, sets and dicts rustle in the leaves' },
  { name: 'The Scarlet Dunderwaste', sub: 'Scopes rot here. Magic festers.' },
  { name: 'Ashen Approach', sub: 'The loop has burned this land many times' },
];
function hash(x: number, y: number) { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }
function smoothNoise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
/** Biome of a tile: python-core mixes 0-3, other regions use their theme. */
export function biomeOf(region: Region, x: number, y: number): number {
  return region.theme ?? biomeAt(x, y);
}

/** 0 meadow, 1 autumn, 2 rot, 3 ash */
export function biomeAt(x: number, y: number): number {
  const n = (smoothNoise(x / 4, y / 4) - 0.5) * 5;
  const d = (cx: number, cy: number, sx = 1, sy = 1) => Math.hypot((x - cx) / sx, (y - cy) / sy) + n;
  if (d(53, 21, 1.1, 1) < 13) return 2;
  if (d(31, 7, 1.3, 1) < 10) return 3;
  if (d(12, 26, 1, 1.15) < 11) return 1;
  return 0;
}

export function isBlocked(g: number[][], x: number, y: number) {
  const t = g[y]?.[x];
  return t === undefined || BLOCKED.includes(t as any);
}
