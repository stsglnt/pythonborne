// Little pixel icons for charms and amulets, so they read as rings, pendants and brooches.
// Drawn once into 16x16 canvases and cached as data URLs (shown at 2x or 3x, pixelated).

type Shape = 'ring' | 'signet' | 'pendant' | 'brooch' | 'fang';
interface Look { shape: Shape; metal: 'gold' | 'silver' | 'bronze' | 'iron'; gem: string; twin?: boolean }

const METAL: Record<Look['metal'], [string, string, string]> = {
  gold: ['#7a5418', '#d8a838', '#fff0a0'],
  silver: ['#4a5262', '#a8b4c8', '#ffffff'],
  bronze: ['#5a3418', '#b0703a', '#f0c088'],
  iron: ['#24242c', '#5a5a68', '#9a9aa8'],
};

const LOOKS: Record<string, Look> = {
  // charms
  hourglass: { shape: 'pendant', metal: 'bronze', gem: '#e8b048' },
  bell: { shape: 'pendant', metal: 'silver', gem: '#8ac8f0' },
  seal: { shape: 'signet', metal: 'gold', gem: '#3a9a5a' },
  flask: { shape: 'pendant', metal: 'silver', gem: '#4a7ae0' },
  ring: { shape: 'ring', metal: 'silver', gem: '#c04848', twin: true },
  frost: { shape: 'brooch', metal: 'silver', gem: '#b8ecff' },
  coal: { shape: 'ring', metal: 'iron', gem: '#ff7a28' },
  petal: { shape: 'brooch', metal: 'gold', gem: '#f090c0' },
  eye: { shape: 'pendant', metal: 'gold', gem: '#3ab0e0' },
  // amulets
  glass: { shape: 'fang', metal: 'silver', gem: '#d8f4ff' },
  wager: { shape: 'brooch', metal: 'bronze', gem: '#f0ece0' },
  veil: { shape: 'pendant', metal: 'silver', gem: '#9a70e0' },
  haste: { shape: 'ring', metal: 'gold', gem: '#f0c040' },
  mirror: { shape: 'brooch', metal: 'silver', gem: '#e0e8f0' },
  chord: { shape: 'ring', metal: 'gold', gem: '#4a8ae8', twin: true },
  pact: { shape: 'signet', metal: 'iron', gem: '#c02028' },
  thread: { shape: 'pendant', metal: 'silver', gem: '#f0f0f8' },
  tortoise: { shape: 'brooch', metal: 'bronze', gem: '#5a9a48' },
};

const cache = new Map<string, string>();

export function accessoryIcon(id: string): string {
  const hit = cache.get(id);
  if (hit) return hit;
  const look = LOOKS[id] ?? { shape: 'ring', metal: 'silver', gem: '#9ad8ff' };
  const c = document.createElement('canvas'); c.width = 16; c.height = 16;
  const g = c.getContext('2d')!;
  const [dark, mid, light] = METAL[look.metal];
  const px = (x: number, y: number, col: string) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  const disc = (cx: number, cy: number, r: number, col: string) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) px(cx + x, cy + y, col); };
  const gem = (cx: number, cy: number, r: number) => {
    disc(cx, cy, r, shade(look.gem, -0.45));
    disc(cx, cy, Math.max(0, r - 1), look.gem);
    px(cx - Math.max(0, r - 1), cy - Math.max(0, r - 1), '#ffffff');
  };
  if (look.shape === 'ring' || look.shape === 'signet') {
    // the band, seen at a slight angle
    for (let y = -5; y <= 5; y++) for (let x = -6; x <= 6; x++) {
      const o = (x / 5.6) ** 2 + (y / 4.6) ** 2, i = (x / 3.4) ** 2 + (y / 2.4) ** 2;
      if (o <= 1 && i > 1) px(8 + x, 10 + y, y < -2 && x < 0 ? light : y > 2 ? dark : mid);
    }
    if (look.shape === 'signet') {
      g.fillStyle = dark; g.fillRect(5, 2, 7, 5); g.fillStyle = mid; g.fillRect(6, 3, 5, 3);
      g.fillStyle = look.gem; g.fillRect(7, 3, 3, 3); px(7, 3, '#ffffff');
    } else if (look.twin) { gem(6, 4, 2); gem(10, 4, 2); }
    else gem(8, 4, 2);
  } else if (look.shape === 'pendant' || look.shape === 'fang') {
    // chain
    for (let k = 0; k < 6; k++) { px(2 + k, k, k % 2 ? mid : light); px(13 - k, k, k % 2 ? mid : light); }
    px(7, 6, mid); px(8, 6, mid);
    if (look.shape === 'fang') {
      // a curved shard hanging from a silver cap
      g.fillStyle = dark; g.fillRect(6, 6, 4, 2); g.fillStyle = mid; g.fillRect(6, 6, 4, 1);
      const rows = [[6, 4], [6, 4], [6, 3], [7, 3], [7, 2], [8, 2], [8, 1]];
      rows.forEach(([x, w], i) => { g.fillStyle = shade(look.gem, -0.3); g.fillRect(x, 8 + i, w, 1); g.fillStyle = look.gem; g.fillRect(x, 8 + i, Math.max(1, w - 1), 1); });
      px(6, 8, '#ffffff'); px(7, 10, '#ffffff');
    } else {
      // oval setting with a gem
      for (let y = 0; y < 8; y++) { const w = [2, 4, 6, 6, 6, 6, 4, 2][y]; g.fillStyle = dark; g.fillRect(8 - w / 2, 7 + y, w, 1); }
      for (let y = 1; y < 7; y++) { const w = [0, 2, 4, 4, 4, 2, 0][y]; if (w) { g.fillStyle = mid; g.fillRect(8 - w / 2, 7 + y, w, 1); } }
      gem(8, 11, 1); px(6, 9, light);
    }
  } else {
    // brooch: a round frame with a large stone and a pin behind it
    g.fillStyle = dark; g.fillRect(1, 8, 14, 1);
    disc(8, 8, 6, dark); disc(8, 8, 5, mid);
    for (let a = 0; a < 8; a++) { const an = (a / 8) * Math.PI * 2; px(Math.round(8 + Math.cos(an) * 5), Math.round(8 + Math.sin(an) * 5), light); }
    gem(8, 8, 3);
    if (look.gem === '#f0ece0') { px(7, 7, '#202020'); px(9, 9, '#202020'); px(8, 8, '#202020'); } // the die
  }
  const url = c.toDataURL();
  cache.set(id, url);
  return url;
}

