import { describe, expect, it } from 'vitest';
import { FOREST_REGIONS } from './index';
import { SECRET_PLACES } from '../secrets';
import { HELP, HELP_OTHER, TASK_KINDS, FIGHT_WORDS, RIGHT_LINES, BRILLIANT_LINES, SLIP_LINES, TIMEOUT_LINE, NAP_LINE, COME_BACK_LINE, HELP_ITEMS, cosyWords, TOOL_FOR } from './helping';
import { giftFor, DECOR_BY_ID } from '../../game/decor';
import { FOREST_FACES } from '../../art/bosses-forest';

const fightWord = new RegExp(`\\b(${FIGHT_WORDS.join('|')})\\b`, 'i');

describe('Hearthwood helping', () => {
  it('every camp, grump and glade spirit has a help spec with a known task kind and a burrow gift', () => {
    const spirits = SECRET_PLACES.filter(p => p.region.startsWith('hw-')).map(p => p.boss.id);
    expect(spirits.length).toBe(4);
    const ids = [...FOREST_REGIONS.flatMap(r => [...r.quests.map(q => q.id), ...r.bosses.map(b => b.id)]), ...spirits];
    for (const id of ids) {
      const h = HELP[id];
      expect(h, id).toBeTruthy();
      expect(TASK_KINDS).toContain(h.kind);
      if (h.kind2) expect(TASK_KINDS).toContain(h.kind2);
      expect(TOOL_FOR[h.kind]).toBeTruthy();
      const gift = giftFor(id);
      expect(gift && DECOR_BY_ID[gift], `gift for ${id}`).toBeTruthy();
    }
    for (const b of FOREST_REGIONS.flatMap(r => r.bosses)) expect(FOREST_FACES[b.sprite], b.sprite).toBeTruthy();
  });

  it('help words never use fight words', () => {
    const texts = [
      ...RIGHT_LINES, ...BRILLIANT_LINES, ...SLIP_LINES, TIMEOUT_LINE, NAP_LINE, COME_BACK_LINE,
      ...Object.values(HELP_ITEMS).flatMap(i => [i.name, i.title]),
      ...[...Object.values(HELP), ...Object.values(HELP_OTHER)].flatMap(h => [h.meter, h.trouble, h.finish, h.catchIt ?? '', h.grumble ?? '']),
    ];
    for (const t of texts) expect(t, t).not.toMatch(fightWord);
    expect(SLIP_LINES.length).toBeGreaterThanOrEqual(8);
  });

  it('co-op screens say it the cosy way', () => {
    expect(cosyWords('Your phantom revives you')).toBe('Your helper brings tea to you');
    expect(cosyWords('The host rises again!')).toBe('Your friend brings you a cup of tea!');
    expect(cosyWords('A charge strikes out B.')).toBe('A hint rubs out B.');
    expect(cosyWords('You take 12 damage')).not.toMatch(fightWord);
    expect(cosyWords('Well played')).toBe('Nice one!');
  });
});
