// Hearthwood's grumps and glade spirits (48x48): round, soft and friendly, drawn in the warm palette
// of a picture book (oak browns, leaf greens, cream, a little pink on the cheeks). Plus Goosey, the
// flying mount.
import { Pen, ell, box, or, poly, type Pal } from './bosses';

const P = (base: string, dark: string, light: string): Pal => ({ base, dark, light, outline: '#3a2a20' });
const INK = '#2a1e18', BLUSH = '#f49aa8', CREAM = '#fff6e4';
/** two shiny friendly eyes */
const eyes = (p: Pen, x1: number, x2: number, y: number) => { for (const x of [x1, x2]) { p.rect(x, y, 2, 3, INK); p.px(x, y, '#ffffff'); } };
const cheeks = (p: Pen, x1: number, x2: number, y: number) => { p.rect(x1, y, 2, 1, BLUSH); p.rect(x2, y, 2, 1, BLUSH); };
const grass = (p: Pen) => { for (let x = 2; x < 46; x += 3) { p.px(x, 46, '#6a9a4a'); p.px(x + 1, 45, '#8cc06a'); } };

/** Thistlewick: a huge round hedgehog wearing half a garden */
function hedgehog(p: Pen) {
  grass(p);
  p.shape(ell(24, 30, 19, 14), P('#7a5a3e', '#5a4030', '#9a7a58'));
  for (let a = Math.PI * 1.05; a < Math.PI * 1.95; a += 0.22) p.line(24 + Math.cos(a) * 16, 30 + Math.sin(a) * 11, 24 + Math.cos(a) * 21, 30 + Math.sin(a) * 16, '#4a3428');
  p.shape(ell(31, 34, 10, 8), P('#e8cfa8', '#c8aa80', '#f8e8cc'));
  eyes(p, 28, 34, 31); cheeks(p, 26, 36, 35); p.rect(39, 34, 3, 2, INK);
  // things caught in the spines: a leaf, a string, a sock
  p.shape(ell(14, 20, 4, 2), P('#7aa84a', '#5a8a3a', '#a0cc6a')); p.line(18, 17, 26, 22, '#e8c860');
  p.shape(box(8, 28, 5, 4), P('#c0504a', '#9a3a34', '#e07a70'));
}

/** Bramwell: a grumpy badger in a waistcoat with spectacles, arms folded */
function badger(p: Pen) {
  grass(p);
  p.shape(ell(24, 36, 14, 11), P('#8a8a94', '#6a6a74', '#a8a8b2'));
  p.shape(poly([[14, 30], [34, 30], [32, 46], [16, 46]]), P('#6a4a8a', '#4e3468', '#8a6aaa'));
  p.rect(23, 32, 2, 12, '#e8c860');
  p.shape(ell(24, 17, 11, 10), P('#f2f2ec', '#d0d0c8', '#ffffff'));
  p.shape(or(ell(18, 16, 3, 7), ell(30, 16, 3, 7)), P('#2e2e36', '#1e1e24', '#4a4a52'));
  p.shape(ell(14, 8, 3, 3), P('#2e2e36', '#1e1e24', '#4a4a52')); p.shape(ell(34, 8, 3, 3), P('#2e2e36', '#1e1e24', '#4a4a52'));
  // spectacles and a frown
  for (const x of [17, 28]) { p.line(x, 15, x + 3, 15, '#c8a040'); p.line(x, 18, x + 3, 18, '#c8a040'); p.line(x, 15, x, 18, '#c8a040'); p.line(x + 3, 15, x + 3, 18, '#c8a040'); p.px(x + 1, 16, INK); p.px(x + 2, 17, INK); }
  p.line(21, 15, 27, 15, '#c8a040'); p.line(16, 12, 20, 13, INK); p.line(32, 12, 28, 13, INK);
  p.rect(22, 22, 4, 2, INK); p.line(21, 26, 27, 26, '#6a5a5a');
  p.shape(or(box(12, 33, 24, 4)), P('#8a8a94', '#6a6a74', '#a8a8b2'));
}

