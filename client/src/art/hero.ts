// The custom hero, 32x32 per frame: a chibi adventurer with a big head, big eyes and soft shading.
// Built from parts (legs, torso, head, hat, shield, gear) so the walk cycle, the wardrobe and
// future weapons all reuse the same pieces.
//
// Strip layout (16 frames, HF px each): 0-1 down, 2-3 up, 4-5 right, 6-7 left (mirrored right),
// 8-15 the second half of each walk cycle. Even frames stand, odd frames are steps
// (frames 1-7 step with the left foot, 9-15 with the right). Step frames sink the body 1 px.
//
// Weapons (a later session): draw them as another layer anchored on HERO_HANDS, the main-hand
// position per view. Attack poses can be added as extra frames after 15 without moving these.

import { shade, type Palette } from './pixel';

export const HF = 32;
export type View = 'down' | 'up' | 'side';

export interface FrameInfo { view: View; flip: boolean; step: 0 | 1 | 2; bob: number }
export function frameInfo(i: number): FrameInfo {
  const f = i % 8;
  const view: View = f < 2 ? 'down' : f < 4 ? 'up' : 'side';
  const step = (f % 2 === 1 ? (i >= 8 ? 2 : 1) : 0) as 0 | 1 | 2;
  return { view, flip: f >= 6, step, bob: step ? 1 : 0 };
}

/** where the hands are (frame pixels, before the step bob; side = facing right) */
export const HERO_HANDS: Record<View, { main: [number, number]; off: [number, number] }> = {
  down: { main: [10, 24], off: [21, 24] },
  up: { main: [21, 24], off: [10, 24] },
  side: { main: [16, 24], off: [12, 23] },
};

/** mirror an 8-char left half into a 16-char row */
const M = (left: string) => left + [...left].reverse().join('');

// ---------- heads (16 wide, drawn at x 8, y 1) ----------
const faceFront = [
  'kaAssssssssssAak',
  'kaAskksssskksAak',
  'kaAsEwssssEwsAak',
  'kaAsiissssiisAak',
];
const crownFront = [
  '.....kk..kkk....',
  '....ka4kka44k...',
  '...ka4aa4aaaAk..',
  '..ka4aaaaaaaAk..',
  '.ka4aaaaaaaaaAk.',
  'kaaaaaaaaaaaaaAk',
  'kaaaaaaaaaaaaaAk',
  'kaa4aaAaaAaa4aAk',
  'kaAaAsaAAasAaAak',
];
const crownBack = [...crownFront.slice(0, 5),
  'kaaaaaaaaaaaaaAk',
  'kaAaaa4aaaaAaaAk',
  'kaAaaaaaAaaaaaAk',
  'kaaAaaaaAaaaAaAk',
];
const crownSide = [
  '.....kk..kkk....',
  '....ka4kka44k...',
  '...ka4aa4aaaak..',
  '..ka4aaaaaaaak..',
  '.kaaaaaaaaaaaak.',
  '.kaaaaaaaaaaaaak',
  'kaAaaaaaaaaAaaak',
  'kaAaaaaaaAaaAaAk',
  'kaAaaaaaAsAsaAsk',
];

