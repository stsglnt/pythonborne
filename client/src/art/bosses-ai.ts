// The Neon Path's great enemies (48x48): synthetic people and machines of a rain-soaked, neon city.
// Drawn from scratch in the mood of old neon-noir: long coats, rain, glowing eyes, gold and cyan.
import { Pen, ell, box, or, poly, K, type Pal } from './bosses';

const P = (base: string, dark: string, light: string): Pal => ({ base, dark, light });
const glow = (p: Pen, cx: number, cy: number, r: number, c: string) => { for (let a = 0; a < Math.PI * 2; a += 0.12) p.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r, c); };
const CY = '#4af0ff', PK = '#ff4ad0', AM = '#ffb040';
/** a few slanted streaks of rain */
const rain = (p: Pen, n = 14) => { for (let i = 0; i < n; i++) { const x = (i * 13) % 48, y = (i * 29) % 40; p.line(x, y, x - 1, y + 3, 'rgba(160,200,255,.55)'); } };

/** The Token Hawker: a four-armed vendor under a dripping awning, weighing words on a brass scale */
function hawker(p: Pen) {
  p.shape(poly([[2, 4], [46, 4], [42, 10], [6, 10]]), P('#8a2a4a', '#5a1a30', '#c04a6a'));
  for (let x = 4; x < 46; x += 6) p.rect(x, 4, 3, 6, '#e8e0d0');
  for (let x = 6; x < 44; x += 5) p.px(x, 11 + (x % 3), CY);
  const coat = P('#3a3442', '#221e28', '#5a5266');
  p.shape(poly([[14, 46], [16, 22], [32, 22], [34, 46]]), coat);
  p.shape(ell(24, 17, 5, 5.5), P('#b8b0a8', '#8a827a', '#e0d8d0'));
  p.rect(20, 16, 8, 2, '#101018'); p.px(21, 16, AM); p.px(26, 16, AM);
  // four arms: two hold the scale, two count coins
  for (const [x0, y0, x1, y1] of [[16, 25, 6, 30], [32, 25, 42, 30], [16, 31, 9, 38], [32, 31, 39, 38]] as [number, number, number, number][]) { p.line(x0, y0, x1, y1, '#5a5266'); p.line(x0, y0 + 1, x1, y1 + 1, '#221e28'); }
  p.line(6, 30, 6, 24, '#c89a30'); p.line(42, 30, 42, 24, '#c89a30'); p.line(6, 24, 42, 24, '#c89a30');
  p.shape(ell(6, 31, 3, 1.5), P('#c89a30', '#8a6a1a', '#f0d070')); p.shape(ell(42, 29, 3, 1.5), P('#c89a30', '#8a6a1a', '#f0d070'));
  for (const [x, y] of [[9, 38], [39, 38], [41, 27]] as [number, number][]) p.rect(x, y, 2, 2, '#f0d070');
  p.rect(20, 32, 8, 3, '#141018'); p.px(21, 33, CY); p.px(23, 33, CY); p.px(25, 33, CY);
}

/** Mirrorface, the Confident Liar: a tall coat with an oval mirror for a face that shows neon, not you */
function mirrorface(p: Pen) {
  rain(p);
  const coat = P('#26222e', '#141218', '#3e3848');
  p.shape(poly([[13, 47], [16, 18], [32, 18], [35, 47], [26, 44], [22, 44]]), coat);
  p.shape(poly([[15, 18], [19, 12], [21, 20]]), coat); p.shape(poly([[33, 18], [29, 12], [27, 20]]), coat);
  p.line(24, 22, 24, 44, '#0a0a10');
  for (let y = 24; y < 42; y += 5) p.px(26, y, '#8a8a9a');
  p.shape(ell(24, 11, 6, 8), P('#c8d0e0', '#8a92a8', '#ffffff'));
  for (let y = 5; y < 18; y++) for (let x = 19; x < 30; x++) if (((x - 24) / 5) ** 2 + ((y - 11) / 7) ** 2 <= 1) p.px(x, y, y < 11 ? (x + y) % 3 ? '#3a1a5a' : PK : (x + y) % 3 ? '#0a3a4a' : CY);
  p.line(20, 8, 27, 15, 'rgba(255,255,255,.85)');
  p.shape(poly([[16, 22], [8, 32], [10, 34], [17, 27]]), coat);
  p.shape(poly([[32, 22], [40, 30], [38, 33], [31, 27]]), coat);
  p.rect(38, 30, 4, 3, '#c8b8a8'); p.line(42, 31, 46, 26, CY); glow(p, 46, 25, 2, 'rgba(74,240,255,.6)');
}

