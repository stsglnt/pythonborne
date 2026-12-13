// The behaviour these tests pin down is the spec for the server port (phase 3):
// the pytest suite in server/tests must check the same cases.
import { describe, it, expect, beforeEach } from 'vitest';
import { freshState, maxHp, levelCost, recordWrong, phantomCorrect, markAsked, freshFirst, preferFresh, askedRecently, importSave, exportSave, type SaveState } from './state';
import * as R from './rules';
import { placeDecor, DECOR, ROOM_SLOTS } from './decor';

const fixed = (...v: number[]) => { let i = 0; return () => v[i++ % v.length]; };
let s: SaveState;
beforeEach(() => { s = freshState(); });

describe('claims', () => {
  it('a rematch pays half the embers per right answer and never repeats a one-off reward', () => {
    expect([10, 15, 20, 25, 40].map(R.rematchEmbers)).toEqual([5, 8, 10, 13, 20]);
    for (const c of [{ reason: 'camp-cleared', ref: 'a' }, { reason: 'boss-defeated', ref: 'b', field: false }, { reason: 'mimic', ref: 'c' }] as const) {
      R.claim(s, c, fixed(0.5));
      const before = JSON.stringify(s);
      expect(R.claim(s, c, fixed(0.5)).none, c.reason).toBe(true);
      expect(JSON.stringify(s), c.reason).toBe(before);
    }
  });

  it('clearing a camp gives 100 embers and one item, only the first time', () => {
    const r = R.claim(s, { reason: 'camp-cleared', ref: 'pc-basics' }, fixed(0.5));
    expect(r).toEqual({ embers: 100, items: { ward: 1 } });
    expect(s.embers).toBe(100);
    expect(s.items.ward).toBe(freshState().items.ward + 1);
    expect(s.quests['pc-basics'].cleared).toBe(true);
    expect(R.claim(s, { reason: 'camp-cleared', ref: 'pc-basics' }).none).toBe(true);
    expect(s.embers).toBe(100);
  });

  it('a great enemy gives 1000 embers, a field boss 400; both +1 flask and 2 of each item', () => {
    R.claim(s, { reason: 'boss-defeated', ref: 'pc-boss', field: false });
    expect(s.embers).toBe(1000);
    expect(s.maxFlasks).toBe(freshState().maxFlasks + 1);
    expect(s.bosses['pc-boss'].defeated).toBe(true);
    R.claim(s, { reason: 'boss-defeated', ref: 'pc-field', field: true });
    expect(s.embers).toBe(1400);
  });

  it('a forge challenge tempers the weapon once and gives 150 embers', () => {
    R.claim(s, { reason: 'forge-cleared', ref: 'f1' });
    R.claim(s, { reason: 'forge-cleared', ref: 'f1' });
    expect(s.weapon).toBe(1);
    expect(s.embers).toBe(150);
  });

  it('shrine medals pay for every medal tier newly reached', () => {
    const r = R.claim(s, { reason: 'shrine-medals', ref: 'g', from: 0, to: 3 });
    expect(r.embers).toBe(150);
    expect(r.skip).toEqual({ 2: 1, 3: 1 });
    expect(r.items).toEqual({ ward: 1, fifty: 2, scroll: 2 });
    const again = R.claim(s, { reason: 'shrine-medals', ref: 'g', from: 3, to: 3 });
    expect(again.embers).toBe(0);
  });

  it('looting a wanderer happens once: 250 when you killed them, 200 when you found them dead', () => {
    expect(R.claim(s, { reason: 'npc-loot', ref: 'n1', killed: true }).embers).toBe(250);
    expect(R.claim(s, { reason: 'npc-loot', ref: 'n1', killed: false }).none).toBe(true);
    expect(R.claim(s, { reason: 'npc-loot', ref: 'n2', killed: false }).embers).toBe(200);
  });

  it('chests open once; a "break" chest also refills HP and flasks', () => {
    s.hp = 1; s.flasks = 0;
    R.claim(s, { reason: 'chest', ref: 'c1', refill: true });
    expect(s.hp).toBe(maxHp(s));
    expect(s.flasks).toBe(s.maxFlasks);
    expect(R.claim(s, { reason: 'chest', ref: 'c1', refill: false }).none).toBe(true);
    expect(s.embers).toBe(20);
  });

  it('the Fanged Coffer gives 50 embers and a Skip Flask I (70%) or II (30%)', () => {
    expect(R.claim(s, { reason: 'mimic', ref: 'm1' }, fixed(0.5)).skip).toEqual({ 1: 1 });
    expect(R.claim(s, { reason: 'mimic', ref: 'm2' }, fixed(0.1)).skip).toEqual({ 2: 1 });
  });

  it('bushes: 6% embers, 2% Skip Flask I, otherwise nothing', () => {
    expect(R.claim(s, { reason: 'bush', ref: 'x' }, fixed(0.01, 0.99)).embers).toBe(15);
    expect(R.claim(s, { reason: 'bush', ref: 'x' }, fixed(0.07)).skip).toEqual({ 1: 1 });
    expect(R.claim(s, { reason: 'bush', ref: 'x' }, fixed(0.5)).none).toBe(true);
  });

  it('hidden places: the first trial crossing gives 150, the spirit 600 + Skip Flask II, once each', () => {
    expect(R.claim(s, { reason: 'trial-crossed', ref: 'sky', first: true }).embers).toBe(150);
    expect(R.claim(s, { reason: 'trial-crossed', ref: 'sky', first: false }).none).toBe(true);
    expect(R.claim(s, { reason: 'secret-boss', ref: 'sx', first: true })).toEqual({ embers: 600, skip: { 2: 1 } });
    expect(R.claim(s, { reason: 'secret-boss', ref: 'sx', first: false }).none).toBe(true);
    expect(R.claim(s, { reason: 'trial-pickups', ref: 'sky', coins: 7 }).embers).toBe(21);
  });

  it('duels pay the rival\'s reward; the first win over Recur also gives a Skip Flask II', () => {
    expect(R.claim(s, { reason: 'duel-won', ref: 'recur', reward: 120, first: true })).toEqual({ embers: 120, skip: { 2: 1 } });
    expect(R.claim(s, { reason: 'duel-won', ref: 'recur', reward: 120, first: false })).toEqual({ embers: 120 });
    expect(s.duels.wins).toBe(2);
  });

  it('tending the daily ember gives 20 embers per level and one flask above the maximum', () => {
    s.flasks = 1;
    R.claim(s, { reason: 'ember-tended', ref: 'campfire', level: 3 });
    expect(s.embers).toBe(60);
    expect(s.flasks).toBe(s.maxFlasks + 1);
  });
});

