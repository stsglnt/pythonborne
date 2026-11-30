// The classic Pythonborne hero: the original 16x16 knight, restored after the 24 px chibi redraw
// (Stan preferred the old style). Rows, head pieces and hairstyles are the originals from before
// that redraw. Each 16 px frame is drawn into the shared 24 px frame (HF), centred, feet on the
// bottom row, so everything else that reads the hero strip (map, battle, echoes, co-op) is unchanged.
// Hearthwood draws its animals instead (art/critters.ts).
import { drawRows, strip, type Palette } from './pixel';
import { heroPal } from './sprites';
import { HF } from './hero';
import { SHIELD_PAL, type ShieldShape } from './hero';

type View = 'down' | 'up' | 'side';
interface OldItem {
  id: string; name?: string; desc?: string; pal?: Palette; helmet?: boolean;
  overlay?: { down: string[]; up: string[]; side: string[]; pal: Palette };
  style?: { down: Record<number, string>; up: Record<number, string>; side: Record<number, string> };
  [k: string]: unknown;
}

// 16x16 hero: rows 0-7 head (face + hair), 8-12 torso (scarf, pauldron, belted tunic), 13-15 legs and boots.
const heroDown = [
  '................',
  '....kkkkkkkk....',
  '...kaaaaaaaAk...',
  '...kaAaaaaAak...',
  '...kassssssak...',
  '...kasEssEsak...',
  '...kSssssssSk...',
  '....kSssssSk....',
  '...kkffffffkk...',
  '..kbbkfFFfkcck..',
  '.kbbckcyyckccck.',
  '.ksckcbybbckcsk.',
  '..kkkCCCCCCkkk..',
  '....kllk.kllk...',
  '....kook.kook...',
  '....kkkk.kkkk...',
];
const heroDownB = [...heroDown.slice(0, 13), '....kllk.kllk...', '....kkkk.kook...', '.........kkkk...'];
const heroUp = [
  '................',
  '....kkkkkkkk....',
  '...kaaaaaaaAk...',
  '...kaaaaaaaAk...',
  '...kaAaaaaaAk...',
  '...kaaaaaaaAk...',
  '...kAaaaaaaAk...',
  '....kAaaaaAk....',
  '...kkffffffkk...',
  '..kcckcffckbbk..',
  '.kccckccFckcbbk.',
  '.ksckcCcFCckcsk.',
  '..kkkCCCCCCkkk..',
  '....kllk.kllk...',
  '....kook.kook...',
  '....kkkk.kkkk...',
];
const heroUpB = [...heroUp.slice(0, 13), '....kllk.kllk...', '....kook.kkkk...', '....kkkk........'];
const heroSide = [
  '................',
  '.....kkkkkkk....',
  '....kaaaaaaak...',
  '...kAaaaaaaak...',
  '...kaaaassssk...',
  '...kaaaassEsk...',
  '...kaaaSssssk...',
  '....kaaSssSk....',
  '....kkffffkk....',
  '..kFfkccccyck...',
  '...kcccCcccck...',
  '...kcbbysbbk....',
  '...kkCCCCCCk....',
  '.....kllkllk....',
  '.....kookook....',
  '.....kkkkkkk....',
];
const heroSideB = [...heroSide.slice(0, 13), '....kllk.kllk...', '...kook...kook..', '...kkkk...kkkk..'];
/** full helmet head (rows 0-7), recoloured by each helm's palette */
const helmRows = { down: [
  '................',
  '....kkkkkkkk....',
  '...kHHhhhhhdk...',
  '...kHhhhhhhdk...',
  '...khhhhhhhdk...',
  '...kkeekkeekk...',
  '...kdhhhhhhdk...',
  '....kddddddk....',
], up: [
  '................',
  '....kkkkkkkk....',
  '...kHHhhhhhdk...',
  '...kHhhhhhhdk...',
  '...khhhhhhhdk...',
  '...khhhhhhhdk...',
  '...kdhhhhhhdk...',
  '....kddddddk....',
], side: [
  '................',
  '.....kkkkkkk....',
  '....kHHhhhhhk...',
  '...kHhhhhhhdk...',
  '...khhhhkeekk...',
  '...khhhhhhhdk...',
  '...kdhhhhhhhk...',
  '....kddddddk....',
] };

/** frames: 0-1 down, 2-3 up, 4-5 right, 6-7 left */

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