/** The Jagged One: a giant of broken billboard glass, superhuman in some places, missing in others */
function jagged(p: Pen) {
  const glass = P('#2a3a5a', '#16203a', '#5a7ab0');
  for (const pts of [
    [[14, 46], [17, 30], [22, 34], [20, 46]], [[28, 46], [27, 34], [32, 29], [34, 46]],
    [[12, 30], [16, 14], [24, 10], [32, 14], [36, 30], [24, 34]],
    [[16, 14], [18, 3], [24, 7], [22, 12]], [[26, 8], [30, 1], [33, 12]],
    [[12, 18], [3, 26], [6, 30], [13, 24]], [[36, 18], [45, 10], [46, 15], [37, 24]],
  ] as [number, number][][]) p.shape(poly(pts), glass);
  for (const [x0, y0, x1, y1, c] of [[16, 16, 30, 28, CY], [30, 14, 18, 30, PK], [24, 10, 24, 33, '#ffffff'], [17, 31, 21, 45, CY], [31, 30, 32, 45, PK]] as [number, number, number, number, string][]) p.line(x0, y0, x1, y1, c);
  // one perfect eye, one missing
  p.rect(19, 18, 3, 2, '#ffffff'); p.px(20, 18, CY); p.rect(26, 18, 3, 2, '#000000');
  p.digits('20', 18, 24, AM);
  for (const [x, y] of [[8, 6], [40, 4], [4, 40], [44, 38]] as [number, number][]) { p.px(x, y, CY); p.px(x + 1, y + 1, PK); }
}

/** The Drowned Middle: a long pale eel whose head and tail glow and whose middle has faded away */
function middle(p: Pen) {
  for (let i = 0; i <= 60; i++) {
    const t = i / 60, x = 4 + t * 40, y = 26 + Math.sin(t * Math.PI * 2.2) * 12;
    const fade = Math.abs(t - 0.5) * 2; // 1 at the ends, 0 in the middle
    const r = 3.4 - Math.abs(t - 0.3) * 1.5;
    if (fade < 0.25 && i % 2) continue;
    const c = fade > 0.6 ? '#d8f0f8' : fade > 0.3 ? '#7aa0b0' : 'rgba(120,160,180,.35)';
    for (let dy = -r; dy <= r; dy++) p.px(x, y + dy, Math.abs(dy) >= r - 0.5 ? K : c);
  }
  p.shape(ell(7, 26, 5, 4), P('#e8f8ff', '#a0c0d0', '#ffffff'));
  p.px(5, 25, CY); p.px(8, 25, CY); p.line(3, 28, 9, 28, K);
  p.shape(poly([[42, 24], [47, 18], [47, 32]]), P('#e8f8ff', '#a0c0d0', '#ffffff'));
  for (let i = 0; i < 10; i++) p.px(14 + i * 2.5, 42 + (i % 3), 'rgba(106,240,255,.6)');
  for (let i = 0; i < 6; i++) p.px(20 + i * 2, 8 + (i % 2) * 2, 'rgba(255,255,255,.5)');
}

