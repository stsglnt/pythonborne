// Looks: the custom hero is drawn by art/hero.ts at 32 px. Every item picks a drawn shape
// (head: helm / hood / hat; chest: tunic / coat; legs: trousers / greaves) and recolours it with
// its palette, so most new items are just a name and a few colours.
// Pythonborne draws the classic 16 px hero again (art/hero16.ts), so `legacy` items show in the wardrobe
// once more. Items marked `legacy` were drawn for the old 16 px hero and are not redrawn yet: they stay in
// the list (saves and unlocks keep their ids) but are hidden from the wardrobe and drawn as the default.

import type { SaveState } from './state';
import { canvas, type Palette } from '../art/pixel';
import { heroPal } from '../art/sprites';
import { HF, drawHeroFrame, type HeroParts, type HeroLayer, type ShieldShape } from '../art/hero';
import { CHAR_SHEETS } from '../art/chars';
import { drawClassicHero } from '../art/hero16';
import { activePath } from '../content';
import { MONSTER_SHEETS } from '../art/monsters';
import { MANIFEST } from '../content';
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

export type Slot = 'base' | 'head' | 'chest' | 'legs' | 'shield' | 'skin' | 'hair' | 'hairColor';
export interface Look { base: string; head: string; chest: string; legs: string; shield: string; skin: string; hair: string; hairColor: string; /** weapon art for the swing (game/weapons.ts) */ weapon?: string }
export const DEFAULT_LOOK: Look = { base: 'custom', head: 'none', chest: 'crimson', legs: 'charcoal', shield: 'none', skin: 'fair', hair: 'short', hairColor: 'brown' };

export interface Cosmetic {
  id: string;
  name: string;
  desc: string;
  /** palette overrides for the base sprite */
  pal?: Palette;
  /** null = always available */
  unlock?: { gear?: string; allCamps?: boolean; boss?: string; allGold?: boolean; tower?: boolean; hint: string };
  /** which path's save earns it (looks travel between paths; unlocks belong to the path that earned them) */
  path?: 'python' | 'angular' | 'llm' | 'forest';
  /** head pieces that cover the hair (helms and hoods) */
  helmet?: boolean;
  /** which drawn shape it uses (head: helm / hood / hat; chest: coat; legs: greaves; hair: long) */
  shape?: 'helm' | 'hood' | 'hat' | 'coat' | 'greaves' | 'long' | ShieldShape;
  /** drawn for the old 16 px hero, not redrawn yet: hidden from the wardrobe, drawn as the default */
  legacy?: boolean;
}

