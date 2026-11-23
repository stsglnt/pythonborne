// Lakes, rocks and forest never cut the player off from anything they are meant to reach.
import { describe, it, expect } from 'vitest';
import { ALL_REGIONS } from '../content';
import { buildMap, reachable, mapTargets, key } from './map';

describe('map reachability', () => {
  for (const reg of ALL_REGIONS) {
    it(`${reg.id}: every camp, stele, chest and breakable can be reached from the campfire`, () => {
      const m = buildMap(reg);
      const reach = reachable(m.grid, reg.id, m.secret);
      const lost = mapTargets(m, reg).filter(t => t.solid
        ? ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => reach.has(key(t.x + dx, t.y + dy)))
        : !reach.has(key(t.x, t.y)));
      expect(lost).toEqual([]);
      // the glowing trees sit beside ground you can walk to without cutting anything
      const walk = reachable(m.grid, reg.id);
      for (const p of [...m.decoys, ...(m.lift ? [m.lift] : [])])
        expect([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => walk.has(key(p.x + dx, p.y + dy)))).toBe(true);
    });
  }
});
