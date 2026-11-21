// Tiny pixel-art toolkit: sprites are defined as strings, one char per pixel.

export type Palette = Record<string, string>;

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

/** Draw string rows onto ctx at (ox, oy). '.' and ' ' are transparent. */
export function drawRows(ctx: CanvasRenderingContext2D, rows: string[], pal: Palette, ox = 0, oy = 0, flip = false, width = 16) {
  rows.forEach((row, y) => {
    const r = row.padEnd(width, '.').slice(0, width);
    for (let x = 0; x < width; x++) {
      const ch = flip ? r[width - 1 - x] : r[x];
      const col = pal[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  });
}

/** Build a horizontal strip of frames. */
export function strip(frames: { rows: string[]; flip?: boolean }[], pal: Palette, size = 16): HTMLCanvasElement {
  const [c, ctx] = canvas(size * frames.length, size);
  frames.forEach((f, i) => drawRows(ctx, f.rows, pal, i * size, 0, !!f.flip, size));
  return c;
}

export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

/** Scaled copy for DOM display (portraits in battle). */
export function toDataUrl(src: HTMLCanvasElement, sx: number, sy: number, w: number, h: number, scale: number): string {
  const [c, ctx] = canvas(w * scale, h * scale);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, sx, sy, w, h, 0, 0, w * scale, h * scale);
  return c.toDataURL();
}
