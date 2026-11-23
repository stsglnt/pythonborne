// Procedural pixel art for Hearthwood's burrow pieces and the few map props the helping spec adds
// (the burrow door, a forgotten note, the shy chest, the morning teapot). All drawn in code.
import { DECOR_BY_ID } from '../game/decor';

type G = CanvasRenderingContext2D;
const cv = (w: number, h: number): [HTMLCanvasElement, G] => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!; g.imageSmoothingEnabled = false; return [c, g];
};
const R = (g: G, x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const INK = '#3a2a20', WOOD = '#8a6440', WOOD_D = '#5a3e26', CREAM = '#fff6e4', GOLD = '#e8c040';

// ---------- map props ----------
/** a round green door set into a grassy bank (16x16) */
export function makeBurrowDoor(): HTMLCanvasElement {
  const [c, g] = cv(16, 16);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const d = Math.hypot(x - 7.5, y - 9);
    if (d < 7.6) R(g, x, y, 1, 1, d > 6.4 ? '#6a4a30' : d > 5.6 ? '#8a6440' : (x + y) % 5 ? '#4a8a3a' : '#5a9a4a');
  }
  R(g, 0, 14, 16, 2, '#6a9a4a'); R(g, 10, 9, 2, 2, GOLD); R(g, 7, 4, 1, 10, '#3a7a2e');
  return c;
}
/** a folded paper note, drifting (16x16): Hearthwood's forgotten notes */
export function makeNote(): HTMLCanvasElement {
  const [c, g] = cv(16, 16);
  R(g, 3, 3, 10, 10, INK); R(g, 4, 4, 8, 8, CREAM); R(g, 9, 4, 3, 3, '#e8dcc0');
  for (let y = 6; y < 12; y += 2) R(g, 5, y, y === 6 ? 3 : 6, 1, '#a09078');
  R(g, 5, 12, 6, 1, '#d8ccb4');
  return c;
}
/** the chest, closed and blushing (Hearthwood's shy chest) from a chest sheet's first frame */
export function makeShyChest(chest: HTMLCanvasElement): HTMLCanvasElement {
  const [c, g] = cv(16, 16);
  g.drawImage(chest, 0, 0, 16, 16, 0, 0, 16, 16);
  R(g, 3, 9, 2, 1, '#f49aa8'); R(g, 11, 9, 2, 1, '#f49aa8');
  R(g, 5, 8, 1, 1, INK); R(g, 10, 8, 1, 1, INK);
  return c;
}
/** the morning teapot by the hearth: it fills a little more with each day of tea (16x16) */
export function makeTeapot(level: number, max: number): HTMLCanvasElement {
  const [c, g] = cv(16, 16);
  const body = (x: number, y: number) => Math.hypot((x - 7.5) / 5.5, (y - 10) / 4.5) < 1;
  const fill = 14 - Math.round((level / Math.max(1, max)) * 8);
  for (let y = 5; y < 15; y++) for (let x = 2; x < 14; x++) if (body(x, y)) R(g, x, y, 1, 1, y >= fill ? '#d0804a' : '#e8e0d0');
  R(g, 6, 4, 4, 1, INK); R(g, 7, 3, 2, 1, '#b07050'); R(g, 13, 8, 2, 1, '#e8e0d0'); R(g, 14, 7, 1, 1, '#e8e0d0'); R(g, 0, 9, 2, 3, '#e8e0d0');
  return c;
}

// ---------- burrow pieces ----------
type Shape = 'lamp' | 'rack' | 'bench' | 'frame' | 'ball' | 'mobile' | 'box' | 'lantern' | 'boat' | 'rug' | 'shelf' | 'cabinet' | 'bottle' | 'map' | 'crate'
  | 'windmill' | 'vane' | 'inkpot' | 'robot' | 'doorstop' | 'chair' | 'jar' | 'string' | 'pillow' | 'porthole' | 'kettle' | 'mirror' | 'nook' | 'bed' | 'cup' | 'plant';