/** Flicker: a plump firefly whose lamp goes on and off */
function firefly(p: Pen) {
  for (let i = 0; i < 10; i++) p.px((i * 17) % 46 + 1, (i * 23) % 40 + 2, '#fff0a0');
  p.shape(or(ell(13, 18, 8, 5), ell(35, 18, 8, 5)), P('#e8f4f8', '#c0d8e0', '#ffffff'));
  p.shape(ell(24, 34, 9, 9), P('#f8e070', '#e0b840', '#fff8c0'));
  for (let r = 11; r < 14; r++) for (let a = 0; a < Math.PI * 2; a += 0.15) p.px(24 + Math.cos(a) * r, 34 + Math.sin(a) * r, r === 11 ? 'rgba(255,240,140,.6)' : 'rgba(255,240,140,.25)');
  p.shape(ell(24, 21, 8, 7), P('#5a4a7a', '#3e3058', '#7a6a9a'));
  p.shape(ell(24, 12, 7, 6), P('#3a3050', '#262038', '#5a5070'));
  eyes(p, 20, 26, 10); cheeks(p, 18, 28, 14);
  p.line(21, 6, 17, 1, INK); p.line(27, 6, 31, 1, INK); p.px(17, 1, '#f8e070'); p.px(31, 1, '#f8e070');
}

/** Madame Lumina: a moth with stained-glass wings, resting on a lantern */
function moth(p: Pen) {
  const wing = P('#e8c8e0', '#c8a0c0', '#fff0fa');
  p.shape(or(poly([[24, 18], [3, 4], [2, 26], [20, 28]]), poly([[24, 18], [45, 4], [46, 26], [28, 28]])), wing);
  p.shape(or(poly([[22, 26], [8, 30], [12, 42], [22, 32]]), poly([[26, 26], [40, 30], [36, 42], [26, 32]])), P('#b8d0f0', '#90a8d0', '#e0ecff'));
  for (const [x, y, c] of [[10, 14, '#f8c060'], [38, 14, '#f8c060'], [8, 22, '#a0d8a0'], [40, 22, '#a0d8a0'], [14, 34, '#f0a0b0'], [34, 34, '#f0a0b0']] as [number, number, string][]) p.shape(ell(x, y, 2.5, 2.5), P(c, c, '#ffffff'));
  p.shape(ell(24, 26, 4, 12), P('#d8c0a0', '#b09878', '#f0e0c8'));
  p.shape(ell(24, 13, 6, 5), P('#f0e0c8', '#d0b898', '#fff8e8'));
  eyes(p, 21, 25, 12); cheeks(p, 19, 27, 15);
  p.line(22, 8, 17, 2, INK); p.line(26, 8, 31, 2, INK); for (const x of [16, 18, 30, 32]) p.px(x, 3, '#d0b898');
  p.shape(box(19, 40, 10, 7), P('#e0503a', '#b03a2a', '#f88060')); p.rect(21, 41, 6, 5, '#ffe090');
}

/** Old Croak: a fat toad on a stone with a mailbag on each knee */
function toad(p: Pen) {
  p.shape(ell(24, 44, 20, 4), P('#8aa0b0', '#6a8090', '#aac0d0'));
  p.shape(ell(24, 32, 17, 12), P('#7a9a4a', '#5a7a34', '#9aba6a'));
  p.shape(ell(24, 35, 11, 8), P('#e8e0b0', '#c8c090', '#f8f4d0'));
  p.shape(or(ell(14, 20, 6, 6), ell(34, 20, 6, 6)), P('#7a9a4a', '#5a7a34', '#9aba6a'));
  for (const x of [12, 32]) { p.shape(ell(x + 2, 20, 3.5, 3.5), P('#f8e8a0', '#e0c870', '#ffffff')); p.rect(x + 1, 19, 2, 3, INK); }
  p.line(16, 28, 32, 28, '#3a5a24'); cheeks(p, 12, 34, 27);
  for (const x of [6, 36]) { p.shape(box(x, 34, 7, 8), P('#b08a5a', '#8a6a40', '#d0aa7a')); p.rect(x + 1, 36, 5, 1, CREAM); }
}

