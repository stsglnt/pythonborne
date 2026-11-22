// Bespoke great enemies, one per land (48x48). Each is drawn from shaded shapes so every boss has
// its own silhouette, not a recolour of a shared body.
export const K = '#151018';
export type Mask = (x: number, y: number) => boolean;
export type Pal = { base: string; dark: string; light: string; outline?: string };

export class Pen {
  constructor(private g: CanvasRenderingContext2D) {}
  px(x: number, y: number, c: string) { if (x < 0 || y < 0 || x >= 48 || y >= 48) return; this.g.fillStyle = c; this.g.fillRect(Math.round(x), Math.round(y), 1, 1); }
  rect(x: number, y: number, w: number, h: number, c: string) { this.g.fillStyle = c; this.g.fillRect(x, y, w, h); }
  /** a filled, outlined, lit-from-top-left shape */
  shape(m: Mask, p: Pal) {
    const out = p.outline ?? K;
    for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
      if (!m(x, y)) continue;
      const edge = !m(x - 1, y) || !m(x + 1, y) || !m(x, y - 1) || !m(x, y + 1);
      if (edge) { this.px(x, y, out); continue; }
      const lit = !m(x - 2, y - 1) || !m(x - 1, y - 2);
      const shd = !m(x + 2, y + 1) || !m(x + 1, y + 2);
      this.px(x, y, lit ? p.light : shd ? p.dark : p.base);
    }
  }
  line(x0: number, y0: number, x1: number, y1: number, c: string) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.px(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
  }
  /** tiny 3x5 digits */
  digits(s: string, x: number, y: number, c: string) {
    const F: Record<string, string[]> = { '0': ['111', '101', '101', '101', '111'], '2': ['111', '001', '111', '100', '111'] };
    [...s].forEach((ch, i) => F[ch]?.forEach((row, ry) => [...row].forEach((b, rx) => b === '1' && this.px(x + i * 4 + rx, y + ry, c))));
  }
}
export const ell = (cx: number, cy: number, rx: number, ry: number): Mask => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
export const box = (x0: number, y0: number, w: number, h: number): Mask => (x, y) => x >= x0 && x < x0 + w && y >= y0 && y < y0 + h;
export const or = (...ms: Mask[]): Mask => (x, y) => ms.some(m => m(x, y));
export const poly = (pts: [number, number][]): Mask => (x, y) => {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y + 0.5) !== (yj > y + 0.5) && x + 0.5 < ((xj - xi) * (y + 0.5 - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

/** Metamora, Weaver of Classes: a floating sorceress working three class-objects on threads */
function metamora(p: Pen) {
  // rune halo
  for (let a = 0; a < Math.PI * 2; a += 0.05) p.px(24 + Math.cos(a) * 12, 12 + Math.sin(a) * 9, (Math.round(a * 10) % 4) ? '#e8c170' : '#fff4c0');
  // robe: tapers into a wisp, no feet
  p.shape(poly([[17, 17], [31, 17], [36, 34], [31, 40], [27, 46], [24, 41], [19, 44], [13, 34]]), { base: '#3a3a8a', dark: '#24245a', light: '#5a5ab0' });
  p.line(24, 18, 24, 40, '#9ab8ff');
  for (let y = 22; y < 38; y += 4) p.px(24 + ((y / 4) % 2 ? 2 : -2), y, '#fff4c0');
  // pointed hood + face
  p.shape(poly([[24, 2], [31, 15], [29, 19], [19, 19], [17, 15]]), { base: '#2c2c6e', dark: '#1a1a48', light: '#4a4a9a' });
  p.shape(ell(24, 14, 3, 3.5), { base: '#d8d0e8', dark: '#a8a0c0', light: '#f0ecf8' });
  p.px(23, 14, '#6aa0ff'); p.px(25, 14, '#6aa0ff');
  // arms raised outwards
  p.shape(poly([[17, 19], [8, 13], [6, 15], [15, 23]]), { base: '#3a3a8a', dark: '#24245a', light: '#5a5ab0' });
  p.shape(poly([[31, 19], [40, 13], [42, 15], [33, 23]]), { base: '#3a3a8a', dark: '#24245a', light: '#5a5ab0' });
  p.rect(5, 12, 2, 2, '#d8d0e8'); p.rect(41, 12, 2, 2, '#d8d0e8');
  // threads down to three floating class-cubes
  const cube = (x: number, y: number, c: string, d: string, l: string) => { p.shape(box(x, y, 7, 7), { base: c, dark: d, light: l }); p.rect(x + 2, y + 2, 3, 1, '#fff4c0'); };
  p.line(6, 14, 6, 30, '#9ab8ff'); cube(3, 30, '#4a9a8a', '#2a6a5a', '#7ad0b8');
  p.line(42, 14, 43, 22, '#9ab8ff'); cube(39, 22, '#a04a8a', '#6a2a5a', '#d07ab8');
  p.line(6, 14, 11, 40, '#9ab8ff'); p.line(42, 14, 37, 38, '#9ab8ff'); cube(34, 38, '#c08a3a', '#7a5a1a', '#f0c060');
}

/** Restorius, Herald of Status Codes: gold plate, a long trumpet and a banner that reads 200 */
function restorius(p: Pen) {
  const gold = { base: '#b08a30', dark: '#7a5e1a', light: '#f0d070' };
  // plume
  p.shape(poly([[22, 4], [27, 0], [33, 2], [30, 6], [26, 8]]), { base: '#c0392b', dark: '#7a1e14', light: '#f06a50' });
  // legs + body
  p.shape(or(box(17, 34, 5, 12), box(26, 34, 5, 12)), gold);
  p.shape(poly([[15, 18], [33, 18], [32, 36], [16, 36]]), gold);
  // tabard with a check mark
  p.shape(poly([[19, 20], [29, 20], [28, 40], [24, 43], [20, 40]]), { base: '#e8e0d0', dark: '#a8a090', light: '#ffffff' });
  p.line(21, 30, 23, 33, '#3a9a4a'); p.line(23, 33, 27, 26, '#3a9a4a');
  // helm (bucket with visor)
  p.shape(box(18, 6, 12, 12), gold);
  p.rect(20, 11, 8, 2, K); p.px(22, 11, '#f8e070'); p.px(25, 11, '#f8e070');
  // round shield on the near arm
  p.shape(ell(12, 28, 6, 7), { base: '#3a6ea8', dark: '#24486e', light: '#6a9ad8' });
  p.shape(ell(12, 28, 2, 2), gold);
  // arm raising the trumpet to the visor; the bell points right
  p.shape(poly([[30, 20], [35, 15], [37, 17], [32, 24]]), gold);
  p.shape(poly([[28, 12], [40, 9], [40, 11], [29, 14]]), { base: '#d8b040', dark: '#9a7a20', light: '#fff0a0' });
  p.shape(poly([[39, 6], [47, 3], [47, 18], [39, 14]]), { base: '#d8b040', dark: '#9a7a20', light: '#fff0a0' });
  // banner hanging from the trumpet: "200"
  p.shape(poly([[31, 14], [43, 14], [43, 26], [37, 23], [31, 26]]), { base: '#a02828', dark: '#6a1414', light: '#d04a4a' });
  p.digits('200', 32, 16, '#f8e070');
  // sound rings
  for (const r of [3, 5]) for (let a = -0.8; a <= 0.8; a += 0.15) p.px(46 + Math.cos(a) * r - 2, 10 + Math.sin(a) * r, '#fff4c0');
}

/** Routhgar the Patchwork, Lord of Endpoints: a hulk stitched from mismatched plates, cables ending in plugs */
function routhgar(p: Pen) {
  // cables out of the back, each ending in a glowing endpoint
  const ends: [number, number, string][] = [[4, 6, '#3ad06a'], [12, 2, '#f0c040'], [40, 3, '#e04a4a'], [45, 12, '#3ab0f0']];
  for (const [x, y, c] of ends) { p.line(24, 18, x, y, '#2a2a30'); p.line(24, 19, x, y + 1, '#4a4a52'); p.shape(box(x - 2, y - 2, 4, 4), { base: '#6a6a72', dark: '#3a3a42', light: '#9a9aa2' }); p.px(x - 1, y - 1, c); p.px(x, y - 1, c); }
  // squat legs
  p.shape(box(12, 36, 9, 11), { base: '#8a5a3a', dark: '#5a3a22', light: '#b07a52' });
  p.shape(box(27, 36, 9, 11), { base: '#4a7a7a', dark: '#2a4a4a', light: '#6aa0a0' });
  // patchwork torso
  p.shape(box(9, 16, 15, 11), { base: '#7a8090', dark: '#4a5060', light: '#a0a8b8' });
  p.shape(box(24, 16, 15, 11), { base: '#9a5a2a', dark: '#6a3a18', light: '#c87a44' });
  p.shape(box(9, 26, 12, 12), { base: '#4a7a7a', dark: '#2a4a4a', light: '#6aa0a0' });
  p.shape(box(20, 26, 19, 12), { base: '#b09040', dark: '#7a6020', light: '#d8b860' });
  // stitches across the seams
  for (let x = 10; x < 38; x += 3) { p.px(x, 26, '#e8e0d0'); p.px(x + 1, 27, K); }
  for (let y = 17; y < 37; y += 3) { p.px(23, y, '#e8e0d0'); p.px(24, y + 1, K); }
  // bucket head with one big lens
  p.shape(box(17, 6, 14, 11), { base: '#5a6070', dark: '#3a4050', light: '#8a90a0' });
  p.shape(ell(24, 11, 3, 3), { base: '#e04a2a', dark: '#a02a10', light: '#ffb080' });
  p.px(23, 10, '#ffffff');
  // left: giant fist; right: a pipe arm with an open socket
  p.shape(poly([[9, 18], [3, 26], [5, 32], [10, 26]]), { base: '#8a5a3a', dark: '#5a3a22', light: '#b07a52' });
  p.shape(box(1, 31, 9, 8), { base: '#7a8090', dark: '#4a5060', light: '#a0a8b8' });
  p.shape(box(38, 19, 6, 18), { base: '#5a6070', dark: '#3a4050', light: '#8a90a0' });
  p.shape(box(36, 36, 10, 5), { base: '#b09040', dark: '#7a6020', light: '#d8b860' });
  p.rect(39, 38, 4, 2, K); p.px(40, 38, '#3ab0f0');
}

/** The Deadlock Twins: two wardens chained to one padlock, each holding the key the other needs */
function deadlock(p: Pen) {
  const twin = (ox: number, flip: boolean, pal: Pal, trim: string) => {
    const X = (x: number) => (flip ? 47 - x : x) + ox;
    // robe + hood
    p.shape(poly([[X(7), 16], [X(17), 16], [X(20), 44], [X(4), 44]].map(([x, y]) => [x, y]) as [number, number][]), pal);
    p.shape(poly([[X(12), 4], [X(18), 10], [X(17), 18], [X(7), 18], [X(6), 10]]), pal);
    p.rect(Math.min(X(9), X(15)), 11, 6, 4, K);
    p.px(X(10), 12, trim); p.px(X(13), 12, trim);
    // arm stretched toward the middle, holding a key
    p.shape(poly([[X(16), 20], [X(22), 25], [X(21), 28], [X(15), 25]]), pal);
    p.shape(ell(X(24), 26, 2, 2), { base: trim, dark: '#7a6020', light: '#fff4c0' });
    p.line(X(24), 28, X(24), 33, trim); p.px(X(25), 32, trim);
    // shackle on the ankle
    p.shape(box(Math.min(X(9), X(15)), 41, 6, 3), { base: '#6a6a72', dark: '#3a3a42', light: '#9a9aa2' });
  };
  twin(0, false, { base: '#3a5a8a', dark: '#22365a', light: '#5a80b8' }, '#8ad0ff');
  twin(0, true, { base: '#6a3a7a', dark: '#42224e', light: '#9a5ab0' }, '#ffb0e0');
  // a sagging chain from both shackles to one big padlock
  for (let x = 12; x <= 35; x++) { const y = 43 - Math.round(Math.sin(((x - 12) / 23) * Math.PI) * -3); if (x % 2) p.px(x, y, '#9a9aa2'); else p.px(x, y, '#4a4a52'); }
  p.shape(ell(24, 36, 3, 4), { base: 'rgba(0,0,0,0)', dark: 'rgba(0,0,0,0)', light: 'rgba(0,0,0,0)', outline: '#9a9aa2' });
  p.shape(box(19, 37, 11, 9), { base: '#b09040', dark: '#7a6020', light: '#f0d070' });
  p.rect(24, 40, 1, 3, K);
  // the keys do not fit: a small red X between them
  p.line(22, 29, 26, 33, '#e04a4a'); p.line(26, 29, 22, 33, '#e04a4a');
}

/** Shardalis, the Partitioned Wyrm: an ice serpent broken into floating crystal segments */
function shardalis(p: Pen) {
  const ice = { base: '#9ac8e0', dark: '#5a8aa8', light: '#e8f8ff' };
  // segments along a wave, each its own partition with a gap and a slight offset
  for (let i = 0; i < 7; i++) {
    const cx = 5 + i * 5, cy = 40 - i * 1.6 - Math.round(Math.sin(i * 1.1) * 3) + (i % 2 ? 1 : -1), r = 3 + i * 0.35;
    p.shape(poly([[cx - r * 0.5, cy - r - 1], [cx + r * 0.5, cy - r - 1], [cx + r, cy], [cx + r * 0.5, cy + r + 1], [cx - r * 0.5, cy + r + 1], [cx - r, cy]]), ice);
    p.px(cx, cy, '#60e0ff'); p.px(cx - 1, cy - 1, '#ffffff');
  }
  // neck rising to the head
  p.shape(poly([[34, 31], [40, 29], [41, 18], [35, 20]]), ice);
  // angular crystal head with open jaw
  p.shape(poly([[30, 10], [40, 6], [47, 11], [44, 14], [36, 15], [38, 20], [33, 22], [29, 16]]), ice);
  p.shape(poly([[34, 17], [44, 16], [46, 20], [37, 21]]), { base: '#7ab0d0', dark: '#4a7898', light: '#c8e8f8' });
  for (let x = 37; x < 45; x += 2) { p.px(x, 15, '#ffffff'); p.px(x + 1, 17, '#ffffff'); }
  p.px(38, 9, '#60e0ff'); p.px(39, 9, '#60e0ff');
  // crest spikes
  p.shape(poly([[31, 9], [29, 2], [34, 8]]), ice); p.shape(poly([[34, 8], [35, 0], [38, 7]]), ice);
  // loose shards in the air
  for (const [x, y] of [[8, 14], [18, 8], [24, 20], [12, 24], [44, 28]] as [number, number][]) { p.px(x, y, '#e8f8ff'); p.px(x, y + 1, '#60e0ff'); p.px(x - 1, y + 1, '#9ac8e0'); }
}

/** The Flaky Colossus: a cracked stone giant whose core flickers between pass and fail */
function colossus(p: Pen) {
  const stone = { base: '#7a6e64', dark: '#4a423c', light: '#a89a8c' };
  p.shape(or(box(13, 36, 9, 12), box(26, 36, 9, 12)), stone);
  p.shape(poly([[6, 14], [42, 14], [38, 38], [10, 38]]), stone);
  p.shape(box(19, 4, 10, 11), stone);
  p.rect(21, 8, 6, 2, K); p.px(22, 8, '#f0e070'); p.px(25, 8, '#f0e070');
  // arms: the left one whole, the right crumbling into falling pebbles
  p.shape(poly([[6, 15], [1, 30], [4, 40], [9, 30]]), stone);
  p.shape(box(1, 38, 7, 7), stone);
  p.shape(poly([[42, 15], [46, 24], [43, 27], [39, 20]]), stone);
  for (const [x, y] of [[44, 30], [42, 34], [45, 37], [43, 41], [46, 44]] as [number, number][]) p.shape(box(x - 1, y - 1, 3, 3), stone);
  // the core: half green tick, half red cross
  p.shape(ell(24, 25, 6, 6), { base: '#2a2228', dark: '#1a1418', light: '#3a3038' });
  p.rect(19, 21, 5, 9, '#2a6a3a'); p.rect(24, 21, 5, 9, '#6a2a2a');
  p.line(19, 25, 21, 27, '#7af08a'); p.line(21, 27, 23, 22, '#7af08a');
  p.line(25, 22, 28, 28, '#ff8a7a'); p.line(28, 22, 25, 28, '#ff8a7a');
  // cracks and moss
  p.line(10, 18, 16, 24, K); p.line(16, 24, 14, 30, K); p.line(34, 16, 31, 22, K); p.line(31, 22, 36, 30, K); p.line(23, 4, 25, 9, K);
  for (const [x, y] of [[8, 16], [9, 17], [36, 14], [37, 15], [20, 4], [14, 37]] as [number, number][]) p.px(x, y, '#5a8a40');
  // flakes peeling off the shoulder
  for (const [x, y] of [[44, 8], [41, 4], [46, 2]] as [number, number][]) { p.px(x, y, '#a89a8c'); p.px(x + 1, y, '#4a423c'); }
}

/** Solidra, Blade of the Five Principles: a duellist with five blades fanned behind her */
function solidra(p: Pen) {
  // five blades in a fan, one glow each
  const glows = ['#ff6a5a', '#f0c040', '#6ad08a', '#6aa0ff', '#c08aff'];
  glows.forEach((c, i) => {
    const a = -Math.PI / 2 + (i - 2) * 0.42, x1 = 24 + Math.cos(a) * 22, y1 = 22 + Math.sin(a) * 20;
    p.line(24 + Math.cos(a) * 6, 22 + Math.sin(a) * 6, x1, y1, K);
    p.line(24 + Math.cos(a) * 7 + 1, 22 + Math.sin(a) * 7, x1 + 1, y1, '#e0e8f0');
    p.px(x1, y1, c); p.px(x1 + 1, y1, c); p.px(x1, y1 + 1, c);
  });
  // long cape
  p.shape(poly([[17, 16], [31, 16], [36, 46], [12, 46]]), { base: '#9a2a2a', dark: '#5e1414', light: '#c84a3a' });
  // slender armoured body
  p.shape(poly([[20, 16], [28, 16], [27, 32], [21, 32]]), { base: '#c8ccd8', dark: '#8a8ea0', light: '#f0f2f8' });
  p.shape(or(box(20, 31, 3, 15), box(25, 31, 3, 15)), { base: '#8a8ea0', dark: '#5a5e70', light: '#c8ccd8' });
  p.rect(23, 18, 2, 12, '#9a2a2a');
  // helm with a visor slit and a long plume
  p.shape(ell(24, 11, 5, 6), { base: '#c8ccd8', dark: '#8a8ea0', light: '#f0f2f8' });
  p.rect(21, 11, 7, 1, K);
  p.shape(poly([[24, 5], [30, 2], [34, 8], [33, 16], [29, 9]]), { base: '#c0392b', dark: '#7a1e14', light: '#f06a50' });
  // rapier held low across the body
  p.line(28, 26, 44, 42, K); p.line(28, 25, 44, 41, '#e0e8f0');
  p.rect(26, 24, 4, 3, '#f0c860');
}

/** Nimbrax, Wyrm of the Packet Storm: a dragon of thundercloud with packets swirling round it */
function nimbrax(p: Pen) {
  const cloud = { base: '#4a4a62', dark: '#2a2a3e', light: '#7a7a9a' };
  // a coil of cloud puffs
  const puffs: [number, number, number][] = [[10, 38, 6], [18, 41, 6], [27, 40, 6], [34, 35, 5], [14, 30, 5], [22, 31, 5], [36, 27, 5], [38, 20, 5], [37, 15, 4]];
  p.shape(or(...puffs.map(([x, y, r]) => ell(x, y, r, r * 0.85))), cloud);
  // tattered wings
  p.shape(poly([[22, 26], [6, 8], [10, 16], [3, 14], [9, 22], [4, 24], [16, 30]]), { base: '#3a3a52', dark: '#22223a', light: '#5a5a7a' });
  // head
  p.shape(poly([[31, 10], [44, 6], [47, 12], [46, 17], [36, 19], [30, 15]]), { base: '#3a3a52', dark: '#22223a', light: '#6a6a8a' });
  p.rect(39, 10, 3, 2, '#ffe040'); p.px(40, 9, '#fff8c0');
  p.shape(poly([[32, 11], [30, 2], [36, 9]]), { base: '#9a9ac0', dark: '#5a5a7a', light: '#d0d0f0' });
  p.shape(poly([[37, 8], [40, 0], [41, 8]]), { base: '#9a9ac0', dark: '#5a5a7a', light: '#d0d0f0' });
  for (let x = 37; x < 46; x += 2) { p.px(x, 16, '#ffffff'); p.px(x + 1, 15, '#ffffff'); }
  // lightning through the body
  const bolt: [number, number][] = [[20, 24], [24, 30], [20, 32], [26, 38], [22, 40], [28, 46]];
  for (let i = 1; i < bolt.length; i++) { p.line(bolt[i - 1][0], bolt[i - 1][1], bolt[i][0], bolt[i][1], '#fff4a0'); p.line(bolt[i - 1][0] + 1, bolt[i - 1][1], bolt[i][0] + 1, bolt[i][1], '#f0c040'); }
  // packets: little squares with motion trails
  for (const [x, y, c] of [[4, 4, '#6aa0ff'], [26, 8, '#6ad08a'], [44, 30, '#ff8a5a'], [2, 30, '#c08aff'], [46, 42, '#6aa0ff']] as [number, number, string][]) {
    p.rect(x - 1, y - 1, 3, 3, K); p.px(x, y, c); p.px(x - 2, y, c + '88'); p.px(x - 3, y, c + '44');
  }
}


// ---------- the spirits of the hidden places ----------
/** Oraculum: a hooded cloak of ink with one great eye, smaller eyes drifting around it */
function oracle(p: Pen) {
  for (let a = 0; a < Math.PI * 2; a += 0.4) p.px(24 + Math.cos(a) * 20, 22 + Math.sin(a) * 18, '#e8c170');
  p.shape(poly([[24, 4], [36, 16], [38, 34], [32, 44], [24, 40], [16, 44], [10, 34], [12, 16]]), { base: '#2a1e48', dark: '#160e2a', light: '#4a3a7a' });
  for (let y = 36; y < 46; y += 2) p.px(24 + Math.sin(y) * 6, y, '#160e2a');
  p.shape(ell(24, 20, 7, 6), { base: '#f0ecf8', dark: '#b8b0d0', light: '#ffffff' });
  p.shape(ell(24, 20, 3.5, 3.5), { base: '#9a5ae0', dark: '#6a2ab0', light: '#c89aff' });
  p.rect(23, 19, 2, 2, K); p.px(22, 18, '#ffffff');
  const eye = (x: number, y: number) => { p.shape(ell(x, y, 3, 2.4), { base: '#f0ecf8', dark: '#b8b0d0', light: '#ffffff' }); p.px(x, y, '#6a2ab0'); };
  eye(6, 12); eye(42, 10); eye(4, 30); eye(44, 32); eye(14, 4); eye(36, 42);
  // lantern of lamplight
  p.line(36, 26, 40, 34, '#e8c170'); p.shape(box(38, 34, 5, 6), { base: '#ffe08a', dark: '#c09030', light: '#fff8d0' });
}

/** Covenant: a brass judge raising the scales, a contract unrolling at its feet */
function covenant(p: Pen) {
  const robe = { base: '#e8e0d0', dark: '#a8a090', light: '#ffffff' }, brass = { base: '#b08a30', dark: '#7a5e1a', light: '#f0d070' };
  p.shape(poly([[16, 18], [32, 18], [36, 44], [12, 44]]), robe);
  p.rect(23, 18, 2, 26, '#b08a30');
  p.shape(box(18, 6, 12, 12), brass);
  p.rect(20, 10, 3, 2, K); p.rect(25, 10, 3, 2, K);
  p.shape(box(16, 2, 16, 5), { base: '#2a2a3a', dark: '#151520', light: '#4a4a5a' });
  // arm up holding the scales
  p.shape(poly([[31, 20], [38, 10], [40, 12], [33, 23]]), robe);
  p.line(39, 4, 39, 11, '#7a5e1a'); p.line(30, 5, 47, 5, '#b08a30');
  for (const sx of [31, 46]) { p.line(sx, 5, sx - 3, 12, '#7a5e1a'); p.line(sx, 5, sx + 3, 12, '#7a5e1a'); p.shape(ell(sx, 13, 4, 1.6), brass); }
  // scroll unrolling to the left
  p.shape(poly([[14, 30], [2, 34], [2, 46], [14, 42]]), { base: '#f0e0b0', dark: '#c0a870', light: '#fff4d8' });
  for (let y = 36; y < 44; y += 2) p.line(4, y, 11, y - 1, '#8a6a3a');
  p.px(8, 44, '#c0392b'); p.px(9, 44, '#c0392b');
}

/** Throttlemaw: a boiler beast with a pressure-gauge face, valve wheels and venting steam */
function throttle(p: Pen) {
  const copper = { base: '#b0603a', dark: '#7a3a1e', light: '#e09060' }, steel = { base: '#5a6a72', dark: '#323e46', light: '#8a9aa2' };
  for (const [x, y] of [[6, 4], [10, 2], [38, 3], [43, 6]] as [number, number][]) p.shape(ell(x, y, 3, 2), { base: '#e8f0f8', dark: '#b0c0d0', light: '#ffffff', outline: '#8a9aa8' });
  p.shape(or(box(10, 36, 6, 11), box(32, 36, 6, 11)), steel);
  p.shape(ell(24, 26, 17, 14), copper);
  for (const x of [12, 36]) for (let y = 16; y < 38; y += 4) p.px(x, y, '#f0c060');
  p.shape(ell(24, 24, 8, 8), { base: '#e8e0d0', dark: '#b0a890', light: '#ffffff' });
  for (let a = -2.4; a <= -0.6; a += 0.3) p.px(24 + Math.cos(a) * 6, 24 + Math.sin(a) * 6, K);
  p.line(24, 24, 29, 19, '#c0392b'); p.px(24, 24, K);
  // mouth grille
  p.shape(box(16, 33, 16, 5), steel); for (let x = 18; x < 31; x += 3) p.rect(x, 34, 1, 3, K);
  // valve wheels on pipes
  p.shape(box(2, 20, 6, 4), steel); p.shape(ell(4, 18, 4, 4), { base: '#c0392b', dark: '#7a1e14', light: '#f06a50' }); p.px(4, 18, K);
  p.shape(box(40, 20, 6, 4), steel); p.shape(ell(44, 18, 4, 4), { base: '#c0392b', dark: '#7a1e14', light: '#f06a50' }); p.px(44, 18, K);
  p.line(14, 12, 10, 4, '#5a6a72'); p.line(34, 12, 38, 4, '#5a6a72');
}

/** Normalis: a golem of stacked tables; its hands are keys, joined by relation lines */
function normalis(p: Pen) {
  const table = (x: number, y: number, w: number, h: number) => {
    p.shape(box(x, y, w, h), { base: '#4a6a5a', dark: '#2a4438', light: '#7aa08a' });
    p.rect(x + 1, y + 1, w - 2, 2, '#9ad0a0');
    for (let yy = y + 5; yy < y + h - 1; yy += 3) p.rect(x + 1, yy, w - 2, 1, '#2a4438');
    for (let xx = x + 5; xx < x + w - 1; xx += 5) p.rect(xx, y + 3, 1, h - 4, '#2a4438');
  };
  table(14, 34, 8, 12); table(26, 34, 8, 12);
  table(10, 16, 28, 19);
  table(17, 3, 14, 13);
  p.rect(20, 8, 3, 2, '#e8f070'); p.rect(25, 8, 3, 2, '#e8f070');
  // key-shaped arms
  const key = (x: number, y: number, dir: number) => { p.shape(ell(x, y, 3, 3), { base: '#d8b040', dark: '#9a7a20', light: '#fff0a0' }); p.px(x, y, K); p.line(x + dir * 3, y, x + dir * 9, y, '#d8b040'); p.px(x + dir * 8, y + 1, '#d8b040'); p.px(x + dir * 6, y + 1, '#d8b040'); };
  p.line(10, 20, 4, 30, '#2a4438'); key(4, 32, 1);
  p.line(37, 20, 43, 30, '#2a4438'); key(43, 32, -1);
  // relation lines between the tables
  for (let x = 2; x < 46; x += 3) p.px(x, 12 + Math.round(Math.sin(x / 4) * 1.5), '#7ad0a0');
}

/** Quorra: one icy gown, three crowned faces that never quite agree */
function quorra(p: Pen) {
  const ice = { base: '#9ac8e0', dark: '#5a8aa8', light: '#e8f8ff' };
  p.shape(poly([[18, 20], [30, 20], [40, 46], [8, 46]]), ice);
  for (let y = 24; y < 46; y += 4) p.line(24 - (y - 20) * 0.5, y, 24 + (y - 20) * 0.5, y, '#c8e8f8');
  p.shape(poly([[18, 22], [6, 30], [8, 32], [18, 26]]), ice); p.shape(poly([[30, 22], [42, 30], [40, 32], [30, 26]]), ice);
  const face = (x: number, y: number, eye: string) => {
    p.shape(ell(x, y, 4, 4.5), { base: '#e8f0f8', dark: '#b0c0d0', light: '#ffffff' });
    p.px(x - 2, y, eye); p.px(x + 1, y, eye);
    p.shape(poly([[x - 4, y - 4], [x - 3, y - 9], [x - 1, y - 6], [x, y - 10], [x + 1, y - 6], [x + 3, y - 9], [x + 4, y - 4]]), { base: '#60e0ff', dark: '#3aa0c0', light: '#c8f8ff' });
  };
  face(24, 15, '#3a6ea8'); face(13, 17, '#8a4ae0'); face(35, 17, '#e04a8a');
  // the faces drift out of sync: little offset ghosts
  p.px(10, 22, '#c8e8f8'); p.px(38, 22, '#c8e8f8');
  for (const [x, y] of [[4, 8], [44, 10], [6, 40], [42, 42]] as [number, number][]) { p.px(x, y, '#e8f8ff'); p.px(x, y + 1, '#60e0ff'); }
}

/** The Pager: a box of blinking alarms with a screaming screen for a face */
function pager(p: Pen) {
  const shell = { base: '#2a2a32', dark: '#16161c', light: '#4a4a56' };
  p.shape(or(box(14, 38, 5, 9), box(29, 38, 5, 9)), shell);
  p.shape(box(8, 12, 32, 28), shell);
  p.shape(box(11, 15, 26, 16), { base: '#5a1414', dark: '#3a0a0a', light: '#8a2a2a' });
  p.shape(box(22, 17, 4, 8), { base: '#ff4a3a', dark: '#c02a1a', light: '#ffa090' }); p.shape(box(22, 26, 4, 3), { base: '#ff4a3a', dark: '#c02a1a', light: '#ffa090' });
  p.rect(13, 33, 22, 2, '#16161c'); for (let x = 14; x < 34; x += 4) p.px(x, 36, '#ff8a3a');
  // antenna and alarm light
  p.line(34, 12, 40, 3, '#4a4a56'); p.shape(ell(40, 3, 3, 2.5), { base: '#ff3a2a', dark: '#a01a0a', light: '#ffb0a0' });
  // ringing lines
  for (const s of [-1, 1]) for (const r of [4, 7]) { p.line(24 + s * (18 + r), 16, 24 + s * (20 + r), 12, '#ffd870'); p.line(24 + s * (18 + r), 24, 24 + s * (21 + r), 26, '#ffd870'); }
  // arms holding a phone and a coffee
  p.shape(box(2, 24, 6, 4), shell); p.shape(box(0, 28, 6, 8), { base: '#c8ccd8', dark: '#8a8ea0', light: '#ffffff' }); p.px(2, 30, '#3a6ea8');
  p.shape(box(40, 24, 6, 4), shell); p.shape(box(42, 28, 6, 7), { base: '#e8e0d0', dark: '#a8a090', light: '#ffffff' }); p.rect(43, 29, 4, 1, '#6a3a1a');
}

/** The Whiteboard Sphinx: a marble sphinx at rest, marker behind its ear, a board covered in boxes */
function sphinx(p: Pen) {
  const marble = { base: '#d8ccb0', dark: '#a89878', light: '#f4ecd8' };
  // the whiteboard behind
  p.shape(box(26, 2, 21, 16), { base: '#f0f4f8', dark: '#c8d0d8', light: '#ffffff' });
  p.rect(28, 5, 5, 3, '#3a6ea8'); p.rect(38, 5, 6, 3, '#3a6ea8'); p.line(33, 6, 38, 6, '#3a6ea8'); p.rect(33, 11, 6, 3, '#c0392b'); p.line(30, 8, 35, 11, '#3a6ea8'); p.line(41, 8, 37, 11, '#3a6ea8');
  // lying body and paws
  p.shape(poly([[8, 30], [36, 28], [44, 34], [44, 44], [4, 44], [4, 36]]), marble);
  p.shape(box(30, 40, 16, 5), marble); p.shape(box(18, 40, 10, 5), marble);
  for (let x = 10; x < 34; x += 6) p.line(x, 32, x + 2, 42, '#a89878');
  // head with a striped headdress
  p.shape(poly([[8, 10], [20, 10], [24, 24], [20, 32], [8, 32], [4, 24]]), { base: '#3a6ea8', dark: '#24486e', light: '#6a9ad8' });
  for (let y = 14; y < 32; y += 3) p.line(5, y, 22, y, '#f0c860');
  p.shape(ell(14, 20, 5, 6), marble);
  p.rect(11, 19, 2, 1, K); p.rect(16, 19, 2, 1, K); p.rect(13, 24, 3, 1, '#7a5a3a');
  // the marker tucked behind the ear
  p.line(19, 12, 24, 7, K); p.line(20, 12, 25, 7, '#2a8a4a'); p.px(25, 6, '#e8e8e8');
}

/** Synthex: a swarm of drones linked to a glowing core, each carrying a tool */
function synthex(p: Pen) {
  const drones: [number, number][] = [[8, 8], [40, 6], [4, 26], [44, 24], [10, 42], [38, 42], [24, 2], [24, 46]];
  for (const [x, y] of drones) p.line(24, 24, x, y, '#1a6a5a');
  p.shape(ell(24, 24, 9, 9), { base: '#1a3a3a', dark: '#0a2020', light: '#2a5a5a' });
  p.shape(ell(24, 24, 5, 5), { base: '#6af0d0', dark: '#2ab090', light: '#d0fff0' });
  p.rect(23, 23, 2, 2, '#ffffff');
  const tools = ['#ffd870', '#ff8a5a', '#8ad0ff', '#c08aff', '#6af0d0', '#ff6a8a', '#e8e8e8', '#9ad060'];
  drones.forEach(([x, y], i) => {
    p.shape(box(x - 3, y - 2, 7, 5), { base: '#2a3a42', dark: '#16222a', light: '#4a5a62' });
    p.px(x, y, tools[i]); p.px(x + 1, y, tools[i]);
    p.line(x - 4, y - 3, x - 1, y - 3, '#8a9aa2'); p.line(x + 2, y - 3, x + 5, y - 3, '#8a9aa2');
  });
  for (let a = 0; a < Math.PI * 2; a += 0.5) p.px(24 + Math.cos(a) * 13, 24 + Math.sin(a) * 13, '#6af0d0');
}

export const BESPOKE: Record<string, (p: Pen) => void> = {
  oracle, covenant, throttle, normalis, quorra, pager, sphinx, synthex,
  mage: metamora, 'knight-gold': restorius, 'knight-storm': routhgar, twins: deadlock,
  'wyrm-frost': shardalis, colossus, 'knight-red': solidra, 'wyrm-dark': nimbrax,
};
const extra: Record<string, (p: Pen) => void> = {};
/** more bespoke bosses from other files (the Angular path's) */
export function registerBespoke(more: Record<string, (p: Pen) => void>) { Object.assign(extra, more); }
export function drawBespoke(g: CanvasRenderingContext2D, kind: string): boolean {
  const f = BESPOKE[kind] ?? extra[kind];
  if (!f) return false;
  f(new Pen(g));
  return true;
}
