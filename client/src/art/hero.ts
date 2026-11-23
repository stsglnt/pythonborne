// The custom hero, 24x24 per frame: a small chibi adventurer (a little bigger than the old 16 px
// hero) with a big head, readable headgear and a shield big enough to carry a sign.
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

export const HF = 24;
/** the sprite origin sits 8 px above the bottom of the frame (feet on row HF-1): where the 10x7 collision box starts */
export const HERO_ORIGIN_Y = (HF - 8) / HF;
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
  down: { main: [8, 17], off: [15, 17] },
  up: { main: [15, 17], off: [8, 17] },
  side: { main: [11, 17], off: [9, 16] },
};

/** mirror a 6-char left half into a 12-char row */
const M = (left: string) => left + [...left].reverse().join('');

// ---------- heads (12 wide, drawn at x 6, y 2) ----------
const crownFront = ['...kkkkkk...', '..ka44aaAk..', '.ka4aaaaaAk.', 'ka4aaaaaaaAk', 'kaaaaaaaaaAk'];
const crownSide = ['...kkkkkk...', '..ka44aaak..', '.ka4aaaaaak.', 'ka4aaaaaaaak', 'kaaaaaaaaaak'];
const HAIR_ROWS: Record<'short' | 'long', Record<View, string[]>> = {
  short: {
    down: [...crownFront, 'kaaAaaAaaAAk', 'kaAsaAsaAsAk', 'kAsEwssEwsAk', 'kAsiissiisAk', '.kpssmmsspk.', '..kkkkkkkk..'],
    up: [...crownFront, 'kaaAaa4aaAAk', 'kaAaaaaAaaAk', 'kaAaaAaaaAAk', 'kAaaAaaaAaAk', '.kAaaaaaaAk.', '..kkkkkkkk..'],
    side: [...crownSide, 'kaAaaaaAaAak', 'kaAaaaAsAssk', 'kaAaasSssEwk', 'kaAaaasssiik', '.kAaassssmk.', '..kkkkkkkk..'],
  },
  long: {
    down: [...crownFront, 'kaaAaaAaaAAk', 'kaAsaAsaAsAk', 'kAsEwssEwsAk', 'kAsiissiisAk', 'kapssmmsspak', 'kaAkkkkkkAak', 'kaAk....kAak', '.kAk....kAk.', '..k......k..'],
    up: [...crownFront, 'kaaAaa4aaAAk', 'kaAaaaaAaaAk', 'kaAaaAaaaAAk', 'kAaaAaaaAaAk', 'kAaaAaaaAaAk', 'kAaAaaaaAaAk', 'kAaaaAaaaaAk', '.kAaAaaAaAk.', '..kkAaaAkk..', '....kkkk....'],
    side: [...crownSide, 'kaAaaaaAaAak', 'kaAaaaAsAssk', 'kaAaasSssEwk', 'kaAaaasssiik', 'kaAaassssmk.', 'kaAakkkkkk..', 'kaAk........', '.kAk........', '..k.........'],
  },
};

const domeFront = ['...kkkkkk...', '..kHHhhhdk..', '.kHhhHhhhdk.', 'kHhhhHhhhhdk', 'kHhhhHhhhhdk'];
const domeSide = ['...kkkkkk...', '..kHHhhhhk..', '.kHhhhhhhdk.', 'kHhhhhhhhhdk', 'kHhhhhhhhhdk'];
const HELM_ROWS: Record<View, string[]> = {
  down: [...domeFront, 'kddddddddddk', 'kkkkkHhkkkkk', 'kheekHhkeedk', 'khkkkHhkkkdk', '.kdhhhhhhdk.', '..kkkkkkkk..'],
  up: [...domeFront, 'kddddddddddk', 'khhhhHhhhhdk', 'khhhhHhhhhdk', 'kdhhhHhhhhdk', '.kdhhhhhhdk.', '..kkkkkkkk..'],
  side: [...domeSide, 'kddddddddddk', 'khhhhhhkkkkk', 'khhdhhhkeeek', 'khhdhhhhkkhk', '.kdhhhhhhdk.', '..kkkkkkkk..'],
};
const HOOD_ROWS: Record<View, string[]> = {
  down: [...domeFront, 'khhkkkkkkhdk', 'khkaAaAaakdk', 'khkEwssEwkdk', 'khkiissiikdk', '.khkpmmpkhk.', '..kdhhhhdk..', '...kkkkkk...'],
  up: [...domeFront, 'khhhhhhhhhdk', 'khhhhhhhhhdk', 'khhhhhhhhhdk', 'khhhhhhhhhdk', '.kdhhhhhhdk.', '..kdhhhhdk..', '...kkkkkk...'],
  side: [...domeSide, 'khhhhhhkkkkk', 'khhhhhkaAaak', 'khhhhhkssEwk', 'khhhhhkssiik', '.khhhhkssmk.', '..kdhhhkkk..', '...kkkkk....'],
};
/** a tall hat with a band and a wide brim, worn over the hair (drawn at y 0) */
const HAT_ROWS: Record<View, string[]> = {
  down: ['...kkkkkk...', '..khHhhhdk..', '..khhhhhdk..', '..krrrrrrk..', 'kkhhhhhhhhkk', 'kddddddddddk', '.kkkkkkkkkk.'],
  up: ['...kkkkkk...', '..khHhhhdk..', '..khhhhhdk..', '..krrrrrrk..', 'kkhhhhhhhhkk', 'kddddddddddk', '.kkkkkkkkkk.'],
  side: ['....kkkkkk..', '...khHhhhdk.', '...khhhhhdk.', '...krrrrrrk.', '.kkhhhhhhhhk', 'kdddddddddddk', '.kkkkkkkkkkk'],
};