const LOOK: Record<string, [Shape, string, string]> = {
  'little-bed': ['bed', '#c07a5a', '#f0d8a8'], 'rag-rug': ['rug', '#c0504a', '#e8c860'], teacup: ['cup', '#e8e0d0', '#7ab0d8'],
  'acorn-lamp': ['lamp', '#a0703a', '#f8d870'], 'key-rack': ['rack', WOOD, GOLD], workbench: ['bench', WOOD, '#a0a0a8'], 'postcard-wall': ['frame', '#e8dcc0', '#7ab0d8'],
  'twine-ball': ['ball', '#d0604a', '#a04030'], 'paper-mobile': ['mobile', '#7ab0d8', '#f0a0b0'], 'window-box': ['box', WOOD, '#f0a0b0'], 'green-lantern': ['lantern', '#4a8a3a', '#c0f080'],
  'toy-boat': ['boat', '#c0504a', CREAM], 'lilypad-rug': ['rug', '#5a9a4a', '#a8d070'], 'ledger-shelf': ['shelf', WOOD, '#9a3a34'], 'card-catalogue': ['cabinet', '#a07a50', CREAM],
  'cold-box': ['cabinet', '#a8c8e0', '#ffffff'], 'message-bottle': ['bottle', '#7ab0a0', CREAM], 'tunnel-map': ['map', '#e8dcc0', '#9a5a1e'], 'crate-table': ['crate', '#b08a5a', '#d0aa7a'],
  'tiny-windmill': ['windmill', '#e8dcc0', '#c0504a'], weathervane: ['vane', '#6a6a74', GOLD], 'owl-inkpot': ['inkpot', '#a0805a', '#2a2a4a'], 'windup-robot': ['robot', '#a0a0b0', '#e07a5a'],
  'hedgehog-doorstop': ['doorstop', '#7a5a3e', '#e8cfa8'], armchair: ['chair', '#6a4a8a', '#8a6aaa'], 'firefly-jar': ['jar', '#c8e0e8', '#f8e070'], 'lantern-string': ['string', '#6a5a4a', '#f8d870'],
  'pond-jar': ['jar', '#c8e0e8', '#5a9a4a'], bookcase: ['shelf', WOOD_D, '#6a8ac0'], 'owl-pillow': ['pillow', '#a0805a', '#f0e0c0'], 'sky-window': ['porthole', '#2a4a7a', '#a8c8e8'],
  kettle: ['kettle', '#c0703a', '#e8a060'], 'door-mirror': ['mirror', '#4a8a3a', '#d8ecf4'], 'reading-nook': ['nook', '#c07a5a', '#f8d870'], 'lighthouse-lamp': ['lamp', '#c0504a', '#fff8c0'],
};
const PLANT: Record<string, [string, string]> = {
  'plant-acorn-catch': ['#6a9a4a', '#a0703a'], 'plant-toadstool-pairs': ['#e8dcc0', '#c0504a'], 'plant-firefly-jars': ['#4a7a3a', '#f8e070'], 'plant-petal-drift': ['#6a9a4a', '#f0f0f0'],
  'plant-pantry-sort': ['#5a8a3a', '#c890d0'], 'plant-glowworm': ['#3a6a4a', '#a0f0c0'], 'plant-kite-day': ['#6a9a4a', '#7ab0d8'], 'plant-crate-stack': ['#5a9a3a', '#f0a060'],
};

