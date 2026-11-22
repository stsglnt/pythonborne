// Looks: Head pieces are drawn on top of the helmet (or recolour it);
// chest and legs recolour the base sprite, so they work in every direction and walk frame.
// To add an item: append to HEAD / CHEST / LEGS. Head overlays use 16-char pixel rows.

import type { SaveState } from './state';
import { canvas, drawRows, strip, type Palette } from '../art/pixel';
import { heroPal, heroDown, heroDownB, heroUp, heroUpB, heroSide, heroSideB, helmRows } from '../art/sprites';
import { CHAR_SHEETS } from '../art/chars';
import { MONSTER_SHEETS } from '../art/monsters';
import { PATHS } from '../content';
import { MINIGAMES } from '../minigames';

// ---------- ready-made characters (Ninja Adventure, CC0) ----------
const sheetImg = new Map<string, HTMLImageElement>();
/** a decoded 64x64 sheet: a character id, or 'mon:<id>' for a monster */
export const sheetImage = (id: string) => sheetImg.get(id);
/** the front-facing first frame of a sheet, scaled up, as a data URL (for dialogs) */
export function sheetPortrait(id: string, scale = 5): string {
  const img = sheetImg.get(id);
  if (!img) return '';
  const [c, g] = canvas(16 * scale, 16 * scale);
  g.imageSmoothingEnabled = false;
  g.drawImage(img, 0, 0, 16, 16, 0, 0, 16 * scale, 16 * scale);
  return c.toDataURL();
}
/** decode every character sheet once at boot so the hero can be drawn synchronously */
export function loadCharacters(): Promise<void> {
  return Promise.all([...CHAR_SHEETS, ...MONSTER_SHEETS.map(m => ({ ...m, id: 'mon:' + m.id }))].map(c => new Promise<void>(res => {
    const img = new Image();
    img.onload = () => { sheetImg.set(c.id, img); res(); };
    img.onerror = () => res();
    img.src = c.src;
  }))).then(() => undefined);
}

export type Slot = 'base' | 'head' | 'chest' | 'legs' | 'skin' | 'hair' | 'hairColor';
export interface Look { base: string; head: string; chest: string; legs: string; skin: string; hair: string; hairColor: string }
export const DEFAULT_LOOK: Look = { base: 'custom', head: 'none', chest: 'crimson', legs: 'charcoal', skin: 'fair', hair: 'short', hairColor: 'brown' };

export interface Cosmetic {
  id: string;
  name: string;
  desc: string;
  /** palette overrides for the base sprite */
  pal?: Palette;
  /** optional overlay (head pieces) */
  overlay?: { down: string[]; up: string[]; side: string[]; pal: Palette };
  /** null = always available */
  unlock?: { gear?: string; allCamps?: boolean; boss?: string; allGold?: boolean; tower?: boolean; hint: string };
  /** which path's save earns it (looks travel between paths; unlocks belong to the path that earned them) */
  path?: 'python' | 'angular' | 'llm';
  /** head pieces that replace the head with a full helmet */
  helmet?: boolean;
  /** hairstyle rows (overrides on the base face, rows 0-8) */
  style?: { down: Record<number, string>; up: Record<number, string>; side: Record<number, string> };
}

const pad = (rows: string[], top = 0) => [...Array(top).fill('................'), ...rows];

const capShape = {
  down: ['......kkkk......', '....kkbyybkk....', '...kbBbyybbbk...', '..kkkkkkkkkkkk..'],
  up: ['......kkkk......', '....kkbbbbkk....', '...kbBbbbbbbk...', '..kkkkkkkkkkkk..'],
  side: ['.......kkkk.....', '.....kkbyybk....', '....kbBbyybbk...', '...kkkkkkkkkkkk.'],
};
const beanieShape = {
  down: ['.......kk.......', '......kWWk......', '....kkbBbBkk....', '...kbBbBbBbBk...', '...kBbBbBbBbk...'],
  up: ['.......kk.......', '......kWWk......', '....kkbBbBkk....', '...kbBbBbBbBk...', '...kBbBbBbBbk...'],
  side: ['........kk......', '.......kWWk.....', '.....kkbBbBk....', '....kbBbBbBbk...', '....kBbBbBbBk...'],
};