export const HEAD: Cosmetic[] = [
  { id: 'none', name: 'Bare Head', desc: 'No headgear: show your face and hair.' },
  { id: 'steel', name: 'Steel Helm', desc: 'Standard issue. Reliable, like a well-tested component.', helmet: true, shape: 'helm' },
  { id: 'bronze', name: 'Bronze Helm', desc: 'Warm metal, worn by those who ship on Fridays.', pal: { h: '#b0804a', H: '#e8b878', d: '#7a5428' }, helmet: true, shape: 'helm' },
  { id: 'obsidian', name: 'Obsidian Helm', desc: 'Dark mode, permanently.', pal: { h: '#4a4458', H: '#8a82a0', d: '#2a2636' }, helmet: true, shape: 'helm' },
  { id: 'hood', name: 'Wanderer\'s Hood', desc: 'For long nights of reading documentation.', pal: { h: '#3f5e36', H: '#6a9058', d: '#284a26' }, helmet: true, shape: 'hood' },
  { id: 'bandana', name: 'Red Bandana', desc: 'Frontend flair. Ties back the hair during a long refactor.', legacy: true },
  { id: 'beanie', name: 'Dev Beanie', desc: 'Knitted in the colours of a dark IDE theme.', legacy: true },
  { id: 'py-hat', name: 'Pythonista Hat', desc: 'Blue and gold. Proof you speak Python.', shape: 'hat', pal: { h: '#3a6ea8', H: '#5a90c8', d: '#24486e', r: '#f0c840' },
    unlock: { gear: 'py-hat', hint: 'Fell Ouroboros' } },
  { id: 'antlers', name: 'Ancestral Antlers', desc: 'Tangled in the root door at the far end of the Eternal City. They glow faintly in the dark.', legacy: true,
    unlock: { boss: 'lg-boss', hint: 'Fell the spirit beneath the Cradle' } },
  { id: 'crown', name: 'Crown of Mastery', desc: 'Every camp of the Cradle cleared.', legacy: true,
    unlock: { allCamps: true, hint: 'Clear all 8 camps of the Cradle' } },
  { id: 'fullstack-helm', name: 'Full-Stack Helm', desc: 'Red crest, gold band, blue visor: every layer of the stack.', pal: { h: '#3a6ea8', H: '#d8b040', d: '#c0392b' }, helmet: true, shape: 'helm',
    unlock: { gear: 'fullstack-armor', hint: 'Fell Nimbrax' } },
  { id: 'inkseer', name: 'Inkseer Cowl', desc: 'Woven from the ink of an oracle that answered well-asked questions.', pal: { h: '#3a2a6a', H: '#9a5ae0', d: '#1a1030' }, helmet: true, shape: 'hood', unlock: { boss: 'sx-oracle', hint: 'A secret of the Starlit Athenaeum' } },
  { id: 'quorum', name: 'Circlet of Quorum', desc: 'Three crystals that agree, eventually.', pal: { h: '#9ac8e0', H: '#e8f8ff', d: '#3aa0c0' }, helmet: true, shape: 'helm', unlock: { boss: 'sx-quorra', hint: 'A secret of the Frostpeaks' } },
  { id: 'sphinx', name: 'Sphinx Crown', desc: 'Striped blue and gold, with a marker tucked behind the ear.', pal: { h: '#3a6ea8', H: '#f0c860', d: '#24486e' }, helmet: true, shape: 'hood', unlock: { boss: 'sx-sphinx', hint: 'A secret of the Bloomwood' } },
  { id: 'gladiator', name: 'Gladiator\'s Helm', desc: 'Dented on every floor of the Proving Tower.', pal: { h: '#8a7a5a', H: '#c8b07a', d: '#4a3e28' }, helmet: true, shape: 'helm',
    unlock: { tower: true, hint: 'Found in the Proving Tower' } },
  { id: 'laurel', name: 'Tower Laurel', desc: 'Green leaves for a run that kept climbing.', legacy: true,
    unlock: { tower: true, hint: 'Found in the Proving Tower' } },
  // ── the Angular path: a hunter's wardrobe from the lamplit city ──
  { id: 'ng-tricorn', name: 'Lamplighter\'s Tricorn', desc: 'Three corners and a red band. Every lamp in the Ward was lit by someone wearing one.', path: 'angular', shape: 'hat',
    pal: { h: '#2e2834', H: '#4a4252', d: '#1a161e', r: '#9a2030' },
    unlock: { gear: 'py-hat', hint: 'Fell Vicar Hoistwell' } },
  { id: 'ng-beak', name: 'Physician\'s Beak', desc: 'A leather mask with green lenses. It smells faintly of test fixtures.', path: 'angular', legacy: true,
    unlock: { boss: 'sx-ng-release', hint: 'A secret of the Clinic' } },
  { id: 'ng-blindfold', name: 'Choir Blindfold', desc: 'The choir sings with its eyes covered. It sees the dependency graph instead.', path: 'angular', legacy: true,
    unlock: { boss: 'sx-ng-arch', hint: 'A secret of the Choir Cathedral' } },
  { id: 'ng-cage', name: 'Thinker\'s Cage', desc: 'An iron cage for a head too full of system designs. It keeps the ideas from escaping.', path: 'angular', legacy: true,
    unlock: { boss: 'sx-ng-system', hint: 'A secret of the Clocktower' } },
  { id: 'ng-crown', name: 'Crown of Lamps', desc: 'Every camp of the Lamplit Ward cleared. Its little flames never go out.', path: 'angular', legacy: true,
    unlock: { allCamps: true, hint: 'Clear all 9 camps of the Lamplit Ward' } },
  { id: 'ng-halo', name: 'Halo of the Waning Moon', desc: 'Hung on the root door at the far end of the Old Ward. It dims when you are wrong.', path: 'angular', legacy: true,
    unlock: { boss: 'ow-boss', hint: 'Fell the beast beneath the Lamplit Ward' } },
  { id: 'ng-hunter-helm', name: 'Hunter\'s Cap', desc: 'Weathered leather, pulled low. Worn by those who know both ends of the wire.', path: 'angular', pal: { h: '#4a3e34', H: '#7a6a58', d: '#2a2420' }, helmet: true, shape: 'hood',
    unlock: { gear: 'fullstack-armor', hint: 'Fell the Astral Architect' } },
  { id: 'ng-tide', name: 'Cantor\'s Veil', desc: 'Sea-green and always a little damp. Through it, every update arrives late but in order.', path: 'angular', pal: { h: '#2a5a5a', H: '#6aa8a0', d: '#163a3a' }, helmet: true, shape: 'hood',
    unlock: { boss: 'sx-ng-sync', hint: 'A secret of the Tidewatch Hamlet' } },
  // ── the Neon Path: a Tracer's wardrobe from the rain-soaked city ──
  { id: 'ai-visor', name: 'Tracer\'s Visor', desc: 'A dark helmet with a neon slit. Confidence shows cyan, correctness shows pink; they rarely match.', path: 'llm', pal: { h: '#1a1a2a', H: '#4af0ff', d: '#0a0a14' }, helmet: true, shape: 'helm',
    unlock: { gear: 'py-hat', hint: 'Fell Mirrorface' } },
  { id: 'ai-tracer-helm', name: 'Engineer\'s Hood', desc: 'A rain hood over a thin headset. Worn by those who build with minds, not only talk to them.', path: 'llm', pal: { h: '#2a2a3a', H: '#ff4ad0', d: '#14141e' }, helmet: true, shape: 'hood',
    unlock: { gear: 'fullstack-armor', hint: 'Fell Paragon' } },
  { id: 'ai-dreamveil', name: 'Dreamer\'s Veil', desc: 'White gauze that glows faintly, as if something behind it is still dreaming.', path: 'llm', pal: { h: '#e8e4f4', H: '#ffffff', d: '#a8a0c8' }, helmet: true, shape: 'hood',
    unlock: { boss: 'sx-ai-dream', hint: 'A secret of the Maker\'s Ziggurat' } },
];