const HAIR_ROWS: Record<'short' | 'long', Record<View, string[]>> = {
  short: {
    down: [...crownFront, ...faceFront,
      '.kAspssmmsspsAk.',
      '..kSssssssssSk..',
      '...kkkkkkkkkk...'],
    up: [...crownBack,
      'kaaAaaaAaaaaAaAk',
      'kAaaAaaAaaaAaaAk',
      'kAaaAaaaaaaAaAAk',
      '.kAaaAaaaaAaaAk.',
      '..kAAaaaaaaAAk..',
      '...kkkkkkkkkk...'],
    side: [...crownSide,
      'kaAaaaaAsssssssk',
      'kaAaaasSsssskksk',
      'kaAaaaSsssssEwsk',
      'kaAaaaasssssiisk',
      '.kAaaasssssspsmk',
      '..kAaaSssssssSk.',
      '...kkkkkkkkkkk..'],
  },
  long: {
    down: [...crownFront, ...faceFront,
      'kaAspssmmsspsAak',
      'kaAkSssssssSkAak',
      'kaAAkkkkkkkkAAak',
      'kaAk........kAak',
      'kaAk........kAak',
      '.kAk........kAk.',
      '..k..........k..'],
    up: [...crownBack,
      'kaaAaaaAaaaaAaAk',
      'kAaaAaaAaaaAaaAk',
      'kAaaAaaaaaaAaAAk',
      'kAaaAaaaaaaAaaAk',
      'kAaaaAaaaaAaaaAk',
      'kAaaAaaaaaaAaaAk',
      '.kAaaAaaaaAaaAk.',
      '.kAaAaaaaaaAaAk.',
      '..kAaaaAaaaaAk..',
      '...kkAaaaaAkk...',
      '.....kkkkkk.....'],
    side: [...crownSide,
      'kaAaaaaAsssssssk',
      'kaAaaasSsssskksk',
      'kaAaaaSsssssEwsk',
      'kaAaaaasssssiisk',
      'kaAaaasssssspsmk',
      'kaAaaaSssssssSk.',
      'kaAAakkkkkkkkk..',
      'kaAak...........',
      'kaAak...........',
      '.kAk............',
      '..k.............'],
  },
};

const domeFront = [
  '......kkkk......',
  '....kkHHhhkk....',
  '...kHHhhhhhdk...',
  '..kHhhhhhhhhdk..',
  '.kHhhhhhhhhhhdk.',
  '.kHhhhhhhhhhhdk.',
  'kHhhhhhhhhhhhhdk',
];
const domeSide = [
  '......kkkkk.....',
  '....kkHHhhhkk...',
  '...kHHhhhhhhdk..',
  '..kHhhhhhhhhhdk.',
  '.kHhhhhhhhhhhhdk',
  '.kHhhhhhhhhhhhdk',
  'kHhhhhhhhhhhhhdk',
];
const HELM_ROWS: Record<View, string[]> = {
  down: [
    '......kkkk......',
    '....kkHHhhkk....',
    '...kHHhHhhhdk...',
    '..kHhhhHhhhhdk..',
    '.kHhhhhHhhhhhdk.',
    '.kHhhhhHhhhhhdk.',
    'kHhhhhhHhhhhhhdk',
    'kddddddddddddddk',
    'kdHddHddddHddHdk',
    'kkkkkkkHhkkkkkkk',
    'khkeeekHhkeeekdk',
    'khhkkkkHhkkkkhdk',
    'kdhhhhkHhkhhhhdk',
    '.kdhhhkhhkhhhdk.',
    '..kddhhhhhhddk..',
    '...kkkkkkkkkk...'],
  up: [
    '......kkkk......',
    '....kkHHhhkk....',
    '...kHHhHhhhdk...',
    '..kHhhhHhhhhdk..',
    '.kHhhhhHhhhhhdk.',
    '.kHhhhhHhhhhhdk.',
    'kHhhhhhHhhhhhhdk',
    'kddddddddddddddk',
    'kdHddHddddHddHdk',
    'khhhhhhHhhhhhhdk',
    'khhhhhhHhhhhhhdk',
    'khhhhhhHhhhhhhdk',
    'kdhhhhhhhhhhhhdk',
    '.kdhhhhhhhhhhdk.',
    '..kddhhhhhhddk..',
    '...kkkkkkkkkk...'],
  side: [...domeSide,
    'kddddddddddddddk',
    'kdHddHddddHddHdk',
    'khhhhhhhhkkkkkkk',
    'khhhdhhhhkeeeekk',
    'khhhdhhhhhkkkkhk',
    'kdhhhhhhhhhhhhdk',
    '.kdhhhhhhhhhhdk.',
    '..kddhhhhhhddk..',
    '...kkkkkkkkkk...'],
};