/** draw a burrow piece in a 16x16 cell at (x, y), `s` screen pixels per art pixel. `stage` 1-3 grows plants */
export function drawDecor(g: G, id: string, x: number, y: number, s: number, stage = 3) {
  const P = (dx: number, dy: number, w: number, h: number, c: string) => R(g, x + dx * s, y + dy * s, w * s, h * s, c);
  const base = id.replace(/-gold$/, ''), gold = id.endsWith('-gold');
  if (base.startsWith('plant-')) {
    const [leaf, bloom] = PLANT[base] ?? ['#6a9a4a', '#f0a0b0'];
    P(4, 12, 8, 4, '#a0603a'); P(4, 12, 8, 1, '#c07a4a');
    const h = stage === 1 ? 3 : stage === 2 ? 6 : 8;
    P(7, 12 - h, 2, h, leaf); P(5, 12 - h + 2, 2, 2, leaf); P(9, 12 - h + 1, 2, 2, leaf);
    if (stage >= 2) { P(4, 12 - h + 3, 2, 1, leaf); P(10, 12 - h + 3, 2, 1, leaf); }
    if (stage >= 3) { P(6, 12 - h - 2, 4, 2, bloom); P(4, 12 - h, 2, 2, bloom); P(10, 12 - h - 1, 2, 2, bloom); }
    return;
  }
  const [shape, a, b] = LOOK[base] ?? ['box', WOOD, CREAM];
  switch (shape) {
    case 'lamp': P(6, 12, 4, 3, a); P(7, 7, 2, 5, a); P(4, 3, 8, 4, b); P(5, 2, 6, 1, a); break;
    case 'rack': P(1, 4, 14, 3, a); for (let i = 0; i < 4; i++) { P(2 + i * 3, 7, 1, 2, INK); P(2 + i * 3, 9, 2, 3, b); } break;
    case 'bench': P(1, 6, 14, 2, a); P(2, 8, 2, 7, WOOD_D); P(12, 8, 2, 7, WOOD_D); P(4, 4, 3, 2, b); P(9, 5, 4, 1, b); break;
    case 'frame': P(1, 2, 14, 11, INK); P(2, 3, 12, 9, a); for (let i = 0; i < 3; i++) P(3 + i * 4, 4 + (i % 2) * 3, 3, 3, [b, '#e07a5a', '#9ac070'][i]); break;
    case 'ball': for (let yy = 0; yy < 8; yy++) { const w = Math.round(Math.sqrt(16 - (yy - 3.5) ** 2) * 2); P(8 - w / 2, 7 + yy, w, 1, yy % 2 ? a : b); } P(12, 13, 3, 1, a); break;
    case 'mobile': P(2, 1, 12, 1, INK); for (let i = 0; i < 3; i++) { P(3 + i * 5, 2, 1, 4 + i * 2, INK); P(2 + i * 5, 6 + i * 2, 3, 3, i % 2 ? b : a); } break;
    case 'box': P(1, 10, 14, 5, a); P(1, 10, 14, 1, WOOD_D); for (let i = 0; i < 4; i++) { P(2 + i * 4, 6, 1, 4, '#5a9a4a'); P(1 + i * 4, 4, 3, 2, i % 2 ? b : '#f8d870'); } break;
    case 'lantern': P(7, 1, 2, 3, INK); P(4, 4, 8, 9, a); P(5, 5, 6, 7, b); P(4, 13, 8, 2, INK); break;
    case 'boat': P(2, 10, 12, 3, a); P(3, 13, 10, 1, a); P(7, 2, 1, 8, INK); P(8, 3, 5, 6, b); break;
    case 'rug': for (let yy = 0; yy < 5; yy++) P(1 + (yy === 0 || yy === 4 ? 1 : 0), 10 + yy, 14 - (yy === 0 || yy === 4 ? 2 : 0), 1, yy % 2 ? b : a); break;
    case 'shelf': P(1, 1, 14, 14, a); for (let r2 = 0; r2 < 3; r2++) { P(2, 2 + r2 * 4, 12, 3, WOOD_D); for (let i = 0; i < 5; i++) P(3 + i * 2, 2 + r2 * 4, 1, 3, [b, '#e8c860', '#7aa85a', '#c06a5a', '#6a8ac0'][(i + r2) % 5]); } break;
    case 'cabinet': P(2, 3, 12, 12, a); for (let r2 = 0; r2 < 3; r2++) { P(3, 4 + r2 * 4, 10, 3, b); P(7, 5 + r2 * 4, 2, 1, INK); } break;
    case 'bottle': P(5, 6, 6, 9, a); P(7, 3, 2, 3, a); P(7, 2, 2, 1, WOOD); P(6, 9, 4, 3, b); break;
    case 'map': P(1, 2, 14, 11, a); P(3, 4, 4, 1, b); P(6, 5, 1, 4, b); P(6, 9, 6, 1, b); P(11, 7, 2, 2, '#c0504a'); break;
    case 'crate': P(1, 6, 14, 9, a); P(1, 6, 14, 1, b); P(1, 10, 14, 1, WOOD_D); P(7, 6, 2, 9, WOOD_D); P(5, 4, 4, 2, '#e8e0d0'); break;
    case 'windmill': P(6, 7, 4, 8, a); P(7, 5, 2, 2, INK); P(2, 3, 5, 2, b); P(9, 6, 5, 2, b); P(6, 0, 2, 5, b); P(8, 7, 2, 5, b); break;
    case 'vane': P(7, 4, 1, 11, a); P(3, 3, 9, 1, a); P(10, 1, 3, 4, b); P(2, 2, 2, 3, b); P(5, 13, 5, 2, a); break;
    case 'inkpot': P(3, 6, 10, 9, a); P(4, 9, 8, 5, b); P(4, 4, 2, 2, a); P(10, 4, 2, 2, a); P(5, 7, 2, 1, '#ffffff'); P(9, 7, 2, 1, '#ffffff'); P(12, 0, 1, 7, CREAM); break;
    case 'robot': P(4, 2, 8, 6, a); P(5, 4, 2, 2, b); P(9, 4, 2, 2, b); P(3, 8, 10, 6, a); P(1, 9, 2, 3, a); P(13, 9, 2, 3, a); P(7, 0, 2, 2, b); break;
    case 'doorstop': P(2, 8, 12, 7, a); for (let i = 0; i < 6; i++) P(2 + i * 2, 7 - (i % 2), 1, 2, '#4a3428'); P(10, 10, 4, 4, b); P(12, 11, 1, 1, INK); break;
    case 'chair': P(2, 2, 12, 8, a); P(1, 6, 3, 8, b); P(12, 6, 3, 8, b); P(3, 9, 10, 4, b); P(3, 14, 2, 2, WOOD_D); P(11, 14, 2, 2, WOOD_D); break;
    case 'jar': P(4, 5, 8, 10, a); P(5, 3, 6, 2, WOOD); for (let i = 0; i < 3; i++) P(5 + i * 2, 8 + (i % 2) * 3, 2, 2, b); break;
    case 'string': P(0, 3, 16, 1, a); for (let i = 0; i < 4; i++) { P(1 + i * 4, 4, 1, 1 + (i % 2), a); P(0 + i * 4, 5 + (i % 2), 3, 3, i % 2 ? '#f0a0b0' : b); } break;
    case 'pillow': P(2, 7, 12, 8, a); P(3, 9, 10, 5, b); P(4, 6, 2, 2, a); P(10, 6, 2, 2, a); P(5, 10, 2, 2, INK); P(9, 10, 2, 2, INK); break;
    case 'porthole': P(2, 2, 12, 12, a); P(4, 4, 8, 8, b); P(5, 6, 4, 2, '#ffffff'); break;
    case 'kettle': P(3, 6, 10, 8, a); P(4, 5, 8, 1, b); P(7, 3, 2, 2, INK); P(13, 7, 3, 2, a); P(0, 8, 3, 3, a); P(4, 14, 8, 1, WOOD_D); break;
    case 'mirror': for (let yy = 0; yy < 14; yy++) { const w = Math.round(Math.sqrt(49 - (yy - 6.5) ** 2) * 2); P(8 - w / 2, 1 + yy, w, 1, a); if (w > 3) P(8 - w / 2 + 1, 1 + yy, w - 2, 1, yy > 0 && yy < 13 ? b : a); } break;
    case 'nook': P(1, 9, 14, 6, a); P(2, 7, 12, 3, '#f0d8a8'); P(11, 2, 1, 7, INK); P(9, 1, 5, 2, b); P(3, 5, 4, 2, '#6a8ac0'); break;
    case 'bed': P(1, 8, 14, 5, a); P(1, 7, 4, 3, b); P(1, 6, 1, 9, WOOD_D); P(14, 8, 1, 7, WOOD_D); for (let i = 0; i < 3; i++) P(6 + i * 3, 9, 2, 3, i % 2 ? '#e8c860' : '#7ab0d8'); break;
    case 'cup': P(4, 9, 7, 5, a); P(11, 10, 2, 3, a); P(5, 10, 5, 1, b); P(3, 14, 9, 1, '#d8ccb4'); P(6, 6, 1, 2, '#ffffff'); break;
    case 'plant': break;
  }
  if (gold) { g.globalAlpha = 0.9; P(0, 0, 16, 1, GOLD); P(0, 15, 16, 1, GOLD); P(0, 0, 1, 16, GOLD); P(15, 0, 1, 16, GOLD); g.globalAlpha = 1; }
}

