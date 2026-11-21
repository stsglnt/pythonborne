// "Path of the Full-Stack": you start as a frontend developer (Angular + TypeScript) and earn
// backend gear as you clear sections. Gear is drawn on your character (map + arena) and has a
// small effect tied to what you learned.

import type { SaveState } from './state';
import { strip, type Palette } from '../art/pixel';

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

export const owned = (s: SaveState, id: string) => !!s.gear?.[id];

/** Grants gear whose conditions are met. Returns the newly earned items. */
export function checkGear(s: SaveState): GearDef[] {
  s.gear ??= {};
  const earned: GearDef[] = [];
  for (const g of GEAR) {
    if (s.gear[g.id]) continue;
    let ok = false;
    if (g.unlock === 'start') ok = true;
    else if ('quest' in g.unlock) ok = !!s.quests[g.unlock.quest]?.cleared;
    else if ('boss' in g.unlock) ok = !!s.bosses[g.unlock.boss]?.defeated;
    if (!ok) continue;
    s.gear[g.id] = true;
    if (g.id === 'satchel') s.maxFlasks++;
    if (g.id === 'pack-mule') s.maxFlasks += 2;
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

export function makeGearStrip(id: string): HTMLCanvasElement | null {
  const l = LAYERS[id];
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