const HOOD_ROWS: Record<View, string[]> = {
  down: [...domeFront,
    'khhhhkkkkkkhhhdk',
    'khhhkaAAaAAkhhdk',
    'khhksssssssskhdk',
    'khhkskksskkskhdk',
    'khhksEwssEwskhdk',
    'khhksiissiiskhdk',
    'khhkpssmmsspkhdk',
    '.khhkSssssSkhdk.',
    '..kdhkkkkkkhdk..',
    '..kdhhhhhhhhdk..',
    '...kkkkkkkkkk...'],
  up: [...domeFront,
    'khhhhhhhhhhhhhdk',
    'khhhhhhhhhhhhhdk',
    'khhhhhhhhhhhhhdk',
    'khhhhhhhhhhhhhdk',
    'khhhhhhhhhhhhhdk',
    'kdhhhhhhhhhhhhdk',
    '.kdhhhhhhhhhhdk.',
    '..kdhhhhhhhhdk..',
    '..kdhhhhhhhhdk..',
    '..kdhhhhhhhhdk..',
    '...kkkkkkkkkk...'],
  side: [...domeSide,
    'khhhhhhhhhkkkkkk',
    'khhhhhhhhkaAAaak',
    'khhhhhhhhksssssk',
    'khhhhhhhhksskksk',
    'khhhhhhhhkssEwsk',
    'khhhhhhhhkssiisk',
    'khhhhhhhhksspsmk',
    '.khhhhhhhkSsssk.',
    '..khhhhhhkkkkk..',
    '..kdhhhhhhhdk...',
    '...kkkkkkkkk....'],
};

/** a wide-brimmed hat worn over the hair (drawn at y 0) */
const HAT_ROWS: Record<View, string[]> = {
  down: [
    '......kkkk......',
    '.....khHhhk.....',
    '....khHhhhhk....',
    '....khhhhhdk....',
    '....krrrrrrk....',
    'kkhhhhhhhhhhhhkk',
    'kddddddddddddddk',
    '.kkkkkkkkkkkkkk.'],
  up: [
    '......kkkk......',
    '.....khHhhk.....',
    '....khHhhhhk....',
    '....khhhhhdk....',
    '....krrrrrrk....',
    'kkhhhhhhhhhhhhkk',
    'kddddddddddddddk',
    '.kkkkkkkkkkkkkk.'],
  side: [
    '.......kkkk.....',
    '......khHhhk....',
    '.....khHhhhhk...',
    '.....khhhhhdk...',
    '.....krrrrrrk...',
    '..kkhhhhhhhhhhkk',
    '.kddddddddddddk.',
    '..kkkkkkkkkkkk..'],
};

// ---------- torsos (16 wide, drawn at x 8, y 16) ----------
const tunicTop = [M('....kkff'), M('..kkc1fF'), M('.k1cCkfF'), M('k1cCcckF'), M('k1cCc1ck'), M('kccCc1cc')];
const backTop = [M('....kkff'), M('..kkc1cf'), M('.k1cCccc'), M('k1cCcccc'), M('k1cCcc1c'), M('kccCcccc')];
const sideTop = [
  '.....kkffk......',
  '....kcfFfck.....',
  '...kc1cfFcck....',
  '...kc1ccFcck....',
  '...kc1ccccCk....',
  '...kc1ccccCk....',
  '...kbbbbbbbk....',
  '...kccccccCk....',
];
const TORSO: Record<'tunic' | 'coat', Record<View, string[]>> = {
  tunic: {
    down: [...tunicTop, M('kccCbbbb'), M('ksSCbbby'), M('kSkCcccC'), M('.k.kCcCc'), M('...kkkkk')],
    up: [...backTop, M('kccCbbbb'), M('ksSCbbbb'), M('kSkCcccC'), M('.k.kCcCc'), M('...kkkkk')],
    side: [...sideTop, '...kcCcccCck....', '...kCcCcCcCk....', '....kkkkkkkk....'],
  },
  coat: {
    down: [...tunicTop, M('kccCbbbb'), M('ksSCcccc'), M('kSkCcccc'), M('.kCccck.'), M('.kCcck..'), M('.kCcCk..'), M('..kkk...')],
    up: [...backTop, M('kccCbbbb'), M('ksSCcccc'), M('kSkCcccc'), M('.kCccccc'), M('.kCcCccc'), M('.kCcCcCc'), M('..kkkkkk')],
    side: [...sideTop, '...kcCcccCck....', '...kccCccCcck...', '...kcCccCccck...', '...kCcCcCcCck...', '....kkkkkkkk....'],
  },
};
/** the near arm in side view (3 wide, drawn at y 18) */
const SIDE_ARM = ['kkk.', 'k1ck', 'k1ck', 'kcCk', 'kcCk', 'kcCk', 'kSsk', 'kssk', '.kk.'];