/** Mnemos, the Memory Forger: a many-handed archivist threading glowing memories into the dark */
function mnemos(p: Pen) {
  const robe = P('#1e3a44', '#10222a', '#3a6070');
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * 0.95 + i * (Math.PI * 0.9 / 5) + (i > 2 ? Math.PI * 0.1 : 0);
    const x1 = 24 + Math.cos(a) * 20, y1 = 22 + Math.sin(a) * 16;
    p.line(24, 24, x1, y1, '#2a4a56'); p.line(24, 25, x1, y1 + 1, '#10222a');
    p.rect(x1 - 1, y1 - 1, 3, 3, '#c8d8e0');
    p.line(x1, y1 + 2, x1 + (i % 2 ? 2 : -2), 46, i % 2 ? CY : '#a07aff');
  }
  p.shape(poly([[15, 46], [18, 22], [30, 22], [33, 46]]), robe);
  p.shape(poly([[17, 24], [24, 8], [31, 24]]), P('#163038', '#0a1a20', '#2a5060'));
  p.shape(ell(24, 18, 3.5, 4), P('#0a1418', '#000000', '#1a2a30'));
  for (let i = 0; i < 5; i++) p.px(22 + i, 18, i % 2 ? CY : '#ffffff');
  for (const [x, y] of [[20, 34], [27, 30], [24, 40]] as [number, number][]) { p.shape(ell(x, y, 2, 2), P('#6af0ff', '#2ab0c0', '#e0ffff')); glow(p, x, y, 3, 'rgba(106,240,255,.4)'); }
}

/** The Reward Hacker: a grinning sim in a gold suit standing on trophies it never earned */
function hacker(p: Pen) {
  const gold = P('#c8a030', '#8a6a18', '#f8e070');
  for (const [x, w, h] of [[4, 10, 10], [16, 8, 7], [34, 10, 9], [26, 8, 6]] as [number, number, number][]) {
    p.shape(box(x, 47 - h, w, h), gold); p.shape(ell(x + w / 2, 47 - h - 3, w / 2 - 1, 3), gold);
  }
  const suit = P('#d8b040', '#9a7a20', '#fff0a0');
  p.shape(poly([[16, 38], [18, 18], [30, 18], [32, 38]]), suit);
  p.shape(poly([[22, 18], [24, 30], [26, 18]]), P('#ffffff', '#c0c0c0', '#ffffff'));
  p.line(24, 20, 24, 30, '#c0392b');
  p.shape(ell(24, 12, 5.5, 6), P('#e8d8c0', '#b0a088', '#fff8ec'));
  p.rect(20, 10, 3, 2, '#101010'); p.rect(25, 10, 3, 2, '#101010'); p.px(21, 10, PK); p.px(26, 10, PK);
  for (let x = 20; x <= 28; x++) p.px(x, 15 + (x === 20 || x === 28 ? -1 : 0), '#101010');
  for (let x = 21; x <= 27; x += 2) p.px(x, 15, '#ffffff');
  p.shape(poly([[18, 20], [10, 14], [11, 12], [19, 17]]), suit);
  p.rect(7, 9, 5, 4, '#7ae07a'); p.px(8, 10, '#ffffff'); p.px(10, 11, '#ffffff');
  p.shape(poly([[30, 20], [38, 26], [36, 28], [29, 24]]), suit);
  p.digits('00', 34, 3, '#7ae07a'); p.px(32, 4, '#7ae07a'); p.px(32, 6, '#7ae07a');
}

/** Paragon, the Last Model: a white synthetic seated in light, a halo of tokens, eyes that ask for more */
function paragon(p: Pen) {
  for (let a = 0; a < Math.PI * 2; a += 0.21) { const x = 24 + Math.cos(a) * 15, y = 14 + Math.sin(a) * 9; p.rect(x - 1, y - 1, 2, 2, Math.round(a * 5) % 3 ? '#fff0c0' : CY); }
  const white = P('#e8e8f0', '#a8a8b8', '#ffffff');
  p.shape(poly([[8, 47], [12, 36], [36, 36], [40, 47]]), P('#c8a030', '#8a6a18', '#f8e070'));
  p.shape(poly([[14, 40], [17, 20], [31, 20], [34, 40]]), white);
  p.shape(poly([[14, 40], [10, 46], [20, 46], [22, 40]]), white); p.shape(poly([[26, 40], [28, 46], [38, 46], [34, 40]]), white);
  for (let y = 22; y < 38; y += 3) p.line(20, y, 28, y, 'rgba(120,120,150,.6)');
  p.rect(23, 21, 2, 18, CY);
  p.shape(ell(24, 14, 5, 6), white);
  p.rect(20, 13, 3, 1, CY); p.rect(25, 13, 3, 1, CY); glow(p, 21, 13, 2, 'rgba(74,240,255,.5)'); glow(p, 26, 13, 2, 'rgba(74,240,255,.5)');
  p.line(22, 17, 26, 17, '#a8a8b8');
  p.shape(poly([[17, 22], [9, 30], [11, 32], [18, 27]]), white); p.shape(poly([[31, 22], [39, 30], [37, 32], [30, 27]]), white);
  p.rect(9, 31, 3, 3, '#ffffff'); p.rect(36, 31, 3, 3, '#ffffff');
  glow(p, 24, 28, 22, 'rgba(255,240,192,.25)');
}