describe('answers', () => {
  it('counts every answer, and gives embers only for right ones', () => {
    R.recordAnswer(s, true, 20);
    R.recordAnswer(s, false, 20);
    expect(s.stats).toMatchObject({ answered: 2, correct: 1 });
    expect(s.embers).toBe(20);
  });
});

describe('death and recovery', () => {
  it('drops carried embers where you fell; an older drop is lost forever', () => {
    s.embers = 300;
    const first = R.die(s, { x: 5, y: 6 }, 'python-core', { x: 32, y: 43 });
    expect(first).toEqual({ dropped: 300, lostForever: 0 });
    expect(s.embers).toBe(0);
    expect(s.drop).toEqual({ x: 5, y: 6, embers: 300, region: 'python-core' });
    expect(s.pos).toEqual({ x: 32, y: 42 });
    s.embers = 50;
    expect(R.die(s, { x: 1, y: 1 }, 'python-core', { x: 32, y: 43 })).toEqual({ dropped: 50, lostForever: 300 });
    expect(s.stats.deaths).toBe(2);
  });

  it('in Hearthwood fainting only sends you to the hearth: embers stay with you', () => {
    s.path = 'forest';
    s.embers = 120; s.hp = 0;
    expect(R.die(s, { x: 5, y: 6 }, 'hw-hollow', { x: 32, y: 43 })).toEqual({ dropped: 0, lostForever: 0 });
    expect(s.embers).toBe(120);
    expect(s.drop ?? null).toBeNull();
    expect(s.hp).toBeGreaterThan(0);
    expect(s.pos).toEqual({ x: 32, y: 42 });
    expect(s.stats.deaths).toBe(1);
  });

  it('recovering the drop gives the embers back once', () => {
    s.drop = { x: 1, y: 1, embers: 77, region: 'python-core' };
    expect(R.recoverDrop(s)).toBe(77);
    expect(R.recoverDrop(s)).toBe(0);
    expect(s.embers).toBe(77);
  });
});

