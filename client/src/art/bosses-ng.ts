// The Angular path's great enemies (48x48): gothic horrors of a lamplit city, each with its own
// silhouette. Inspired by the mood of old gothic hunts, drawn from scratch.
import { Pen, ell, box, or, poly, K, type Pal } from './bosses';

const P = (base: string, dark: string, light: string): Pal => ({ base, dark, light });
const glow = (p: Pen, cx: number, cy: number, r: number, c: string) => { for (let a = 0; a < Math.PI * 2; a += 0.12) p.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r, c); };

/** The Coercer: a hag with two heads on one hunched body, a lantern in one hand and a candle in the other */
function coercer(p: Pen) {
  const rag = P('#4a3a40', '#2a2026', '#6a5660');
  p.shape(poly([[12, 46], [14, 26], [20, 18], [30, 18], [36, 26], [38, 46]]), rag);
  for (let x = 13; x < 38; x += 3) p.px(x, 45 - (x % 2), K);
  // two heads, leaning apart, hooded
  p.shape(poly([[13, 20], [15, 8], [22, 6], [24, 18]]), P('#3a2e34', '#221a1e', '#5a4a52'));
  p.shape(poly([[26, 18], [28, 6], [35, 8], [37, 20]]), P('#3a2e34', '#221a1e', '#5a4a52'));
  p.shape(ell(19, 14, 3, 3.5), P('#c8b8a8', '#9a8a7a', '#e8dcd0'));
  p.shape(ell(31, 14, 3, 3.5), P('#c8b8a8', '#9a8a7a', '#e8dcd0'));
  p.px(18, 13, '#ff6a30'); p.px(20, 14, '#ff6a30'); p.px(30, 14, '#6ab0ff'); p.px(32, 13, '#6ab0ff');
  p.line(18, 17, 20, 16, K); p.line(30, 16, 32, 17, K);
  // arms: lantern (left) and candle (right)
  p.shape(poly([[14, 26], [6, 30], [7, 33], [15, 30]]), rag);
  p.shape(box(3, 33, 6, 7), P('#3a3a3a', '#1a1a1a', '#6a6a6a')); p.rect(4, 34, 4, 5, '#ffb040'); glow(p, 6, 36, 6, 'rgba(255,176,64,.5)');
  p.shape(poly([[36, 26], [43, 30], [42, 33], [35, 30]]), rag);
  p.rect(41, 26, 3, 7, '#e8e0d0'); p.px(42, 24, '#ffe060'); p.px(42, 25, '#ff8a30'); glow(p, 42, 25, 4, 'rgba(255,224,96,.5)');
  // "==" stitched on the chest, an equals sign that never agrees
  p.rect(21, 30, 8, 1, '#e8c170'); p.rect(21, 33, 8, 1, '#e8c170'); p.line(26, 28, 24, 36, '#c0392b');
}

/** Vicar Hoistwell: a pale beast grown out of a vicar's robes, bone antlers, a lamp lit before it arrived */
function vicar(p: Pen) {
  const robe = P('#e8e0d0', '#a8a090', '#ffffff');
  const fur = P('#7a6e64', '#4a4038', '#a89a8c');
  // hunched beast body under a torn vicar's mantle
  p.shape(poly([[8, 46], [10, 28], [18, 18], [32, 18], [40, 28], [42, 46]]), fur);
  p.shape(poly([[12, 30], [24, 22], [36, 30], [34, 44], [24, 40], [14, 44]]), robe);
  p.line(24, 24, 24, 40, '#b08a30'); p.line(20, 30, 28, 30, '#b08a30');
  // long skull-head with bone antlers
  p.shape(poly([[19, 20], [24, 6], [29, 20], [24, 24]]), fur);
  p.px(22, 14, '#ff5040'); p.px(26, 14, '#ff5040');
  for (const [x0, y0, x1, y1] of [[22, 8, 14, 1], [18, 5, 15, 7], [26, 8, 34, 1], [30, 5, 33, 7]]) { p.line(x0, y0, x1, y1, '#f0ecd8'); p.line(x0 + 1, y0, x1 + 1, y1, '#a8a090'); }
  // claws: one reaching, one holding the lamp
  p.shape(poly([[10, 28], [3, 36], [5, 40], [12, 33]]), fur);
  for (let i = 0; i < 3; i++) p.line(3 + i * 2, 40, 2 + i * 2, 44, '#f0ecd8');
  p.shape(poly([[40, 28], [45, 22], [47, 24], [42, 31]]), fur);
  p.line(45, 22, 45, 15, '#3a3a3a');
  p.shape(box(42, 9, 6, 6), P('#5a4a2a', '#3a2a1a', '#8a6a3a')); p.rect(43, 10, 4, 4, '#ffd060');
  glow(p, 45, 12, 6, 'rgba(255,208,96,.45)');
}