// ---------- legs (drawn at y 26) ----------
const LEG: Record<'trousers' | 'greaves', Record<View, string[]>> = {
  trousers: {
    down: ['k2lk', 'kllk', 'kl3k', 'kook', 'ko6k', 'kkkk'],
    up: ['kllk', 'kllk', 'kl3k', 'kook', 'kook', 'kkkk'],
    side: ['kllk.', 'kl2k.', 'kllk.', 'kook.', 'ko6ok', 'kkkkk'],
  },
  greaves: {
    down: ['k2lk', 'k22k', 'kl3k', 'k2lk', 'kl3k', 'kkkk'],
    up: ['kllk', 'kllk', 'kl3k', 'kllk', 'kl3k', 'kkkk'],
    side: ['kllk.', 'k22k.', 'kllk.', 'k2lk.', 'kl2lk', 'kkkkk'],
  },
};
/** the far leg in side view is drawn in shadow */
const farLeg = (rows: string[]) => rows.map(r => r.replace(/l/g, '3').replace(/2/g, 'l'));

// ---------- shields ----------
interface Part { x: number; y: number; rows: string[] }
export const SHIELD_ROWS: Record<'buckler' | 'kite', Record<View, Part>> = {
  buckler: {
    down: { x: 19, y: 19, rows: ['..kkkk..', '.kmMMmk.', 'kmwWwwmk', 'kmwMMwmk', 'kmwMmwmk', 'kmwwwwmk', '.kmmmmk.', '..kkkk..'] },
    up: { x: 5, y: 19, rows: ['..kkkk..', '.kmmmmk.', 'kmwwwwmk', 'kmnnnnmk', 'kmwwwwmk', 'kmwWwwmk', '.kmmmmk.', '..kkkk..'] },
    side: { x: 18, y: 19, rows: ['.kk.', 'kMmk', 'kmwk', 'kMwk', 'kmwk', 'kmwk', 'kmmk', '.kk.'] },
  },
  kite: {
    down: { x: 19, y: 17, rows: ['.kkkkkk.', 'kMMmmmmk', 'kMqqzqmk', 'kmqzzzmk', 'kmqqzqmk', 'kmqqzqmk', '.kmqqmk.', '.kmqQmk.', '..kmmk..', '...kk...'] },
    up: { x: 5, y: 17, rows: ['.kkkkkk.', 'kmmmmmmk', 'kmwWwwmk', 'kmnnnnmk', 'kmwwwwmk', 'kmnnnnmk', '.kmwwmk.', '.kmwwmk.', '..kmmk..', '...kk...'] },
    side: { x: 18, y: 17, rows: ['.kk.', 'kMmk', 'kMqk', 'kmqk', 'kmzk', 'kmqk', 'kmqk', 'kmqk', '.kmk', '..k.'] },
  },
};
export const SHIELD_PAL: Record<'buckler' | 'kite', Palette> = {
  buckler: { k: '#2b1d2e', m: '#6e6e7e', M: '#c8c8d8', w: '#8a5a32', W: '#b8844e', n: '#4a3020' },
  kite: { k: '#2b1d2e', m: '#8a8a9a', M: '#e8ecf4', q: '#2c4c90', Q: '#1a3062', z: '#f0c840', w: '#8a5a32', W: '#b8844e', n: '#4a3020' },
};

// ---------- drawing ----------
const mix = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
/** adds the derived shading tones the 32 px hero uses */
export function heroTones(pal: Palette): Palette {
  return {
    ...pal,
    '1': shade(pal.c, 34), '2': shade(pal.l, 36), '3': shade(pal.l, -28), '4': shade(pal.a, 48), '6': shade(pal.o, 40),
    p: mix(pal.s, '#ff6a6a', 0.3), m: shade(pal.S, -50), w: '#ffffff', i: pal.i ?? '#3c5ca8', E: pal.E ?? '#241a26',
  };
}