describe('campfire', () => {
  it('resting refills HP and flasks; the compass tops Skip Flasks II up to 3', () => {
    s.hp = 1; s.flasks = 0; s.gear.compass = true; s.skip[2] = 2;
    expect(R.rest(s, { x: 7, y: 26 })).toEqual({ compass: true });
    expect(s.hp).toBe(maxHp(s));
    expect(s.skip[2]).toBe(3);
    expect(R.rest(s, { x: 7, y: 26 })).toEqual({ compass: false });
  });

  it('levelling up costs embers and raises the chosen stat', () => {
    const cost = levelCost(1);
    s.embers = cost - 1;
    expect(R.levelUp(s, 'vigor')).toBe(false);
    s.embers = cost;
    expect(R.levelUp(s, 'vigor')).toBe(true);
    expect(s).toMatchObject({ embers: 0, level: 2, vigor: 2 });
    expect(s.hp).toBe(maxHp(s));
  });
});

describe('consumables and unlocks', () => {
  it('items, skips and flasks cannot go below zero', () => {
    s.items.fifty = 1; s.skip[1] = 0; s.flasks = 0;
    expect(R.useItem(s, 'fifty')).toBe(true);
    expect(R.useItem(s, 'fifty')).toBe(false);
    expect(R.useSkip(s, 1)).toBe(false);
    expect(R.drinkFlask(s, 0.4)).toBe(false);
  });

  it('unlocks are owned once; the satchel and the pack mule add flasks', () => {
    const base = s.maxFlasks;
    expect(R.unlock(s, { kind: 'gear', id: 'satchel', source: 'boss' })).toBe(true);
    expect(R.unlock(s, { kind: 'gear', id: 'satchel', source: 'boss' })).toBe(false);
    R.unlock(s, { kind: 'gear', id: 'pack-mule', source: 'boss' });
    expect(s.maxFlasks).toBe(base + 3);
    expect(R.unlock(s, { kind: 'amulet', id: 'glass', source: 'drop' })).toBe(true);
    expect(R.unlock(s, { kind: 'key', id: 'pyre', source: 'camp:pc-zen' })).toBe(true);
    expect(R.unlock(s, { kind: 'key', id: 'pyre', source: 'camp:pc-zen' })).toBe(false);
    expect(s.keyItems?.pyre).toBe(true);
    expect(s.amulets.glass).toBe(true);
  });
});

