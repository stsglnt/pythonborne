// Draws the app icons (a sword planted in a bonfire, like the boot screen) as pixel art
// and writes them to public/icons/. Run once after changing the art: `npx tsx scripts/make-icons.ts`.
// No image libraries: a tiny PNG encoder on top of node's zlib.
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

const ART = 32; // the drawing is 32x32 "game pixels"

/** The 32x32 drawing, without background (null = transparent). */
function drawArt(): (RGB | null)[][] {
  const g: (RGB | null)[][] = Array.from({ length: ART }, () => Array(ART).fill(null));
  const put = (x: number, y: number, c: string) => { if (x >= 0 && y >= 0 && x < ART && y < ART) g[y][x] = hex(c); };
  const oy = 2; // shift the whole picture down a little so it sits in the middle
  // sword: pommel, grip, crossguard, blade
  put(15, 3 + oy, '#7a5530'); put(16, 3 + oy, '#5a3d22');
  for (let y = 4; y <= 6; y++) { put(15, y + oy, '#5a3d22'); put(16, y + oy, '#3f2a17'); }
  for (let x = 11; x <= 20; x++) put(x, 7 + oy, x < 16 ? '#a8834a' : '#8a6a3a');
  for (let y = 8; y <= 22; y++) { put(15, y + oy, '#e2e5ec'); put(16, y + oy, '#8d92a0'); }
  // flames: three tongues, outer orange, middle gold, white-hot core
  const tongue = (cx: number, top: number, maxw: number) => {
    const bottom = 22;
    for (let y = top; y <= bottom; y++) {
      const t = (y - top) / (bottom - top);
      const w = Math.round(maxw * Math.sin(Math.min(1, t * 1.25) * Math.PI / 2));
      for (let x = cx - w; x <= cx + w; x++) {
        const edge = Math.abs(x - cx) / Math.max(1, w);
        const c = t > 0.55 && edge < 0.45 ? '#fff1b8' : t > 0.3 && edge < 0.75 ? '#ffb547' : '#ff8a24';
        put(x, y + oy, c);
      }
    }
  };
  tongue(11, 14, 3); tongue(21, 13, 3); tongue(16, 11, 4);
  // the blade shows through the hot core
  for (let y = 11; y <= 17; y++) { if (g[y + oy][15]?.[0] === 0xff) put(15, y + oy, '#fff6d6'); }
  // logs
  for (let y = 23; y <= 25; y++) for (let x = 8; x <= 23; x++) {
    const block = Math.floor((x - 8 + (y === 24 ? 2 : 0)) / 4) % 2;
    put(x, y + oy, y === 23 ? (block ? '#6a4024' : '#5a3520') : block ? '#4a2c18' : '#3a2112');
  }
  // embers
  put(9, 9 + oy, '#ffb547'); put(23, 7 + oy, '#ffb547'); put(20, 3 + oy, '#ff8a24'); put(12, 5 + oy, '#ff8a24');
  return g;
}

/** Background: dark night with a warm glow around the fire, in stepped (pixel-art) rings. */
function bg(x: number, y: number, n: number): RGB {
  const cx = n / 2, cy = n / 2 + 3 * (n / ART);
  const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / (n / ART);
  const ring = [hex('#3a1e0e'), hex('#2a160c'), hex('#1c100c'), hex('#120c0e'), hex('#0b0a0f')];
  return ring[Math.min(ring.length - 1, Math.floor(d / 4))];
}

/** Render on a grid of `grid` cells (art centred), each cell `cell` real pixels. */
function render(grid: number, cell: number): { size: number; px: RGB[] } {
  const art = drawArt();
  const pad = (grid - ART) / 2;
  const size = grid * cell;
  const px: RGB[] = [];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const gx = Math.floor(x / cell) - pad, gy = Math.floor(y / cell) - pad;
    const a = gx >= 0 && gy >= 0 && gx < ART && gy < ART ? art[gy][gx] : null;
    px.push(a ?? bg(Math.floor(x / cell), Math.floor(y / cell), grid));
  }
  return { size, px };
}

// --- minimal PNG encoder (8-bit RGB, no filter) ---
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png({ size, px }: { size: number; px: RGB[] }): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b] = px[y * size + x];
      const o = y * (size * 3 + 1) + 1 + x * 3;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b;
    }
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');
mkdirSync(out, { recursive: true });
const files: [string, number, number][] = [
  ['favicon-32.png', 32, 1],
  ['icon-192.png', 32, 6],
  ['icon-512.png', 32, 16],
  ['icon-maskable-480.png', 40, 12], // art in the middle 80% so Android's round/squircle mask never cuts it
  ['apple-touch-icon.png', 36, 5],   // 180x180, small margin for iOS rounded corners
];
for (const [name, grid, cell] of files) {
  writeFileSync(join(out, name), png(render(grid, cell)));
  console.log(`${name}: ${grid * cell}px`);
}