export const HEAD: Cosmetic[] = [
  { id: 'none', name: 'Bare Head', desc: 'No headgear: show your face and hair.' },
  { id: 'steel', name: 'Steel Helm', desc: 'Standard issue. Reliable, like a well-tested component.', helmet: true },
  { id: 'bronze', name: 'Bronze Helm', desc: 'Warm metal, worn by those who ship on Fridays.', pal: { h: '#b0804a', H: '#e8b878', d: '#7a5428' }, helmet: true },
  { id: 'obsidian', name: 'Obsidian Helm', desc: 'Dark mode, permanently.', pal: { h: '#4a4458', H: '#8a82a0', d: '#2a2636' }, helmet: true },
  { id: 'hood', name: 'Wanderer\'s Hood', desc: 'For long nights of reading documentation.',
    overlay: {
      down: ['.....kkkkkk.....', '....kgggggGk....', '...kgGgggggGk...', '...kgggggggggk..', '...kg......gk...', '...kgg....ggk...', '..kgggk..kgggk..'],
      up: ['.....kkkkkk.....', '....kgggggGk....', '...kgGgggggGk...', '...kgggggggggk..', '...kgggggggggk..', '...kggggggggk...', '....kggggggk....'],
      side: ['......kkkkk.....', '.....kgggggk....', '....kgGggggGk...', '....kggggk......', '....kggggk......', '....kgggggk.....', '....kggggk......'],
      pal: { k: '#151018', g: '#3f5e36', G: '#5a8048' },
    } },
  { id: 'bandana', name: 'Red Bandana', desc: 'Frontend flair. Ties back the hair during a long refactor.',
    overlay: {
      down: pad(['...krrrrrrrrk...', '............kr..', '.............r..'], 3),
      up: pad(['...krrrrrrrrk...', '.......rr.......', '......r..r......', '......r..r......'], 3),
      side: pad(['....krrrrrrrrk..', '...rr...........', '...r............'], 3),
      pal: { k: '#151018', r: '#c0392b' },
    } },
  { id: 'beanie', name: 'Dev Beanie', desc: 'Knitted in the colours of a dark IDE theme.',
    overlay: { ...beanieShape, pal: { k: '#151018', b: '#5a5a6e', B: '#7a7a90', W: '#e8e8f0' } } },
  { id: 'py-hat', name: 'Pythonista Hat', desc: 'Blue and gold. Proof you speak Python.',
    overlay: { ...capShape, pal: { k: '#151018', b: '#3a6ea8', B: '#5a90c8', y: '#f0c840' } },
    unlock: { gear: 'py-hat', hint: 'Fell Ouroboros' } },
  { id: 'antlers', name: 'Ancestral Antlers', desc: 'Shed by Elderhorn in the Eternal City. They glow faintly in the dark.',
    overlay: {
      down: ['..k..........k..', '.kwk..k..k..kwk.', '..kwkkwkkwkkwk..', '...kwwk..kwwk...'],
      up: ['..k..........k..', '.kwk..k..k..kwk.', '..kwkkwkkwkkwk..', '...kwwk..kwwk...'],
      side: ['...k.....k......', '..kwk.k.kwk.....', '...kwkwkwk......', '....kwwwk.......'],
      pal: { k: '#14203a', w: '#cfeaff' },
    },
    unlock: { boss: 'lg-boss', hint: 'Fell the spirit beneath the Cradle' } },
  { id: 'crown', name: 'Crown of Mastery', desc: 'Every camp of the Cradle cleared.',
    overlay: {
      down: ['...kk.kkkk.kk...', '...kyykyyykyyk..', '...kyyyyRyyyyk..', '...kkkkkkkkkkk..'],
      up: ['...kk.kkkk.kk...', '...kyykyyykyyk..', '...kyyyyyyyyyk..', '...kkkkkkkkkkk..'],
      side: ['....kk.kkkk.kk..', '....kyykyyykyyk.', '....kyyyyyRyyyk.', '....kkkkkkkkkkk.'],
      pal: { k: '#151018', y: '#f0c840', R: '#e03040' },
    },
    unlock: { allCamps: true, hint: 'Clear all 8 camps of the Cradle' } },
  { id: 'fullstack-helm', name: 'Full-Stack Helm', desc: 'Red crest, gold band, blue visor: every layer of the stack.', pal: { h: '#3a6ea8', H: '#d8b040', d: '#c0392b' }, helmet: true,
    unlock: { gear: 'fullstack-armor', hint: 'Fell Nimbrax' } },
  { id: 'inkseer', name: 'Inkseer Cowl', desc: 'Woven from the ink of an oracle that answered well-asked questions.', pal: { h: '#3a2a6a', H: '#9a5ae0', d: '#1a1030' }, helmet: true, unlock: { boss: 'sx-oracle', hint: 'A secret of the Starlit Athenaeum' } },
  { id: 'quorum', name: 'Circlet of Quorum', desc: 'Three crystals that agree, eventually.', pal: { h: '#9ac8e0', H: '#e8f8ff', d: '#3aa0c0' }, helmet: true, unlock: { boss: 'sx-quorra', hint: 'A secret of the Frostpeaks' } },
  { id: 'sphinx', name: 'Sphinx Crown', desc: 'Striped blue and gold, with a marker tucked behind the ear.', pal: { h: '#3a6ea8', H: '#f0c860', d: '#24486e' }, helmet: true, unlock: { boss: 'sx-sphinx', hint: 'A secret of the Bloomwood' } },
  { id: 'gladiator', name: 'Gladiator\'s Helm', desc: 'Dented on every floor of the Proving Tower.', pal: { h: '#8a7a5a', H: '#c8b07a', d: '#4a3e28' }, helmet: true,
    unlock: { tower: true, hint: 'Found in the Proving Tower' } },
  { id: 'laurel', name: 'Tower Laurel', desc: 'Green leaves for a run that kept climbing.',
    overlay: {
      down: pad(['..kgk......kgk..', '..kgGk....kGgk..', '...kgGkkkkGgk...'], 2),
      up: pad(['..kgk......kgk..', '..kgGkkkkkkGgk..', '...kgGgGgGgGk...'], 2),
      side: pad(['...kgk....kgk...', '...kgGkkkkGgk...', '....kgGgGgGk....'], 2),
      pal: { k: '#1a2a12', g: '#5a9a40', G: '#9ad070' },
    },
    unlock: { tower: true, hint: 'Found in the Proving Tower' } },
  // ── the Angular path: a hunter's wardrobe from the lamplit city ──
  { id: 'ng-tricorn', name: 'Lamplighter\'s Tricorn', desc: 'Three corners and a red band. Every lamp in the Ward was lit by someone wearing one.', path: 'angular',
    overlay: {
      down: ['.kk..kkkkkk..kk.', '.krkkhhhhhhkkrk.', '..khhhhhhhhhhk..', '.kkkkkkkkkkkkkk.'],
      up: ['.kk..kkkkkk..kk.', '.krkkhhhhhhkkrk.', '..khhhhhhhhhhk..', '.kkkkkkkkkkkkkk.'],
      side: ['..kk..kkkkk..kk.', '..krkkhhhhhkkrk.', '...khhhhhhhhhk..', '..kkkkkkkkkkkkk.'],
      pal: { k: '#151018', h: '#2e2834', r: '#9a2030' },
    },
    unlock: { gear: 'py-hat', hint: 'Fell Vicar Hoistwell' } },
  { id: 'ng-beak', name: 'Physician\'s Beak', desc: 'A leather mask with green lenses. It smells faintly of test fixtures.', path: 'angular',
    overlay: {
      down: ['....kkkkkkkk....', '..kkhhhhhhhhkk..', '.kkkkkkkkkkkkkk.', '...kmmmmmmmmk...', '...kmmmmmmmmk...', '...kmgkmmkgmk...', '...kmmmbbmmmk...', '.....kbbbbk.....', '......kbbk......'],
      up: ['....kkkkkkkk....', '..kkhhhhhhhhkk..', '.kkkkkkkkkkkkkk.', '...khhhhhhhhk...', '...khhhhhhhhk...', '...kkkkkkkkkk...'],
      side: ['.....kkkkkkk....', '...kkhhhhhhhkk..', '..kkkkkkkkkkkkk.', '....kmmmmmmmk...', '....kmmmmmmmk...', '....kmmmmmgmk...', '....kmmmmmmbbbk.', '.....kmmmkkbbk..', '..........kk....'],
      pal: { k: '#151018', h: '#2a2430', m: '#c8b8a0', g: '#7ad0a0', b: '#a89878' },
    },
    unlock: { boss: 'sx-ng-release', hint: 'A secret of the Clinic' } },
  { id: 'ng-blindfold', name: 'Choir Blindfold', desc: 'The choir sings with its eyes covered. It sees the dependency graph instead.', path: 'angular',
    overlay: {
      down: pad(['...kwwwwwwwwk...'], 5),
      up: pad(['...kwwwwwwwwk...', '.......ww.......', '......w..w......'], 5),
      side: pad(['....kwwwwwwwwk..', '...ww...........', '..w.............'], 5),
      pal: { k: '#151018', w: '#e8e4d8' },
    },
    unlock: { boss: 'sx-ng-arch', hint: 'A secret of the Choir Cathedral' } },
  { id: 'ng-cage', name: 'Thinker\'s Cage', desc: 'An iron cage for a head too full of system designs. It keeps the ideas from escaping.', path: 'angular',
    overlay: {
      down: ['................', '....kiiiiiik....', '...ki.i..i.ik...', '...ki.i..i.ik...', '...kiiiiiiiik...', '...ki.i..i.ik...', '...ki.i..i.ik...', '....kiiiiiik....'],
      up: ['................', '....kiiiiiik....', '...ki.i..i.ik...', '...ki.i..i.ik...', '...kiiiiiiiik...', '...ki.i..i.ik...', '...ki.i..i.ik...', '....kiiiiiik....'],
      side: ['................', '.....kiiiiiik...', '....ki.i..i.ik..', '....ki.i..i.ik..', '....kiiiiiiiik..', '....ki.i..i.ik..', '....ki.i..i.ik..', '.....kiiiiiik...'],
      pal: { k: '#151018', i: '#6a6a7a' },
    },
    unlock: { boss: 'sx-ng-system', hint: 'A secret of the Clocktower' } },
  { id: 'ng-crown', name: 'Crown of Lamps', desc: 'Every camp of the Lamplit Ward cleared. Its little flames never go out.', path: 'angular',
    overlay: {
      down: ['...o...oo...o...', '..kyk.kyyk.kyk..', '..kyyykyykyyyk..', '..kkkkkkkkkkkk..'],
      up: ['...o...oo...o...', '..kyk.kyyk.kyk..', '..kyyykyykyyyk..', '..kkkkkkkkkkkk..'],
      side: ['....o...oo...o..', '...kyk.kyyk.kyk.', '...kyyykyykyyyk.', '...kkkkkkkkkkkk.'],
      pal: { k: '#151018', y: '#b08a3a', o: '#ffb040' },
    },
    unlock: { allCamps: true, hint: 'Clear all 9 camps of the Lamplit Ward' } },
  { id: 'ng-halo', name: 'Halo of the Waning Moon', desc: 'Left behind when the beast beneath the Ward was put to rest. It dims when you are wrong.', path: 'angular',
    overlay: {
      down: ['.....mmmmmm.....', '....m......m....', '.....mmmmmm.....'],
      up: ['.....mmmmmm.....', '....m......m....', '.....mmmmmm.....'],
      side: ['......mmmmmm....', '.....m......m...', '......mmmmmm....'],
      pal: { m: '#e8e0ff' },
    },
    unlock: { boss: 'ow-boss', hint: 'Fell the beast beneath the Lamplit Ward' } },
  { id: 'ng-hunter-helm', name: 'Hunter\'s Cap', desc: 'Weathered leather, pulled low. Worn by those who know both ends of the wire.', path: 'angular', pal: { h: '#4a3e34', H: '#7a6a58', d: '#2a2420' }, helmet: true,
    unlock: { gear: 'fullstack-armor', hint: 'Fell the Astral Architect' } },
  { id: 'ng-tide', name: 'Cantor\'s Veil', desc: 'Sea-green and always a little damp. Through it, every update arrives late but in order.', path: 'angular', pal: { h: '#2a5a5a', H: '#6aa8a0', d: '#163a3a' }, helmet: true,
    unlock: { boss: 'sx-ng-sync', hint: 'A secret of the Tidewatch Hamlet' } },
  // ── the Neon Path: a Tracer's wardrobe from the rain-soaked city ──
  { id: 'ai-visor', name: 'Tracer\'s Visor', desc: 'A dark helmet with a neon slit. Confidence shows cyan, correctness shows pink; they rarely match.', path: 'llm', pal: { h: '#1a1a2a', H: '#4af0ff', d: '#0a0a14' }, helmet: true,
    unlock: { gear: 'py-hat', hint: 'Fell Mirrorface' } },
  { id: 'ai-tracer-helm', name: 'Engineer\'s Hood', desc: 'A rain hood over a thin headset. Worn by those who build with minds, not only talk to them.', path: 'llm', pal: { h: '#2a2a3a', H: '#ff4ad0', d: '#14141e' }, helmet: true,
    unlock: { gear: 'fullstack-armor', hint: 'Fell Paragon' } },
  { id: 'ai-dreamveil', name: 'Dreamer\'s Veil', desc: 'White gauze that glows faintly, as if something behind it is still dreaming.', path: 'llm', pal: { h: '#e8e4f4', H: '#ffffff', d: '#a8a0c8' }, helmet: true,
    unlock: { boss: 'sx-ai-dream', hint: 'A secret of the Maker\'s Ziggurat' } },
];

