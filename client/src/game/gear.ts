// "Path of the Full-Stack": you start as a frontend developer (Angular + TypeScript) and earn
// backend gear as you clear sections. Gear is drawn on your character (map + arena) and has a
// small effect tied to what you learned.

import type { SaveState } from './state';
import { unlock } from './rules';
import { strip, type Palette } from '../art/pixel';
import { activePath } from '../content';

export type Unlock = { quest: string } | { boss: string } | { region: string };
export interface GearDef {
  id: string;
  name: string;
  slot: 'cape' | 'head' | 'offhand' | 'belt' | 'weapon' | 'companion' | 'feet' | 'body';
  /** How it's earned; "region" = a future region, shown locked */
  unlock: Unlock | 'start';
  how: string;
  effect: string;
  lore: string;
}

export const GEAR: GearDef[] = [
  { id: 'frontend-cape', name: 'Frontend Cape', slot: 'cape', unlock: 'start', how: 'Your origin',
    effect: 'None. It reminds you where you came from.', lore: 'Woven from components, templates and strict TypeScript. You know the browser inside out. Now you want to know what happens behind the API.' },
  { id: 'try-shield', name: 'Try/Except Shield', slot: 'offhand', unlock: { quest: 'pc-exc' }, how: 'Clear the Traceback Troll (exceptions, files & I/O)',
    effect: 'Catches the first wrong answer of every battle.', lore: 'Errors should never pass silently, but they don\'t have to hit you either.' },
  { id: 'satchel', name: "Collector's Satchel", slot: 'belt', unlock: { boss: 'pc-hoarder' }, how: 'Fell the Hoarder (data structures)',
    effect: '+1 flask.', lore: 'Lists, dicts and sets, packed by reference. Mind the aliasing.' },
  { id: 'py-hat', name: 'Pythonista Hat', slot: 'head', unlock: { boss: 'pc-ouroboros' }, how: 'Fell Ouroboros (Python Core)',
    effect: '+10% embers from every correct answer. Also unlocks the hat in your wardrobe.', lore: 'Blue and gold. Proof you speak Python, not just read it.' },
  { id: 'steed', name: 'Yieldmane', slot: 'companion', unlock: { boss: 'pc-ouroboros' }, how: 'Fell Ouroboros (Python Core)',
    effect: 'A spectral steed. Press H to ride: almost twice as fast.', lore: 'It appears when you need to iterate over great distances.' },
  { id: 'dragon', name: 'Ashwing', slot: 'companion', unlock: { boss: 'pc-wyrm' }, how: 'Find the hidden grove in the Cradle and fell Pyrrhax',
    effect: 'A young dragon. Press F to fly: three times faster, over trees, water and walls.', lore: 'Hatched from the embers of a gotcha nobody saw coming.' },
  { id: 'decorator-cloak', name: 'Decorator Cloak', slot: 'body', unlock: { boss: 'dp-boss' }, how: 'Fell Metamora (Deep Python)',
    effect: '+10% damage against bosses: it wraps every strike.', lore: '@functools.wraps keeps your name intact underneath.' },
  { id: 'messenger-boots', name: 'Messenger Boots', slot: 'feet', unlock: { boss: 'ws-boss' }, how: 'Fell Restorius (Web Services)',
    effect: 'Walk 20% faster.', lore: 'Request, response, repeat. Stateless and quick.' },
  { id: 'fastapi-staff', name: 'Staff of Swift Routes', slot: 'weapon', unlock: { boss: 'fa-boss' }, how: 'Fell Routhgar (FastAPI)',
    effect: 'Critical hits after 2 correct answers in a row instead of 3.', lore: 'Lightning-tipped. Type hints become spells; Depends() channels them.' },
  { id: 'pack-mule', name: 'Pack Mule', slot: 'companion', unlock: { boss: 'db-boss' }, how: 'Fell the Deadlock Twins (SQL)',
    effect: 'A companion that follows you and carries +2 flasks.', lore: 'Everything in its proper table. Normalized, indexed, never loses a thing (ACID).' },
  { id: 'replica-amulet', name: 'Replica Amulet', slot: 'body', unlock: { boss: 'ns-boss' }, how: 'Fell Shardalis (NoSQL)',
    effect: 'Every battle starts with a Ward already active.', lore: 'A copy of you stands ready on another node.' },
  { id: 'lantern', name: 'Lantern of Coverage', slot: 'offhand', unlock: { boss: 'tl-boss' }, how: 'Fell the Flaky Colossus (Testing)',
    effect: 'Hollow trees glitter so you can find hidden loot.', lore: '100% coverage does not mean bug-free, but it does light the way.' },
  { id: 'compass', name: 'Architect\'s Compass', slot: 'offhand', unlock: { boss: 'ds-boss' }, how: 'Fell Solidra (Design)',
    effect: 'Resting at a campfire grants a Skip Flask II (up to 3).', lore: 'It always points away from the God object.' },
  { id: 'fullstack-armor', name: 'Full-Stack Armor', slot: 'body', unlock: { boss: 'sk-boss' }, how: 'Fell Nimbrax (Networking, Cloud & Security)',
    effect: 'Unlocks the Full-Stack Armor look. You are the full stack now.', lore: 'Angular in one hand, FastAPI in the other, a database at your back.' },
  { id: 'golden-sword', name: 'Golden Blade of the Full Stack', slot: 'weapon', unlock: { region: 'the-end' }, how: 'Fell every great enemy',
    effect: 'Your sword sweeps twice as wide and leaves a golden glow.', lore: 'Forged from every question you answered and every death you rose from.' },
];


