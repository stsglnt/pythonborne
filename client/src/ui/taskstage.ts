// Hearthwood's help sessions: the little job on the stage (a knot of yarn, a pot on a stove, a
// shelf of jars…), the neighbour's mood bubble, the props that fall off them as you help, and the
// tool your animal holds. Drawn by Arena on its pixel canvas when a battle runs in help mode.
// Spec: docs/implementation-specs/003-hearthwood-helping.md sections 4.1-4.3.
import type { HelpSpec, TaskKind, Tool } from '../content/forest/helping';

export interface Box { x: number; y: number; w: number; h: number }
/** where a bespoke grump/spirit's eyes and mouth are, in its 48 px art */
export interface Face { eyes: [number, number, number]; mouth: [number, number] }
type G = CanvasRenderingContext2D;

const STEPS = 6; // every job is drawn as six little parts
const r = (g: G, x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
const dot = (g: G, cx: number, cy: number, rad: number, c: string) => {
  g.fillStyle = c;
  for (let y = -rad; y <= rad; y++) { const w = Math.floor(Math.sqrt(rad * rad - y * y)); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); }
};
const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
/** a fixed pseudo-random number per (seed, i), so the jumble stays put between frames */
const jit = (seed: number, i: number) => { const x = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453; return x - Math.floor(x); };

export class TaskStage {
  kind: TaskKind;
  /** shown progress eases toward the target */
  shown = 0;
  target = 0;
  stepAt = 0; slipAt = 0; finishAt = 0;
  /** grumps: a slip pushes the mood back one state until the next right answer */
  moodDrop = 0;
  constructor(public spec: HelpSpec) { this.kind = spec.kind; }

  set(progress: number) { this.target = Math.max(this.target, Math.min(1, progress)); }
  tricky() { if (this.spec.kind2) this.kind = this.spec.kind2; this.shown = 0; this.target = 0; this.stepAt = performance.now(); }
  step() { this.stepAt = performance.now(); this.moodDrop = 0; }
  slip() { this.slipAt = performance.now(); if (this.spec.mood === 'grump') this.moodDrop = 1; }
  finish() { this.finishAt = performance.now(); this.target = 1; this.moodDrop = 0; }

  /** 0 grumpy, 1 softening, 2 happy (grumps); spirits: 0 dim, 2 glowing */
  mood(overall: number): 0 | 1 | 2 {
    if (this.finishAt || overall >= 1) return 2;
    const m = overall >= 0.5 ? 1 : 0;
    return Math.max(0, m - this.moodDrop) as 0 | 1;
  }

