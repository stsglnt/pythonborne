// Hearthwood's Burrow: the furniture, plants and pictures you collect by helping neighbours.
// Pure data and helpers (no Phaser, no DOM): rules.ts grants items, ui/burrow.ts shows them.
// Spec: docs/implementation-specs/003-hearthwood-helping.md section 8.
import type { SaveState } from './state';

/** what kind of spot an item fits in the room */
export type DecorSlot = 'wall' | 'window' | 'floor' | 'rug' | 'table' | 'mantel' | 'garden';
export interface DecorItem {
  id: string; name: string; line: string; slot: DecorSlot;
  /** what gives it: a camp, boss, spirit or shrine id; 'start' for the starting items */
  from: string;
  /** the golden-trim copy given for a ★★★ help (id is `<base>-gold`) */
  gold?: boolean;
}

/** the room's fixed spots, in drawing order */
export const ROOM_SLOTS: { id: string; slot: DecorSlot; label: string }[] = [
  { id: 'wall-1', slot: 'wall', label: 'Back wall, left' }, { id: 'wall-2', slot: 'wall', label: 'Back wall, middle' }, { id: 'wall-3', slot: 'wall', label: 'Back wall, right' },
  { id: 'window', slot: 'window', label: 'Window' },
  { id: 'mantel-1', slot: 'mantel', label: 'Mantel, left' }, { id: 'mantel-2', slot: 'mantel', label: 'Mantel, right' },
  { id: 'floor-l', slot: 'floor', label: 'Floor, left' }, { id: 'floor-r', slot: 'floor', label: 'Floor, right' },
  { id: 'rug', slot: 'rug', label: 'Rug' }, { id: 'table', slot: 'table', label: 'Table' },
  { id: 'garden-1', slot: 'garden', label: 'Garden, left' }, { id: 'garden-2', slot: 'garden', label: 'Garden, middle' }, { id: 'garden-3', slot: 'garden', label: 'Garden, right' },
];