/**
 * The Angular path's gear: the same ids (so every effect works unchanged), but its own names,
 * unlocks and art. A hunter's kit, earned land by land in the lamplit city.
 */
export const GEAR_ANGULAR: GearDef[] = [
  { id: 'frontend-cape', name: 'Backend Mantle', slot: 'cape', unlock: 'start', how: 'Your origin',
    effect: 'None. It reminds you where you came from.', lore: 'Stitched from routes, schemas and SQL. You know what the server sends. Now you want to know what the browser does with it.' },
  { id: 'try-shield', name: 'Parrying Pistol', slot: 'offhand', unlock: { quest: 'js-async' }, how: 'Clear the camp of promises and the event loop',
    effect: 'Catches the first wrong answer of every battle.', lore: 'A .catch() fired at the right moment turns a rejection into an opening.' },
  { id: 'satchel', name: 'Vial Bandolier', slot: 'belt', unlock: { boss: 'js-coercer' }, how: 'Fell the Coercer (types and coercion)',
    effect: '+1 flask.', lore: 'Every vial strictly equal to the last. No coercion, no surprises.' },
  { id: 'py-hat', name: 'Lamplighter\'s Tricorn', slot: 'head', unlock: { boss: 'js-boss' }, how: 'Fell Vicar Hoistwell (the Lamplit Ward)',
    effect: '+10% embers from every correct answer. Also unlocks the tricorn in your wardrobe.', lore: 'Three corners, like the three parts of a for loop. Proof you speak JavaScript, not just copy it.' },
  { id: 'steed', name: 'Hollowhoof', slot: 'companion', unlock: { boss: 'js-boss' }, how: 'Fell Vicar Hoistwell (the Lamplit Ward)',
    effect: 'A black carriage-horse. Press H to ride: almost twice as fast.', lore: 'It pulls the night carriage through every street of the city, never waiting on a callback.' },
  { id: 'dragon', name: 'Lampwing', slot: 'companion', unlock: { boss: 'js-leech' }, how: 'Find the hidden grove in the Lamplit Ward and fell the Main-Thread Leech',
    effect: 'A pale winged beast. Press F to fly: three times faster, over roofs, water and walls.', lore: 'Freed from the Leech, it never blocks again. It flies off the main thread entirely.' },
  { id: 'decorator-cloak', name: 'Cloak of Decorators', slot: 'body', unlock: { boss: 'ts-boss' }, how: 'Fell Bishop Narrowmere (TypeScript)',
    effect: '+10% damage against bosses: it wraps every strike.', lore: 'Embroidered with @Component and @Injectable. Metadata, worn on the outside.' },
  { id: 'messenger-boots', name: 'Reflowless Boots', slot: 'feet', unlock: { boss: 'hc-boss' }, how: 'Fell the Painter of Reflows (HTML and CSS)',
    effect: 'Walk 20% faster.', lore: 'Their steps change only transform and opacity, so nothing is laid out twice.' },
  { id: 'fastapi-staff', name: 'Signal Scepter', slot: 'weapon', unlock: { boss: 'ng-boss' }, how: 'Fell Saint Zoneward (Angular)',
    effect: 'Critical hits after 2 correct answers in a row instead of 3.', lore: 'Change one thing and only what depends on it moves. No zone has to wake the whole cathedral.' },
  { id: 'pack-mule', name: 'Replay Hound', slot: 'companion', unlock: { boss: 'rx-boss' }, how: 'Fell the Tide That Never Completes (reactivity)',
    effect: 'A companion that follows you and carries +2 flasks.', lore: 'Late to the hunt? It remembers the last scent and hands it to every new subscriber.' },
  { id: 'replica-amulet', name: 'Preflight Charm', slot: 'body', unlock: { boss: 'wp-boss' }, how: 'Fell the Harbormaster of the Preflight (the network)',
    effect: 'Every battle starts with a Ward already active.', lore: 'It asks OPTIONS before anything dangerous is allowed through.' },
  { id: 'lantern', name: 'Examiner\'s Lamp', slot: 'offhand', unlock: { boss: 'qa-boss' }, how: 'Fell the Flaky One (testing)',
    effect: 'Hollow trees glitter so you can find hidden loot.', lore: 'Under its light, a test that passes for the wrong reason casts no shadow.' },
  { id: 'compass', name: 'Astral Astrolabe', slot: 'offhand', unlock: { boss: 'ar-boss' }, how: 'Fell the Astral Architect (architecture)',
    effect: 'Resting at a campfire grants a Skip Flask II (up to 3).', lore: 'Its rings turn like modules with clean boundaries: each in its own orbit.' },
  { id: 'fullstack-armor', name: 'Full-Stack Hunter\'s Garb', slot: 'body', unlock: { boss: 'ar-boss' }, how: 'Fell the Astral Architect (architecture)',
    effect: 'Unlocks the Hunter\'s Garb look. You are the full stack now.', lore: 'A browser in one hand, the server in the other. Nothing between them is a mystery any more.' },
  { id: 'golden-sword', name: 'Moonlit Blade of the Full Stack', slot: 'weapon', unlock: { region: 'the-end' }, how: 'Fell every great enemy of the city',
    effect: 'Your sword sweeps twice as wide and leaves a pale glow.', lore: 'Tempered in every question you answered under the red moon.' },
];
/** the gear of the path being played */
export const gearList = (): GearDef[] => (activePath() === 'angular' ? GEAR_ANGULAR : GEAR);
/** texture key for a gear layer on the path being played */
export const gearTex = (id: string) => (activePath() === 'angular' ? 'gear-ng-' : 'gear-') + id;

