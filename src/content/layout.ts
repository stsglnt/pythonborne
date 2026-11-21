import type { Region } from './types';

/** Camp slots on a 64x48 region map, roughly ordered from the campfire (south) towards the boss (north). */
export const SLOTS: [number, number][] = [[24, 38], [42, 36], [13, 33], [54, 31], [36, 28], [20, 24], [48, 22], [12, 17], [56, 14], [27, 15]];
export const FORGE_SLOT: [number, number] = [39, 42];

/** Gives camps, forges and bosses positions when the content didn't specify them. */
export function layoutRegion(r: Region) {
  r.quests.forEach((q, i) => { if (!q.x && !q.y) { [q.x, q.y] = SLOTS[i % SLOTS.length]; } });
  r.forges.forEach(f => { if (!f.x && !f.y) { [f.x, f.y] = FORGE_SLOT; } });
}