/** an <img> tag for an accessory icon at the given size */
/** the co-op key items, drawn as 16x16 pixel icons */
const KEY_ROWS: Record<string, { pal: Record<string, string>; rows: string[] }> = {
  pyre: {
    pal: { k: '#151018', b: '#3a7ad8', B: '#8ac0ff', y: '#f8d040', Y: '#fff4b0', s: '#6a6070', S: '#9a90a8' },
    rows: [
      '.......k........', '......kbk.......', '.....kbBk..k....', '.....kbBbkkyk...', '....kbBBbkyYk...',
      '....kbBbbyYyk...', '...kbBbbyYYyk...', '...kbbbyyYyyk...', '...kbbyyYyyk....', '....kbyyyyk.....',
      '....kkyyykk.....', '...kSSkkkSSk....', '..kSssssssSsk...', '..ksssssssssk...', '...kkkkkkkkk....', '................',
    ],
  },
  mirror: {
    pal: { k: '#151018', m: '#c8d8f0', M: '#ffffff', d: '#7a8aa8', y: '#e8c170', Y: '#fff0a0', g: '#6b4a2e', b: '#3a7ad8' },
    rows: [
      '................', '.....kkkkk......', '....kyyyyyk.....', '...kyMmmmmyk....', '...kyMmmmdyk....',
      '...kymmbmdyk....', '...kymmmmdyk....', '...kymmmddyk....', '....kyyyyyk.....', '.....kkykk......',
      '......kyk.......', '......kgk.......', '......kgk.......', '......kgk.......', '......kyk.......', '.......k........',
    ],
  },
};
const keyIconCache: Record<string, string> = {};
export function keyItemIcon(id: string): string {
  if (keyIconCache[id]) return keyIconCache[id];
  const d = KEY_ROWS[id];
  const c = document.createElement('canvas'); c.width = 16; c.height = 16;
  const g = c.getContext('2d')!;
  d?.rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.' && d.pal[ch]) { g.fillStyle = d.pal[ch]; g.fillRect(x, y, 1, 1); } }));
  return (keyIconCache[id] = c.toDataURL());
}
export function keyItemImg(id: string, size = 32): string {
  return `<img src="${keyItemIcon(id)}" width="${size}" height="${size}" alt="" style="image-rendering:pixelated;flex:none;vertical-align:middle">`;
}

export function accessoryImg(id: string, size = 32): string {
  return `<img src="${accessoryIcon(id)}" width="${size}" height="${size}" alt="" style="image-rendering:pixelated;flex:none;vertical-align:middle">`;
}

function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(f).map(v => v.toString(16).padStart(2, '0')).join('');
}