export const CHEST: Cosmetic[] = [
  { id: 'crimson', name: 'Crimson Cape', desc: 'The frontend colours you started in.' },
  { id: 'ranger', name: 'Forest Ranger', desc: 'Green and leather, for quiet trails between camps.', pal: { c: '#3f6e3a', C: '#284a26', b: '#7a6a4a', y: '#c8b070' } },
  { id: 'hoodie', name: 'Midnight Hoodie', desc: 'The true armour of the developer.', pal: { c: '#2c2c3a', C: '#1a1a24', b: '#3c3c4e', y: '#9a9ab0', W: '#9a9ab0' } },
  { id: 'azure', name: 'Azure Robe', desc: 'Blue cloth with gold trim, for long nights of study.', pal: { c: '#3a6ea8', C: '#24486e', b: '#4a5a8a', y: '#f0c840', W: '#f0c840' } },
  { id: 'violet', name: 'Royal Violet', desc: 'For those who decorate their functions.', pal: { c: '#6a3a9a', C: '#44245e', b: '#7a6a94', y: '#e8c170' } },
  { id: 'snow', name: 'Snowfield Coat', desc: 'Light theme. Bold choice.', pal: { c: '#d8dce8', C: '#9aa0b0', b: '#8b9bb4', y: '#6ab0f0', W: '#6ab0f0' } },
  { id: 'ember', name: 'Ember Plate', desc: 'Forged in the vault of the Hoarder.', pal: { c: '#8a3a1c', C: '#5a240e', b: '#b07a40', y: '#f8e070' },
    unlock: { boss: 'pc-hoarder', hint: 'Fell the Hoarder' } },
  { id: 'glint', name: 'Starweave Robe', desc: 'Academy blue with starlight trim.', pal: { c: '#2a3a8a', C: '#1a2460', b: '#3a4a9a', y: '#9ab8ff', W: '#9ab8ff' },
    unlock: { boss: 'dp-boss', hint: 'Fell Metamora' } },
  { id: 'fullstack', name: 'Full-Stack Armor', desc: 'Frontend red, backend gold, database blue.', pal: { c: '#c0392b', C: '#3a6ea8', b: '#d8b040', y: '#ffffff', W: '#f8e070' },
    unlock: { gear: 'fullstack-armor', hint: 'Fell Nimbrax' } },
  { id: 'covenant', name: 'Robe of the Covenant', desc: 'White and brass: every promise kept, every version supported.', pal: { c: '#e8e0d0', C: '#a8a090', b: '#b08a30', y: '#f0d070', W: '#f0d070' }, unlock: { boss: 'sx-covenant', hint: 'A secret of the Gilded Citadel' } },
  { id: 'schema', name: 'Schema Plate', desc: 'Slate green, ruled into neat rows and columns.', pal: { c: '#4a6a5a', C: '#2a4438', b: '#7aa08a', y: '#9ad0a0', W: '#9ad0a0' }, unlock: { boss: 'sx-normalis', hint: 'A secret of the Relational Depths' } },
  { id: 'oncall', name: 'On-Call Hoodie', desc: 'Black, with a red light that blinks at 3 am.', pal: { c: '#1e1e26', C: '#101016', b: '#3a3a46', y: '#ff4a3a', W: '#ff4a3a' }, unlock: { boss: 'sx-pager', hint: 'A secret of the Emberworks' } },
  { id: 'synth', name: 'Synthweave Mantle', desc: 'Neon teal threads that hum like a swarm at work.', pal: { c: '#1a3a3a', C: '#0a2020', b: '#2a5a5a', y: '#6af0d0', W: '#6af0d0' }, unlock: { boss: 'sx-synthex', hint: 'A secret of the Cloudreach' } },
  { id: 'tabard', name: 'Arena Tabard', desc: 'Sand-coloured cloth with a red stripe, from the Coliseum stores.', pal: { c: '#c8a870', C: '#8a6a3a', b: '#a02828', y: '#f0e0b0', W: '#f0e0b0' },
    unlock: { tower: true, hint: 'Found in the Proving Tower' } },
  { id: 'nightfloor', name: 'Nightfloor Mantle', desc: 'Woven from the dark between the highest floors.', pal: { c: '#241a3a', C: '#120c20', b: '#5a3a8a', y: '#c890ff', W: '#c890ff' },
    unlock: { tower: true, hint: 'Found in the Proving Tower' } },
  // ── the Angular path ──
  { id: 'ng-greatcoat', name: 'Hunter\'s Greatcoat', desc: 'Long, dark and patched at the elbows: the coat every hunter of the Ward wakes up in.', path: 'angular', pal: { c: '#3a3236', C: '#221c20', b: '#5a4a3a', y: '#a08a6a', W: '#a08a6a' } },
  { id: 'ng-vestment', name: 'Choir Vestments', desc: 'White and pale blue, with silver thread in the shape of an injector tree.', path: 'angular', pal: { c: '#d8dce8', C: '#8a94b0', b: '#5a6a9a', y: '#c8d8ff', W: '#c8d8ff' }, unlock: { boss: 'ng-boss', hint: 'Fell Saint Zoneward' } },
  { id: 'ng-surplice', name: 'Inquisitor\'s Surplice', desc: 'White linen, crimson stole. Every seam is strictly typed.', path: 'angular', pal: { c: '#e8e2d8', C: '#a8a098', b: '#9a2030', y: '#e05060', W: '#e05060' }, unlock: { boss: 'sx-ng-types', hint: 'A secret of the Cathedral of Strict Types' } },
  { id: 'ng-painted', name: 'Gallery Doublet', desc: 'Black velvet with stripes of every colour in the palette. Contrast ratio: impeccable.', path: 'angular', pal: { c: '#1e1a24', C: '#0e0c12', b: '#d06a9a', y: '#f0c0e0', W: '#f0c0e0' }, unlock: { boss: 'sx-ng-design', hint: 'A secret of the Painted Quarter' } },
  { id: 'ng-oilskin', name: 'Wrecker\'s Oilskin', desc: 'Ochre oilcloth that sheds rain and leaked tokens alike.', path: 'angular', pal: { c: '#a8842a', C: '#6a5218', b: '#4a3a1a', y: '#f0d070', W: '#f0d070' }, unlock: { boss: 'sx-ng-incident', hint: 'A secret of the Fogbound Wharf' } },
  { id: 'ng-garb', name: 'Full-Stack Hunter\'s Garb', desc: 'Browser crimson over server grey, with a database-blue sash.', path: 'angular', pal: { c: '#8a2030', C: '#4a4a56', b: '#2a4a8a', y: '#e8d8b0', W: '#e8d8b0' }, unlock: { gear: 'fullstack-armor', hint: 'Fell the Astral Architect' } },
  { id: 'ng-gilded', name: 'Gilded Hunter\'s Coat', desc: 'Black and gold, for the hunter who won gold at every shrine of the city.', path: 'angular', pal: { c: '#2a2218', C: '#141008', b: '#c8a040', y: '#f8e070', W: '#f8e070' }, unlock: { allGold: true, hint: 'Win gold at all 16 shrines of the city' } },
  { id: 'ng-gascoat', name: 'Gaslighter\'s Coat', desc: 'Singed at the hem by the Coercer\'s twin flames.', path: 'angular', pal: { c: '#5a2a1a', C: '#341610', b: '#c06a2a', y: '#ffb050', W: '#ffb050' }, unlock: { boss: 'js-coercer', hint: 'Fell the Coercer' } },
  // ── the Neon Path ──
  { id: 'ai-coat', name: 'Rain-Slick Coat', desc: 'Clear vinyl over charcoal. Every Tracer wakes up in one.', path: 'llm', pal: { c: '#2a2e3a', C: '#16181e', b: '#4af0ff', y: '#a0f8ff', W: '#a0f8ff' } },
  { id: 'ai-hawkcoat', name: 'Hawker\'s Apron', desc: 'Brass buttons and a ledger pocket. Smells of noodles and spent tokens.', path: 'llm', pal: { c: '#5a3a1a', C: '#341e0e', b: '#ffb040', y: '#ffe0a0', W: '#ffe0a0' }, unlock: { boss: 'nr-hawker', hint: 'Fell the Token Hawker' } },
  { id: 'ai-neonjacket', name: 'Neon Tracer\'s Jacket', desc: 'Black leather with pink piping that never quite stops flickering.', path: 'llm', pal: { c: '#1a1420', C: '#0a080e', b: '#ff4ad0', y: '#ffa0e8', W: '#ffa0e8' }, unlock: { boss: 'sx-ai-ad', hint: 'A secret of the Rainline' } },
  { id: 'ai-examcoat', name: 'Examiner\'s Longcoat', desc: 'Grey wool with a lamp-shaped pin. It has asked a thousand questions and believed few answers.', path: 'llm', pal: { c: '#4a4e58', C: '#2a2c34', b: '#6af0ff', y: '#d0f8ff', W: '#d0f8ff' }, unlock: { boss: 'sx-ai-exam', hint: 'A secret of the Memory Vaults' } },
  { id: 'ai-gilded', name: 'Gilded Tracer\'s Coat', desc: 'Gold vinyl that throws the neon back at the city. For the Tracer who won gold at every shrine.', path: 'llm', pal: { c: '#c8a030', C: '#8a6a18', b: '#4af0ff', y: '#fff0a0', W: '#fff0a0' }, unlock: { allGold: true, hint: 'Win gold at every shrine of the Neon Path' } },
  { id: 'ai-duster', name: 'AI Engineer\'s Duster', desc: 'Long, dark and wet with neon rain. Every pocket holds an eval.', path: 'llm', pal: { c: '#1e2230', C: '#0e1018', b: '#4af0ff', y: '#ff4ad0', W: '#ff4ad0' }, unlock: { gear: 'fullstack-armor', hint: 'Fell Paragon' } },
];

