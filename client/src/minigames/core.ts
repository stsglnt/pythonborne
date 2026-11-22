// Mini-game runner: a full-screen overlay with a canvas, optional on-screen buttons, a clock or
// lives, and a results screen with bronze / silver / gold medals. Each game is a small object that
// updates, draws and reacts to taps, keys and buttons in a fixed 360x480 logical space.
import { layer, closeLayer, esc } from '../ui/overlay';

export const W = 360, H = 480;
export const C = {
  bg: '#15121b', panel: '#221c2b', panel2: '#2c2438', line: '#3e3450', gold: '#e8c170', text: '#f0e6d0',
  muted: '#9a93a8', good: '#7ac070', bad: '#e05a4a', blue: '#6ab0f0', violet: '#b07ad8',
};
export const MEDALS = ['', 'Bronze', 'Silver', 'Gold'];
export const MEDAL_COLORS = ['#666', '#c08a5a', '#c8ccd8', '#f0c840'];

export interface MiniApi {
  /** seconds since start */
  t: number;
  score: number;
  lives: number;
  add(n: number): void;
  hurt(msg?: string): void;
  end(): void;
  float(text: string, x: number, y: number, color?: string): void;
  rng(): number;
  /** a DOM area under the canvas for custom controls */
  dom: HTMLElement;
  /** keys held down right now (lower case: 'arrowleft', 'a', ' ' …), for continuous controls */
  held: Set<string>;
  /** the pointer (mouse or finger) in logical coordinates, and whether it is pressed */
  pointer: { x: number; y: number; down: boolean; seen: boolean };
}
export interface MiniInstance {
  update?(dt: number): void;
  draw(g: CanvasRenderingContext2D): void;
  tap?(x: number, y: number): void;
  key?(k: string): void;
  button?(id: string): void;
  /** the pointer was released */
  release?(): void;
}
export interface MiniGame {
  id: string;
  name: string;
  /** the shrine's name, shown on the map */
  shrine: string;
  region: string;
  /** monster sheet id of the shrine keeper */
  host: string;
  hostName: string;
  /** one or two sentences on how to play (shown before starting) */
  how: string;
  /** what the topic teaches, shown after a run */
  lesson: string;
  medals: [number, number, number];
  scoreLabel?: string;
  time?: number;
  lives?: number;
  buttons?: { id: string; label: string; key?: string }[];
  make(api: MiniApi): MiniInstance;
}

export function medalFor(g: MiniGame, score: number): number {
  return score >= g.medals[2] ? 3 : score >= g.medals[1] ? 2 : score >= g.medals[0] ? 1 : 0;
}

// ---------- drawing helpers ----------
export function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill?: string, stroke?: string) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
  g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.5; g.stroke(); }
}
export function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, size = 14, color = C.text, align: CanvasTextAlign = 'center', font = 'Inter, system-ui, sans-serif', weight = 500) {
  g.font = `${weight} ${size}px ${font}`;
  g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
  g.fillText(s, x, y);
}
export const mono = 'ui-monospace, "JetBrains Mono", Menlo, Consolas, monospace';
/** word-wrap into lines no wider than w */
export function wrap(g: CanvasRenderingContext2D, s: string, w: number, size = 14, font = 'Inter, system-ui, sans-serif'): string[] {
  g.font = `500 ${size}px ${font}`;
  const out: string[] = []; let line = '';
  for (const word of s.split(' ')) {
    const t = line ? line + ' ' + word : word;
    if (g.measureText(t).width > w && line) { out.push(line); line = word; } else line = t;
  }
  if (line) out.push(line);
  return out;
}
export const inRect = (x: number, y: number, r: { x: number; y: number; w: number; h: number }) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
export const pick = <T,>(a: T[], rng = Math.random) => a[Math.floor(rng() * a.length)];
export function shuffled<T>(a: T[], rng = Math.random): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

