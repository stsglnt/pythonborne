// Hearthwood's heroes: small chibi forest animals, drawn procedurally in the same 24x24 strip layout
// as the custom hero (art/hero.ts): 16 frames, 0-1 down, 2-3 up, 4-5 right, 6-7 left (mirrored),
// 8-15 the second half of each walk. Every animal is built from a few shapes (head, body, ears,
// tail, face) on a pixel grid; an automatic dark outline keeps them crisp. A scarf in the chosen
// wardrobe colour sits around the neck.
import { HF, frameInfo } from './hero';
import { canvas } from './pixel';

export interface Critter { id: string; name: string; desc: string }
export const CRITTERS: Critter[] = [
  { id: 'fox', name: 'Fox', desc: 'Quick, curious and a little bit clever. Always first to the next clearing.' },
  { id: 'rabbit', name: 'Rabbit', desc: 'Long ears that hear every rustle. Hops over problems instead of through them.' },
  { id: 'stoat', name: 'Stoat', desc: 'Small, sleek and tireless. Comes home with a full backpack every evening.' },
  { id: 'badger', name: 'Badger', desc: 'Patient and thorough. Digs until the bottom of every bug.' },
  { id: 'bear', name: 'Bear Cub', desc: 'Big-hearted and steady. Likes honey, naps and solid foundations.' },
  { id: 'hedgehog', name: 'Hedgehog', desc: 'Prickly outside, soft inside. Rolls up when tired, unrolls ready.' },
  { id: 'mouse', name: 'Mouse', desc: 'Tiny, brave and very good at finding the way through small gaps.' },
];

interface Fur { main: string; dark: string; light: string; inner: string; tail?: string }
const FUR: Record<string, Fur> = {
  fox: { main: '#e07a30', dark: '#a8521c', light: '#fff2e0', inner: '#f2b49a', tail: '#fff2e0' },
  rabbit: { main: '#d6c4b0', dark: '#a8947e', light: '#fffaf2', inner: '#f0a8b4', tail: '#ffffff' },
  stoat: { main: '#cc8640', dark: '#94582a', light: '#fff4e2', inner: '#f2b49a', tail: '#2a2024' },
  badger: { main: '#8e8e98', dark: '#34343c', light: '#f6f6f2', inner: '#d0c8c8' },
  bear: { main: '#8e5c34', dark: '#663e22', light: '#cfa070', inner: '#cfa070' },
  hedgehog: { main: '#b48a5e', dark: '#5e4430', light: '#f0dcbc', inner: '#e8b8a0' },
  mouse: { main: '#aaa2a2', dark: '#7e7676', light: '#f4ecec', inner: '#f2a8b4', tail: '#e8a8b0' },
};
const INK = '#2b1d2e', EYE = '#1e1418', BLUSH = '#f49aa8';

type Grid = (string | null)[][];
const blank = (): Grid => Array.from({ length: HF }, () => Array<string | null>(HF).fill(null));

function painter(g: Grid) {
  const px = (x: number, y: number, c: string) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < HF && y < HF) g[y][x] = c; };
  const ell = (cx: number, cy: number, rx: number, ry: number, c: string) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
      if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) px(x, y, c);
  };
  const rect = (x: number, y: number, w: number, h: number, c: string) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c); };
  /** a triangle ear: apex (ax, ay), base from (x0, by) to (x1, by) */
  const tri = (ax: number, ay: number, x0: number, x1: number, by: number, c: string) => {
    for (let y = ay; y <= by; y++) { const k = (y - ay) / Math.max(1, by - ay); const l = ax + (x0 - ax) * k, r = ax + (x1 - ax) * k; for (let x = Math.round(Math.min(l, r)); x <= Math.round(Math.max(l, r)); x++) px(x, y, c); }
  };
  return { px, ell, rect, tri };
}

/** a dark outline around every filled shape (4-neighbour) */
function outline(g: Grid) {
  const add: [number, number][] = [];
  for (let y = 0; y < HF; y++) for (let x = 0; x < HF; x++) {
    if (g[y][x]) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy]?.[x + dx] && g[y + dy][x + dx] !== INK)) add.push([x, y]);
  }
  for (const [x, y] of add) g[y][x] = INK;
}