const HEAD16: OldItem[] = [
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
  { id: 'antlers', name: 'Ancestral Antlers', desc: 'Tangled in the root door at the far end of the Eternal City. They glow faintly in the dark.',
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
  { id: 'ng-halo', name: 'Halo of the Waning Moon', desc: 'Hung on the root door at the far end of the Old Ward. It dims when you are wrong.', path: 'angular',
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

const st = (down: Record<number, string>, up: Record<number, string>, side: Record<number, string>) => ({ down, up, side });
const HAIR16: OldItem[] = [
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

/** the original head piece of an id, if it had its own 16 px art */
export const classicHead = (id: string) => HEAD16.find(h => h.id === id);
export const classicHair = (id: string) => HAIR16.find(h => h.id === id);

/** Hero rows for one frame with the hairstyle applied (overrides may reach the shoulders, rows 0-9). */
function heroRows(base: string[], view: View, hair: OldItem | undefined, helmet: boolean): string[] {
  if (helmet) return [...helmRows[view], ...base.slice(8)];
  const o = hair?.style?.[view] ?? {};
  return base.map((row, i) => o[i] ?? row);
}

const overlayCache = new Map<string, HTMLCanvasElement>();
function overlayStrip(c: OldItem | undefined): HTMLCanvasElement | null {
  if (!c?.overlay) return null;
  let s = overlayCache.get(c.id);
  if (!s) {
    const o = c.overlay;
    s = strip([{ rows: o.down }, { rows: o.down }, { rows: o.up }, { rows: o.up }, { rows: o.side }, { rows: o.side }, { rows: o.side, flip: true }, { rows: o.side, flip: true }], o.pal);
    overlayCache.set(c.id, s);
  }
  return s;
}

// ---------- the original 16 px gear overlays ----------
const gpal: Palette = { k: '#151018', b: '#3a6ea8', B: '#5a90c8', y: '#f0c840', S: '#d0d8e4', s: '#8b9bb4', d: '#5a6988', w: '#8a5a2e', W: '#b07a40', r: '#c0392b' };
const gpad = (r: string[], top: number) => [...Array(top).fill('................'), ...r];
type Layer16 = { down: string[]; up: string[]; side: string[] };
const satchel: Layer16 = {
  down: gpad(['..kkk...........', '.kwWwk..........', '.kwwwk..........', '..kkk...........'], 9),
  up: gpad(['...........kkk..', '..........kwWwk.', '..........kwwwk.', '...........kkk..'], 9),
  side: gpad(['.........kkk....', '........kwWwk...', '........kwwwk...', '.........kkk....'], 9),
};
const pistol: Layer16 = {
  down: gpad(['............kkk.', '...........kSSSk', '..........kwkkk.', '..........kwk...', '...........k....'], 8),
  up: gpad(['.kkk............', 'kSSSk...........', '.kkkwk..........', '...kwk..........', '....k...........'], 8),
  side: gpad(['..kkkkk.........', '.kSSSSSk........', '..kkkwwk........', '.....kwk........', '......k.........'], 8),
};
const vials: Layer16 = {
  down: gpad(['..kkkkkkkkkkkk..', '..kwrkrkrkrkwk..', '...k.k.k.k.k....'], 9),
  up: gpad(['..kkkkkkkkkkkk..', '..kwwwwwwwwwwk..'], 9),
  side: gpad(['....kkkkkkkk....', '....kwrkrkrk....', '.....k.k.k......'], 9),
};
/** gear drawn on the classic hero, per path; 'behind' = under the body when facing sideways */
const GEAR16: Record<'python' | 'angular', Record<string, { l: Layer16; behind?: boolean; offhand?: boolean }>> = {
  python: { satchel: { l: satchel } },
  angular: { satchel: { l: vials }, 'try-shield': { l: pistol, behind: true, offhand: true } },
};

// ---------- shields in 16 px: the same five signs, small, on the off arm ----------
const SH16: Record<ShieldShape, Layer16> = {
  buckler: { down: gpad(['...........kkkk.', '..........kmMMmk', '..........kmWwmk', '..........kmwwmk', '...........kkkk.'], 8),
    up: gpad(['.kkkk...........', 'kmmmmk..........', 'kmwwmk..........', 'kmmmmk..........', '.kkkk...........'], 8),
    side: gpad(['..kk............', '.kMmk...........', '.kmwk...........', '.kMwk...........', '..kk............'], 8) },
  kite: { down: gpad(['..........kkkkk.', '..........kMqqk.', '..........kqzqk.', '..........kqqqk.', '...........kqk..', '............k...'], 7),
    up: gpad(['.kkkkk..........', '.kwwwk..........', '.kwnwk..........', '.kwwwk..........', '..kwk...........', '...k............'], 7),
    side: gpad(['..kk............', '.kMqk...........', '.kzqk...........', '.kqqk...........', '..kk............'], 7) },
  python: { down: gpad(['..........kkkkk.', '..........kbbqk.', '..........kbeyk.', '..........kqyyk.', '...........kyk..', '............k...'], 7),
    up: gpad(['.kkkkk..........', '.kwwwk..........', '.kwnwk..........', '.kwwwk..........', '..kwk...........', '...k............'], 7),
    side: gpad(['..kk............', '.kbbk...........', '.kbyk...........', '.kyyk...........', '..kk............'], 7) },
  angular: { down: gpad(['...........kk...', '..........krRk..', '..........kreRk.', '..........keERk.', '...........kRk..', '............k...'], 7),
    up: gpad(['.kkkkk..........', '.kwwwk..........', '.kwnwk..........', '.kwwwk..........', '..kwk...........', '...k............'], 7),
    side: gpad(['..kk............', '.krRk...........', '.krRk...........', '.krRk...........', '..kk............'], 7) },
  neon: { down: gpad(['..........kkkkk.', '..........kqcqk.', '..........kcCck.', '..........kqcpk.', '...........kqk..', '............k...'], 7),
    up: gpad(['.kkkkk..........', '.kwwwk..........', '.kwnwk..........', '.kwwwk..........', '..kwk...........', '...k............'], 7),
    side: gpad(['..kk............', '.kqck...........', '.kcCk...........', '.kqck...........', '..kk............'], 7) },
};

const layerFrame = (l: Layer16, f: number) => (f < 2 ? l.down : f < 4 ? l.up : l.side);

export interface ClassicLook { head: string; chest: string; legs: string; skin: string; hair: string; hairColor: string; shield?: string }
/**
 * Draw the classic 16 px hero into a 16-frame strip of HF-sized frames. `pal` already holds the
 * look's colours (skin, hair, chest, legs, head palettes). `gear` lists owned, visible gear ids.
 */
export function drawClassicHero(ctx: CanvasRenderingContext2D, look: ClassicLook, pal0: Palette, shield: ShieldShape | undefined, gear: string[], path: string, newHelmet = false) {
  const rows = [heroDown, heroDownB, heroUp, heroUpB, heroSide, heroSideB, heroSide, heroSideB];
  const views: View[] = ['down', 'down', 'up', 'up', 'side', 'side', 'side', 'side'];
  const head = classicHead(look.head), hair = classicHair(look.hair);
  // pieces drawn after the redraw have no 16 px art: helmets and hoods fall back to the classic helm
  const helmet = head ? !!head.helmet : newHelmet;
  const pal: Palette = { ...pal0, ...(head?.pal ?? {}) };
  const headStrip = overlayStrip(head);
  const g16 = GEAR16[path === 'angular' ? 'angular' : 'python'];
  const layers = gear.map(id => g16[id]).filter((x): x is { l: Layer16; behind?: boolean; offhand?: boolean } => !!x && !(x.offhand && shield));
  const ox0 = (HF - 16) / 2, oy0 = HF - 16;
  const one = document.createElement('canvas'); one.width = 16; one.height = 16;
  const g = one.getContext('2d')!; g.imageSmoothingEnabled = false;
  for (let i = 0; i < 8; i++) {
    g.clearRect(0, 0, 16, 16);
    const side = i >= 4, flip = i >= 6;
    const draw = (l: Layer16, p: Palette) => drawRows(g, layerFrame(l, i), p, 0, 0, flip);
    for (const x of layers) if (x.behind && side) draw(x.l, gpal);
    if (shield && side) draw(SH16[shield], SHIELD_PAL[shield]);
    if (shield && i >= 2 && i < 4) draw(SH16[shield], SHIELD_PAL[shield]);
    drawRows(g, heroRows(rows[i], views[i], hair, helmet), pal, 0, 0, flip);
    for (const x of layers) if (!(x.behind && side)) draw(x.l, gpal);
    if (headStrip) g.drawImage(headStrip, i * 16, 0, 16, 16, 0, 0, 16, 16);
    if (shield && i < 2) draw(SH16[shield], SHIELD_PAL[shield]);
    // the classic hero has a 2-frame walk: frames 8-15 repeat 0-7
    for (const k of [i, i + 8]) { ctx.clearRect(k * HF, 0, HF, HF); ctx.drawImage(one, k * HF + ox0, oy0); }
  }
}