/** Bishop Narrowmere: a towering, faceless bishop; a mitre like a closed generic, a censer of strict smoke */
function bishop(p: Pen) {
  const robe = P('#2a2a3a', '#16161e', '#44445a');
  p.shape(poly([[14, 46], [17, 20], [31, 20], [34, 46]]), robe);
  p.shape(poly([[20, 22], [28, 22], [27, 46], [21, 46]]), P('#9a2030', '#6a1420', '#c84050'));
  for (let y = 25; y < 45; y += 4) { p.px(23, y, '#e8c170'); p.px(25, y, '#e8c170'); p.px(24, y + 1, '#e8c170'); }
  // tall mitre with <T>
  p.shape(poly([[18, 18], [24, 0], [30, 18]]), P('#e8e0d0', '#a8a090', '#ffffff'));
  p.line(24, 2, 24, 18, '#b08a30');
  p.px(21, 10, '#9a2030'); p.px(20, 11, '#9a2030'); p.px(21, 12, '#9a2030'); p.px(27, 10, '#9a2030'); p.px(28, 11, '#9a2030'); p.px(27, 12, '#9a2030');
  // a void where the face should be
  p.shape(ell(24, 20, 4, 3), P('#0a0a10', '#000000', '#1a1a24')); p.px(23, 20, '#9ab8ff'); p.px(25, 20, '#9ab8ff');
  // arms: crozier and swinging censer
  p.shape(poly([[17, 22], [9, 30], [11, 32], [18, 26]]), robe);
  p.line(9, 6, 9, 46, '#b08a30'); p.line(10, 6, 10, 46, '#7a5e1a');
  for (let a = -Math.PI; a < 0.4; a += 0.2) p.px(12 + Math.cos(a) * 3, 6 + Math.sin(a) * 3, '#f0d070');
  p.shape(poly([[31, 22], [38, 28], [36, 30], [30, 26]]), robe);
  p.line(37, 29, 41, 37, '#8a8a9a');
  p.shape(ell(41, 39, 3, 3), P('#b08a30', '#7a5e1a', '#f0d070'));
  for (let i = 0; i < 6; i++) p.px(41 + Math.sin(i) * 2, 34 - i * 2, 'rgba(220,220,240,.6)');
}