function ears(p: ReturnType<typeof painter>, id: string, f: Fur, view: 'down' | 'up' | 'side', b: number) {
  const front = view !== 'side';
  const L = front ? [8.5, 15.5] : [11.5];
  for (const x of L) {
    if (id === 'fox') { p.tri(x - 1 + (x > 12 ? 2 : 0), 1 + b, x - 2, x + 2, 6 + b, f.main); if (view !== 'up') p.tri(x - 1 + (x > 12 ? 2 : 0), 3 + b, x - 1, x + 1, 6 + b, f.inner); }
    else if (id === 'rabbit') { p.ell(x, 2.5 + b, 1.6, 4.2, f.main); if (view !== 'up') p.rect(Math.round(x - 0.5), 1 + b, 1, 5, f.inner); }
    else if (id === 'mouse') { p.ell(x + (x > 12 ? 1.5 : -1.5) * (front ? 1 : 0), 4.5 + b, 3, 3, f.main); if (view !== 'up') p.ell(x + (x > 12 ? 1.5 : -1.5) * (front ? 1 : 0), 4.5 + b, 1.7, 1.7, f.inner); }
    else if (id === 'bear') { p.ell(x + (x > 12 ? 1 : -1) * (front ? 1 : 0), 5 + b, 2.2, 2.2, f.main); if (view !== 'up') p.ell(x + (x > 12 ? 1 : -1) * (front ? 1 : 0), 5 + b, 1.1, 1.1, f.inner); }
    else p.ell(x + (x > 12 ? 0.5 : -0.5) * (front ? 1 : 0), 5.2 + b, 1.6, 1.6, id === 'badger' ? f.dark : f.main);
  }
}

function tail(p: ReturnType<typeof painter>, id: string, f: Fur, view: 'up' | 'side', b: number) {
  if (view === 'up') {
    if (id === 'fox') { p.ell(12, 19.5 + b, 3, 3, f.main); p.ell(12, 21.5 + b, 1.8, 1.2, f.tail!); }
    else if (id === 'rabbit') p.ell(12, 19 + b, 2, 2, f.tail!);
    else if (id === 'stoat') { p.rect(11, 18 + b, 2, 4, f.main); p.rect(11, 21 + b, 2, 2, f.tail!); }
    else if (id === 'mouse') { p.px(12, 20 + b, f.tail!); p.px(13, 21 + b, f.tail!); p.px(14, 22 + b, f.tail!); }
    else if (id !== 'hedgehog') p.ell(12, 19.5 + b, 1.5, 1.3, f.dark);
    return;
  }
  if (id === 'fox') { p.ell(5.5, 16.5 + b, 3.4, 2.4, f.main); p.ell(3.2, 15.8 + b, 1.4, 1.4, f.tail!); }
  else if (id === 'rabbit') p.ell(7, 18 + b, 1.8, 1.8, f.tail!);
  else if (id === 'stoat') { p.rect(3, 16 + b, 5, 2, f.main); p.rect(2, 15 + b, 2, 2, f.tail!); }
  else if (id === 'mouse') { p.px(7, 19 + b, f.tail!); p.px(6, 18 + b, f.tail!); p.px(5, 18 + b, f.tail!); p.px(4, 17 + b, f.tail!); p.px(3, 17 + b, f.tail!); }
  else if (id === 'bear' || id === 'badger') p.ell(7.3, 17.5 + b, 1.4, 1.3, f.dark);
}