function rows(ctx: CanvasRenderingContext2D, r: string[], pal: Palette, ox: number, oy: number) {
  r.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const col = pal[row[x]];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  });
}

export interface HeroParts {
  hair: 'short' | 'long';
  /** what is on the head: bare hair, a full helm, a hood, or a hat over the hair */
  head: 'hair' | 'helm' | 'hood' | 'hat';
  torso: 'tunic' | 'coat';
  legs: 'trousers' | 'greaves';
  shield?: 'buckler' | 'kite';
}
export interface HeroLayer { canvas: HTMLCanvasElement; behindSide?: boolean }

let scratch: CanvasRenderingContext2D | null = null;
function scratchCtx() {
  if (!scratch) { const c = document.createElement('canvas'); c.width = HF; c.height = HF; scratch = c.getContext('2d')!; }
  scratch.clearRect(0, 0, HF, HF);
  return scratch;
}

/** draws one frame of the hero at (ox, 0) on ctx */
export function drawHeroFrame(ctx: CanvasRenderingContext2D, i: number, ox: number, parts: HeroParts, palIn: Palette, layers: HeroLayer[] = []) {
  const { view, flip, step, bob } = frameInfo(i);
  const pal = heroTones(palIn);
  const g = flip ? scratchCtx() : ctx;
  const x0 = flip ? 0 : ox;
  const gear = (behind: boolean) => { for (const l of layers) if (!!(l.behindSide && view === 'side') === behind) g.drawImage(l.canvas, i * HF, 0, HF, HF, x0, 0, HF, HF); };

  if (view === 'side') gear(true);
  // legs
  const leg = LEG[parts.legs][view];
  if (view === 'side') {
    const [back, front] = step === 0 ? [12, 14] : step === 1 ? [10, 16] : [16, 10];
    rows(g, farLeg(leg), pal, x0 + back, 26);
    rows(g, leg, pal, x0 + front, 26);
  } else {
    const lift = (n: number) => (step === n ? 1 : 0);
    rows(g, leg.slice(0, leg.length - lift(2)), pal, x0 + 12, 26 - lift(2));
    rows(g, leg.slice(0, leg.length - lift(1)), pal, x0 + 16, 26 - lift(1));
  }
  rows(g, TORSO[parts.torso][view], pal, x0 + 8, 16 + bob);
  if (view === 'side') rows(g, SIDE_ARM, pal, x0 + 13 + (step === 1 ? 1 : step === 2 ? -1 : 0), 17 + bob);
  // head
  const head = parts.head === 'helm' ? HELM_ROWS[view] : parts.head === 'hood' ? HOOD_ROWS[view] : HAIR_ROWS[parts.hair][view];
  rows(g, head, pal, x0 + 8, 1 + bob);
  if (parts.head === 'hat') rows(g, HAT_ROWS[view], pal, x0 + 8, bob);
  gear(false);
  if (parts.shield) {
    const p = SHIELD_ROWS[parts.shield][view];
    rows(g, p.rows, SHIELD_PAL[parts.shield], x0 + p.x, p.y + bob);
  }
  if (flip) {
    ctx.save();
    ctx.translate(ox + HF, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(g.canvas, 0, 0);
    ctx.restore();
  }
}

/**
 * A 16-frame layer strip for a piece of gear: one small sprite per view, placed in frame pixels
 * (side = facing right) and moved with the walk bob. Left-facing frames are mirrored.
 */
export function heroLayerStrip(parts: Record<View, Part>, pal: Palette): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = HF * 16; c.height = HF;
  const ctx = c.getContext('2d')!;
  for (let i = 0; i < 16; i++) {
    const { view, flip, bob } = frameInfo(i);
    const p = parts[view];
    if (!flip) { rows(ctx, p.rows, pal, i * HF + p.x, p.y + bob); continue; }
    const g = scratchCtx();
    rows(g, p.rows, pal, p.x, p.y + bob);
    ctx.save(); ctx.translate(i * HF + HF, 0); ctx.scale(-1, 1); ctx.drawImage(g.canvas, 0, 0); ctx.restore();
  }
  return c;
}