/** The Painter of Reflows: a gaunt figure whose fingers are brushes, an empty frame floating behind */
function painter(p: Pen) {
  // the frame
  p.shape(or(box(6, 2, 36, 3), box(6, 26, 36, 3), box(6, 2, 3, 27), box(39, 2, 3, 27)), P('#b08a30', '#7a5e1a', '#f0d070'));
  // smock and thin body
  p.shape(poly([[16, 46], [18, 22], [30, 22], [32, 46]]), P('#d8d0c8', '#a09890', '#f0ece8'));
  for (const [x, y, c] of [[20, 30, '#e05a7a'], [27, 34, '#5a9ae0'], [22, 40, '#f0c040'], [28, 27, '#5ad09a']] as [number, number, string][]) p.rect(x, y, 2, 2, c);
  // porcelain mask with a painted smile and a beret
  p.shape(ell(24, 15, 5, 6), P('#f0ece8', '#c0b8b0', '#ffffff'));
  p.px(22, 14, K); p.px(26, 14, K); p.line(21, 18, 27, 18, '#c0392b'); p.px(20, 17, '#c0392b'); p.px(28, 17, '#c0392b');
  p.shape(ell(24, 9, 7, 3), P('#3a2a4a', '#221830', '#5a4a6a')); p.px(24, 5, '#3a2a4a');
  // arms, fingers of brushes dripping colour
  p.shape(poly([[18, 24], [8, 32], [10, 34], [19, 28]]), P('#d8d0c8', '#a09890', '#f0ece8'));
  p.shape(poly([[30, 24], [40, 32], [38, 34], [29, 28]]), P('#d8d0c8', '#a09890', '#f0ece8'));
  ['#e05a7a', '#5a9ae0', '#f0c040'].forEach((c, i) => { p.line(9, 33, 3 + i * 2, 40, '#8a6a3a'); p.rect(2 + i * 2, 40, 2, 2, c); p.px(3 + i * 2, 43 + i, c); });
  ['#5ad09a', '#c890ff', '#ff8a40'].forEach((c, i) => { p.line(39, 33, 41 + i * 2, 40, '#8a6a3a'); p.rect(41 + i * 2, 40, 2, 2, c); p.px(42 + i * 2, 43 + (2 - i), c); });
  // the reflow: smeared copies of the figure's edge
  for (let y = 22; y < 46; y += 2) { p.px(14, y, 'rgba(232,193,112,.5)'); p.px(34, y + 1, 'rgba(232,193,112,.5)'); }
}

/** Saint Zoneward: a radiant knight-saint with a halo and a greatsword of pale moonlight */
function saint(p: Pen) {
  glow(p, 24, 9, 9, '#f0e6b0'); glow(p, 24, 9, 10, 'rgba(240,230,176,.5)');
  const steel = P('#b8c0d0', '#7a8298', '#e8eef8');
  p.shape(or(box(17, 34, 5, 12), box(26, 34, 5, 12)), steel);
  p.shape(poly([[14, 18], [34, 18], [32, 36], [16, 36]]), steel);
  p.shape(poly([[18, 20], [30, 20], [29, 44], [19, 44]]), P('#e8e4f0', '#a8a4b8', '#ffffff'));
  p.line(24, 22, 24, 42, '#9ab8ff'); p.line(21, 27, 27, 27, '#9ab8ff');
  // tattered wings
  p.shape(poly([[14, 20], [2, 8], [4, 20], [1, 28], [8, 26], [12, 32]]), P('#d8d8e8', '#9a9ab0', '#ffffff'));
  p.shape(poly([[34, 20], [46, 8], [44, 20], [47, 28], [40, 26], [36, 32]]), P('#d8d8e8', '#9a9ab0', '#ffffff'));
  // helm with a slit of light
  p.shape(box(19, 7, 10, 11), steel); p.rect(20, 11, 8, 1, '#c8e0ff');
  // the moonlight greatsword held point-down
  p.shape(poly([[36, 10], [40, 10], [40, 40], [38, 44], [36, 40]]), P('#9ad0ff', '#4a8ad0', '#e0f4ff'));
  p.rect(33, 8, 10, 2, '#b08a30'); p.rect(37, 4, 2, 4, '#7a5e1a');
  for (let y = 12; y < 40; y += 5) p.px(38, y, '#ffffff');
}

/** The Tide That Never Completes: a pale, drowned giant of the shore, a cord trailing from its back */
function tide(p: Pen) {
  const flesh = P('#b8c8c8', '#7a8e8e', '#e0ecec');
  for (let x = 0; x < 48; x += 2) p.px(x, 44 + Math.round(Math.sin(x / 3)), '#3a7a8a');
  // long thin body crouched in the surf
  p.shape(poly([[14, 44], [16, 24], [22, 14], [28, 14], [34, 24], [36, 44]]), flesh);
  for (let y = 20; y < 40; y += 3) p.line(18, y, 30, y + 1, '#9aaeae');
  // eyeless head, mouth open in a scream
  p.shape(ell(25, 10, 6, 7), flesh);
  p.shape(ell(25, 12, 2, 3), P('#1a1018', '#0a0408', '#3a2030'));
  // too-long arms, one dragging a cord (an observable that never completes)
  p.shape(poly([[16, 24], [5, 34], [4, 44], [8, 44], [9, 36], [18, 30]]), flesh);
  p.shape(poly([[34, 24], [42, 30], [44, 42], [40, 42], [39, 33], [32, 30]]), flesh);
  for (let i = 0; i < 20; i++) p.px(30 + i, 20 - Math.round(Math.sin(i / 2) * 3) - i * 0.4, i % 2 ? '#9a3a4a' : '#c05a6a');
  // drops of seawater
  for (const [x, y] of [[10, 18], [38, 14], [6, 26], [43, 22]]) p.px(x, y, '#9ae0f0');
}