// ---------- runner ----------
/** Opens the shrine: intro, any number of runs, results. Resolves with the best score of the visit. */
export function playMini(game: MiniGame, opts: { best: number; hostImg?: string; /** one run only (duels): no Again, no new-best bookkeeping */ once?: boolean }): Promise<{ best: number; runs: number }> {
  return new Promise(resolve => {
    let sessionBest = -1, runs = 0;
    const el = layer(`<div class="panel mini">
      <div class="mini-head"><div><div class="title">${esc(game.name)}</div><div class="subtitle">${esc(game.shrine)}</div></div>
        <div class="mini-stats"><span class="ms-score"></span><span class="ms-time"></span></div></div>
      <div class="mini-stage"><canvas width="${W}" height="${H}"></canvas><div class="mini-cover"></div></div>
      <div class="mini-dom"></div>
      <div class="mini-btns"></div>
      <div class="row mini-foot"><button class="btn mini-quit"><span class="kbd">Esc</span>Leave</button></div>
    </div>`);
    const canvas = el.querySelector('canvas') as HTMLCanvasElement;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = W * dpr; canvas.height = H * dpr;
    const g = canvas.getContext('2d')!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cover = el.querySelector('.mini-cover') as HTMLElement;
    const btnBar = el.querySelector('.mini-btns') as HTMLElement;
    const dom = el.querySelector('.mini-dom') as HTMLElement;
    const sScore = el.querySelector('.ms-score') as HTMLElement, sTime = el.querySelector('.ms-time') as HTMLElement;

    let inst: MiniInstance | null = null, running = false, raf = 0, last = 0, runId = 0;
    let floats: { s: string; x: number; y: number; c: string; t: number }[] = [];
    const api: MiniApi = {
      t: 0, score: 0, lives: game.lives ?? 0, dom, held: new Set<string>(), pointer: { x: W / 2, y: H / 2, down: false, seen: false },
      add(n) { api.score = Math.max(0, api.score + n); },
      hurt(msg) {
        if (!game.lives) return;
        api.lives--;
        if (msg) api.float(msg, W / 2, H / 2, C.bad);
        canvas.classList.remove('shake'); void canvas.offsetWidth; canvas.classList.add('shake');
        // only end the run that lost its last life, not one started again in the meantime
        if (api.lives <= 0) { const run = runId; window.setTimeout(() => { if (run === runId) api.end(); }, 350); }
      },
      end() { if (running) finish(); },
      float(s, x, y, c = C.gold) { floats.push({ s, x, y, c, t: 0 }); },
      rng: Math.random,
    };

    const toLogical = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H] as const;
    };
    canvas.addEventListener('pointerdown', e => {
      if (!running) return;
      e.preventDefault();
      const [x, y] = toLogical(e);
      Object.assign(api.pointer, { x, y, down: true, seen: true });
      try { canvas.setPointerCapture(e.pointerId); } catch { /* not supported */ }
      inst?.tap?.(x, y);
    });
    canvas.addEventListener('pointermove', e => { if (!running) return; const [x, y] = toLogical(e); Object.assign(api.pointer, { x, y, seen: true }); });
    const up = () => { if (api.pointer.down) { api.pointer.down = false; inst?.release?.(); } };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.style.touchAction = 'none';

    function intro() {
      running = false;
      dom.innerHTML = ''; btnBar.innerHTML = '';
      const medal = medalFor(game, Math.max(opts.best, sessionBest));
      cover.innerHTML = `<div class="mini-card">
        ${opts.hostImg ? `<img class="mini-host" src="${opts.hostImg}" alt="">` : ''}
        <div class="mini-hostname">${esc(game.hostName)}</div>
        <p>${esc(game.how)}</p>
        <div class="mini-medals">${[1, 2, 3].map(m => `<span style="color:${MEDAL_COLORS[m]}">● ${MEDALS[m]} ${game.medals[m - 1]}</span>`).join('')}</div>
        <div class="meta">${game.time ? `${game.time} seconds` : ''}${game.time && game.lives ? ' · ' : ''}${game.lives ? `${game.lives} lives` : ''} · best ${Math.max(0, opts.best, sessionBest)}${medal ? ` (${MEDALS[medal]})` : ''}</div>
        <button class="btn primary mini-go"><span class="kbd">Enter</span>${runs ? 'Again' : 'Begin'}</button>
      </div>`;
      cover.style.display = 'flex';
      (cover.querySelector('.mini-go') as HTMLButtonElement).onclick = start;
      g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
      hud();
    }

    function start() {
      cover.style.display = 'none';
      runId++;
      api.t = 0; api.score = 0; api.lives = game.lives ?? 0; floats = []; api.held.clear(); Object.assign(api.pointer, { down: false, seen: false });
      dom.innerHTML = '';
      btnBar.innerHTML = (game.buttons ?? []).map(b => `<button class="btn mini-b" data-b="${b.id}">${b.key ? `<span class="kbd">${esc(b.key)}</span>` : ''}${esc(b.label)}</button>`).join('');
      btnBar.querySelectorAll<HTMLButtonElement>('[data-b]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); if (running) inst?.button?.(b.dataset.b!); }));
      inst = game.make(api);
      running = true; last = performance.now();
      raf = requestAnimationFrame(loop);
    }

    function hud() {
      sScore.textContent = `${game.scoreLabel ?? 'Score'} ${api.score}`;
      const parts: string[] = [];
      if (game.time && running) parts.push(`${Math.max(0, Math.ceil(game.time - api.t))}s`);
      if (game.lives && running) parts.push('♥'.repeat(Math.max(0, api.lives)));
      sTime.textContent = parts.join('  ');
    }

    function loop(now: number) {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!document.hidden) {
        api.t += dt;
        inst!.update?.(dt);
        if (game.time && api.t >= game.time) { finish(); return; }
      }
      g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
      inst!.draw(g);
      floats = floats.filter(f => (f.t += dt) < 1);
      for (const f of floats) { g.globalAlpha = 1 - f.t; text(g, f.s, f.x, f.y - f.t * 30, 16, f.c, 'center', 'Inter, system-ui, sans-serif', 700); }
      g.globalAlpha = 1;
      hud();
      if (running) raf = requestAnimationFrame(loop);
    }

    function finish() {
      if (!running) return;
      running = false; cancelAnimationFrame(raf);
      runs++;
      const score = api.score;
      const isBest = score > Math.max(opts.best, sessionBest);
      sessionBest = Math.max(sessionBest, score);
      const m = medalFor(game, score);
      btnBar.innerHTML = '';
      cover.innerHTML = `<div class="mini-card">
        <div class="mini-big" style="color:${MEDAL_COLORS[m]}">${m ? MEDALS[m].toUpperCase() : 'NO MEDAL'}</div>
        <div class="mini-score">${esc(game.scoreLabel ?? 'Score')}: <b>${score}</b>${isBest && !opts.once ? ' <span class="gold">new best</span>' : ''}</div>
        ${m < 3 ? `<div class="meta">Next medal at ${game.medals[m]}</div>` : ''}
        <p class="meta" style="margin-top:10px">${esc(game.lesson)}</p>
        <div class="row" style="justify-content:center;margin-top:10px">${opts.once ? '<button class="btn primary mini-go"><span class="kbd">Enter</span>Continue</button>' : '<button class="btn primary mini-go"><span class="kbd">Enter</span>Again</button><button class="btn mini-done">Done</button>'}</div>
      </div>`;
      cover.style.display = 'flex';
      (cover.querySelector('.mini-go') as HTMLButtonElement).onclick = opts.once ? close : start;
      if (opts.once) { hud(); return; }
      (cover.querySelector('.mini-done') as HTMLButtonElement).onclick = close;
      hud();
    }

    function close() {
      running = false; cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKeyUp, true);
      closeLayer(el);
      resolve({ best: sessionBest, runs });
    }

    function onKey(e: KeyboardEvent) {
      const k = e.key.toLowerCase();
      if ((e.target as HTMLElement)?.tagName === 'INPUT') { if (k === 'escape') close(); return; }
      e.stopPropagation();
      if (k === 'escape') { e.preventDefault(); if (running) finish(); else close(); return; }
      if (!running) { if (k === 'enter' || k === ' ') { e.preventDefault(); if (opts.once && runs) close(); else start(); } return; }
      const b = (game.buttons ?? []).find(b => b.key?.toLowerCase() === k);
      if (b) { e.preventDefault(); inst?.button?.(b.id); return; }
      if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
      api.held.add(k);
      inst?.key?.(k);
    }
    function onKeyUp(e: KeyboardEvent) { api.held.delete(e.key.toLowerCase()); }
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKeyUp, true);
    (el.querySelector('.mini-quit') as HTMLButtonElement).onclick = () => { if (running) finish(); else close(); };
    intro();
  });
}