  // ---------- the job ----------
  draw(g: G, b: Box, now: number) {
    this.shown += (this.target - this.shown) * 0.12;
    const p = this.shown, done = Math.floor(p * STEPS + 0.001);
    const u = Math.max(1, Math.round(b.h / 34)); // one "pixel" of the job
    const sinceStep = (now - this.stepAt) / 500, sinceSlip = (now - this.slipAt) / 600;
    const wob = sinceSlip < 1 ? Math.sin(sinceSlip * 24) * (1 - sinceSlip) * 2 * u : 0;
    const t = now / 1000;
    const floorY = b.y + b.h;
    switch (this.kind) {
      case 'sort': {
        const shelfY = b.y + b.h * 0.35, sw = b.w * 0.9, sx = b.x + b.w * 0.05;
        r(g, sx, shelfY, sw, u * 2, '#8a6440'); r(g, sx, shelfY + u * 2, sw, u, '#5a3e26');
        r(g, sx + u, shelfY, u, b.h * 0.65, '#6a4a30'); r(g, sx + sw - u * 2, shelfY, u, b.h * 0.65, '#6a4a30');
        const cols = ['#e07a5a', '#7ab0d8', '#e8c860', '#9ac070', '#c890d0', '#f0a060'];
        for (let i = 0; i < STEPS; i++) {
          const jw = u * 4, jh = u * 5;
          const placed = i < done;
          let x = placed ? sx + u * 3 + i * (sw - u * 6) / STEPS : b.x + jit(1, i) * (b.w - jw);
          let y = placed ? shelfY - jh : floorY - jh - jit(2, i) * u * 3;
          if (i === done - 1 && sinceStep < 1) { const k = ease(sinceStep); const fx = b.x + jit(1, i) * (b.w - jw), fy = floorY - jh; x = fx + (x - fx) * k; y = fy + (y - fy) * k - Math.sin(k * Math.PI) * u * 8; }
          if (!placed && i === done) x += wob;
          r(g, x, y, jw, jh, cols[i]); r(g, x, y, jw, u, '#6a4a30'); if (placed) r(g, x + u, y + u * 2, jw - u * 2, u, '#fff6e4');
        }
        break;
      }
      case 'untangle': {
        const cx = b.x + b.w * 0.42, cy = b.y + b.h * 0.55;
        g.strokeStyle = '#d0604a'; g.lineWidth = u;
        for (let i = done; i < STEPS; i++) {
          g.beginPath(); g.ellipse(cx + (jit(3, i) - 0.5) * b.w * 0.4 + (i === done ? wob : 0), cy + (jit(4, i) - 0.5) * b.h * 0.35, b.w * (0.1 + jit(5, i) * 0.12), b.h * (0.08 + jit(6, i) * 0.1), jit(7, i) * 3, 0, Math.PI * 2); g.stroke();
        }
        const rad = Math.round(u * (1.5 + p * 4));
        dot(g, b.x + b.w * 0.85, floorY - rad, rad, '#d0604a'); g.strokeStyle = '#a04030';
        g.beginPath(); g.arc(b.x + b.w * 0.85, floorY - rad, rad * 0.6, 0.3, 2.6); g.stroke();
        break;
      }
      case 'cook': {
        const px = b.x + b.w * 0.25, pw = b.w * 0.5, py = b.y + b.h * 0.45, ph = b.h * 0.4;
        r(g, px - u * 2, floorY - u * 3, pw + u * 4, u * 3, '#5a4a44'); // stove
        dot(g, px + pw / 2, floorY - u * 4, u * 2, (Math.sin(t * 9) > 0 ? '#f0a040' : '#e06030'));
        r(g, px, py, pw, ph, '#4a4a54'); r(g, px - u, py, pw + u * 2, u, '#6a6a74');
        r(g, px + u, py + u + (ph - u * 2) * (1 - p), pw - u * 2, (ph - u * 2) * p, '#c8803a'); // stew rising
        if (sinceStep < 1) { const k = ease(sinceStep); dot(g, px + pw / 2, b.y + (py - b.y) * k, u * 1.5, ['#e07a5a', '#9ac070', '#e8c860'][done % 3]); }
        for (let i = 0; i < 3; i++) { const ph2 = (t * 0.5 + i / 3) % 1; g.globalAlpha = (1 - ph2) * 0.6 * (0.3 + p); dot(g, px + pw * (0.3 + i * 0.2), py - ph2 * b.h * 0.4, u * (1 + ph2), '#ffffff'); }
        g.globalAlpha = 1;
        if (sinceSlip < 1) for (let i = 0; i < 4; i++) dot(g, px + (i < 2 ? -u * 2 : pw + u * 2) + (i % 2) * u * 2, py + sinceSlip * u * 8 + i * u, u, '#c8803a');
        break;
      }
      case 'stack': {
        const cw = Math.min(b.w * 0.35, u * 8), ch = Math.min(b.h / (STEPS + 1), u * 6), cx = b.x + b.w * 0.5 - cw / 2;
        for (let i = 0; i < done; i++) {
          let y = floorY - (i + 1) * ch, x = cx + (i % 2 ? u : -u);
          if (i === done - 1 && sinceStep < 1) y -= (1 - ease(sinceStep)) * b.h * 0.5;
          if (i === done - 1) x += wob;
          r(g, x, y, cw, ch - u * 0.5, '#b08a5a'); r(g, x, y, cw, u, '#d0aa7a'); r(g, x + cw / 2 - u / 2, y, u, ch - u, '#8a6a40');
        }
        g.globalAlpha = 0.25; for (let i = done; i < STEPS; i++) r(g, b.x + jit(8, i) * (b.w - cw), floorY - ch * 0.8, cw * 0.8, ch * 0.8, '#b08a5a'); g.globalAlpha = 1;
        break;
      }
      case 'light':
      case 'calm': {
        const ring = this.kind === 'calm';
        for (let i = 0; i < STEPS; i++) {
          const a = (i / STEPS) * Math.PI * 2;
          const x = ring ? b.x + b.w / 2 + Math.cos(a) * b.w * 0.42 : b.x + (i + 0.5) * b.w / STEPS;
          const y = ring ? floorY - b.h * 0.25 + Math.sin(a) * b.h * 0.18 : b.y + b.h * 0.35 + Math.sin((i / (STEPS - 1)) * Math.PI) * u * 4;
          const lit = i < done;
          const flick = i === done && sinceSlip < 1 ? (Math.sin(sinceSlip * 40) > 0) : false;
          if (ring) { r(g, x - u, y - u * 3, u * 2, u * 4, '#f4ead8'); } else { r(g, x, b.y, u * 0.5, y - b.y, '#6a5a4a'); r(g, x - u * 1.5, y - u, u * 3, u * 4, lit ? '#f8d870' : '#5a5a64'); }
          if (lit || flick) {
            g.globalAlpha = 0.3 + Math.sin(t * 6 + i) * 0.1; dot(g, x, y - u * 3, u * 3, '#fff0a0'); g.globalAlpha = 1;
            dot(g, x, y - u * 4, Math.max(1, u * 0.8), '#f8a040');
          }
        }
        break;
      }
      case 'deliver': {
        const n = STEPS - done;
        for (let i = 0; i < n; i++) { const x = b.x + b.w * 0.3 + jit(9, i) * u * 3 + (i === n - 1 ? wob : 0); r(g, x, floorY - (i + 1) * u * 2.5, u * 8, u * 2, '#fff6e4'); r(g, x, floorY - (i + 1) * u * 2.5, u * 8, u * 0.5, '#c8b898'); r(g, x + u * 3, floorY - (i + 1) * u * 2.5 + u * 0.5, u * 2, u, '#e07a5a'); }
        if (sinceStep < 1.6) { const k = sinceStep / 1.6; const x = b.x + b.w * 0.35 + k * b.w * 0.8, y = floorY - u * 8 - k * b.h * 0.9; r(g, x, y, u * 6, u * 1.5, '#fff6e4'); r(g, x + u * 2, y - u * 2, u * 2, u * 2, '#6a5040'); r(g, x + (Math.sin(t * 20) > 0 ? 0 : u * 4), y - u * 3, u * 2, u, '#6a5040'); }
        break;
      }
      case 'mend': {
        for (let i = 0; i < STEPS; i++) {
          const x = b.x + (i + 0.5) * b.w / STEPS, ok = i < done;
          const tilt = ok ? 0 : (jit(10, i) - 0.5) * 0.9 + (i === done ? wob / (u * 10) : 0);
          g.save(); g.translate(Math.round(x), Math.round(floorY)); g.rotate(tilt);
          r(g, -u, -b.h * 0.5, u * 2, b.h * 0.5, ok ? '#a07a50' : '#7a5a3a'); g.restore();
          if (i < STEPS - 1 && ok && i + 1 < done) r(g, x, floorY - b.h * 0.38, b.w / STEPS, u, '#c09a6a');
          if (ok && i === done - 1 && sinceStep < 1) { g.globalAlpha = 1 - sinceStep; dot(g, x, floorY - b.h * 0.5, u * 2, '#fff0a0'); g.globalAlpha = 1; }
        }
        if (sinceSlip < 1) r(g, b.x + b.w * 0.5, floorY - b.h * 0.5 + sinceSlip * b.h * 0.5, u, u, '#a0a0a8');
        break;
      }
      case 'grow': {
        r(g, b.x, floorY - u * 2, b.w, u * 2, '#7a5a3a');
        for (let i = 0; i < STEPS; i++) {
          const x = b.x + (i + 0.5) * b.w / STEPS;
          if (i >= done) { r(g, x - u / 2, floorY - u * 3, u, u, '#5a3e26'); continue; }
          const grow = i === done - 1 && sinceStep < 1 ? ease(sinceStep) : 1;
          const h = b.h * 0.45 * grow;
          r(g, x - u / 2, floorY - u * 2 - h, u, h, '#5a8a3a');
          dot(g, x, floorY - u * 2 - h, Math.max(1, Math.round(u * 1.6 * grow)), ['#f0a0b0', '#f8d870', '#c890d0'][i % 3]);
        }
        if (sinceSlip < 1) for (let i = 0; i < 3; i++) dot(g, b.x + b.w * 0.2 + i * u * 2, b.y + b.h * 0.3 + sinceSlip * b.h * 0.6, Math.max(1, u * 0.6), '#7ab0d8');
        break;
      }
      case 'tidy': {
        const left = (STEPS - done) * 3;
        for (let i = 0; i < left; i++) {
          const blown = sinceSlip < 1 ? (jit(11, i) - 0.5) * sinceSlip * u * 6 : 0;
          r(g, b.x + jit(12, i) * b.w + blown, floorY - jit(13, i) * b.h * 0.3, u * 2, u, ['#d0803a', '#a0521e', '#8a7a4a'][i % 3]);
        }
        const pile = done * 3;
        for (let i = 0; i < pile; i++) r(g, b.x + b.w * 0.82 + (jit(14, i) - 0.5) * u * 5, floorY - u - (i / Math.max(1, pile)) * u * 4 * (done / STEPS) - jit(15, i) * u, u * 2, u, ['#d0803a', '#a0521e'][i % 2]);
        break;
      }
    }
    // the finish: sparkles over the finished job
    if (this.finishAt) {
      const k = (now - this.finishAt) / 1000;
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + k * 2; g.globalAlpha = Math.max(0, 1 - k / 2.5); r(g, b.x + b.w / 2 + Math.cos(a) * b.w * 0.5 * Math.min(1, k * 2), b.y + b.h / 2 + Math.sin(a) * b.h * 0.5 * Math.min(1, k * 2), u, u, i % 2 ? '#f8d870' : '#ffffff'); }
      g.globalAlpha = 1;
    }
  }

  // ---------- the neighbour ----------
  /** the emote bubble above the head: ? muddled, … thinking, ! idea, ♥ happy */
  drawEmote(g: G, x: number, y: number, overall: number, now: number, scale: number) {
    const sym = overall >= 1 || this.finishAt ? '♥' : overall >= 0.66 ? '!' : overall >= 0.33 ? '…' : '?';
    const bob = Math.sin(now / 300) * scale;
    const w = 9 * scale, h = 8 * scale, bx = Math.round(x - w / 2), by = Math.round(y - h - 3 * scale + bob);
    r(g, bx, by, w, h, '#3a2a20'); r(g, bx + scale, by + scale, w - 2 * scale, h - 2 * scale, '#fff6e4');
    r(g, bx + w / 2 - scale, by + h, scale * 2, scale, '#3a2a20');
    g.font = `bold ${7 * scale}px monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = sym === '♥' ? '#e05a6a' : '#3a2a20'; g.fillText(sym, x, by + h / 2 + scale * 0.5);
    g.textBaseline = 'alphabetic';
  }

  /** little things stuck on the neighbour (leaves, string, mud) that come off as you help */
  drawProps(g: G, fx: number, fy: number, fw: number, fh: number, overall: number) {
    const left = Math.ceil((1 - overall) * 5);
    const s = Math.max(1, Math.round(fw / 24));
    const kinds: Record<TaskKind, string[]> = {
      untangle: ['#d0604a'], sort: ['#c8b898', '#e8c860'], cook: ['#e8c860'], stack: ['#b08a5a'], light: ['#3a3a44'], deliver: ['#fff6e4'],
      mend: ['#a0a0a8'], grow: ['#6a9a4a'], tidy: ['#a0521e', '#7a5a3a'], calm: ['#8a8ab0'],
    };
    const cols = kinds[this.kind];
    for (let i = 0; i < left; i++) {
      const x = fx + fw * (0.2 + jit(20, i) * 0.6), y = fy + fh * (0.3 + jit(21, i) * 0.6);
      r(g, x, y, s * 2, s, cols[i % cols.length]);
    }
  }

  /** a grump's mood drawn over the face: brows, mouth, blush; a spirit dims or glows */
  drawMood(g: G, face: Face | undefined, fx: number, fy: number, scale: number, overall: number, now: number) {
    const m = this.mood(overall);
    if (this.spec.mood === 'spirit') {
      g.globalAlpha = m === 2 ? 0.25 + Math.sin(now / 250) * 0.08 : 0;
      if (m === 2) dot(g, fx + 24 * scale, fy + 24 * scale, 22 * scale, '#fff0a0');
      g.globalAlpha = 1;
      return;
    }
    if (this.spec.mood !== 'grump' || !face) return;
    const P = (x: number, y: number, w: number, h: number, c: string) => r(g, fx + x * scale, fy + y * scale, w * scale, h * scale, c);
    const [x1, x2, ey] = face.eyes, [mx, my] = face.mouth;
    const INK = '#2a1e18';
    if (m === 0) { // grumpy: brows slanting down to the middle, a frown
      for (const [x, d] of [[x1, 1], [x2, -1]] as [number, number][]) { P(x - 1 + (d < 0 ? 1 : 0), ey - 2 + (d > 0 ? 0 : 1), 2, 1, INK); P(x + (d > 0 ? 1 : -1) + (d < 0 ? 1 : 0), ey - 2 + (d > 0 ? 1 : 0), 2, 1, INK); }
      P(mx - 2, my + 1, 1, 1, INK); P(mx - 1, my, 3, 1, INK); P(mx + 2, my + 1, 1, 1, INK);
    } else if (m === 1) { // softening: one eyebrow up, a flat mouth
      P(x1 - 1, ey - 3, 3, 1, INK); P(x2 - 1, ey - 2, 3, 1, INK);
      P(mx - 1, my, 3, 1, INK);
    } else { // happy: a smile and blush
      P(mx - 2, my, 1, 1, INK); P(mx - 1, my + 1, 3, 1, INK); P(mx + 2, my, 1, 1, INK);
      P(x1 - 2, ey + 3, 3, 1, '#f49aa8'); P(x2 + 1, ey + 3, 3, 1, '#f49aa8');
    }
  }
}

// ---------- tools ----------
/** your animal's tool, held up while helping (instead of a sword). `s` is one pixel, `lift` 0..1 */
export function drawTool(g: G, tool: Tool, x: number, y: number, s: number, lift: number) {
  const P = (dx: number, dy: number, w: number, h: number, c: string) => r(g, x + dx * s, y + dy * s, w * s, h * s, c);
  const up = Math.round(lift * 4), tilt = Math.round(lift * 3);
  y -= up * s; x += tilt * s;
  switch (tool) {
    case 'ladle': P(0, -8, 1, 8, '#8a6440'); P(-1, -10, 3, 2, '#b0b0bc'); break;
    case 'can': P(-2, -4, 5, 4, '#6a9ac0'); P(3, -5, 2, 1, '#6a9ac0'); P(-1, -6, 3, 1, '#4a7aa0'); if (lift > 0.3) { P(5, -4, 1, 1, '#a0d0f0'); P(6, -2, 1, 1, '#a0d0f0'); } break;
    case 'lantern': P(0, -9, 1, 3, '#3a2a20'); P(-1, -6, 3, 4, '#f8d870'); P(-1, -6, 3, 1, '#6a5040'); P(-1, -3, 3, 1, '#6a5040'); break;
    case 'broom': P(0, -9, 1, 7, '#8a6440'); P(-2, -2, 5, 3, '#d8b860'); P(-2, 0, 1, 1, '#b09040'); P(2, 0, 1, 1, '#b09040'); break;
    case 'wrench': P(0, -7, 1, 7, '#9a9aa8'); P(-1, -9, 1, 2, '#9a9aa8'); P(1, -9, 1, 2, '#9a9aa8'); break;
    case 'quill': P(0, -8, 1, 8, '#fff6e4'); P(1, -8, 1, 5, '#e8e0d0'); P(0, 0, 1, 1, '#2a1e18'); break;
    case 'candle': P(-1, -5, 2, 5, '#f4ead8'); P(-1, -7, 1, 2, '#f8a040'); break;
    case 'paws': if (lift > 0.2) { P(-1, -3, 2, 2, '#fff6e4'); } break;
  }
}