/** The Harbormaster of the Preflight: a fish-headed captain in oilskins, hook for a hand, lantern raised */
function harbor(p: Pen) {
  const oil = P('#a8842a', '#6a5218', '#d8b050');
  p.shape(or(box(16, 36, 6, 10), box(26, 36, 6, 10)), P('#3a2e22', '#221a12', '#5a4a3a'));
  p.shape(poly([[13, 38], [15, 20], [33, 20], [35, 38]]), oil);
  p.line(24, 21, 24, 38, '#4a3a1a'); for (let y = 24; y < 38; y += 4) p.px(25, y, '#f0d070');
  // fish head under a sou'wester
  p.shape(poly([[17, 20], [18, 10], [30, 8], [33, 14], [30, 20]]), P('#6a8a8a', '#3a5a5a', '#9ab8b8'));
  p.px(29, 12, '#f0e040'); p.px(30, 12, K); p.line(31, 16, 33, 17, K);
  for (let i = 0; i < 3; i++) p.line(20 + i * 2, 16, 20 + i * 2, 18, '#3a5a5a');
  p.shape(poly([[14, 10], [24, 3], [34, 8], [34, 11], [14, 12]]), oil);
  // hook hand and a lantern on a pole
  p.shape(poly([[14, 22], [6, 30], [8, 32], [15, 27]]), oil);
  for (let a = 0; a < Math.PI * 1.3; a += 0.25) p.px(5 + Math.cos(a) * 3, 35 + Math.sin(a) * 3, '#c8d0d8');
  p.line(6, 31, 6, 33, '#c8d0d8');
  p.shape(poly([[33, 22], [39, 16], [41, 18], [35, 26]]), oil);
  p.line(40, 17, 44, 2, '#5a4a3a');
  p.shape(box(42, 2, 5, 6), P('#3a3a3a', '#1a1a1a', '#6a6a6a')); p.rect(43, 3, 3, 4, '#ffcf60');
  glow(p, 44, 5, 5, 'rgba(255,207,96,.5)');
  // an OPTIONS stamp on the coat
  p.rect(17, 28, 6, 4, '#c0392b'); p.rect(18, 29, 4, 2, '#e8e0d0');
}

/** The Flaky One: a patient in a clinic gown with a swollen, bandaged head, half of it never quite there */
function flaky(p: Pen) {
  const gown = P('#c8d0c8', '#8a948a', '#e8f0e8');
  p.shape(poly([[16, 46], [18, 24], [30, 24], [32, 46]]), gown);
  p.line(24, 26, 24, 46, '#8a948a');
  // swollen bandaged head
  p.shape(ell(24, 14, 11, 11), P('#e8e0d0', '#b0a898', '#ffffff'));
  for (let y = 6; y < 24; y += 3) p.line(14, y, 34, y + 2, '#b0a898');
  p.shape(ell(20, 15, 2, 2), P('#1a1018', '#000000', '#3a2030')); p.px(20, 15, '#f04a4a');
  // the flicker: whole columns missing or doubled
  for (let x = 26; x < 36; x += 2) for (let y = 4; y < 46; y++) if ((x * 7 + y) % 5 < 2) p.px(x, y, 'rgba(21,16,24,.9)');
  for (let y = 26; y < 46; y += 2) p.px(36 + (y % 4), y, 'rgba(200,208,200,.5)');
  // thin arms, an IV stand
  p.shape(poly([[18, 26], [10, 36], [12, 38], [19, 30]]), gown);
  p.line(8, 6, 8, 46, '#8a8a9a'); p.rect(5, 46, 7, 1, '#8a8a9a');
  p.shape(box(5, 6, 6, 8), P('#9ae0a0', '#5aa060', '#d0ffd0')); p.line(8, 14, 11, 37, '#9ae0a0');
  p.shape(poly([[30, 26], [38, 34], [36, 36], [29, 30]]), gown);
  // a red X and a green check that keep swapping
  p.line(40, 8, 44, 12, '#e04a4a'); p.line(44, 8, 40, 12, '#e04a4a');
  p.line(40, 18, 41, 20, '#5ad06a'); p.line(41, 20, 45, 15, '#5ad06a');
}

