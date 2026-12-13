import { describe, it, expect, afterEach } from 'vitest';
import { MOUNTS, mountLine } from './mounts';
import { gearList } from './gear';
import { PATH_IDS, setActivePath } from '../content';

afterEach(() => setActivePath('python'));

describe('what H and F say', () => {
  for (const p of PATH_IDS) {
    it(`${p}: an unearned key is a riddle that never names the prize`, () => {
      setActivePath(p);
      for (const [id, m] of [['steed', MOUNTS[p].ride], ['dragon', MOUNTS[p].fly]] as const) {
        const def = gearList().find(g => g.id === id)!;
        expect(m.none).not.toMatch(/you have (no|nothing)|don't have|horse|steed|pony|dragon|\bcar\b|bike|goose|airship|glidecar|\bfly\b|\bride\b|\bdrive\b/i);
        expect(m.none).not.toContain(def.name);
        expect(m.start).toContain('{name}');
        // the gear text and the key bar use the same word
        if (id === 'steed') expect(def.effect).toContain(`Press H to ${m.go}`);
      }
    });
  }
  it('the Blueprint Path drives a car', () => {
    expect(MOUNTS.sd.ride.go).toBe('drive');
    expect(mountLine(MOUNTS.sd.ride.start, 'Rattletrap')).toBe('The Rattletrap coughs into life.');
  });
});