export const CHEST: Cosmetic[] = [
  { id: 'crimson', name: 'Crimson Cape', desc: 'The frontend colours you started in.' },
  { id: 'ranger', name: 'Forest Ranger', desc: 'Green and leather, for quiet trails between camps.', pal: { c: '#3f6e3a', C: '#284a26', b: '#7a6a4a', y: '#c8b070' } },
  { id: 'hoodie', name: 'Midnight Hoodie', desc: 'The true armour of the developer.', pal: { c: '#2c2c3a', C: '#1a1a24', b: '#3c3c4e', y: '#9a9ab0', W: '#9a9ab0' } },
  { id: 'azure', shape: 'coat', name: 'Azure Robe', desc: 'Blue cloth with gold trim, for long nights of study.', pal: { c: '#3a6ea8', C: '#24486e', b: '#4a5a8a', y: '#f0c840', W: '#f0c840' } },
  { id: 'violet', name: 'Royal Violet', desc: 'For those who decorate their functions.', pal: { c: '#6a3a9a', C: '#44245e', b: '#7a6a94', y: '#e8c170' } },
  { id: 'snow', shape: 'coat', name: 'Snowfield Coat', desc: 'Light theme. Bold choice.', pal: { c: '#d8dce8', C: '#9aa0b0', b: '#8b9bb4', y: '#6ab0f0', W: '#6ab0f0' } },
  { id: 'ember', name: 'Ember Plate', desc: 'Forged in the vault of the Hoarder.', pal: { c: '#8a3a1c', C: '#5a240e', b: '#b07a40', y: '#f8e070' },
    unlock: { boss: 'pc-hoarder', hint: 'Fell the Hoarder' } },
  { id: 'glint', shape: 'coat', name: 'Starweave Robe', desc: 'Academy blue with starlight trim.', pal: { c: '#2a3a8a', C: '#1a2460', b: '#3a4a9a', y: '#9ab8ff', W: '#9ab8ff' },
    unlock: { boss: 'dp-boss', hint: 'Fell Metamora' } },
  { id: 'fullstack', name: 'Full-Stack Armor', desc: 'Frontend red, backend gold, database blue.', pal: { c: '#c0392b', C: '#3a6ea8', b: '#d8b040', y: '#ffffff', W: '#f8e070' },
    unlock: { gear: 'fullstack-armor', hint: 'Fell Nimbrax' } },
  { id: 'covenant', shape: 'coat', name: 'Robe of the Covenant', desc: 'White and brass: every promise kept, every version supported.', pal: { c: '#e8e0d0', C: '#a8a090', b: '#b08a30', y: '#f0d070', W: '#f0d070' }, unlock: { boss: 'sx-covenant', hint: 'A secret of the Gilded Citadel' } },
  { id: 'schema', name: 'Schema Plate', desc: 'Slate green, ruled into neat rows and columns.', pal: { c: '#4a6a5a', C: '#2a4438', b: '#7aa08a', y: '#9ad0a0', W: '#9ad0a0' }, unlock: { boss: 'sx-normalis', hint: 'A secret of the Relational Depths' } },
  { id: 'oncall', name: 'On-Call Hoodie', desc: 'Black, with a red light that blinks at 3 am.', pal: { c: '#1e1e26', C: '#101016', b: '#3a3a46', y: '#ff4a3a', W: '#ff4a3a' }, unlock: { boss: 'sx-pager', hint: 'A secret of the Emberworks' } },
  { id: 'synth', name: 'Synthweave Mantle', desc: 'Neon teal threads that hum like a swarm at work.', pal: { c: '#1a3a3a', C: '#0a2020', b: '#2a5a5a', y: '#6af0d0', W: '#6af0d0' }, unlock: { boss: 'sx-synthex', hint: 'A secret of the Cloudreach' } },
  { id: 'tabard', name: 'Arena Tabard', desc: 'Sand-coloured cloth with a red stripe, from the Coliseum stores.', pal: { c: '#c8a870', C: '#8a6a3a', b: '#a02828', y: '#f0e0b0', W: '#f0e0b0' },
    unlock: { tower: true, hint: 'Found in the Proving Tower' } },
  { id: 'nightfloor', shape: 'coat', name: 'Nightfloor Mantle', desc: 'Woven from the dark between the highest floors.', pal: { c: '#241a3a', C: '#120c20', b: '#5a3a8a', y: '#c890ff', W: '#c890ff' },
    unlock: { tower: true, hint: 'Found in the Proving Tower' } },
  // ── the Angular path ──
  { id: 'ng-greatcoat', shape: 'coat', name: 'Hunter\'s Greatcoat', desc: 'Long, dark and patched at the elbows: the coat every hunter of the Ward wakes up in.', path: 'angular', pal: { c: '#3a3236', C: '#221c20', b: '#5a4a3a', y: '#a08a6a', W: '#a08a6a' } },
  { id: 'ng-vestment', shape: 'coat', name: 'Choir Vestments', desc: 'White and pale blue, with silver thread in the shape of an injector tree.', path: 'angular', pal: { c: '#d8dce8', C: '#8a94b0', b: '#5a6a9a', y: '#c8d8ff', W: '#c8d8ff' }, unlock: { boss: 'ng-boss', hint: 'Fell Saint Zoneward' } },
  { id: 'ng-surplice', shape: 'coat', name: 'Inquisitor\'s Surplice', desc: 'White linen, crimson stole. Every seam is strictly typed.', path: 'angular', pal: { c: '#e8e2d8', C: '#a8a098', b: '#9a2030', y: '#e05060', W: '#e05060' }, unlock: { boss: 'sx-ng-types', hint: 'A secret of the Cathedral of Strict Types' } },
  { id: 'ng-painted', name: 'Gallery Doublet', desc: 'Black velvet with stripes of every colour in the palette. Contrast ratio: impeccable.', path: 'angular', pal: { c: '#1e1a24', C: '#0e0c12', b: '#d06a9a', y: '#f0c0e0', W: '#f0c0e0' }, unlock: { boss: 'sx-ng-design', hint: 'A secret of the Painted Quarter' } },
  { id: 'ng-oilskin', name: 'Wrecker\'s Oilskin', desc: 'Ochre oilcloth that sheds rain and leaked tokens alike.', path: 'angular', pal: { c: '#a8842a', C: '#6a5218', b: '#4a3a1a', y: '#f0d070', W: '#f0d070' }, unlock: { boss: 'sx-ng-incident', hint: 'A secret of the Fogbound Wharf' } },
  { id: 'ng-garb', name: 'Full-Stack Hunter\'s Garb', desc: 'Browser crimson over server grey, with a database-blue sash.', path: 'angular', pal: { c: '#8a2030', C: '#4a4a56', b: '#2a4a8a', y: '#e8d8b0', W: '#e8d8b0' }, unlock: { gear: 'fullstack-armor', hint: 'Fell the Astral Architect' } },
  { id: 'ng-gilded', name: 'Gilded Hunter\'s Coat', desc: 'Black and gold, for the hunter who won gold at every shrine of the city.', path: 'angular', pal: { c: '#2a2218', C: '#141008', b: '#c8a040', y: '#f8e070', W: '#f8e070' }, unlock: { allGold: true, hint: 'Win gold at all 16 shrines of the city' } },
  { id: 'ng-gascoat', shape: 'coat', name: 'Gaslighter\'s Coat', desc: 'Singed at the hem by the Coercer\'s twin flames.', path: 'angular', pal: { c: '#5a2a1a', C: '#341610', b: '#c06a2a', y: '#ffb050', W: '#ffb050' }, unlock: { boss: 'js-coercer', hint: 'Fell the Coercer' } },
  // ── the Neon Path ──
  { id: 'ai-coat', shape: 'coat', name: 'Rain-Slick Coat', desc: 'Clear vinyl over charcoal. Every Tracer wakes up in one.', path: 'llm', pal: { c: '#2a2e3a', C: '#16181e', b: '#4af0ff', y: '#a0f8ff', W: '#a0f8ff' } },
  { id: 'ai-hawkcoat', name: 'Hawker\'s Apron', desc: 'Brass buttons and a ledger pocket. Smells of noodles and spent tokens.', path: 'llm', pal: { c: '#5a3a1a', C: '#341e0e', b: '#ffb040', y: '#ffe0a0', W: '#ffe0a0' }, unlock: { boss: 'nr-hawker', hint: 'Fell the Token Hawker' } },
  { id: 'ai-neonjacket', name: 'Neon Tracer\'s Jacket', desc: 'Black leather with pink piping that never quite stops flickering.', path: 'llm', pal: { c: '#1a1420', C: '#0a080e', b: '#ff4ad0', y: '#ffa0e8', W: '#ffa0e8' }, unlock: { boss: 'sx-ai-ad', hint: 'A secret of the Rainline' } },
  { id: 'ai-examcoat', shape: 'coat', name: 'Examiner\'s Longcoat', desc: 'Grey wool with a lamp-shaped pin. It has asked a thousand questions and believed few answers.', path: 'llm', pal: { c: '#4a4e58', C: '#2a2c34', b: '#6af0ff', y: '#d0f8ff', W: '#d0f8ff' }, unlock: { boss: 'sx-ai-exam', hint: 'A secret of the Memory Vaults' } },
  { id: 'ai-gilded', name: 'Gilded Tracer\'s Coat', desc: 'Gold vinyl that throws the neon back at the city. For the Tracer who won gold at every shrine.', path: 'llm', pal: { c: '#c8a030', C: '#8a6a18', b: '#4af0ff', y: '#fff0a0', W: '#fff0a0' }, unlock: { allGold: true, hint: 'Win gold at every shrine of the Neon Path' } },
  // ── Hearthwood: in the forest you are an animal, and these are the scarves and jumpers you wear ──
  { id: 'fw-scarf', name: 'Patchwork Scarf', desc: 'Knitted by someone who loves you. Every Hearthwood traveller starts with one.', path: 'forest', pal: { c: '#c8584a', C: '#9a3e34', b: '#e8c860', y: '#f8e8a0' } },
  { id: 'fw-mossy', name: 'Moss-Green Scarf', desc: 'Soft as the bank of a brook.', path: 'forest', pal: { c: '#6a9a4a', C: '#4e7a36', b: '#c8a060', y: '#e8d8a0' } },
  { id: 'fw-sky', name: 'Bluebell Scarf', desc: 'The colour of the Heights on a clear morning.', path: 'forest', pal: { c: '#6a90c8', C: '#4a6ea8', b: '#f0f0f0', y: '#ffffff' } },
  { id: 'fw-cardigan', name: 'Kettle-Warm Cardigan', desc: 'A copper-coloured cardigan that always smells faintly of tea.', path: 'forest', pal: { c: '#d08a4a', C: '#a8663a', b: '#f0d0a0', y: '#fff0d0' }, unlock: { boss: 'sx-fw-kettle', hint: 'A secret of Thimblewick Hollow' } },
  { id: 'fw-meadowscarf', name: 'Sunflower Scarf', desc: 'Bright yellow with brown dots. Bees like it a little too much.', path: 'forest', pal: { c: '#f0c040', C: '#c89a20', b: '#7a5a3a', y: '#fff0a0' }, unlock: { boss: 'sx-fw-door', hint: 'A secret of Lanternmeadow' } },
  { id: 'fw-mosscoat', name: 'Moss-Lined Coat', desc: 'Mushroom red outside, soft moss inside. Made for long evenings in the library.', path: 'forest', pal: { c: '#b04a3a', C: '#86362a', b: '#8ab06a', y: '#d8f0b0' }, unlock: { boss: 'sx-fw-ledger', hint: 'A secret of the Rootcellar Deeps' } },
  { id: 'fw-skycloak', name: 'Cloud-Grey Cloak', desc: 'Light as mist, warm as a lighthouse lamp.', path: 'forest', pal: { c: '#c8d0dc', C: '#9aa4b4', b: '#f8e070', y: '#fffbe0' }, unlock: { boss: 'sx-fw-lighthouse', hint: 'A secret of Windwhistle Heights' } },
  { id: 'fw-gilded', name: 'Golden Acorn Scarf', desc: 'Woven with golden thread, for the traveller who won gold at every shrine.', path: 'forest', pal: { c: '#e0b030', C: '#b08418', b: '#fff0a0', y: '#ffffff' }, unlock: { allGold: true, hint: 'Win gold at every shrine of Hearthwood' } },
  { id: 'fw-jumper', name: 'Engineer\'s Cosy Jumper', desc: 'Four wools: oak brown, meadow gold, mushroom red and sky blue. You are a software engineer now.', path: 'forest', pal: { c: '#8a5a3a', C: '#6a4228', b: '#f0c040', y: '#6a90c8' }, unlock: { gear: 'fullstack-armor', hint: 'Befriend Captain Nimbus' } },
  { id: 'ai-duster', shape: 'coat', name: 'AI Engineer\'s Duster', desc: 'Long, dark and wet with neon rain. Every pocket holds an eval.', path: 'llm', pal: { c: '#1e2230', C: '#0e1018', b: '#4af0ff', y: '#ff4ad0', W: '#ff4ad0' }, unlock: { gear: 'fullstack-armor', hint: 'Fell Paragon' } },
];

