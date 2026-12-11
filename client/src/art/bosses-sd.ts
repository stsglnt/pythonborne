// The Blueprint Path's bosses (48x48): figures of Ironvale, a brass-and-steam city. Drawn from scratch.
import { Pen, ell, box, or, poly, type Pal } from './bosses';

const P = (base: string, dark: string, light: string): Pal => ({ base, dark, light });
const BRASS = P('#c89a40', '#8a6420', '#f0d080');
const steam = (p: Pen, x: number, y: number) => { for (const [dx, dy] of [[0, 0], [2, -2], [-1, -4], [1, -6]]) p.px(x + dx, y + dy, 'rgba(230,236,244,.7)'); };

/** The Morning Crush: a crowd of grey clerks, all reaching for the same page */
function crush(p: Pen) {
  const coats = [P('#5a5e68', '#3a3e48', '#7a808a'), P('#4a4e58', '#2e323a', '#6a707a'), P('#6a6e78', '#4a4e58', '#8a909a')];
  const spots: [number, number, number][] = [[10, 30, 0], [38, 30, 1], [17, 26, 2], [31, 26, 0], [24, 22, 1], [6, 38, 2], [42, 38, 0], [24, 36, 2]];
  for (const [x, y, c] of spots) {
    p.shape(poly([[x - 4, y + 12], [x - 3, y], [x + 3, y], [x + 4, y + 12]]), coats[c]);
    p.shape(ell(x, y - 3, 3, 3), P('#c8bca8', '#9a8e7a', '#e8dcc8'));
    p.rect(x - 3, y - 6, 7, 2, '#2a2a30'); // bowler hats
    p.line(x + 2, y + 2, x + 6, y - 6, '#3a3e48'); // a reaching arm
  }
  // the one page they all want
  p.shape(box(20, 4, 9, 11), P('#f0e8d0', '#c8bea0', '#ffffff'));
  for (let y = 6; y < 14; y += 2) p.line(22, y, 27, y, '#8a8070');
}

/** The Hundred-Mawed Archivist: a tall cabinet of drawers, every drawer a mouth */
function archivist(p: Pen) {
  const wood = P('#6a4428', '#442a18', '#8a5c38');
  p.shape(box(10, 4, 28, 42), wood);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 2; c++) {
    const x = 12 + c * 13, y = 6 + r * 8;
    p.rect(x, y, 11, 6, '#2a1a10');
    p.rect(x + 1, y + 2, 9, 2, '#8a1a1a'); // a mouth
    for (let t = 0; t < 4; t++) { p.px(x + 2 + t * 2, y + 2, '#f0e8d0'); p.px(x + 3 + t * 2, y + 3, '#f0e8d0'); }
    p.px(x + 5, y + 1, BRASS.light); // a brass handle
  }
  // two lamp eyes on top
  p.shape(ell(18, 4, 3, 2.5), BRASS); p.shape(ell(30, 4, 3, 2.5), BRASS);
  p.px(18, 4, '#ff5030'); p.px(30, 4, '#ff5030');
  // papers spilling out
  for (const [x, y] of [[6, 30], [40, 24], [4, 42], [42, 40]] as [number, number][]) p.rect(x, y, 4, 3, '#e8e0c8');
}

/** The Write Flood: a wave of living ink that writes as it rolls */
function flood(p: Pen) {
  const ink = P('#1e2a5a', '#101838', '#3a5aa8');
  p.shape(or(poly([[2, 46], [6, 24], [14, 12], [26, 6], [38, 10], [44, 20], [40, 22], [34, 16], [30, 22], [36, 30], [46, 34], [46, 46]]), ell(26, 10, 8, 5)), ink);
  for (let x = 6; x < 44; x += 5) p.px(x, 40 - (x % 7), '#8ab0ff');
  // a glaring eye in the crest
  p.shape(ell(28, 12, 3, 2), P('#e8e8f0', '#a8a8c0', '#ffffff')); p.px(28, 12, '#c02020');
  // scribbled lines it leaves behind
  for (let y = 28; y < 46; y += 4) p.line(8, y, 22, y - 2, '#6a8ae0');
  // a drowned quill
  p.line(38, 26, 44, 18, '#e8e0c8'); p.line(39, 26, 45, 18, '#c8bea0');
  steam(p, 12, 10);
}

/** The Link Reaper: a tall figure in a brass-buttoned coat, folding long roads into tiny tokens */
function reaper(p: Pen) {
  const coat = P('#2a2a36', '#16161e', '#44445a');
  p.shape(poly([[12, 47], [15, 16], [33, 16], [36, 47], [26, 43], [22, 43]]), coat);
  for (let y = 20; y < 42; y += 5) { p.px(22, y, BRASS.light); p.px(26, y, BRASS.light); }
  // a top hat and a pale mask
  p.shape(box(17, 0, 14, 7), P('#1a1a22', '#0e0e14', '#34344a')); p.rect(15, 6, 18, 2, '#0e0e14');
  p.shape(ell(24, 12, 6, 5.5), P('#d8d0c0', '#a89e8a', '#f4ece0'));
  p.rect(20, 11, 3, 1, '#101018'); p.rect(25, 11, 3, 1, '#101018');
  p.line(21, 15, 27, 15, '#6a2020');
  // a long road in one hand, folded into a tiny token in the other
  p.line(14, 22, 2, 34, '#8a7a5a'); p.line(14, 23, 3, 35, '#5a4e3a');
  for (let i = 0; i < 4; i++) p.px(4 + i * 3, 33 - i * 3, '#f0e080');
  p.shape(ell(42, 30, 3, 3), BRASS); p.px(42, 30, '#ffffff');
  p.line(34, 22, 40, 28, '#44445a');
  // a scythe made of a chain of links
  for (let i = 0; i < 8; i++) p.shape(ell(38 + i, 4 + i * 2, 1.6, 1.2), P('#a8b0c0', '#6a7080', '#e8f0ff'));
  p.line(36, 2, 46, 0, '#c8d0e0'); p.line(36, 3, 46, 1, '#8a90a0');
}

export const BESPOKE_SD: Record<string, (p: Pen) => void> = { 'sd-crush': crush, 'sd-archivist': archivist, 'sd-flood': flood, 'sd-reaper': reaper };