/** Grandmother Morel: a tall wise mushroom with reading glasses */
function morel(p: Pen) {
  grass(p);
  p.shape(poly([[17, 46], [19, 24], [29, 24], [31, 46]]), P('#f4ead8', '#d8ccb4', '#ffffff'));
  p.shape(ell(24, 16, 20, 13), P('#c0503a', '#963a2a', '#e07a60'));
  for (const [x, y, r] of [[14, 12, 3], [26, 8, 2.5], [33, 16, 3], [19, 20, 2], [36, 9, 2]] as [number, number, number][]) p.shape(ell(x, y, r, r), P(CREAM, '#e8dcc4', '#ffffff'));
  eyes(p, 20, 26, 31); cheeks(p, 18, 28, 35);
  for (const x of [19, 25]) { p.line(x, 30, x + 3, 30, '#8a6a3a'); p.line(x, 34, x + 3, 34, '#8a6a3a'); p.line(x, 30, x, 34, '#8a6a3a'); p.line(x + 3, 30, x + 3, 34, '#8a6a3a'); }
  p.line(22, 31, 25, 31, '#8a6a3a'); p.line(22, 38, 26, 38, '#a08a70');
  for (let i = 0; i < 6; i++) p.px(6 + i * 7, 4 + (i % 2) * 3, 'rgba(255,240,180,.8)');
}

/** Professor Hoot: a round owl with three books */
function owl(p: Pen) {
  p.shape(ell(24, 28, 15, 16), P('#a0805a', '#7a5e40', '#c0a07a'));
  p.shape(ell(24, 33, 9, 10), P('#f0e0c0', '#d4c098', '#fff8e4'));
  for (let y = 28; y < 42; y += 4) for (let x = 19; x < 30; x += 4) p.px(x, y, '#c8a878');
  p.shape(poly([[11, 14], [15, 6], [19, 14]]), P('#a0805a', '#7a5e40', '#c0a07a')); p.shape(poly([[29, 14], [33, 6], [37, 14]]), P('#a0805a', '#7a5e40', '#c0a07a'));
  for (const x of [18, 30]) { p.shape(ell(x, 19, 5, 5), P('#fff8e4', '#e8dcc0', '#ffffff')); p.rect(x - 1, 18, 3, 3, INK); p.px(x - 1, 18, '#ffffff'); }
  p.shape(poly([[22, 23], [26, 23], [24, 27]]), P('#e8a840', '#c08020', '#f8c860'));
  for (const [x, y, c] of [[4, 38, '#6a8ac0'], [4, 34, '#c06a5a'], [5, 30, '#7aa85a']] as [number, number, string][]) p.shape(box(x, y, 10, 4), P(c, c, '#ffffff'));
  p.rect(34, 40, 8, 1, '#7a5e40');
}

/** Captain Nimbus: a tall grey heron in a captain's coat, a cloud behind her */
function heron(p: Pen) {
  p.shape(or(ell(10, 14, 8, 5), ell(18, 11, 7, 6), ell(26, 14, 6, 4)), P('#ffffff', '#dfe8f2', '#ffffff'));
  p.line(22, 46, 22, 36, '#c09040'); p.line(28, 46, 28, 36, '#c09040');
  p.shape(ell(25, 30, 9, 9), P('#2a4a7a', '#1e365a', '#4a6a9a'));
  for (let y = 26; y < 37; y += 3) p.px(25, y, '#e8c860');
  p.shape(poly([[22, 24], [26, 8], [30, 8], [29, 24]]), P('#b8c4d0', '#98a4b0', '#dce4ec'));
  p.shape(ell(30, 8, 5, 4), P('#c8d4e0', '#a8b4c0', '#ecf2f8'));
  p.shape(poly([[34, 7], [46, 9], [34, 10]]), P('#e8b040', '#c08a20', '#f8d070'));
  p.rect(30, 6, 2, 2, INK); p.px(30, 6, '#ffffff'); p.px(29, 10, BLUSH);
  p.shape(box(26, 2, 9, 3), P('#1e365a', '#14243e', '#2a4a7a')); p.rect(27, 4, 7, 1, '#e8c860');
}