export const LEGS: Cosmetic[] = [
  { id: 'charcoal', name: 'Charcoal Greaves', desc: 'Matches everything.' },
  { id: 'leather', name: 'Leather Boots', desc: 'Broken in on many a dirt path.', pal: { l: '#6b4a2e' } },
  { id: 'navy', name: 'Navy Trousers', desc: 'Smart casual for the stand-up.', pal: { l: '#2a3a6a' } },
  { id: 'moss', name: 'Moss Leggings', desc: 'Blend into the forest.', pal: { l: '#2f5a2a' } },
  { id: 'crimson-legs', name: 'Crimson Hose', desc: 'Bold.', pal: { l: '#7a2030' } },
  { id: 'bone', shape: 'greaves', name: 'Bone Greaves', desc: 'Pale and quiet.', pal: { l: '#b8b0a0' } },
  { id: 'messenger', name: 'Messenger Boots', desc: 'Winged gold, fast as a 204.', pal: { l: '#d8b040' }, unlock: { gear: 'messenger-boots', hint: 'Fell Restorius' } },
  { id: 'fullstack-greaves', shape: 'greaves', name: 'Full-Stack Greaves', desc: 'Database blue, for standing on solid ground.', pal: { l: '#2a4a8a' }, unlock: { gear: 'fullstack-armor', hint: 'Fell Nimbrax' } },
  { id: 'throttle', shape: 'greaves', name: 'Valve-Stompers', desc: 'Copper boots with little pressure valves on the heels.', pal: { l: '#b0603a' }, unlock: { boss: 'sx-throttle', hint: 'A secret of the Thunderspire' } },
  { id: 'sandals', name: 'Arena Sandals', desc: 'Laced high, sand still in the straps.', pal: { l: '#a8804a' }, unlock: { tower: true, hint: 'Found in the Proving Tower' } },
  { id: 'ironshin', shape: 'greaves', name: 'Iron Shins', desc: 'Heavy. Every floor felt it.', pal: { l: '#5a6070' }, unlock: { tower: true, hint: 'Found in the Proving Tower' } },
  { id: 'ng-boots', name: 'Hunter\'s Boots', desc: 'Cobblestone-worn, laced to the knee.', path: 'angular', pal: { l: '#3a2a22' } },
  { id: 'ng-waders', name: 'Hamlet Waders', desc: 'Sea-stained rubber up to the thigh. The tide never quite completes.', path: 'angular', pal: { l: '#2a4a48' }, unlock: { boss: 'rx-boss', hint: 'Fell the Tide That Never Completes' } },
  { id: 'ng-greaves', shape: 'greaves', name: 'Leechbane Greaves', desc: 'Copper-banded. Nothing feeds on your milliseconds while you wear them.', path: 'angular', pal: { l: '#8a5a3a' }, unlock: { boss: 'js-leech', hint: 'A hidden grove of the Lamplit Ward' } },
  { id: 'ai-boots', name: 'Puddle Boots', desc: 'Black rubber with cyan soles. They have stepped in every puddle of the Rainline.', path: 'llm', pal: { l: '#1a1c24' } },
  { id: 'ai-streamers', shape: 'greaves', name: 'Streaming Boots', desc: 'Chrome-toed. Each step lands before the last one finishes echoing.', path: 'llm', pal: { l: '#4ab0c8' }, unlock: { gear: 'messenger-boots', hint: 'Clear the camp of tool use' } },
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
export const HAIR: Cosmetic[] = [
  { id: 'short', name: 'Short', desc: 'Low maintenance.' },
  { id: 'long', name: 'Long', desc: 'Falls over your shoulders.', shape: 'long' },
  { id: 'ponytail', name: 'Ponytail', desc: 'Tied back for focus.', legacy: true },
  { id: 'mohawk', name: 'Mohawk', desc: 'Rebel without a linter.', legacy: true },
  { id: 'bob', name: 'Bob', desc: 'Neat and sharp.', legacy: true },
  { id: 'bald', name: 'Bald', desc: 'Aerodynamic.', legacy: true },
  { id: 'curly', name: 'Curly', desc: 'Volume, like your logs.', legacy: true },
];

// ---------- shields (off hand) ----------
export const SHIELD: Cosmetic[] = [
  { id: 'none', name: 'No Shield', desc: 'Both hands free.' },
  { id: 'buckler', name: 'Oak Buckler', desc: 'Small, round and iron-rimmed. Turns aside the odd off-by-one.', shape: 'buckler' },
  { id: 'kite', name: 'Kite Shield', desc: 'Tall steel with a gold sigil. It covers you from shoulder to shin.', shape: 'kite' },
  { id: 'py-shield', name: 'Serpent Crest Shield', desc: 'Two serpents, blue and gold, coiled around each other. Every Pythonista knows the sign.', shape: 'python',
    unlock: { boss: 'pc-ouroboros', hint: 'Fell Ouroboros' } },
  { id: 'ng-shield', name: 'Crimson Crest Shield', desc: 'A red crest with a white A, the sign every hunter of the Ward fights under.', shape: 'angular', path: 'angular',
    unlock: { boss: 'js-boss', hint: 'Fell Vicar Hoistwell' } },
  { id: 'ai-shield', name: 'Neon Sigil Shield', desc: 'Black glass with a cyan spark at its heart. It flickers whenever something nearby starts to think.', shape: 'neon', path: 'llm',
    unlock: { boss: 'nr-boss', hint: 'Fell Mirrorface' } },
];

export const BASES: Cosmetic[] = [
  { id: 'custom', name: 'Custom Hero', desc: 'Your own adventurer: choose skin, hair, helmets and clothes.' },
  ...CHAR_SHEETS.map(c => ({ id: c.id, name: c.name, desc: 'A ready-made hero. Wardrobe and hair only apply to the Custom Hero.',
    ...(c.id === 'MaskGoldRacoon' ? { unlock: { allGold: true, hint: 'Win gold at all 18 shrines' } } : c.unlock ? { unlock: { boss: c.unlock.boss, hint: c.unlock.hint } } : {}) })),
];

export interface Preset { name: string; skin: string; hair: string; hairColor: string }
export const PRESETS: Preset[] = [
  { name: 'Night Owl', skin: 'warm', hair: 'short', hairColor: 'black' },
  { name: 'Sunny Dev', skin: 'fair', hair: 'long', hairColor: 'blonde' },
  { name: 'Rustacean', skin: 'fair', hair: 'long', hairColor: 'red' },
  { name: 'Grey Wizard', skin: 'olive', hair: 'long', hairColor: 'silver' },
  { name: 'Neon Hacker', skin: 'brown', hair: 'short', hairColor: 'pink' },
  { name: 'Scholar', skin: 'warm', hair: 'short', hairColor: 'brown' },
  { name: 'Glint Sorcerer', skin: 'ghost', hair: 'long', hairColor: 'blue' },
  { name: 'Captain', skin: 'dark', hair: 'short', hairColor: 'black' },
];

export const SLOTS: { slot: Slot; label: string; items: Cosmetic[]; group: 'Body' | 'Gear' }[] = [
  { slot: 'base', label: 'Character', items: BASES, group: 'Body' },
  { slot: 'skin', label: 'Skin', items: SKIN, group: 'Body' },
  { slot: 'hair', label: 'Hairstyle', items: HAIR, group: 'Body' },
  { slot: 'hairColor', label: 'Hair colour', items: HAIR_COLOR, group: 'Body' },
  { slot: 'head', label: 'Head', items: HEAD, group: 'Gear' },
  { slot: 'chest', label: 'Chest', items: CHEST, group: 'Gear' },
  { slot: 'legs', label: 'Legs', items: LEGS, group: 'Gear' },
  { slot: 'shield', label: 'Shield', items: SHIELD, group: 'Gear' },
];

/** the save of one path: the one being played, or the one asleep in s.paths */
function saveOf(s: SaveState, path: 'python' | 'angular' | 'llm' | 'forest'): SaveState | undefined {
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
  if (u.allCamps) return MANIFEST[path][0].quests.every(q => sv.quests?.[q]?.cleared);
  if (u.allGold) return Object.values(sv.minis ?? {}).filter(m => m.medal >= 3).length >= MINIGAMES.filter(g => MANIFEST[path].some(r => r.id === g.region)).length;
  return true;
}

export function currentLook(s: SaveState): Look {
  const look = { ...DEFAULT_LOOK, ...(s.look ?? {}) };
  // the Try/Except Shield used to be drawn on the hero: old saves start with a shield on
  if (!s.look?.shield && s.gear?.['try-shield'] && (s.path ?? 'python') !== 'angular') look.shield = 'kite';
  return look;
}

const find = (list: Cosmetic[], id: string) => list.find(c => c.id === id) ?? list[0];
/** like find, but items that are not drawn yet fall back to the first entry */
const drawn = (list: Cosmetic[], id: string) => { const c = find(list, id); return c.legacy ? list[0] : c; };

/** which drawn shapes a look uses */
export function heroParts(look: Look): HeroParts {
  const head = drawn(HEAD, look.head), shield = drawn(SHIELD, look.shield);
  return {
    hair: drawn(HAIR, look.hair).shape === 'long' ? 'long' : 'short',
    head: head.shape === 'helm' || head.shape === 'hood' || head.shape === 'hat' ? head.shape : 'hair',
    torso: drawn(CHEST, look.chest).shape === 'coat' ? 'coat' : 'tunic',
    legs: drawn(LEGS, look.legs).shape === 'greaves' ? 'greaves' : 'trousers',
    shield: shield.shape === 'buckler' || shield.shape === 'kite' || shield.shape === 'python' || shield.shape === 'angular' || shield.shape === 'neon' ? shield.shape : undefined,
  };
}

/** a blank canvas for a full hero strip (16 frames of HF px) */
export function heroCanvas(): HTMLCanvasElement {
  const [c] = canvas(HF * 16, HF);
  return c;
}

/**
 * Draws the full hero strip (16 frames: down, up, right, left x 2, then the second half of the
 * walk) with the chosen look and the functional gear layers (satchel, pistol) into `target`.
 * 'offhand' layers are left out while a shield is worn.
 */
export function composeHero(target: HTMLCanvasElement, look: Look, gearLayers: (HeroLayer & { offhand?: boolean })[], opts: { gear?: string[]; path?: string } = {}) {
  const ctx = target.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, target.width, target.height);
  const sheet = look.base !== 'custom' ? sheetImg.get(look.base) : undefined;
  if (sheet) {
    // ready-made 16 px characters, kept at their own size, feet on the bottom row. Frames 0-7:
    // down A/B, up A/B, right A/B, left A/B; 8-15 the second half of each walk cycle
    const col = [0, 0, 1, 1, 3, 3, 2, 2];
    for (let i = 0; i < 16; i++) {
      const f = i % 8, row = (f % 2) + (i >= 8 ? 2 : 0);
      ctx.drawImage(sheet, col[f] * 16, row * 16, 16, 16, i * HF + (HF - 16) / 2, HF - 16, 16, 16);
    }
    return;
  }
  const parts = heroParts(look);
  const pal: Palette = { ...heroPal };
  for (const [list, id] of [[SKIN, look.skin], [HAIR_COLOR, look.hairColor], [HEAD, look.head], [CHEST, look.chest], [LEGS, look.legs]] as const)
    Object.assign(pal, drawn(list, id).pal ?? {});
  // Pythonborne wears the classic 16 px knight (art/hero16.ts); the 24 px parts below stay for
  // previews of items drawn only there
  const path = opts.path ?? activePath();
  if (path !== 'forest') {
    const all: Palette = { ...heroPal };
    for (const [list, id] of [[SKIN, look.skin], [HAIR_COLOR, look.hairColor], [HEAD, look.head], [CHEST, look.chest], [LEGS, look.legs]] as const)
      Object.assign(all, find(list, id).pal ?? {});
    const gear = opts.gear ?? gearLayers.map(l => (l as { id?: string }).id).filter((x): x is string => !!x);
    drawClassicHero(ctx, look, all, parts.shield, gear, path, !!find(HEAD, look.head).helmet);
    return;
  }
  const layers = gearLayers.filter(l => !(l.offhand && parts.shield));
  for (let i = 0; i < 16 && i * HF < target.width; i++) drawHeroFrame(ctx, i, i * HF, parts, pal, layers);
}