/** The Astral Architect: a gaunt messenger from the stars, a head like an unfolding plan, compass rings */
function astral(p: Pen) {
  for (const [x, y] of [[3, 4], [9, 40], [44, 6], [40, 44], [2, 26], [46, 30], [14, 2]]) p.px(x, y, '#ffffff');
  glow(p, 24, 24, 21, 'rgba(154,184,255,.6)'); glow(p, 24, 24, 17, 'rgba(232,193,112,.5)');
  const skin = P('#5a6a9a', '#34406a', '#8a9ad0');
  p.shape(poly([[18, 46], [20, 24], [28, 24], [30, 46]]), skin);
  for (const [x, y] of [[22, 30], [26, 34], [23, 40], [25, 27]]) p.px(x, y, '#e8f0ff');
  // elongated head splitting into tendrils like a plan unfolding
  p.shape(poly([[20, 24], [19, 12], [24, 3], [29, 12], [28, 24]]), skin);
  for (let i = 0; i < 5; i++) p.line(20 + i * 2, 4 - (i % 2), 14 + i * 5, -2, '#8a9ad0');
  p.px(22, 14, '#f0e080'); p.px(26, 14, '#f0e080');
  // four thin arms holding instruments
  const arm = (x0: number, y0: number, x1: number, y1: number) => { p.line(x0, y0, x1, y1, '#34406a'); p.line(x0 + 1, y0, x1 + 1, y1, '#8a9ad0'); };
  arm(20, 26, 8, 18); arm(28, 26, 40, 18); arm(20, 32, 6, 38); arm(28, 32, 42, 38);
  glow(p, 7, 16, 3, '#e8c170'); p.line(4, 16, 10, 16, '#e8c170');
  p.line(38, 14, 42, 22, '#c8d0e0'); p.line(42, 14, 38, 22, '#c8d0e0');
  p.shape(box(3, 37, 6, 5), P('#d8d0b8', '#a09880', '#f0ece0')); p.line(4, 39, 8, 39, '#3a6ea8');
  glow(p, 43, 39, 3, '#9ae0ff');
}

/** The Main-Thread Leech: a bloated leech coiled round a gas main, gorged and glistening */
function leech(p: Pen) {
  p.shape(box(0, 32, 48, 7), P('#5a5a62', '#34343a', '#8a8a92'));
  for (let x = 4; x < 48; x += 10) p.shape(box(x, 30, 4, 11), P('#6a6a72', '#3a3a42', '#9a9aa2'));
  const body = P('#6a2a3a', '#3a1420', '#a04a5a');
  p.shape(or(ell(24, 22, 15, 12), ell(13, 36, 8, 6), ell(36, 38, 9, 6)), body);
  for (let i = 0; i < 6; i++) p.line(12 + i * 4, 12, 10 + i * 5, 32, '#4a1a28');
  // round sucker mouth full of teeth biting the pipe
  p.shape(ell(38, 16, 6, 6), P('#8a3a4a', '#5a1a28', '#c06a7a'));
  p.shape(ell(38, 16, 3, 3), P('#1a0810', '#000000', '#3a1420'));
  for (let a = 0; a < Math.PI * 2; a += 0.6) p.px(38 + Math.cos(a) * 3, 16 + Math.sin(a) * 3, '#f0ecd8');
  // gleam and dripping gaslight it has drunk
  for (const [x, y] of [[16, 14], [18, 13], [26, 12]]) p.px(x, y, '#f0b0c0');
  for (const [x, y] of [[30, 30], [20, 34], [28, 42]]) { p.px(x, y, '#ffb040'); p.px(x, y + 1, '#ff8030'); }
}