/** The Spirit of the Kettle: a big copper kettle with a friendly steam face */
function kettle(p: Pen) {
  for (let i = 0; i < 4; i++) p.shape(ell(32 + i * 3, 10 - i * 2, 3 + i, 2 + i * 0.5), P('#ffffff', '#e8eef4', '#ffffff'));
  p.shape(ell(22, 32, 15, 12), P('#d08a4a', '#a8663a', '#f0b070'));
  p.shape(poly([[34, 28], [44, 18], [46, 20], [37, 33]]), P('#d08a4a', '#a8663a', '#f0b070'));
  p.shape(box(16, 17, 12, 4), P('#a8663a', '#7a4a2a', '#d08a4a')); p.shape(ell(22, 15, 3, 2), P('#3a2a20', '#2a1e18', '#5a4030'));
  p.shape(poly([[8, 26], [4, 32], [8, 38], [10, 36], [7, 32], [10, 28]]), P('#3a2a20', '#2a1e18', '#5a4030'));
  eyes(p, 17, 25, 30); cheeks(p, 15, 27, 34); p.line(20, 36, 24, 36, INK); p.px(19, 35, INK); p.px(25, 35, INK);
  p.shape(ell(22, 45, 14, 2), P('#7aa84a', '#5a8a3a', '#a0cc6a'));
}

/** The Spirit of the Open Door: a round green door in a frame of flowers */
function door(p: Pen) {
  p.shape(ell(24, 26, 18, 20), P('#a08060', '#806040', '#c0a080'));
  p.shape(ell(24, 27, 15, 17), P('#5a9a4a', '#447a38', '#7aba64'));
  for (let y = 14; y < 44; y += 5) p.line(14, y, 34, y, '#3e6a30');
  p.shape(ell(31, 29, 2, 2), P('#e8c860', '#c0a040', '#fff0a0'));
  eyes(p, 19, 26, 22); cheeks(p, 17, 28, 26); p.line(21, 29, 26, 29, INK);
  for (let a = Math.PI; a < Math.PI * 2; a += 0.35) p.shape(ell(24 + Math.cos(a) * 18, 26 + Math.sin(a) * 20, 2.2, 2.2), P(['#f8c040', '#f080a0', '#ffffff'][Math.round(a * 3) % 3], '#e0a030', '#ffffff'));
}

/** The Spirit of the Ledger: an open book on a lectern of roots, pages turning */
function ledger(p: Pen) {
  p.shape(poly([[18, 46], [20, 30], [28, 30], [30, 46]]), P('#8a6a4a', '#6a4e34', '#aa8a6a'));
  p.line(14, 46, 20, 40, '#6a4e34'); p.line(34, 46, 28, 40, '#6a4e34');
  p.shape(or(poly([[24, 30], [4, 26], [6, 10], [24, 14]]), poly([[24, 30], [44, 26], [42, 10], [24, 14]])), P(CREAM, '#e8dcc0', '#ffffff'));
  for (let y = 15; y < 26; y += 3) { p.line(8, y, 21, y + 2, '#c0b090'); p.line(27, y + 2, 40, y, '#c0b090'); }
  p.shape(poly([[24, 14], [30, 2], [34, 6], [26, 16]]), P('#fffaf0', '#e8dcc0', '#ffffff'));
  eyes(p, 11, 34, 17); cheeks(p, 9, 36, 21);
}

/** The Spirit of the Long View: a little white lighthouse on a cloud */
function lighthouse(p: Pen) {
  p.shape(or(ell(12, 42, 10, 5), ell(24, 40, 10, 6), ell(36, 42, 10, 5)), P('#ffffff', '#e2eaf4', '#ffffff'));
  p.shape(poly([[17, 40], [20, 12], [28, 12], [31, 40]]), P('#f8f4ee', '#dcd6cc', '#ffffff'));
  for (const y of [20, 30]) p.shape(poly([[19, y], [29, y], [29.5, y + 4], [18.5, y + 4]]), P('#d06a5a', '#a8503e', '#f08a78'));
  p.shape(box(18, 6, 12, 6), P('#fff0a0', '#e8d070', '#ffffff')); p.shape(poly([[17, 6], [24, 0], [31, 6]]), P('#d06a5a', '#a8503e', '#f08a78'));
  p.line(30, 9, 46, 4, 'rgba(255,240,160,.8)'); p.line(30, 9, 46, 14, 'rgba(255,240,160,.8)');
  eyes(p, 21, 26, 25); cheeks(p, 19, 28, 29);
}