/** The Ad That Answers: a building-sized billboard whose face turns to follow you */
function billboard(p: Pen) {
  p.line(14, 40, 14, 47, '#3a3a44'); p.line(34, 40, 34, 47, '#3a3a44'); p.line(15, 40, 15, 47, '#1a1a22'); p.line(35, 40, 35, 47, '#1a1a22');
  p.shape(box(3, 3, 42, 37), P('#1a1428', '#0a0814', '#2a2440'));
  for (let y = 6; y < 38; y++) for (let x = 6; x < 42; x++) if ((x + y) % 2 === 0) p.px(x, y, y % 4 === 0 ? 'rgba(255,74,208,.25)' : 'rgba(74,240,255,.12)');
  p.shape(ell(24, 20, 9, 11), P('#ffd0e8', '#d088b0', '#ffffff'));
  p.rect(19, 18, 3, 2, '#1a0a1a'); p.rect(26, 18, 3, 2, '#1a0a1a'); p.px(20, 18, CY); p.px(27, 18, CY);
  for (let x = 20; x <= 28; x++) p.px(x, 25 + Math.round(Math.sin((x - 20) / 8 * Math.PI)), PK);
  for (let x = 6; x < 42; x += 3) p.rect(x, 34, 2, 3, x % 2 ? PK : CY);
  p.rect(30, 7, 10, 3, AM); p.px(31, 8, '#1a0a1a'); p.px(34, 8, '#1a0a1a'); p.px(37, 8, '#1a0a1a');
  for (let i = 0; i < 4; i++) p.line(4 + i * 12, 3, 2 + i * 12, 0, 'rgba(255,74,208,.6)');
  rain(p, 10);
}

/** The Lantern Examiner: a tall, stooped figure aiming a lamp into your eyes */
function examiner(p: Pen) {
  const coat = P('#4a4e58', '#2a2c34', '#6a707c');
  p.shape(poly([[10, 47], [14, 18], [28, 16], [32, 47]]), coat);
  p.shape(poly([[13, 18], [20, 6], [30, 8], [29, 18]]), P('#3a3e48', '#22242a', '#5a606c'));
  p.shape(ell(23, 12, 4, 4.5), P('#c8c0b4', '#968e82', '#e8e0d4'));
  p.rect(20, 11, 3, 2, '#e8f8ff'); p.rect(24, 11, 3, 2, '#e8f8ff'); p.line(20, 11, 27, 11, '#3a3a40');
  p.line(28, 22, 38, 18, '#6a707c'); p.line(28, 23, 38, 19, '#2a2c34');
  p.line(38, 18, 40, 10, '#8a8a92'); p.line(40, 10, 43, 12, '#8a8a92');
  p.shape(poly([[41, 12], [47, 14], [45, 20], [39, 16]]), P('#2a2c34', '#16181c', '#4a4e58'));
  for (let i = 0; i < 8; i++) p.line(44, 18, 30 - i * 2, 40 + i, i % 2 ? 'rgba(255,240,180,.25)' : 'rgba(255,240,180,.15)');
  glow(p, 44, 17, 3, 'rgba(255,240,180,.8)');
  p.rect(18, 26, 6, 1, '#6af0ff'); p.rect(18, 28, 4, 1, '#6af0ff');
}