export const LEGS: Cosmetic[] = [
  { id: 'charcoal', name: 'Charcoal Greaves', desc: 'Matches everything.' },
  { id: 'leather', name: 'Leather Boots', desc: 'Broken in on many a dirt path.', pal: { l: '#6b4a2e' } },
  { id: 'navy', name: 'Navy Trousers', desc: 'Smart casual for the stand-up.', pal: { l: '#2a3a6a' } },
  { id: 'moss', name: 'Moss Leggings', desc: 'Blend into the forest.', pal: { l: '#2f5a2a' } },
  { id: 'crimson-legs', name: 'Crimson Hose', desc: 'Bold.', pal: { l: '#7a2030' } },
  { id: 'bone', name: 'Bone Greaves', desc: 'Pale and quiet.', pal: { l: '#b8b0a0' } },
  { id: 'messenger', name: 'Messenger Boots', desc: 'Winged gold, fast as a 204.', pal: { l: '#d8b040' }, unlock: { gear: 'messenger-boots', hint: 'Fell Restorius' } },
  { id: 'fullstack-greaves', name: 'Full-Stack Greaves', desc: 'Database blue, for standing on solid ground.', pal: { l: '#2a4a8a' }, unlock: { gear: 'fullstack-armor', hint: 'Fell Nimbrax' } },
  { id: 'throttle', name: 'Valve-Stompers', desc: 'Copper boots with little pressure valves on the heels.', pal: { l: '#b0603a' }, unlock: { boss: 'sx-throttle', hint: 'A secret of the Thunderspire' } },
  { id: 'sandals', name: 'Arena Sandals', desc: 'Laced high, sand still in the straps.', pal: { l: '#a8804a' }, unlock: { tower: true, hint: 'Found in the Proving Tower' } },
  { id: 'ironshin', name: 'Iron Shins', desc: 'Heavy. Every floor felt it.', pal: { l: '#5a6070' }, unlock: { tower: true, hint: 'Found in the Proving Tower' } },
  { id: 'ng-boots', name: 'Hunter\'s Boots', desc: 'Cobblestone-worn, laced to the knee.', path: 'angular', pal: { l: '#3a2a22' } },
  { id: 'ng-waders', name: 'Hamlet Waders', desc: 'Sea-stained rubber up to the thigh. The tide never quite completes.', path: 'angular', pal: { l: '#2a4a48' }, unlock: { boss: 'rx-boss', hint: 'Fell the Tide That Never Completes' } },
  { id: 'ng-greaves', name: 'Leechbane Greaves', desc: 'Copper-banded. Nothing feeds on your milliseconds while you wear them.', path: 'angular', pal: { l: '#8a5a3a' }, unlock: { boss: 'js-leech', hint: 'A hidden grove of the Lamplit Ward' } },
  { id: 'ai-boots', name: 'Puddle Boots', desc: 'Black rubber with cyan soles. They have stepped in every puddle of the Rainline.', path: 'llm', pal: { l: '#1a1c24' } },
  { id: 'ai-streamers', name: 'Streaming Boots', desc: 'Chrome-toed. Each step lands before the last one finishes echoing.', path: 'llm', pal: { l: '#4ab0c8' }, unlock: { gear: 'messenger-boots', hint: 'Clear the camp of tool use' } },
];