/** The Gallery Ghost: a veiled lady stepping out of a gilt frame */
function ghostLady(p: Pen) {
  p.shape(or(box(8, 2, 32, 3), box(8, 40, 32, 3), box(8, 2, 3, 41), box(37, 2, 3, 41)), P('#b08a30', '#7a5e1a', '#f0d070'));
  p.rect(11, 5, 26, 35, '#1a1626');
  const dress = P('#c8d0f0', '#8a94c0', '#eef2ff');
  p.shape(poly([[18, 16], [30, 16], [38, 46], [24, 42], [10, 46]]), dress);
  p.shape(ell(24, 11, 4, 5), P('#e0e4f8', '#a8b0d8', '#ffffff'));
  p.shape(poly([[18, 8], [24, 4], [30, 8], [32, 22], [16, 22]]), P('#9aa4d0', '#6a74a8', '#c8d0f0'));
  p.px(22, 11, '#3a3a6a'); p.px(26, 11, '#3a3a6a');
  p.shape(poly([[30, 18], [42, 24], [41, 26], [29, 22]]), dress);
  for (let i = 0; i < 6; i++) p.px(43 + (i % 2), 22 + i * 2, 'rgba(200,210,255,.6)');
}

/** The Inquisitor of Contracts: a hooded executioner with a chained ledger and a heavy axe */
function inquisitor(p: Pen) {
  const robe = P('#3a1a1e', '#220c10', '#5a2a30');
  p.shape(poly([[13, 46], [16, 20], [32, 20], [35, 46]]), robe);
  p.shape(poly([[15, 22], [24, 2], [33, 22], [24, 26]]), robe);
  p.shape(ell(24, 17, 3, 3), P('#0a0408', '#000000', '#1a0c10')); p.px(23, 17, '#ffd060'); p.px(25, 17, '#ffd060');
  p.rect(16, 30, 16, 2, '#6a6a72');
  p.shape(box(8, 28, 10, 12), P('#d8c8a0', '#a09070', '#f0e8d0')); p.line(13, 28, 13, 40, '#8a6a3a');
  for (let y = 30; y < 39; y += 2) { p.line(9, y, 12, y, '#5a4a3a'); p.line(14, y, 17, y, '#5a4a3a'); }
  p.line(13, 28, 18, 24, '#8a8a92');
  p.line(38, 4, 38, 46, '#5a3a22'); p.line(39, 4, 39, 46, '#3a2412');
  p.shape(poly([[39, 6], [47, 2], [47, 18], [39, 14]]), P('#a8b0c0', '#6a7288', '#e0e8f8'));
  p.shape(poly([[32, 22], [38, 26], [37, 28], [31, 25]]), robe);
}

/** The Old Choirmaster: an ancient, blindfolded conductor in a towering collar, candles floating */
function choirmaster(p: Pen) {
  const robe = P('#1e2440', '#10142a', '#343c64');
  p.shape(poly([[14, 46], [17, 22], [31, 22], [34, 46]]), robe);
  p.shape(poly([[14, 24], [9, 14], [19, 19], [29, 19], [39, 14], [34, 24]]), P('#e8e4d8', '#a8a498', '#ffffff'));
  p.shape(ell(24, 12, 4, 6), P('#c8b49a', '#94806a', '#e8d8c0'));
  p.rect(20, 10, 9, 2, '#f0ece0');
  p.line(22, 15, 26, 15, '#6a5a4a'); for (let y = 16; y < 21; y++) p.px(24 + (y % 2), y, '#f0ece0');
  p.shape(ell(24, 5, 4, 2), P('#f0ece0', '#c0bcb0', '#ffffff'));
  p.shape(poly([[31, 24], [39, 18], [41, 20], [33, 28]]), robe); p.line(41, 19, 46, 12, '#f0ecd8');
  p.shape(poly([[17, 24], [10, 30], [12, 32], [18, 28]]), robe);
  for (const [x, y] of [[6, 8], [42, 30], [5, 38], [40, 4]]) { p.rect(x, y, 2, 4, '#e8e0d0'); p.px(x, y - 1, '#ffd060'); glow(p, x + 1, y - 1, 3, 'rgba(255,208,96,.4)'); }
}