describe('review fixes: replays, flasks, phantoms, mid-fight saves', () => {
  it('a boss claimed twice pays only once', () => {
    R.claim(s, { reason: 'boss-defeated', ref: 'pc-boss', field: false });
    expect(R.claim(s, { reason: 'boss-defeated', ref: 'pc-boss', field: false }).none).toBe(true);
    expect(s.embers).toBe(1000);
    expect(s.maxFlasks).toBe(freshState().maxFlasks + 1);
  });

  it('a replayed shrine-medal claim pays nothing for tiers already in the save', () => {
    R.claim(s, { reason: 'shrine-medals', ref: 'g', from: 0, to: 2 });
    expect(s.minis.g.medal).toBe(2);
    const again = R.claim(s, { reason: 'shrine-medals', ref: 'g', from: 0, to: 2 });
    expect(again.embers).toBe(0);
    expect(s.embers).toBe(150);
    expect(s.skip[2]).toBe(1);
    const gold = R.claim(s, { reason: 'shrine-medals', ref: 'g', from: 0, to: 3 });
    expect(gold.skip).toEqual({ 3: 1 });
    expect(gold.embers).toBe(0);
  });

  it('a "break" chest does not take away the daily ember\'s extra flask', () => {
    R.claim(s, { reason: 'ember-tended', ref: 'campfire', level: 1 });
    expect(s.flasks).toBe(s.maxFlasks + 1);
    R.claim(s, { reason: 'chest', ref: 'c9', refill: true });
    expect(s.flasks).toBe(s.maxFlasks + 1);
  });

  it('a phantom answered before it is due keeps its box and wait', () => {
    recordWrong(s, 'q1');
    const due = s.phantoms.q1.due;
    phantomCorrect(s, 'q1');
    expect(s.phantoms.q1).toMatchObject({ box: 0, due });
    s.phantoms.q1.due = Date.now() - 1;
    phantomCorrect(s, 'q1');
    expect(s.phantoms.q1.box).toBe(1);
  });

  it('a save written mid-fight with 0 or negative HP loads with 1 HP', () => {
    const code = (o: unknown) => btoa(JSON.stringify(o));
    expect(importSave(code({ ...freshState(), hp: -12 }))!.hp).toBe(1);
    expect(importSave(code({ ...freshState(), hp: null }))!.hp).toBe(1);
    expect(importSave(code({ ...freshState(), hp: 7 }))!.hp).toBe(7);
  });
});