// ---------- body: skin, hairstyle, hair colour ----------
export const SKIN: Cosmetic[] = [
  { id: 'fair', name: 'Fair', desc: 'Pale from long nights in front of a monitor.', pal: { s: '#f2c8a0', S: '#d8a07a' } },
  { id: 'warm', name: 'Warm', desc: 'A healthy glow.', pal: { s: '#e0aa80', S: '#c08060' } },
  { id: 'olive', name: 'Olive', desc: 'Sun-kissed.', pal: { s: '#c08458', S: '#9a6440' } },
  { id: 'brown', name: 'Brown', desc: 'Warm and deep.', pal: { s: '#8a5a3a', S: '#6e4228' } },
  { id: 'dark', name: 'Dark', desc: 'Rich and dark.', pal: { s: '#5a3a26', S: '#422a1a' } },
  { id: 'ghost', name: 'Spectral', desc: 'Touched by too many phantoms.', pal: { s: '#c8d4e0', S: '#9aa8b8' } },
];
export const HAIR_COLOR: Cosmetic[] = [
  { id: 'brown', name: 'Brown', desc: 'Classic.', pal: { a: '#6a4428', A: '#4a2e1a' } },
  { id: 'black', name: 'Black', desc: 'Like a terminal background.', pal: { a: '#2a2430', A: '#16121a' } },
  { id: 'blonde', name: 'Blonde', desc: 'Golden like summer wheat.', pal: { a: '#e0b850', A: '#b08a30' } },
  { id: 'red', name: 'Red', desc: 'Fiery.', pal: { a: '#b0441e', A: '#7e2c12' } },
  { id: 'silver', name: 'Silver', desc: 'Wisdom from many deploys.', pal: { a: '#c8c8d4', A: '#9a9aa8' } },
  { id: 'blue', name: 'Starlight Blue', desc: 'Touched by sorcery.', pal: { a: '#4a6ad0', A: '#2e46a0' } },
  { id: 'pink', name: 'Pink', desc: 'Bold choices only.', pal: { a: '#d870a8', A: '#a84a80' } },
  { id: 'green', name: 'Moss Green', desc: 'Like a fresh test run.', pal: { a: '#4a8a4a', A: '#2e6030' } },
];
const st = (down: Record<number, string>, up: Record<number, string>, side: Record<number, string>) => ({ down, up, side });
export const HAIR: Cosmetic[] = [
  { id: 'short', name: 'Short', desc: 'Low maintenance.', style: st(
    {  },
    {  },
    {  }) },
  { id: 'long', name: 'Long', desc: 'Falls over your shoulders.', style: st(
    { 5: '..kaasEssEsaak..', 6: '..kaaSssssSaak..', 7: '..kaakSssSkaak..', 8: '..kAkkffffkkAk..' },
    { 6: '...kaaaaaaaak...', 7: '...kaaaaaaaak...', 8: '...kAaaaaaaAk...', 9: '..kcckAaaAkcck..' },
    { 6: '..kaaaaSssssk...', 7: '..kaaaaSssSk....', 8: '..kaakkffffk....', 9: '..kAAkccccyck...' }) },
  { id: 'ponytail', name: 'Ponytail', desc: 'Tied back for focus.', style: st(
    {  },
    { 8: '...kkffaaffkk...', 9: '..kcckcaackcck..', 10: '.kccckcaAckccck.' },
    { 4: '..kakaaassssk...', 5: '.kaakaaassEsk...', 6: '.kakaaaSssssk...', 7: '.kk.kaaSssSk....' }) },
  { id: 'mohawk', name: 'Mohawk', desc: 'Rebel without a linter.', style: st(
    { 0: '.......kk.......', 1: '....kkkaakkk....', 2: '...ksssaasssk...', 3: '...ksssaasssk...', 4: '...kssssssssk...', 5: '...kssEssEssk...' },
    { 0: '.......kk.......', 1: '....kkkaakkk....', 2: '...ksssaasssk...', 3: '...ksssaasssk...', 4: '...ksssaasssk...', 5: '...ksssaasssk...', 6: '...ksssssssSk...', 7: '....ksssssSk....' },
    { 0: '.......kkk......', 1: '.....kkaaakk....', 2: '....ksaaaassk...', 3: '...kssssssssk...', 4: '...kssssssssk...', 5: '...kssssssEsk...', 6: '...ksssSssssk...', 7: '....kssSssSk....' }) },
  { id: 'bob', name: 'Bob', desc: 'Neat and sharp.', style: st(
    { 6: '...kaSssssSak...', 7: '...kakSssSkak...' },
    { 6: '...kaaaaaaaAk...', 7: '...kaaaaaaaAk...', 8: '...kkkffffkkk...' },
    { 6: '...kaaaaSsssk...', 7: '...kaaaSssSk....' }) },
  { id: 'bald', name: 'Bald', desc: 'Aerodynamic.', style: st(
    { 2: '...ksssssssSk...', 3: '...ksSsssssSk...', 4: '...kssssssssk...', 5: '...kssEssEssk...' },
    { 2: '...ksssssssSk...', 3: '...ksSssssssk...', 4: '...kssssssssk...', 5: '...ksssssssSk...', 6: '...kSssssssSk...', 7: '....kSssssSk....' },
    { 2: '....ksssssssk...', 3: '...ksSssssssk...', 4: '...kssssssssk...', 5: '...kssssssEsk...', 6: '...ksssSssssk...', 7: '....kssSssSk....' }) },
  { id: 'curly', name: 'Curly', desc: 'Volume, like your logs.', style: st(
    { 0: '....kkkkkkkk....', 1: '...kaAaAaAaAk...', 2: '..kaAaaaaaaAak..', 3: '..kaaAaaaaAaak..', 4: '..kaassssssaak..', 5: '..kaasEssEsaak..' },
    { 0: '....kkkkkkkk....', 1: '...kaAaAaAaAk...', 2: '..kaAaaaaaaAak..', 3: '..kaAaaaaaaAak..', 4: '..kaaaAaaAaaak..', 5: '..kaAaaaaaaAak..', 6: '...kaaaaaaaAk...' },
    { 0: '.....kkkkkkk....', 1: '....kaAaAaAak...', 2: '...kaAaaaaaAk...', 3: '..kaAaaaaaaaAk..', 4: '..kaaAaaasssk...', 5: '..kaaaaassEsk...' }) },
];