/** The Drowned Cantor: a singer with kelp for hair, mouth open, notes drifting off as bubbles */
function cantor(p: Pen) {
  const skin = P('#7aa0a0', '#4a7070', '#a8d0d0');
  p.shape(poly([[16, 46], [18, 24], [30, 24], [32, 46]]), P('#2a4a50', '#162c30', '#3e6a70'));
  p.shape(ell(24, 15, 6, 8), skin);
  for (let i = 0; i < 7; i++) p.line(18 + i * 2, 9, 14 + i * 3, 30 + (i % 3) * 3, i % 2 ? '#2a6a3a' : '#3a8a4a');
  p.px(21, 14, '#e0f8ff'); p.px(27, 14, '#e0f8ff');
  p.shape(ell(24, 19, 2, 2.5), P('#1a1018', '#000000', '#3a2030'));
  p.shape(poly([[18, 26], [8, 22], [7, 24], [17, 30]]), skin);
  p.shape(poly([[30, 26], [40, 22], [41, 24], [31, 30]]), skin);
  for (const [x, y, r] of [[34, 10, 2], [39, 6, 1.5], [36, 2, 1], [12, 8, 1.5]] as [number, number, number][]) glow(p, x, y, r, '#c8f0ff');
  for (let x = 0; x < 48; x += 3) p.px(x, 46, '#3a7a8a');
}

/** The Wrecker: hunched in oilskin on the rocks, swinging a false beacon on a pole */
function wrecker(p: Pen) {
  p.shape(poly([[0, 46], [6, 38], [16, 40], [26, 36], [40, 40], [48, 36], [48, 48], [0, 48]]), P('#3a3a44', '#22222a', '#5a5a66'));
  const oil = P('#4a3a1a', '#2a200c', '#6a5a2a');
  p.shape(poly([[14, 40], [16, 22], [26, 16], [34, 22], [34, 40]]), oil);
  p.shape(poly([[20, 20], [26, 10], [34, 16], [30, 24]]), oil);
  p.px(28, 17, '#ff3a2a'); p.px(31, 18, '#ff3a2a');
  p.shape(poly([[16, 26], [8, 22], [7, 24], [15, 30]]), oil);
  p.line(8, 22, 4, 4, '#6a5a4a');
  p.line(4, 4, 10, 4, '#6a5a4a');
  p.shape(box(8, 4, 6, 7), P('#3a3a3a', '#1a1a1a', '#6a6a6a')); p.rect(9, 5, 4, 5, '#ff7040');
  glow(p, 11, 7, 6, 'rgba(255,112,64,.6)'); glow(p, 11, 7, 8, 'rgba(255,112,64,.3)');
  for (let i = 0; i < 4; i++) p.px(36 + i * 3, 30 - i, '#e8e0d0');
}

/** The Head Physician: a tall surgeon in a stained coat, beaked mask, a bone saw and a ledger of releases */
function physician(p: Pen) {
  const coat = P('#d8d8d0', '#9a9a90', '#f0f0e8');
  p.shape(or(box(17, 38, 5, 8), box(26, 38, 5, 8)), P('#2a2a30', '#16161a', '#44444c'));
  p.shape(poly([[14, 40], [16, 18], [32, 18], [34, 40]]), coat);
  for (const [x, y] of [[20, 26], [27, 32], [22, 36]]) p.rect(x, y, 2, 1, '#8a2a2a');
  p.shape(ell(24, 12, 5, 6), P('#c8b8a0', '#9a8a70', '#e8dcc8'));
  p.shape(poly([[26, 12], [36, 16], [26, 17]]), P('#a89878', '#7a6a50', '#c8b898'));
  p.px(23, 11, '#7ad0a0'); p.px(26, 11, '#7ad0a0');
  p.shape(ell(24, 6, 8, 2), P('#2a2430', '#16121a', '#443c4c')); p.shape(box(19, 1, 10, 5), P('#2a2430', '#16121a', '#443c4c'));
  p.shape(poly([[32, 20], [40, 26], [38, 28], [31, 24]]), coat);
  p.shape(poly([[38, 22], [46, 18], [47, 22], [40, 28]]), P('#c8c0b0', '#8a8270', '#f0e8d8'));
  for (let x = 40; x < 47; x += 2) p.px(x, 21 - (x - 40) / 2.5, '#5a5040');
  p.shape(poly([[16, 20], [8, 28], [10, 30], [17, 25]]), coat);
  p.shape(box(3, 28, 9, 11), P('#5a2a1a', '#3a160c', '#7a4a2a')); p.rect(5, 30, 5, 1, '#e8c170'); p.rect(5, 33, 5, 1, '#e8c170');
}