describe('Hearthwood burrow', () => {
  const forest = () => { const f = freshState('forest'); return f; };
  it('camps, grumps, spirits and shrines give their burrow piece once, never lost', () => {
    const f = forest();
    expect(R.claim(f, { reason: 'camp-cleared', ref: 'hh-basics' }, fixed(0.5)).decor).toEqual(['acorn-lamp']);
    expect(R.claim(f, { reason: 'boss-defeated', ref: 'hh-boss', field: false }).decor).toEqual(['armchair']);
    expect(R.claim(f, { reason: 'secret-boss', ref: 'sx-fw-kettle', first: true }).decor).toEqual(['kettle']);
    expect(R.claim(f, { reason: 'shrine-medals', ref: 'acorn-catch', from: 0, to: 1 }).decor).toEqual(['plant-acorn-catch']);
    expect(R.claim(f, { reason: 'shrine-medals', ref: 'acorn-catch', from: 1, to: 2 }).decor).toBeUndefined();
    expect(Object.keys(f.decor!).sort()).toEqual(['acorn-lamp', 'armchair', 'kettle', 'plant-acorn-catch']);
    R.die(f, { x: 1, y: 1 }, 'hw-hollow', { x: 5, y: 5 });
    expect(f.decor!['acorn-lamp']).toBe(true);
  });

  it('Pythonborne never gets burrow pieces', () => {
    R.claim(s, { reason: 'camp-cleared', ref: 'hh-basics' }, fixed(0.5));
    expect(s.decor ?? {}).toEqual({});
  });

  it('stars come from slips; ★★★ gives the gold gift once', () => {
    const f = forest();
    expect(R.claim(f, { reason: 'help-stars', ref: 'hh-basics', slips: 3 }).stars).toBe(1);
    expect(R.claim(f, { reason: 'help-stars', ref: 'hh-basics', slips: 2 }).stars).toBe(2);
    expect(f.decor?.['acorn-lamp-gold']).toBeUndefined();
    expect(R.claim(f, { reason: 'help-stars', ref: 'hh-basics', slips: 0 })).toEqual({ stars: 3, decor: ['acorn-lamp-gold'] });
    expect(R.claim(f, { reason: 'help-stars', ref: 'hh-basics', slips: 0 }).decor).toBeUndefined();
    R.claim(f, { reason: 'help-stars', ref: 'hh-basics', slips: 5 });
    expect(f.helpStars!['hh-basics']).toBe(3); // best is kept
  });

  it('an old save loads with an empty burrow', () => {
    const old = { ...freshState('forest') } as Record<string, unknown>;
    delete old.decor; delete old.burrow; delete old.helpStars;
    const loaded = importSave(exportSave(old as unknown as SaveState));
    expect(loaded?.decor).toEqual({});
    expect(loaded?.burrow).toEqual({ placed: {} });
  });

  it('placing only accepts owned items in a matching spot', () => {
    const f = forest();
    expect(placeDecor(f, 'table', 'teacup')).toBe(true);          // starting item
    expect(placeDecor(f, 'table', 'acorn-lamp')).toBe(false);     // not owned yet
    f.decor = { 'acorn-lamp': true, 'armchair': true };
    expect(placeDecor(f, 'wall-1', 'acorn-lamp')).toBe(false);    // a lamp doesn't hang on the wall
    expect(placeDecor(f, 'table', 'acorn-lamp')).toBe(true);
    expect(placeDecor(f, 'floor-l', 'armchair')).toBe(true);
    expect(placeDecor(f, 'floor-r', 'armchair')).toBe(true);      // moving it, not copying it
    expect(f.burrow!.placed).toEqual({ table: 'acorn-lamp', 'floor-r': 'armchair' });
    expect(placeDecor(f, 'nowhere', 'teacup')).toBe(false);
  });

  it('resting in a furnished burrow makes you well rested: +10% embers for 20 right answers', () => {
    const f = forest();
    expect(R.rest(f, { x: 1, y: 1 }).wellRested).toBeFalsy();
    f.decor = Object.fromEntries(DECOR.map(d => [d.id, true as const]));
    for (const r of ROOM_SLOTS.slice(0, 10)) placeDecor(f, r.id, DECOR.find(d => d.slot === r.slot && !Object.values(f.burrow?.placed ?? {}).includes(d.id))!.id);
    expect(R.rest(f, { x: 1, y: 1 }).wellRested).toBe(true);
    const e = f.embers;
    R.recordAnswer(f, true, 10);
    expect(f.embers - e).toBe(11);
    expect(f.wellRested).toBe(19);
  });
});

describe('recently asked questions', () => {
  const q = (id: string) => ({ id });
  it('puts questions asked in the last 36 hours last, longest ago first', () => {
    const s = freshState('forest');
    const now = 1_000_000_000_000;
    markAsked(s, 'b', now - 2 * 3600e3);
    markAsked(s, 'a', now - 10 * 3600e3);
    markAsked(s, 'c', now - 40 * 3600e3); // its wait is over
    expect(freshFirst(s, [q('a'), q('b'), q('c'), q('d')], now).map(x => x.id)).toEqual(['c', 'd', 'a', 'b']);
    expect(askedRecently(s, 'a', now)).toBe(true);
    expect(askedRecently(s, 'c', now)).toBe(false);
  });
  it('leaves recent questions out while there are enough fresh ones, and refills when there are not', () => {
    const s = freshState('forest');
    const now = 1_000_000_000_000;
    markAsked(s, 'a', now - 1000);
    markAsked(s, 'b', now - 2000);
    const pool = [q('a'), q('b'), q('c'), q('d')];
    expect(preferFresh(s, pool, 2, now).map(x => x.id)).toEqual(['c', 'd']);
    expect(preferFresh(s, pool, 3, now).map(x => x.id)).toEqual(['c', 'd', 'b']);
  });
  it('forgets old entries so the save stays small', () => {
    const s = freshState('forest');
    const now = 1_000_000_000_000;
    for (let i = 0; i < 401; i++) markAsked(s, 'old' + i, now - 50 * 3600e3);
    markAsked(s, 'new', now);
    expect(Object.keys(s.recent!)).toEqual(['new']);
  });
});