/** Hero rows for one frame with the hairstyle applied (overrides may reach the shoulders, rows 0-9). */
function heroRows(base: string[], view: 'down' | 'up' | 'side', hair: Cosmetic, helmet: boolean): string[] {
  if (helmet) return [...helmRows[view], ...base.slice(8)];
  const o = hair.style?.[view] ?? {};
  return base.map((row, i) => o[i] ?? row);
}

export const BASES: Cosmetic[] = [
  { id: 'custom', name: 'Custom Hero', desc: 'Your own adventurer: choose skin, hair, helmets and clothes.' },
  ...CHAR_SHEETS.map(c => ({ id: c.id, name: c.name, desc: 'A ready-made hero. Wardrobe and hair only apply to the Custom Hero.',
    ...(c.id === 'MaskGoldRacoon' ? { unlock: { allGold: true, hint: 'Win gold at all 18 shrines' } } : c.unlock ? { unlock: { boss: c.unlock.boss, hint: c.unlock.hint } } : {}) })),
];

export interface Preset { name: string; skin: string; hair: string; hairColor: string }
export const PRESETS: Preset[] = [
  { name: 'Night Owl', skin: 'warm', hair: 'short', hairColor: 'black' },
  { name: 'Sunny Dev', skin: 'fair', hair: 'long', hairColor: 'blonde' },
  { name: 'Rustacean', skin: 'fair', hair: 'ponytail', hairColor: 'red' },
  { name: 'Grey Wizard', skin: 'olive', hair: 'bald', hairColor: 'silver' },
  { name: 'Neon Hacker', skin: 'brown', hair: 'mohawk', hairColor: 'pink' },
  { name: 'Scholar', skin: 'warm', hair: 'bob', hairColor: 'brown' },
  { name: 'Glint Sorcerer', skin: 'ghost', hair: 'long', hairColor: 'blue' },
  { name: 'Captain', skin: 'dark', hair: 'curly', hairColor: 'black' },
];