/** The Moon Presence of Systems: a red moon with one vast eye and tendrils hanging down */
function moon(p: Pen) {
  p.shape(ell(24, 18, 16, 16), P('#a02a2a', '#601414', '#e05a4a'));
  for (const [x, y, r] of [[14, 12, 2], [30, 26, 3], [32, 10, 1.5]] as [number, number, number][]) p.shape(ell(x, y, r, r), P('#801e1e', '#4a0e0e', '#a83030'));
  p.shape(ell(24, 18, 7, 4), P('#f0e8d0', '#c0b8a0', '#ffffff'));
  p.shape(ell(24, 18, 2.5, 3.5), P('#1a0808', '#000000', '#3a1010'));
  p.px(23, 17, '#ffffff');
  for (let i = 0; i < 7; i++) {
    const x0 = 13 + i * 3.6;
    for (let y = 30; y < 47; y++) p.px(x0 + Math.sin(y / 3 + i) * 2, y, i % 2 ? '#6a1a2a' : '#8a2a3a');
  }
  glow(p, 24, 18, 18, 'rgba(255,90,74,.35)');
}

/** The beast beneath the Ward: an emaciated, burning hound-beast of old legacy code */
function ashbeast(p: Pen) {
  const hide = P('#3a2a26', '#1e1412', '#5a443e');
  p.shape(or(box(10, 34, 4, 12), box(16, 36, 4, 10), box(30, 36, 4, 10), box(36, 34, 4, 12)), hide);
  p.shape(poly([[8, 36], [12, 22], [24, 18], [38, 22], [42, 36], [30, 34], [18, 34]]), hide);
  for (let x = 14; x < 38; x += 3) p.line(x, 24, x + 1, 32, '#1e1412');
  p.shape(poly([[34, 22], [44, 12], [47, 18], [42, 26]]), hide);
  p.shape(poly([[42, 18], [47, 20], [44, 24]]), P('#2a1a18', '#120808', '#4a3430'));
  p.px(43, 15, '#ff9030'); p.px(44, 15, '#ffe060');
  for (let x = 43; x < 47; x++) p.px(x, 21, '#f0ecd8');
  for (let i = 0; i < 9; i++) {
    const x = 12 + i * 3.5, h = 6 + ((i * 5) % 7);
    for (let k = 0; k < h; k++) p.px(x + Math.sin(k + i) * 1.2, 21 - k, k < 2 ? '#ffe060' : k < h / 2 ? '#ff8a30' : '#c0392b');
  }
  p.line(8, 36, 2, 30, '#5a443e'); p.line(2, 30, 1, 24, '#ff8a30');
  p.rect(20, 28, 7, 1, '#ffb040'); p.px(19, 27, '#ffb040'); p.px(27, 27, '#ffb040');
}

export const BESPOKE_NG: Record<string, (p: Pen) => void> = {
  'ng-coercer': coercer, 'ng-vicar': vicar, 'ng-bishop': bishop, 'ng-painter': painter, 'ng-saint': saint,
  'ng-tide': tide, 'ng-harbor': harbor, 'ng-flaky': flaky, 'ng-astral': astral, 'ng-leech': leech,
  'ng-ghost': ghostLady, 'ng-inquisitor': inquisitor, 'ng-choirmaster': choirmaster, 'ng-cantor': cantor,
  'ng-wrecker': wrecker, 'ng-physician': physician, 'ng-moon': moon, 'ng-ashbeast': ashbeast,
};
