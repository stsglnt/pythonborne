// MANIFEST (generated) must match the content: run `npm run export` after changing lands, bosses or camps.
import { describe, it, expect } from 'vitest';
import { MANIFEST, PATHS, PATH_IDS } from './index';

describe('content manifest', () => {
  it('matches every path\'s lands, main bosses and camps', () => {
    for (const p of PATH_IDS) {
      const real = PATHS[p].map(r => ({ id: r.id, name: r.name, bosses: r.bosses.filter(b => !b.field && !b.hidden).map(b => b.id), quests: r.quests.map(q => q.id) }));
      expect(MANIFEST[p], `${p}: run npm run export`).toEqual(real);
    }
  });
});
