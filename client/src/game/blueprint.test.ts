// The Blueprint Path (docs/implementation-specs/006): its own save, and content the duels and the design board can rely on.
import { describe, it, expect, afterEach } from 'vitest';
import { freshState, switchPath, rankTitle } from './state';
import { PATHS, regions, setActivePath, pathOfRegion, gameOf } from '../content';
import { gearList } from './gear';
import { PET_IDS, CAR_TIERS } from '../art/pets';

afterEach(() => setActivePath('python'));
const lands = () => PATHS.sd;
const bosses = () => lands().flatMap(r => r.bosses);

describe('the Blueprint Path', () => {
  it('starts in the Cellar with its own save, and every other save stays asleep', () => {
    expect(lands().map(r => r.id)).toEqual(['sd-cellar']);
    expect(gameOf('sd')).toBe('pythonborne');
    expect(pathOfRegion('sd-cellar')).toBe('sd');
    setActivePath('sd');
    expect(regions[0].id).toBe('sd-cellar');
    expect(rankTitle(0, 'sd')).toBe('Apprentice Draughtsman');
    const py = freshState('python'); py.embers = 10;
    const sd = switchPath(py, 'sd');
    expect(sd.region).toBe('sd-cellar');
    expect(sd.embers).toBe(0);
    expect(switchPath(sd, 'python').embers).toBe(10);
  });

  it('has nine camps, three decision duels that each leave a pet, and one design-board boss', () => {
    const r = lands()[0];
    expect(r.quests).toHaveLength(9);
    const duels = r.bosses.filter(b => b.duel);
    expect(duels.map(b => b.duel!.pet).sort()).toEqual([...PET_IDS].sort());
    expect(duels.every(b => b.field)).toBe(true);
    const main = r.bosses.filter(b => !b.field && !b.hidden);
    expect(main).toHaveLength(1);
    expect(main[0].design).toBeTruthy();
  });

  it('every duel round has a best card, more than one kind of fit, and a three-fix counterattack on every card', () => {
    for (const b of bosses().filter(x => x.duel)) for (const r of b.duel!.rounds) {
      expect(r.cards.some(c => c.fit === 'best'), `${b.id}.${r.id}`).toBe(true);
      expect(new Set(r.cards.map(c => c.fit)).size, `${b.id}.${r.id}`).toBeGreaterThan(1);
      for (const c of r.cards) {
        expect(c.strike.fixes, `${b.id}.${r.id}: ${c.text}`).toHaveLength(3);
        expect(new Set(c.strike.fixes.map(f => f.text)).size).toBe(3);
        expect(c.why.trim()).not.toBe('');
      }
    }
  });

  it('the design board is consistent: components exist, needs can be met within budget, every attack has three fixes', () => {
    for (const b of bosses().filter(x => x.design)) {
      const d = b.design!;
      const ids = new Set(d.palette.map(c => c.id));
      for (const ev of d.chaos) {
        expect(ev.fixes, ev.id).toHaveLength(3);
        for (const set of ev.survive) for (const id of set) expect(ids.has(id), `${ev.id}: ${id}`).toBe(true);
        for (const id of ev.requires ?? []) expect(ids.has(id), `${ev.id}: ${id}`).toBe(true);
        if (ev.patch) expect(ids.has(ev.patch), ev.id).toBe(true);
        expect(ev.survive.length > 0 || !!ev.requires, `${ev.id}: a knowledge strike should only hit designs that chose its cause`).toBe(true);
      }
      const cheapest = d.needs.reduce((n, g) => n + Math.min(...g.ids.map(id => d.palette.find(c => c.id === id)!.cost)), 0);
      expect(cheapest).toBeLessThanOrEqual(d.budget);
      for (const q of [d.requirements, d.tradeoffs]) {
        expect(q.notes).toHaveLength(q.options.length);
        expect(q.answers.length).toBeGreaterThan(0);
        expect(q.answers.length).toBeLessThan(q.options.length);
      }
      for (const e of d.estimates) expect(e.exp).toBeGreaterThanOrEqual(0);
    }
  });

  it('pick-all-that-apply questions explain every option and are neither all right nor all wrong', () => {
    for (const q of lands().flatMap(r => r.quests.flatMap(c => c.questions))) if (q.type === 'multi') {
      expect(q.notes, q.id).toHaveLength(q.options.length);
      expect(q.answers.length, q.id).toBeGreaterThan(0);
      expect(q.answers.length, q.id).toBeLessThan(q.options.length);
    }
  });

  it('spot questions draw every option exactly once', () => {
    for (const q of lands().flatMap(r => r.quests.flatMap(c => c.questions))) if (q.type === 'mcq' && q.flow) {
      expect([...q.flow].sort(), q.id).toEqual([...q.options].sort());
    }
  });

  it('gear: pets come from the duels, the car from the Link Reaper, and it has three tiers', () => {
    setActivePath('sd');
    const g = gearList();
    for (const id of PET_IDS) expect(g.find(x => x.id === id)?.slot).toBe('companion');
    expect(g.find(x => x.id === 'steed')?.unlock).toEqual({ boss: 'sd-boss' });
    expect(CAR_TIERS.map(t => t.speed)).toEqual([1.8, 2.1, 2.4]);
  });
});