// ---------- torsos (12 wide, drawn at x 6, y 12) ----------
const tunicTop = [M('...kff'), M('.kc1fF'), M('k1Cckf'), M('kcCcc1'), M('kcCbbb')];
const backTop = [M('...kff'), M('.kc1cf'), M('k1Cccc'), M('kcCccc'), M('kcCbbb')];
const sideTop = ['....kffk....', '...kcfFck...', '..kc1cFcck..', '..kc1cccCk..', '..kbbbbbbk..', '..kcccccCk..'];
const TORSO: Record<'tunic' | 'coat', Record<View, string[]>> = {
  tunic: {
    down: [...tunicTop, M('ksCbby'), M('.kkCcC'), M('...kkk')],
    up: [...backTop, M('ksCbbb'), M('.kkCcC'), M('...kkk')],
    side: [...sideTop, '..kCcCcCck..', '...kkkkkk...'],
  },
  coat: {
    down: [...tunicTop, M('ksCccc'), M('.kCcc.'), M('.kCck.'), M('..kk..')],
    up: [...backTop, M('ksCccc'), M('.kCccc'), M('.kCcCc'), M('..kkkk')],
    side: [...sideTop, '..kcCccCck..', '..kCcCcCck..', '...kkkkkk...'],
  },
};
/** the near arm in side view (3 wide, drawn at y 13) */
const SIDE_ARM = ['kk.', 'k1k', 'kck', 'kCk', 'ksk', '.k.'];

// ---------- legs (drawn at y 19) ----------
const LEG: Record<'trousers' | 'greaves', Record<View, string[]>> = {
  trousers: {
    down: ['k2lk', 'kllk', 'kook', 'ko6k', 'kkkk'],
    up: ['kllk', 'kllk', 'kook', 'kook', 'kkkk'],
    side: ['kllk.', 'kl2k.', 'kook.', 'ko6ok', 'kkkkk'],
  },
  greaves: {
    down: ['k2lk', 'k22k', 'kl3k', 'kl3k', 'kkkk'],
    up: ['kllk', 'kllk', 'kl3k', 'kl3k', 'kkkk'],
    side: ['kllk.', 'k22k.', 'kllk.', 'kl2lk', 'kkkkk'],
  },
};
/** the far leg in side view is drawn in shadow */
const farLeg = (rows: string[]) => rows.map(r => r.replace(/l/g, '3').replace(/2/g, 'l'));