/** Small preview of one cosmetic on the hero (front view), for the wardrobe grid. */
export function previewItem(slot: Slot, item: Cosmetic, look: Look, scale = 4): string {
  const l = { ...look, [slot]: item.id } as Look;
  if ((slot === 'hair' || slot === 'hairColor' || slot === 'skin') && drawn(HEAD, l.head).helmet) l.head = 'none';
  if (slot !== 'base') l.base = 'custom';
  const [c] = canvas(HF, HF);
  composeHero(c, l, []);
  if (activePath() !== 'forest') {
    // the classic hero (and every ready-made one) is 16 px, centred at the bottom of the frame
    const [o16, g16] = canvas(16 * scale, 16 * scale);
    g16.imageSmoothingEnabled = false;
    g16.drawImage(c, (HF - 16) / 2, HF - 16, 16, 16, 0, 0, 16 * scale, 16 * scale);
    return o16.toDataURL();
  }
  // the grid cell is 16*scale px; draw the hero at the largest whole-pixel scale that fits
  const size = 16 * scale, k = Math.max(1, Math.floor(size / HF)), d = HF * k;
  const [out, octx] = canvas(size, size);
  octx.imageSmoothingEnabled = false;
  octx.drawImage(c, 0, 0, HF, HF, Math.floor((size - d) / 2), size - d, d, d);
  return out.toDataURL();
}

/** cosmetics that only drop in the Proving Tower */
export const TOWER_COSMETICS: { c: Cosmetic; slot: 'head' | 'chest' | 'legs' }[] = [
  ...HEAD.filter(c => c.unlock?.tower).map(c => ({ c, slot: 'head' as const })),
  ...CHEST.filter(c => c.unlock?.tower).map(c => ({ c, slot: 'chest' as const })),
  ...LEGS.filter(c => c.unlock?.tower).map(c => ({ c, slot: 'legs' as const })),
];

/** Hearthwood: the scarf colour of your animal, taken from the chest piece you wear */
export function scarfColour(s: SaveState): string {
  const id = currentLook(s).chest;
  return CHEST.find(c => c.id === id && c.path === 'forest')?.pal?.c ?? '#c8584a';
}