export const SLOTS: { slot: Slot; label: string; items: Cosmetic[]; group: 'Body' | 'Gear' }[] = [
  { slot: 'base', label: 'Character', items: BASES, group: 'Body' },
  { slot: 'skin', label: 'Skin', items: SKIN, group: 'Body' },
  { slot: 'hair', label: 'Hairstyle', items: HAIR, group: 'Body' },
  { slot: 'hairColor', label: 'Hair colour', items: HAIR_COLOR, group: 'Body' },
  { slot: 'head', label: 'Head', items: HEAD, group: 'Gear' },
  { slot: 'chest', label: 'Chest', items: CHEST, group: 'Gear' },
  { slot: 'legs', label: 'Legs', items: LEGS, group: 'Gear' },
];

/** the save of one path: the one being played, or the one asleep in s.paths */
function saveOf(s: SaveState, path: 'python' | 'angular' | 'llm'): SaveState | undefined {
  return (s.path ?? 'python') === path ? s : (s.paths?.[path] as SaveState | undefined);
}
export function isUnlocked(s: SaveState, c: Cosmetic, _campIds?: string[]): boolean {
  const u = c.unlock;
  if (!u) return true;
  const path = c.path ?? 'python';
  if (u.tower) return [s, ...Object.values(s.paths ?? {})].some(x => !!x?.towerDrops?.[c.id]);
  const sv = saveOf(s, path);
  if (!sv) return false;
  if (u.gear) return !!sv.gear?.[u.gear];
  if (u.boss) return !!sv.bosses?.[u.boss]?.defeated;
  if (u.allCamps) return PATHS[path][0].quests.every(q => sv.quests?.[q.id]?.cleared);
  if (u.allGold) return Object.values(sv.minis ?? {}).filter(m => m.medal >= 3).length >= MINIGAMES.filter(g => PATHS[path].some(r => r.id === g.region)).length;
  return true;
}