const BASE: DecorItem[] = [
  // starting items
  { id: 'little-bed', name: 'Little Bed', line: 'A patchwork quilt and a pillow that smells of hay.', slot: 'floor', from: 'start' },
  { id: 'rag-rug', name: 'Rag Rug', line: 'Braided from old scarves. Warm under your paws.', slot: 'rug', from: 'start' },
  { id: 'teacup', name: 'Chipped Teacup', line: 'Your favourite. The chip is on the side you never drink from.', slot: 'table', from: 'start' },
  // neighbour gifts (camps)
  { id: 'acorn-lamp', name: 'Acorn Lamp', line: 'Pip carved it from the biggest acorn in her pantry.', slot: 'table', from: 'hh-basics' },
  { id: 'key-rack', name: 'Key Rack', line: 'Every key on its own hook, every hook labelled.', slot: 'wall', from: 'hh-funcs' },
  { id: 'workbench', name: 'Little Workbench', line: 'Sir Tidy insists the tools face the same way.', slot: 'floor', from: 'hh-idioms' },
  { id: 'postcard-wall', name: 'Postcard Wall', line: 'Greetings from lands with very different words for "hello".', slot: 'wall', from: 'hh-langs' },
  { id: 'twine-ball', name: 'Ball of Twine', line: 'Neatly wound. Not a single knot left.', slot: 'mantel', from: 'hh-git' },
  { id: 'paper-mobile', name: 'Paper Mobile', line: 'Many small parts, each one turning on its own.', slot: 'wall', from: 'lm-react' },
  { id: 'window-box', name: 'Window Box', line: 'Hook remembers which flower was planted where.', slot: 'window', from: 'lm-hooks' },
  { id: 'green-lantern', name: 'Green Lantern', line: 'Glimmer lit it with a single word.', slot: 'mantel', from: 'lm-angular' },
  { id: 'toy-boat', name: 'Toy Boat', line: 'It won the race on a perfectly still pond.', slot: 'mantel', from: 'lm-signals' },
  { id: 'lilypad-rug', name: 'Lily-pad Rug', line: 'Checked plank by plank, and very soft.', slot: 'rug', from: 'lm-tests' },
  { id: 'ledger-shelf', name: 'Ledger Shelf', line: 'Rows and columns, all in order.', slot: 'wall', from: 'rc-sql' },
  { id: 'card-catalogue', name: 'Card Catalogue', line: 'Find any page in a blink. Echo counts the drawers twice.', slot: 'floor', from: 'rc-pg' },
  { id: 'cold-box', name: 'Cold Box', line: 'Only fresh snacks inside. Old ones are let go, on purpose.', slot: 'floor', from: 'rc-cache' },
  { id: 'message-bottle', name: 'Message Bottle', line: 'A note waits inside until someone is ready to read it.', slot: 'mantel', from: 'rc-queues' },
  { id: 'tunnel-map', name: 'Tunnel Map', line: 'Every signpost points the right way now.', slot: 'wall', from: 'rc-design' },
  { id: 'crate-table', name: 'Packing Crate Table', line: 'Barnaby packed it so well it became furniture.', slot: 'floor', from: 'wh-docker' },
  { id: 'tiny-windmill', name: 'Tiny Windmill', line: 'Turns by itself. If it stops, another one starts.', slot: 'table', from: 'wh-k8s' },
  { id: 'weathervane', name: 'Weathervane', line: 'Points where the wind is going, not where it was.', slot: 'window', from: 'wh-ops' },
  { id: 'owl-inkpot', name: 'Owl Inkpot', line: 'Hoot says it guesses the next word before you write it.', slot: 'table', from: 'wh-llm' },
  { id: 'windup-robot', name: 'Wind-up Robot', line: 'Freshly tuned. It waves when you come home.', slot: 'table', from: 'wh-ai' },
  // grumps (bosses)
  { id: 'hedgehog-doorstop', name: 'Hedgehog Doorstop', line: 'Thistlewick posed for it. Prickly, but holds the door.', slot: 'mantel', from: 'hh-tangle' },
  { id: 'armchair', name: 'Armchair', line: 'Bramwell\'s old chair. He says it was "in the way". It wasn\'t.', slot: 'floor', from: 'hh-boss' },
  { id: 'firefly-jar', name: 'Firefly Jar', line: 'A steady glow, every single night.', slot: 'table', from: 'lm-flaky' },
  { id: 'lantern-string', name: 'Lantern String', line: 'From the fair. Every lantern works.', slot: 'window', from: 'lm-boss' },
  { id: 'pond-jar', name: 'Pond Jar', line: 'A tiny pond with a tiny croak in it.', slot: 'table', from: 'rc-croak' },
  { id: 'bookcase', name: 'Bookcase', line: 'Grandmother Morel filled it with the books she remembers best.', slot: 'floor', from: 'rc-boss' },
  { id: 'owl-pillow', name: 'Owl Pillow', line: 'Professor Hoot\'s spare. It thinks out loud, quietly.', slot: 'floor', from: 'wh-hoot' },
  { id: 'sky-window', name: 'Window to the Sky', line: 'Captain Nimbus\'s porthole. The cloud-ships sail past it.', slot: 'window', from: 'wh-boss' },
  // glade spirits
  { id: 'kettle', name: 'Kettle', line: 'Knows exactly when to stop.', slot: 'table', from: 'sx-fw-kettle' },
  { id: 'door-mirror', name: 'Round Door Mirror', line: 'There is room in it for everyone.', slot: 'wall', from: 'sx-fw-door' },
  { id: 'reading-nook', name: 'Reading Nook', line: 'A cushion, a lamp, and everything you have learned.', slot: 'floor', from: 'sx-fw-ledger' },
  { id: 'lighthouse-lamp', name: 'Lighthouse Lamp', line: 'A small light that watches over the whole room.', slot: 'mantel', from: 'sx-fw-lighthouse' },
  // shrine plants (one per shrine; it grows with your medal: seedling, bush, flowering)
  { id: 'plant-acorn-catch', name: 'Oak Sapling', line: 'From the Shrine of the Falling Acorns.', slot: 'garden', from: 'acorn-catch' },
  { id: 'plant-toadstool-pairs', name: 'Toadstool Ring', line: 'From the Shrine of the Toadstool Ring.', slot: 'garden', from: 'toadstool-pairs' },
  { id: 'plant-firefly-jars', name: 'Glowberry Bush', line: 'From the Shrine of the Firefly Jars.', slot: 'garden', from: 'firefly-jars' },
  { id: 'plant-petal-drift', name: 'Painted Daisies', line: 'From the Shrine of the Painted Wings.', slot: 'garden', from: 'petal-drift' },
  { id: 'plant-pantry-sort', name: 'Herb Pot', line: 'From the Shrine of the Pantry Shelves.', slot: 'garden', from: 'pantry-sort' },
  { id: 'plant-glowworm', name: 'Glow Fern', line: 'From the Shrine of the Glowworm.', slot: 'garden', from: 'glowworm' },
  { id: 'plant-kite-day', name: 'Windflowers', line: 'From the Shrine of the High Kites.', slot: 'garden', from: 'kite-day' },
  { id: 'plant-crate-stack', name: 'Climbing Bean', line: 'From the Shrine of the Stacked Crates.', slot: 'garden', from: 'crate-stack' },
];