/** Elegy, the Synth Who Dreamed: a pale synthetic woman wrapped in white cloth, a seam of light at her temple */
function elegy(p: Pen) {
  const cloth = P('#e8e4f4', '#a8a0c8', '#ffffff');
  p.shape(poly([[8, 47], [14, 26], [24, 22], [34, 26], [40, 47]]), cloth);
  for (let i = 0; i < 6; i++) p.line(14 + i * 4, 28, 10 + i * 6, 46, '#c8c0e0');
  p.shape(poly([[16, 24], [18, 8], [24, 4], [30, 8], [32, 24], [24, 26]]), P('#2a2230', '#16121a', '#4a3e54'));
  p.shape(ell(24, 15, 5, 6.5), P('#f0e8e8', '#c8b8c0', '#ffffff'));
  p.line(21, 14, 22, 14, '#4a3a5a'); p.line(26, 14, 27, 14, '#4a3a5a');
  p.px(22, 15, 'rgba(120,180,255,.8)'); p.px(22, 16, 'rgba(120,180,255,.6)');
  p.line(23, 19, 25, 19, '#c88a9a');
  p.line(28, 10, 29, 16, CY); glow(p, 29, 12, 2, 'rgba(74,240,255,.45)');
  for (const [x, y] of [[6, 10], [40, 6], [10, 20], [42, 18], [36, 4]] as [number, number][]) { p.px(x, y, '#ffffff'); p.px(x + 1, y, 'rgba(255,255,255,.5)'); p.px(x, y + 1, 'rgba(255,255,255,.5)'); }
  p.shape(or(ell(13, 36, 2, 2), ell(35, 36, 2, 2)), P('#f0e8e8', '#c8b8c0', '#ffffff'));
}

export const BESPOKE_AI: Record<string, (p: Pen) => void> = {
  'ai-hawker': hawker, 'ai-mirrorface': mirrorface, 'ai-jagged': jagged, 'ai-middle': middle, 'ai-mnemos': mnemos,
  'ai-hacker': hacker, 'ai-paragon': paragon, 'ai-billboard': billboard, 'ai-examiner': examiner, 'ai-elegy': elegy,
};

/** The Glidecar: the Neon Path's flying mount (8 frames of 32x32: down×2, up×2, right×2, left×2). */
export function makeGlidecar(): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 256; c.height = 32;
  const g = c.getContext('2d')!;
  const R = (x: number, y: number, w: number, h: number, col: string) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  for (let f = 0; f < 8; f++) {
    const o = f * 32, alt = f % 2 === 1, side = f >= 4, left = f >= 6, up = f === 2 || f === 3;
    const glowC = alt ? 'rgba(255,74,208,.55)' : 'rgba(74,240,255,.55)';
    if (!side) {
      // seen from above/below: a wide wedge with a canopy and twin thrusters
      R(o + 5, 24, 22, 4, glowC);
      R(o + 4, 10, 24, 14, '#151018'); R(o + 5, 11, 22, 12, '#2a3446'); R(o + 5, 11, 22, 2, '#4a5a74');
      R(o + 2, 14, 3, 8, '#151018'); R(o + 27, 14, 3, 8, '#151018'); R(o + 3, 15, 2, 6, '#3a4a60'); R(o + 27, 15, 2, 6, '#3a4a60');
      R(o + 10, up ? 15 : 12, 12, 6, '#151018'); R(o + 11, up ? 16 : 13, 10, 4, up ? '#1a2230' : '#4af0ff');
      R(o + 6, up ? 11 : 21, 4, 2, up ? '#ff5050' : '#fff0c0'); R(o + 22, up ? 11 : 21, 4, 2, up ? '#ff5050' : '#fff0c0');
    } else {
      // side view: long and low, canopy bubble, neon strip
      const X = (x: number) => (left ? 31 - x : x);
      const RS = (x: number, y: number, w: number, h: number, col: string) => R(o + (left ? 32 - x - w : x), y, w, h, col);
      RS(4, 25, 24, 3, glowC);
      RS(2, 15, 28, 9, '#151018'); RS(3, 16, 26, 7, '#2a3446'); RS(3, 16, 26, 2, '#4a5a74');
      RS(10, 11, 11, 5, '#151018'); RS(11, 12, 9, 4, '#4af0ff'); RS(12, 12, 3, 1, '#d0ffff');
      RS(3, 20, 26, 1, alt ? '#ff4ad0' : '#4af0ff');
      RS(27, 17, 3, 2, '#fff0c0'); RS(1, 17, 2, 3, '#ff5050');
      void X;
    }
  }
  return c;
}