export function currentLook(s: SaveState): Look {
  return { ...DEFAULT_LOOK, ...(s.look ?? {}) };
}

const find = (list: Cosmetic[], id: string) => list.find(c => c.id === id) ?? list[0];
const overlayCache = new Map<string, HTMLCanvasElement>();
function overlayStrip(c: Cosmetic): HTMLCanvasElement | null {
  if (!c.overlay) return null;
  let s = overlayCache.get(c.id);
  if (!s) {
    const o = c.overlay;
    s = strip([{ rows: o.down }, { rows: o.down }, { rows: o.up }, { rows: o.up }, { rows: o.side }, { rows: o.side }, { rows: o.side, flip: true }, { rows: o.side, flip: true }], o.pal);
    overlayCache.set(c.id, s);
  }
  return s;
}

/**
 * Draws the full hero strip (8 frames: down×2, up×2, right×2, left×2) with the chosen look
 * and the functional gear layers (shield, satchel) into `target`.
 */
export function composeHero(target: HTMLCanvasElement, look: Look, gearLayers: { canvas: HTMLCanvasElement; behindSide?: boolean }[]) {
  const ctx = target.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, target.width, target.height);
  const head = find(HEAD, look.head), chest = find(CHEST, look.chest), legs = find(LEGS, look.legs);
  const skin = find(SKIN, look.skin), hair = find(HAIR, look.hair), hairColor = find(HAIR_COLOR, look.hairColor);
  const pal: Palette = { ...heroPal, ...(skin.pal ?? {}), ...(hairColor.pal ?? {}), ...(head.pal ?? {}), ...(chest.pal ?? {}), ...(legs.pal ?? {}) };
  const rows = [heroDown, heroDownB, heroUp, heroUpB, heroSide, heroSideB, heroSide, heroSideB];
  const views: ('down' | 'up' | 'side')[] = ['down', 'down', 'up', 'up', 'side', 'side', 'side', 'side'];
  const headStrip = overlayStrip(head);
  const helmet = !!head.helmet;
  const sheet = look.base !== 'custom' ? sheetImg.get(look.base) : undefined;
  if (sheet) {
    // frames 0-7: down A/B, up A/B, right A/B, left A/B; 8-15 the second half of each walk cycle
    const col = [0, 0, 1, 1, 3, 3, 2, 2];
    for (let i = 0; i < 16; i++) {
      const f = i % 8, row = (f % 2) + (i >= 8 ? 2 : 0);
      ctx.drawImage(sheet, col[f] * 16, row * 16, 16, 16, i * 16, 0, 16, 16);
    }
    return;
  }
  for (let i = 0; i < 8; i++) {
    const ox = i * 16, side = i >= 4, flip = i >= 6;
    for (const g of gearLayers) if (g.behindSide && side) ctx.drawImage(g.canvas, ox, 0, 16, 16, ox, 0, 16, 16);
    drawRows(ctx, heroRows(rows[i], views[i], hair, helmet), pal, ox, 0, flip);
    for (const g of gearLayers) if (!(g.behindSide && side)) ctx.drawImage(g.canvas, ox, 0, 16, 16, ox, 0, 16, 16);
    if (headStrip) ctx.drawImage(headStrip, ox, 0, 16, 16, ox, 0, 16, 16);
  }
  // the custom hero has a 2-frame walk: repeat it for frames 8-15
  if (target.width >= 256) ctx.drawImage(target, 0, 0, 128, 16, 128, 0, 128, 16);
}

/** Small preview of one cosmetic on the hero (front view), for the wardrobe grid. */
export function previewItem(slot: Slot, item: Cosmetic, look: Look, scale = 4): string {
  const l = { ...look, [slot]: item.id } as Look;
  if ((slot === 'hair' || slot === 'hairColor' || slot === 'skin') && find(HEAD, l.head).helmet) l.head = 'none';
  if (slot !== 'base') l.base = 'custom';
  const [c] = canvas(256, 16);
  composeHero(c, l, []);
  const [out, octx] = canvas(16 * scale, 16 * scale);
  octx.imageSmoothingEnabled = false;
  octx.drawImage(c, 0, 0, 16, 16, 0, 0, 16 * scale, 16 * scale);
  return out.toDataURL();
}

/** cosmetics that only drop in the Proving Tower */
export const TOWER_COSMETICS: { c: Cosmetic; slot: 'head' | 'chest' | 'legs' }[] = [
  ...HEAD.filter(c => c.unlock?.tower).map(c => ({ c, slot: 'head' as const })),
  ...CHEST.filter(c => c.unlock?.tower).map(c => ({ c, slot: 'chest' as const })),
  ...LEGS.filter(c => c.unlock?.tower).map(c => ({ c, slot: 'legs' as const })),
];
