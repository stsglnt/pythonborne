// The Blueprint Path's pets (16x16, two frames) and its car (24x24, the steed's frame order:
// down x2, up x2, right x2, left x2). Drawn from strings, like the rest of the pixel art.
import { strip, type Palette, canvas, drawRows } from './pixel';

export type PetId = 'pet-memo' | 'pet-quill' | 'pet-brick';
export const PET_IDS: PetId[] = ['pet-memo', 'pet-quill', 'pet-brick'];
export const PETS: Record<PetId, { name: string; short: string; power: string }> = {
  'pet-memo': { name: 'Memo', short: 'blocks one blow', power: 'Memo, the cache sprite: blocks the first blow you would take on the design board.' },
  'pet-quill': { name: 'Quill', short: 'strikes out a wrong option', power: 'Quill, the index owl: strikes out one wrong option, once per phase of the design board.' },
  'pet-brick': { name: 'Brick', short: '+3 coins to build', power: 'Brick, the shard mole: digs up 3 spare coins for the design board.' },
};

// Memo: a little red-and-white flame of warm memory with bright eyes
const memoA = [
  '................', '.......r........', '......rRr.......', '.....rRRr.r.....', '....rRwwRrRr....', '....rwwwwRRr....',
  '...rRwwwwwRr....', '...rwkwwkwwr....', '...rwwwwwwwr....', '...rRwwmwwRr....', '....rRwwwRr.....', '.....rRRRr......',
  '......r.r.......', '.....r...r......', '................', '................'];
const memoB = [
  '................', '........r.......', '.......rRr......', '....r.rRRr......', '...rRrRwwRr.....', '...rRRwwwwr.....',
  '...rRwwwwwRr....', '...rwkwwkwwr....', '...rwwwwwwwr....', '...rRwwmwwRr....', '....rRwwwRr.....', '.....rRRRr......',
  '......r.r.......', '......r.r.......', '................', '................'];
const memoPal: Palette = { r: '#c0302a', R: '#e8584a', w: '#fff0e0', k: '#1a1018', m: '#c0302a' };

// Quill: a round brown owl with big amber eyes and a quill feather tuft
const quillA = [
  '................', '....q......q....', '....bb....bb....', '...bbbbbbbbbb...', '..bbwwwbbwwwbb..', '..bwwkawwakwwb..',
  '..bwwaawwaawwb..', '..bbwwwyywwwbb..', '..bBBbbyybbBBb..', '..bBbcbbbbcbBb..', '..bBbbcbbcbbBb..', '...bBbbbbbbBb...',
  '....bbbbbbbb....', '....y.y..y.y....', '................', '................'];
const quillB = [...quillA.slice(0, 5), '..bwwkkwwkkwwb..', '..bwwkkwwkkwwb..', ...quillA.slice(7, 13), '...y.y....y.y...', '................', '................'];
const quillPal: Palette = { b: '#7a5232', B: '#5a3a20', w: '#f0e4c8', k: '#1a1010', a: '#e8a030', y: '#e8b040', c: '#c8a070', q: '#e0d8c0' };

// Brick: a grey mole with pink nose, big digging paws and a tiny miner's lamp
const brickA = [
  '................', '......yy........', '.....kyyk.......', '....kggggk......', '...kggggggk.....', '..kgggkggkgk....',
  '..kggggggggk....', '.kgggggpgggk....', '.kggggppggggk...', '.kgggggggggpk...', 'pp.kgggggggk.pp.', 'ppp.kggggggk.ppp',
  '.....kkkkkk.....', '................', '................', '................'];
const brickB = [...brickA.slice(0, 10), '.pp.kgggggggk.pp', '.ppp.kggggggkppp', '.....kkkkkk.....', '................', '................', '................'];
const brickPal: Palette = { g: '#7a7680', k: '#2a2630', p: '#e89aa8', y: '#ffd860' };

const ART: Record<PetId, { a: string[]; b: string[]; pal: Palette }> = {
  'pet-memo': { a: memoA, b: memoB, pal: memoPal },
  'pet-quill': { a: quillA, b: quillB, pal: quillPal },
  'pet-brick': { a: brickA, b: brickB, pal: brickPal },
};

/** two 16x16 frames side by side, for the map (Phaser sprite sheet) */
export function makePetStrip(id: PetId): HTMLCanvasElement {
  const p = ART[id];
  return strip([{ rows: p.a }, { rows: p.b }], p.pal, 16);
}
/** one frame, for the fight screen */
export function petCanvas(id: PetId): HTMLCanvasElement {
  const [c, ctx] = canvas(16, 16);
  drawRows(ctx, ART[id].a, ART[id].pal);
  return c;
}

// ---------- the car: three tiers, better with every big boss of the path ----------

export const CAR_TIERS = [
  { name: 'Rattletrap', speed: 1.8, desc: 'A 1920s jalopy that puffs smoke, rattles and never quite stops.' },
  { name: 'Brass Roadster', speed: 2.1, desc: 'An open-top roadster with brass lamps and a growl.' },
  { name: 'Streamliner', speed: 2.4, desc: 'Chrome, fins and a long teardrop body. It hums.' },
] as const;