export const BESPOKE_FOREST: Record<string, (p: Pen) => void> = {
  'fw-hedgehog': hedgehog, 'fw-badger': badger, 'fw-firefly': firefly, 'fw-moth': moth, 'fw-toad': toad, 'fw-morel': morel,
  'fw-owl': owl, 'fw-heron': heron, 'fw-kettle': kettle, 'fw-door': door, 'fw-ledger': ledger, 'fw-lighthouse': lighthouse,
};

/** Goosey, Hearthwood's flying mount: a great grey goose (8 frames of 32x32: down×2, up×2, right×2, left×2). */
export function makeGoose(): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 256; c.height = 32;
  const g = c.getContext('2d')!;
  const R = (x: number, y: number, w: number, h: number, col: string) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  for (let f = 0; f < 8; f++) {
    const o = f * 32, up = f % 2 === 1, side = f >= 4, left = f >= 6, back = f === 2 || f === 3;
    const wy = up ? 8 : 14;
    if (!side) {
      R(o + 1, wy, 12, 5, '#3a2a20'); R(o + 19, wy, 12, 5, '#3a2a20'); R(o + 2, wy + 1, 10, 3, '#b8b8b0'); R(o + 20, wy + 1, 10, 3, '#b8b8b0');
      R(o + 10, 12, 12, 13, '#3a2a20'); R(o + 11, 13, 10, 11, '#d8d4cc'); R(o + 12, 18, 8, 5, '#f4f0e8');
      if (!back) { R(o + 13, 8, 6, 6, '#3a2a20'); R(o + 14, 9, 4, 4, '#2a2a2a'); R(o + 15, 13, 2, 3, '#e8a030'); R(o + 14, 10, 1, 1, '#ffffff'); R(o + 17, 10, 1, 1, '#ffffff'); }
      else { R(o + 14, 9, 4, 5, '#2a2a2a'); R(o + 14, 24, 4, 3, '#f4f0e8'); }
    } else {
      const RS = (x: number, y: number, w: number, h: number, col: string) => R(o + (left ? 32 - x - w : x), y, w, h, col);
      RS(5, 15, 18, 9, '#3a2a20'); RS(6, 16, 16, 7, '#d8d4cc'); RS(7, 20, 14, 3, '#f4f0e8');
      RS(8, up ? 8 : 14, 12, up ? 8 : 4, '#3a2a20'); RS(9, up ? 9 : 15, 10, up ? 6 : 2, '#b0aca4');
      RS(21, 8, 3, 9, '#2a2a2a'); RS(22, 6, 5, 4, '#2a2a2a'); RS(27, 7, 3, 2, '#e8a030'); RS(24, 7, 1, 1, '#ffffff');
      RS(2, 17, 4, 3, '#f4f0e8');
    }
  }
  return c;
}

/** where each grump's eyes ([left x, right x, y]) and mouth ([x, y]) sit in its 48 px art: the help
 *  screen draws their mood (grumpy, softening, happy) over the face (ui/taskstage.ts) */
export const FOREST_FACES: Record<string, { eyes: [number, number, number]; mouth: [number, number] }> = {
  'fw-hedgehog': { eyes: [28, 34, 31], mouth: [32, 37] },
  'fw-badger': { eyes: [18, 29, 16], mouth: [24, 25] },
  'fw-firefly': { eyes: [20, 26, 10], mouth: [23, 14] },
  'fw-moth': { eyes: [21, 25, 12], mouth: [23, 16] },
  'fw-toad': { eyes: [13, 33, 19], mouth: [24, 28] },
  'fw-morel': { eyes: [20, 26, 31], mouth: [23, 36] },
  'fw-owl': { eyes: [17, 29, 18], mouth: [24, 29] },
  'fw-heron': { eyes: [30, 30, 6], mouth: [33, 11] },
};