/** a small data-URL icon of a burrow piece (for lists and the finish card) */
export function decorIcon(id: string, scale = 3, stage = 3): string {
  const [c, g] = cv(16 * scale, 16 * scale);
  drawDecor(g, id, 0, 0, scale, stage);
  return c.toDataURL();
}
export const decorName = (id: string) => DECOR_BY_ID[id]?.name ?? id;

// ---------- map signs: who you have helped ----------
/** a pink heart with a white rim (9x8): floats over a neighbour or grump you helped */
export function makeHeartBadge(): HTMLCanvasElement {
  const [c, g] = cv(11, 10);
  const rows = ['.WW...WW.', 'WPPW.WPPW', 'WPLPWPPPW', 'WPPPPPPPW', '.WPPPPPW.', '..WPPPW..', '...WPW...', '....W....'];
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') R(g, x + 1, y + 1, 1, 1, ch === 'W' ? '#ffffff' : ch === 'L' ? '#ffc8d0' : '#e85a78'); }));
  return c;
}
/** a ring of little flowers on the grass (26x10): laid around a helped neighbour's feet */
export function makeFlowerRing(): HTMLCanvasElement {
  const [c, g] = cv(26, 10);
  const cols = ['#f49aa8', '#f8d870', '#ffffff', '#c890d0'];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const x = Math.round(13 + Math.cos(a) * 11), y = Math.round(5 + Math.sin(a) * 3.6);
    R(g, x, y + 1, 1, 1, '#5a9a3a'); R(g, x - 1, y, 3, 1, cols[i % 4]); R(g, x, y - 1, 1, 3, cols[i % 4]); R(g, x, y, 1, 1, '#f8c040');
  }
  return c;
}
/** n gold stars out of three (19x6), shown under a helped neighbour */
export function makeStarRow(n: number): HTMLCanvasElement {
  const [c, g] = cv(19, 6);
  const star = ['..X..', '.XXX.', 'XXXXX', '.X.X.'];
  for (let k = 0; k < 3; k++) star.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === 'X') R(g, k * 6 + x + 1, y + 1, 1, 1, k < n ? '#f0b830' : '#d8ccb4'); }));
  return c;
}
/** a small "?" thought bubble (9x10): a neighbour still in trouble */
export function makeMuddle(): HTMLCanvasElement {
  const [c, g] = cv(9, 10);
  R(g, 0, 0, 9, 8, INK); R(g, 1, 1, 7, 6, CREAM); R(g, 3, 8, 2, 1, INK);
  for (const [x, y] of [[3, 2], [4, 2], [5, 2], [5, 3], [4, 4], [4, 6]]) R(g, x, y, 1, 1, INK);
  return c;
}