/** camps and grumps also have a golden-trim copy for a ★★★ help */
const GOLDABLE = new Set(BASE.filter(d => /^(hh|lm|rc|wh)-/.test(d.from)).map(d => d.id));
export const DECOR: DecorItem[] = [
  ...BASE,
  ...BASE.filter(d => GOLDABLE.has(d.id)).map(d => ({ ...d, id: d.id + '-gold', name: 'Golden ' + d.name, line: d.line + ' This one has a golden trim: helped without a single slip.', gold: true })),
];
export const DECOR_BY_ID: Record<string, DecorItem> = Object.fromEntries(DECOR.map(d => [d.id, d]));
const GIFT_OF: Record<string, string> = Object.fromEntries(BASE.filter(d => d.from !== 'start').map(d => [d.from, d.id]));

/** the burrow piece a camp, boss, spirit or shrine gives (undefined when it gives none) */
export const giftFor = (ref: string): string | undefined => GIFT_OF[ref];
/** the golden copy of a gift, when there is one */
export const goldOf = (id: string): string | undefined => GOLDABLE.has(id) ? id + '-gold' : undefined;
export const STARTERS = BASE.filter(d => d.from === 'start').map(d => d.id);

/** starting items are always yours */
export function ownsDecor(s: SaveState, id: string): boolean {
  return STARTERS.includes(id) || !!s.decor?.[id];
}
export function ownedDecor(s: SaveState): DecorItem[] {
  return DECOR.filter(d => ownsDecor(s, d.id));
}
/** how many spots hold an item you own (for "Well rested") */
export function placedCount(s: SaveState): number {
  const placed = s.burrow?.placed ?? {};
  return ROOM_SLOTS.filter(r => placed[r.id] && ownsDecor(s, placed[r.id]) && DECOR_BY_ID[placed[r.id]]?.slot === r.slot).length;
}
/** put an item in a spot: only items you own, only in a spot of their kind, never the same item twice */
export function placeDecor(s: SaveState, slotId: string, itemId: string | null): boolean {
  const spot = ROOM_SLOTS.find(r => r.id === slotId);
  if (!spot) return false;
  s.burrow = s.burrow ?? { placed: {} };
  if (itemId === null) { delete s.burrow.placed[slotId]; return true; }
  const item = DECOR_BY_ID[itemId];
  if (!item || item.slot !== spot.slot || !ownsDecor(s, itemId)) return false;
  for (const [k, v] of Object.entries(s.burrow.placed)) if (v === itemId) delete s.burrow.placed[k];
  s.burrow.placed[slotId] = itemId;
  return true;
}

/** stars for a finished help: no slips ★★★, one or two ★★, more ★ */
export const starsFor = (slips: number): 1 | 2 | 3 => slips <= 0 ? 3 : slips <= 2 ? 2 : 1;
export const WELL_RESTED_MIN = 10;
export const WELL_RESTED_ANSWERS = 20;
