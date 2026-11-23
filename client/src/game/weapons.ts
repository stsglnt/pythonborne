// Weapon arts: how your swing looks on the map. Every weapon you earn changes the slash: blades cut
// arcs, axes chop with sparks, daggers strike twice, spears thrust, and staffs and rods cast (a
// magic circle, a bolt of lightning). Purely visual, like the wardrobe: which one you hold is
// `look.weapon`, and a weapon is yours once its condition is met in the path's save (bosses felled,
// gear owned, forge level), so nothing new is stored and nothing can be lost.
import type { SaveState } from './state';
import { activePath } from '../content';

export type SwingKind = 'arc' | 'heavy' | 'twin' | 'thrust' | 'arcane' | 'lightning' | 'crescent';
export interface WeaponArt {
  id: string;
  name: string;
  /** what it is, shown in the wardrobe */
  desc: string;
  kind: SwingKind;
  /** main colour, highlight, particle colour */
  colors: [number, number, number];
  /** which path's save earns it; missing = any path of Pythonborne */
  path?: 'python' | 'angular' | 'llm';
  unlock?: { boss?: string; gear?: string; forge?: number; hint: string };
  /** staffs and rods: drawn as a magic cast rather than a cut */
  magic?: boolean;
}

export const WEAPONS: WeaponArt[] = [
  { id: 'steel', name: 'Steel Sword', desc: 'Your first blade. A clean, pale arc.', kind: 'arc', colors: [0xffffff, 0xd8e4ff, 0x8ab0e0] },
  { id: 'tempered', name: 'Tempered Blade', desc: 'Tempered at the forge until it hums. Its arc glows blue and throws sparks.', kind: 'arc', colors: [0x7ad8ff, 0xd8f4ff, 0x9ae8ff],
    unlock: { forge: 3, hint: 'Temper your weapon to +3 at the forge' } },
  { id: 'golden', name: 'Golden Blade', desc: 'The blade of the finale. A wide, golden sweep.', kind: 'arc', colors: [0xffd84a, 0xfff0a0, 0xffe070],
    unlock: { gear: 'golden-sword', hint: 'Fell every great enemy of the path' } },
  { id: 'staff', name: 'Staff of the Path', desc: 'The staff (or baton) a great enemy left behind. It casts a ring of runes instead of cutting.', kind: 'arcane', colors: [0xb07ad8, 0xe8d0ff, 0x8ab0ff], magic: true,
    unlock: { gear: 'fastapi-staff', hint: 'Earn the staff of this path from its great enemy' } },
  // ── the Python Path ──
  { id: 'ember-axe', name: 'Ember Axe of the Hoarder', desc: 'Heavy and hot. It comes down in one chop and the embers fly.', kind: 'heavy', colors: [0xff7a30, 0xffd080, 0xffa040], path: 'python',
    unlock: { boss: 'pc-hoarder', hint: 'Fell the Hoarder' } },
  { id: 'serpent-fangs', name: 'Fangs of Ouroboros', desc: 'Two curved daggers, blue and gold. They strike twice before the first cut has faded.', kind: 'twin', colors: [0x5a90c8, 0xf0c840, 0xb0d0ff], path: 'python',
    unlock: { boss: 'pc-ouroboros', hint: 'Fell Ouroboros' } },
  { id: 'moon-scythe', name: 'Metamora\'s Moon Scythe', desc: 'A crescent of starlight that wraps around you.', kind: 'crescent', colors: [0x9a7aff, 0xe0d8ff, 0xc0a8ff], path: 'python',
    unlock: { boss: 'dp-boss', hint: 'Fell Metamora' } },
  { id: 'frost-spear', name: 'Frost Spear of the Shards', desc: 'A long thrust that leaves a trail of ice crystals.', kind: 'thrust', colors: [0xa8e8ff, 0xffffff, 0xd0f4ff], path: 'python',
    unlock: { boss: 'ns-boss', hint: 'Fell Shardalis' } },
  { id: 'storm-rod', name: 'Nimbrax\'s Storm Rod', desc: 'A rod of cloud-iron. It calls a short bolt of lightning down in front of you.', kind: 'lightning', colors: [0xc8a0ff, 0xffffff, 0x9ad8ff], path: 'python', magic: true,
    unlock: { boss: 'sk-boss', hint: 'Fell Nimbrax' } },
  // ── the Angular Path ──
  { id: 'ng-cleaver', name: 'The Coercer\'s Cleaver', desc: 'A butcher\'s blade. Every chop spills crimson sparks.', kind: 'heavy', colors: [0xd03040, 0xff9a8a, 0xff5050], path: 'angular',
    unlock: { boss: 'js-coercer', hint: 'Fell the Coercer' } },
  { id: 'ng-rapier', name: 'Hoistwell\'s Rapier', desc: 'Thin and silver. It lunges straight ahead.', kind: 'thrust', colors: [0xe8e8f0, 0xffffff, 0xc8c8d8], path: 'angular',
    unlock: { boss: 'js-boss', hint: 'Fell Vicar Hoistwell' } },
  { id: 'ng-censer', name: 'Saint Zoneward\'s Censer', desc: 'A swinging censer on a chain. It casts a ring of pale holy smoke.', kind: 'arcane', colors: [0xf0e0a0, 0xffffff, 0xd8c890], path: 'angular', magic: true,
    unlock: { boss: 'ng-boss', hint: 'Fell Saint Zoneward' } },
  { id: 'ng-scythe', name: 'Scythe of the Waning Moon', desc: 'The hunter\'s scythe. A pale crescent under the red moon.', kind: 'crescent', colors: [0xf0ead8, 0xffffff, 0xd84050], path: 'angular',
    unlock: { boss: 'ar-boss', hint: 'Fell the Astral Architect' } },
  // ── the Neon Path ──
  { id: 'ai-knives', name: 'Hawker\'s Twin Knives', desc: 'Two amber knives that cut twice for the price of one.', kind: 'twin', colors: [0xffb040, 0xfff0c0, 0xffd080], path: 'llm',
    unlock: { boss: 'nr-hawker', hint: 'Fell the Token Hawker' } },
  { id: 'ai-katana', name: 'Mirrorface\'s Mono-Katana', desc: 'A blade one molecule thin. Its arc burns cyan and pink.', kind: 'arc', colors: [0x4af0ff, 0xff4ad0, 0x4af0ff], path: 'llm',
    unlock: { boss: 'nr-boss', hint: 'Fell Mirrorface' } },
  { id: 'ai-rod', name: 'Mnemos\' Memory Rod', desc: 'It discharges a crackling bolt of remembered light.', kind: 'lightning', colors: [0x6af0ff, 0xffffff, 0xa07aff], path: 'llm', magic: true,
    unlock: { boss: 'mv-boss', hint: 'Fell Mnemos' } },
];