/** colours per tier: b body, B body dark, t trim, w window, k outline, h headlamp, g tyre, s smoke */
const CAR_PAL: Palette[] = [
  { b: '#4a6a3a', B: '#2e4426', t: '#a88a50', w: '#9ac0d0', k: '#141018', h: '#ffe080', g: '#2a2a2a', s: '#c8c8c8' },
  { b: '#a83a2a', B: '#6a2018', t: '#e0b45a', w: '#a8d0e0', k: '#141018', h: '#fff0a0', g: '#222222', s: '#c8c8c8' },
  { b: '#c8ccd4', B: '#7a808c', t: '#4a7ac0', w: '#5a8ab8', k: '#141018', h: '#ffffff', g: '#1a1a1a', s: '#c8c8c8' },
];

// side view (facing right), 24 wide; tier 0 a boxy jalopy, 1 an open roadster, 2 a teardrop streamliner
const SIDE: string[][] = [
  ['........................', '........................', '........................', '........................',
   '........................', '........................', '.s......................', 's.s.....kkkkkk..........',
   '.s.....kwwwwwwk.........', '.......kwwkwwwk.........', '....kkkkkkkkkkkkkkk.....', '...kbbbbbbbbbbbbbbbkk...',
   '...kbbbbbbbbbbbbbbbbhk..', '..kkBBBBBBBBBBBBBBBBBk..', '..ktttttttttttttttttk...', '...kggk.........kggk....',
   '...kggk.........kggk....', '....kk...........kk.....', '........................', '........................',
   '........................', '........................', '........................', '........................'],
  ['........................', '........................', '........................', '........................',
   '........................', '........................', '........................', '.s......................',
   's.s.......kk............', '.s.......kwwk............', '.....kkkkkkkkkkkkkk.....', '....kbbbbbbbbbbbbbbbk...',
   '...kbbbbbtbbbbbbbbbbbhk.', '..kBBBBBBBBBBBBBBBBBBBk.', '..ktttttttttttttttttttk.', '...kgggk.........kgggk..',
   '...kgggk.........kgggk..', '....kkk...........kkk...', '........................', '........................',
   '........................', '........................', '........................', '........................'],
  ['........................', '........................', '........................', '........................',
   '........................', '........................', '........................', '........................',
   '.........kkkkkk.........', '.......kkwwwwwwkk.......', '.....kkbbwwwwwwbbkk.....', '...kkbbbbbbbbbbbbbbkkk..',
   '..kbbbbbbbbbbbbbbbbbbhk.', '.kBBbbbbbbbbbbbbbbbbbbk.', '.kttttttttttttttttttttk.', '..kBBkggkBBBBBBkggkBBk..',
   '...kkkggk......kggkkk...', '......kk........kk......', '........................', '........................',
   '........................', '........................', '........................', '........................'],
];
// front view (driving towards you / down) and back view (up)
const FRONT: string[] = [
  '........................', '........................', '........................', '........................',
  '........................', '........................', '........kkkkkkkk........', '.......kwwwwwwwwk.......',
  '.......kwwwkkwwwk.......', '.....kkkkkkkkkkkkkk.....', '....kbbbbbbbbbbbbbbk....', '....kbhhbbtttttbhhbk....',
  '....kbhhbbtttttbhhbk....', '....kBBBBBBBBBBBBBBk....', '....kttttttttttttttk....', '....kggk........kggk....',
  '....kggk........kggk....', '.....kk..........kk.....', '........................', '........................',
  '........................', '........................', '........................', '........................'];
const BACK: string[] = [
  ...FRONT.slice(0, 6), '........kkkkkkkk........', '.......kwwwwwwwwk.......', '.......kwwwwwwwwk.......',
  '.....kkkkkkkkkkkkkk.....', '....kbbbbbbbbbbbbbbk....', '....kbrrbbbbbbbbrrbk....', '....kbbbbbtttbbbbbbk....',
  ...FRONT.slice(13)];
/** a second frame: the wheels turn (a darker pixel moves) and smoke puffs drift */
const turn = (rows: string[]) => rows.map(r => r.replace(/kggk/g, 'kgBk').replace(/kgggk/g, 'kgBgk').replace(/s\.s/g, '.s.').replace(/^\.s\./, 's.s'));

/** the car's sprite sheet for a tier (0, 1 or 2) */
export function makeCar(tier: number): HTMLCanvasElement {
  const t = Math.max(0, Math.min(2, tier));
  const side = SIDE[t];
  const pal = { ...CAR_PAL[t], r: '#e04030' };
  return strip([
    { rows: FRONT }, { rows: turn(FRONT) }, { rows: BACK }, { rows: turn(BACK) },
    { rows: side }, { rows: turn(side) }, { rows: side, flip: true }, { rows: turn(side), flip: true },
  ], pal, 24);
}