/** Draw one frame of an animal hero into ctx at (ox, 0). `scarf` is the scarf colour. */
export function drawCritterFrame(ctx: CanvasRenderingContext2D, i: number, ox: number, id: string, scarf: string) {
  const f = FUR[id] ?? FUR.fox;
  const { view, flip, step, bob } = frameInfo(i);
  const g = blank(), p = painter(g), b = bob;
  const spiky = id === 'hedgehog';
  const headCol = id === 'badger' ? f.light : f.main;

  if (view === 'side') {
    tail(p, id, f, 'side', b);
    ears(p, id, f, 'side', b);
    if (spiky) { p.ell(9.5, 12 + b, 6, 7.5, f.dark); for (const [x, y] of [[3, 9], [4, 6], [6, 4], [9, 3], [3, 13], [4, 16], [12, 3]]) p.px(x, y + b, f.dark); }
    // feet swap places on each step
    const fy = 20, back = step === 1 ? 9 : step === 2 ? 7 : 8, front = step === 1 ? 12 : step === 2 ? 14 : 13;
    p.rect(back, fy, 3, 3, f.dark); p.rect(front, fy, 3, 3, f.dark);
    p.ell(11.5, 17.2 + b, 4.2, 3.6, f.main);
    p.ell(12.5, 18.2 + b, 2.6, 2.2, f.light);
    p.ell(12.5, 9 + b, 5.2, 4.8, headCol);
    if (id === 'badger') { p.rect(9, 6 + b, 9, 2, f.dark); p.rect(9, 8 + b, 3, 4, f.main); }
    // the snout
    const long = id === 'fox' || id === 'stoat' || id === 'mouse' || id === 'hedgehog';
    p.ell(long ? 17.3 : 16.6, 10.6 + b, long ? 2.6 : 2, 1.7, id === 'badger' ? f.light : f.light);
    p.rect(9, 13 + b, 7, 2, scarf); p.rect(8, 15 + b, 2, 3, scarf);
    outline(g);
    p.px(long ? 19 : 18, 10 + b, EYE); p.px(long ? 20 : 19, 10 + b, EYE);
    p.px(15, 8 + b, EYE); p.px(15, 9 + b, EYE);
    p.px(14, 11 + b, BLUSH);
  } else if (view === 'down') {
    ears(p, id, f, 'down', b);
    if (spiky) { p.ell(12, 8.5 + b, 7.2, 6, f.dark); for (const [x, y] of [[4, 6], [6, 3], [9, 2], [14, 2], [17, 3], [19, 6], [4, 10], [19, 10]]) p.px(x, y + b, f.dark); }
    const ly = step === 1 ? 19 : 20, ry = step === 2 ? 19 : 20;
    p.rect(8, ly, 3, 3, f.dark); p.rect(13, ry, 3, 3, f.dark);
    p.ell(12, 17.2 + b, 4.4, 3.6, f.main);
    p.ell(12, 18 + b, 2.6, 2.4, f.light);
    p.ell(12, 9 + b, 5.8, 4.9, headCol);
    if (id === 'badger') { p.rect(8, 5 + b, 2, 6, f.dark); p.rect(14, 5 + b, 2, 6, f.dark); p.rect(6, 8 + b, 2, 4, f.main); p.rect(16, 8 + b, 2, 4, f.main); }
    if (id === 'fox') { p.ell(9, 11.5 + b, 2.2, 1.6, f.light); p.ell(15, 11.5 + b, 2.2, 1.6, f.light); }
    else if (id !== 'badger') p.ell(12, 11.5 + b, 2.6, 1.7, f.light);
    p.rect(8, 13 + b, 8, 2, scarf); p.rect(14, 15 + b, 2, 3, scarf);
    outline(g);
    const ex = id === 'badger' ? [10, 13] : [9, 14];
    for (const x of ex) { p.px(x, 9 + b, EYE); p.px(x, 10 + b, EYE); }
    p.px(11, 11 + b, EYE); p.px(12, 11 + b, EYE);
    p.px(8, 11 + b, BLUSH); p.px(15, 11 + b, BLUSH);
  } else {
    ears(p, id, f, 'up', b);
    const ly = step === 1 ? 19 : 20, ry = step === 2 ? 19 : 20;
    p.rect(8, ly, 3, 3, f.dark); p.rect(13, ry, 3, 3, f.dark);
    p.ell(12, 17.2 + b, 4.4, 3.6, f.main);
    p.ell(12, 9 + b, 5.8, 4.9, headCol);
    if (id === 'badger') p.rect(11, 4 + b, 2, 9, f.dark);
    if (spiky) { p.ell(12, 12 + b, 7, 8, f.dark); for (const [x, y] of [[4, 8], [5, 4], [8, 2], [12, 2], [16, 2], [19, 4], [20, 8], [4, 14], [20, 14]]) p.px(x, y + b, f.dark); }
    tail(p, id, f, 'up', b);
    p.rect(8, 13 + b, 8, 2, scarf);
    outline(g);
  }

  for (let y = 0; y < HF; y++) for (let x = 0; x < HF; x++) {
    const c = g[y][flip ? HF - 1 - x : x];
    if (!c) continue;
    ctx.fillStyle = c;
    ctx.fillRect(ox + x, y, 1, 1);
  }
}

/** the full 16-frame strip of an animal hero */
export function drawCritterStrip(target: HTMLCanvasElement, id: string, scarf: string) {
  const ctx = target.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, target.width, target.height);
  for (let i = 0; i < 16 && i * HF < target.width; i++) drawCritterFrame(ctx, i, i * HF, id, scarf);
}

/** a front-facing portrait of an animal, scaled up, as a data URL (for the animal picker) */
export function critterPortrait(id: string, scarf: string, scale = 4): string {
  const [c, g] = canvas(HF * scale, HF * scale);
  const [one] = canvas(HF, HF);
  drawCritterFrame(one.getContext('2d')!, 0, 0, id, scarf);
  g.imageSmoothingEnabled = false;
  g.drawImage(one, 0, 0, HF * scale, HF * scale);
  return c.toDataURL();
}