/** the save of one path: the one being played, or the one asleep in s.paths */
const saveOf = (s: SaveState, p: string): SaveState | undefined => ((s.path ?? 'python') === p ? s : (s.paths?.[p] as SaveState | undefined));

/** weapons shown on the path being played: the shared ones and this path's own */
export const pathWeapons = (path = activePath()) => WEAPONS.filter(w => !w.path || w.path === path);

export function weaponUnlocked(s: SaveState, w: WeaponArt): boolean {
  const u = w.unlock;
  if (!u) return true;
  const sv = saveOf(s, w.path ?? (s.path ?? 'python'));
  if (!sv) return false;
  if (u.boss) return !!sv.bosses?.[u.boss]?.defeated;
  if (u.gear) return !!sv.gear?.[u.gear];
  if (u.forge) return (sv.weapon ?? 0) >= u.forge;
  return true;
}

/** the weapon art you swing: the one you chose, if it is unlocked on this path, else the steel sword */
export function wielded(s: SaveState): WeaponArt {
  const id = (s.look as { weapon?: string } | undefined)?.weapon;
  const w = pathWeapons().find(x => x.id === id);
  if (w && weaponUnlocked(s, w)) return w;
  // the finale's golden blade replaces the steel sword until you pick something else
  const golden = WEAPONS.find(x => x.id === 'golden')!;
  return weaponUnlocked(s, golden) ? golden : WEAPONS[0];
}

/** ids of every weapon unlocked on the path being played (to announce new ones) */
export const unlockedWeaponIds = (s: SaveState) => pathWeapons().filter(w => weaponUnlocked(s, w)).map(w => w.id);

/** a small icon of the weapon (16x16, scaled), for the wardrobe */
export function weaponIcon(w: WeaponArt, scale = 3): string {
  const c = document.createElement('canvas'); c.width = 16 * scale; c.height = 16 * scale;
  const g = c.getContext('2d')!;
  const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
  const px = (x: number, y: number, col: string) => { g.fillStyle = col; g.fillRect(x * scale, y * scale, scale, scale); };
  const [m, hi] = [hex(w.colors[0]), hex(w.colors[1])];
  const ink = '#151018', wood = '#7a5232';
  if (w.magic) {
    for (let i = 0; i < 11; i++) px(3 + i * 0.8, 14 - i, wood);
    for (const [x, y] of [[11, 2], [12, 3], [11, 4], [10, 3], [11, 3]]) px(x, y, x === 11 && y === 3 ? hi : m);
  } else if (w.kind === 'heavy') {
    for (let i = 0; i < 10; i++) px(4 + i * 0.7, 14 - i, wood);
    for (let y = 2; y < 8; y++) for (let x = 9; x < 14 - Math.abs(y - 5); x++) px(x, y, y === 2 || x === 9 ? ink : m);
  } else if (w.kind === 'twin') {
    for (const ox of [0, 6]) { for (let i = 0; i < 6; i++) px(3 + ox + i * 0.5, 12 - i, i > 3 ? hi : m); px(2 + ox, 13, wood); }
  } else if (w.kind === 'thrust') {
    for (let i = 0; i < 13; i++) px(2 + i, 14 - i, i > 9 ? hi : i > 7 ? m : wood);
  } else if (w.kind === 'crescent') {
    for (let i = 0; i < 12; i++) px(4 + i * 0.6, 14 - i, wood);
    for (let a = 0; a < 10; a++) px(7 + Math.cos(a / 3) * 5, 3 + Math.sin(a / 3) * 2, a % 3 ? m : hi);
  } else {
    for (let i = 0; i < 9; i++) { px(4 + i, 12 - i, m); px(5 + i, 12 - i, hi); }
    px(3, 12, '#e8c170'); px(4, 13, '#e8c170'); px(2, 14, wood); px(3, 13, wood);
  }
  return c.toDataURL();
}