export const owned = (s: SaveState, id: string) => !!s.gear?.[id];

/** Grants gear whose conditions are met. Returns the newly earned items. */
export function checkGear(s: SaveState): GearDef[] {
  s.gear ??= {};
  const earned: GearDef[] = [];
  for (const g of gearList()) {
    if (s.gear[g.id]) continue;
    let ok = false;
    if (g.unlock === 'start') ok = true;
    else if ('quest' in g.unlock) ok = !!s.quests[g.unlock.quest]?.cleared;
    else if ('boss' in g.unlock) ok = !!s.bosses[g.unlock.boss]?.defeated;
    if (!ok) continue;
    unlock(s, { kind: 'gear', id: g.id, source: 'boss' });
    if (g.unlock !== 'start') earned.push(g);
  }
  return earned;
}

// ---------- overlay art (8 frames, same order as the hero strip) ----------
const pal: Palette = {
  k: '#151018', b: '#3a6ea8', B: '#5a90c8', y: '#f0c840', S: '#d0d8e4', s: '#8b9bb4', d: '#5a6988', w: '#8a5a2e', W: '#b07a40', r: '#c0392b',
};
const pad = (rows: string[], top: number) => [...Array(top).fill('................'), ...rows];

const hat = {
  down: ['......kkkk......', '....kkbyybkk....', '...kbBbyybbbk...', '..kkkkkkkkkkkk..'],
  up: ['......kkkk......', '....kkbbbbkk....', '...kbBbbbbbbk...', '..kkkkkkkkkkkk..'],
  side: ['.......kkkk.....', '.....kkbyybk....', '....kbBbyybbk...', '...kkkkkkkkkkkk.'],
};
const shield = {
  down: pad(['...........kkkkk', '...........kSySk', '...........ksysk', '...........ksssk', '...........ksyk.', '............kk..'], 7),
  up: pad(['kkkkk...........', 'kssSk...........', 'kdddk...........', 'ksssk...........', '.kssk...........', '..kk............'], 7),
  side: pad(['...kkk..........', '..kSsk..........', '..kssk..........', '..kssk..........', '...kk...........'], 7),
};
const satchel = {
  down: pad(['..kkk...........', '.kwWwk..........', '.kwwwk..........', '..kkk...........'], 9),
  up: pad(['...........kkk..', '..........kwWwk.', '..........kwwwk.', '...........kkk..'], 9),
  side: pad(['.........kkk....', '........kwWwk...', '........kwwwk...', '.........kkk....'], 9),
};
const LAYERS: Record<string, { down: string[]; up: string[]; side: string[] }> = { 'py-hat': hat, 'try-shield': shield, satchel };
// the Angular path: a flintlock in the off hand, a bandolier of red vials
const pistol = {
  down: pad(['............kkk.', '...........kSSSk', '..........kwkkk.', '..........kwk...', '...........k....'], 8),
  up: pad(['.kkk............', 'kSSSk...........', '.kkkwk..........', '...kwk..........', '....k...........'], 8),
  side: pad(['..kkkkk.........', '.kSSSSSk........', '..kkkwwk........', '.....kwk........', '......k.........'], 8),
};
const vials = {
  down: pad(['..kkkkkkkkkkkk..', '..kwrkrkrkrkwk..', '...k.k.k.k.k....'], 9),
  up: pad(['..kkkkkkkkkkkk..', '..kwwwwwwwwwwk..'], 9),
  side: pad(['....kkkkkkkk....', '....kwrkrkrk....', '.....k.k.k......'], 9),
};
const LAYERS_NG: Record<string, { down: string[]; up: string[]; side: string[] }> = { 'try-shield': pistol, satchel: vials };

export function makeGearStrip(id: string, path: 'python' | 'angular' = 'python'): HTMLCanvasElement | null {
  const l = (path === 'angular' ? LAYERS_NG : LAYERS)[id];
  if (!l) return null;
  return strip([
    { rows: l.down }, { rows: l.down }, { rows: l.up }, { rows: l.up },
    { rows: l.side }, { rows: l.side }, { rows: l.side, flip: true }, { rows: l.side, flip: true },
  ], pal);
}

/** Layers drawn on the hero, in draw order. 'behindSide': drawn under the body when facing sideways. */
export const LAYER_ORDER: { id: string; behindSide?: boolean }[] = [
  { id: 'satchel' }, { id: 'try-shield', behindSide: true },
];