// ---------- shields ----------
export type ShieldShape = 'buckler' | 'kite' | 'python' | 'angular' | 'neon';
interface Part { x: number; y: number; rows: string[] }
/** the back of any shield, seen when walking away: wood planks and a leather strap */
const shieldBack = (y: number): Part => ({ x: 1, y, rows: ['.kkkkkk.', 'kwwWwwwk', 'kwnnnnwk', 'kwwwwwwk', 'kwnnnnwk', '.kwwwwk.', '..kwwk..', '...kk...'] });
// the Neon Path: a black shield with a glowing cyan sparkle, the sign of a thinking machine
const NEON_SHIELD: Record<View, Part> = {
  down: { x: 14, y: 12, rows: ['.kkkkkk.', 'kMmmmmMk', 'kpqccqqk', 'kqcCCcqk', 'kcCeeCck', 'kqcCCcqk', '.kqccpk.', '..kqqk..', '...kk...'] },
  up: shieldBack(12),
  side: { x: 13, y: 12, rows: ['.kk.', 'kMmk', 'kqck', 'kcCk', 'kCek', 'kcCk', '.kck', '..k.'] },
};
export const SHIELD_ROWS: Record<ShieldShape, Record<View, Part>> = {
  buckler: {
    down: { x: 14, y: 14, rows: ['..kkkk..', '.kmMMmk.', 'kmwWwwmk', 'kmwMMwmk', 'kmwMmwmk', '.kmwwmk.', '..kkkk..'] },
    up: { x: 1, y: 14, rows: ['..kkkk..', '.kmmmmk.', 'kmwwwwmk', 'kmnnnnmk', 'kmwWwwmk', '.kmmmmk.', '..kkkk..'] },
    side: { x: 13, y: 14, rows: ['.kk.', 'kMmk', 'kmwk', 'kMwk', 'kmwk', '.kk.'] },
  },
  kite: {
    down: { x: 14, y: 12, rows: ['.kkkkkk.', 'kMMmmmmk', 'kMqqzqmk', 'kmqzzzmk', 'kmqqzqmk', '.kmqqmk.', '.kmqQmk.', '..kmmk..', '...kk...'] },
    up: shieldBack(12),
    side: { x: 13, y: 12, rows: ['.kk.', 'kMmk', 'kMqk', 'kmzk', 'kmqk', 'kmqk', '.kmk', '..k.'] },
  },
  // the two serpents of the Python logo: blue above, gold below, each with an eye
  python: {
    down: { x: 14, y: 12, rows: ['.kkkkkk.', 'kMmmmmMk', 'kqbbbqqk', 'kqbebqqk', 'kbbbbyqk', 'kqbyyyyk', 'kqqyeyqk', '.kqyyyk.', '..kqqk..', '...kk...'] },
    up: shieldBack(12),
    side: { x: 13, y: 12, rows: ['.kk.', 'kMmk', 'kbbk', 'kbbk', 'kbyk', 'kyyk', 'kyyk', '.kyk', '..k.'] },
  },
  neon: NEON_SHIELD,
  // the Angular crest: a red shield, light half and dark half, with a white A
  angular: {
    down: { x: 14, y: 12, rows: ['...kk...', '.kkrRkk.', 'krrrRRRk', 'krreERRk', 'krerRERk', 'kreeEERk', 'krerRERk', '.krrRRk.', '..kkkk..'] },
    up: shieldBack(12),
    side: { x: 13, y: 12, rows: ['..k.', '.krk', 'krRk', 'krRk', 'krRk', 'krRk', '.kRk', '..k.'] },
  },
};
const WOOD = { w: '#8a5a32', W: '#b8844e', n: '#4a3020' };
export const SHIELD_PAL: Record<ShieldShape, Palette> = {
  buckler: { k: '#2b1d2e', m: '#6e6e7e', M: '#c8c8d8', ...WOOD },
  kite: { k: '#2b1d2e', m: '#8a8a9a', M: '#e8ecf4', q: '#2c4c90', Q: '#1a3062', z: '#f0c840', ...WOOD },
  python: { k: '#2b1d2e', m: '#8a8a9a', M: '#e8ecf4', q: '#1e2a3a', b: '#3d78b8', y: '#f6cc3c', e: '#ffffff', ...WOOD },
  neon: { k: '#2b1d2e', m: '#3a3a4e', M: '#8a8aa8', q: '#14141e', c: '#2ac8e8', C: '#8af4ff', e: '#ffffff', p: '#ff4ad0', ...WOOD },
  angular: { k: '#2b1d2e', r: '#dd0031', R: '#a6082a', e: '#ffffff', E: '#d8d8e0', ...WOOD, n: '#7a0a20' },
};

// ---------- drawing ----------
const mix = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
/** adds the derived shading tones the hero uses */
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
  shield?: ShieldShape;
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
    const [back, front] = step === 0 ? [9, 11] : step === 1 ? [7, 13] : [13, 7];
    rows(g, farLeg(leg), pal, x0 + back, 19);
    rows(g, leg, pal, x0 + front, 19);
  } else {
    const lift = (n: number) => (step === n ? 1 : 0);
    rows(g, leg.slice(0, leg.length - lift(2)), pal, x0 + 8, 19 - lift(2));
    rows(g, leg.slice(0, leg.length - lift(1)), pal, x0 + 12, 19 - lift(1));
  }
  rows(g, TORSO[parts.torso][view], pal, x0 + 6, 12 + bob);
  if (view === 'side') rows(g, SIDE_ARM, pal, x0 + 10 + (step === 1 ? 1 : step === 2 ? -1 : 0), 13 + bob);
  // head
  const head = parts.head === 'helm' ? HELM_ROWS[view] : parts.head === 'hood' ? HOOD_ROWS[view] : HAIR_ROWS[parts.hair][view];
  rows(g, head, pal, x0 + 6, 2 + bob);
  if (parts.head === 'hat') rows(g, HAT_ROWS[view], pal, x0 + 6, bob);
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
