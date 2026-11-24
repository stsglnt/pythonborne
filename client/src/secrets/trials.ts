// The hidden trials: four small arcade games (a lane runner, a flyer, a climber and a platformer)
// dressed in each land's colours. They share one shell: overlay, scaling, input, lives and HUD.
import { layer, closeLayer, esc } from '../ui/overlay';
import { HF } from '../art/hero';
import { isTouch } from '../ui/touch';
import type { SecretPlace } from '../content/secrets';

const VW = 480, VH = 270;
export type TrialResult = { result: 'won' | 'left' | 'failed'; coins: number };

type Input = { left: boolean; right: boolean; up: boolean; down: boolean; tapUp: boolean; tapDown: boolean; tapLeft: boolean; tapRight: boolean };
interface Ctx { hurt: () => void; coin: () => void; invuln: () => boolean; t: () => number }
interface Mode { update(dt: number, i: Input): void; draw(g: CanvasRenderingContext2D): void; progress(): number; lives: number; help: string }

interface Theme { sky: [string, string]; far: string; mid: string; ground: string; groundD: string; accent: string; hazard: string; hazardD: string; coin: string; label: string }
const THEMES: Record<string, Theme> = {
  stacks: { sky: ['#0a0818', '#2a1e48'], far: '#1e1636', mid: '#3a2a52', ground: '#8a5a34', groundD: '#5a3a1e', accent: '#e8c170', hazard: '#2a1a3a', hazardD: '#120a1c', coin: '#ffe08a', label: 'pages' },
  highway: { sky: ['#1a1030', '#c86a3a'], far: '#3a2450', mid: '#5a3460', ground: '#3a3448', groundD: '#24202e', accent: '#ffd870', hazard: '#e04a3a', hazardD: '#8a1e14', coin: '#7af0ff', label: 'packets' },
  pipes: { sky: ['#06141a', '#12323a'], far: '#0e2a30', mid: '#1a4048', ground: '#5a6a72', groundD: '#323e46', accent: '#8ad0ff', hazard: '#ff7a3a', hazardD: '#a03a10', coin: '#8ad0ff', label: 'requests' },
  mines: { sky: ['#0a0806', '#2a1e14'], far: '#1e160e', mid: '#3a2a1a', ground: '#4a3a2a', groundD: '#2a1e12', accent: '#e8a040', hazard: '#6a5a4a', hazardD: '#3a2e22', coin: '#7ad0a0', label: 'rows' },
  caverns: { sky: ['#06121e', '#1a3a5a'], far: '#12304a', mid: '#2a5a7a', ground: '#9ac8e0', groundD: '#5a8aa8', accent: '#e8f8ff', hazard: '#9ac8e0', hazardD: '#4a7898', coin: '#60e0ff', label: 'replicas' },
  factory: { sky: ['#140806', '#3a1a0e'], far: '#2a140a', mid: '#4a2614', ground: '#7a4a2a', groundD: '#4a2a14', accent: '#ffb050', hazard: '#ff6a20', hazardD: '#a03008', coin: '#ffd060', label: 'builds' },
  spire: { sky: ['#0c2a5a', '#2a5a9a'], far: '#1a3e74', mid: '#2a5290', ground: '#e8f0ff', groundD: '#9ab0d8', accent: '#ffffff', hazard: '#ff6a6a', hazardD: '#a02a2a', coin: '#fff4a0', label: 'sketches' },
  // Hearthwood's glades: soft daylight colours
  dandelion: { sky: ['#cfe6ec', '#f6f0dc'], far: '#b8d4b0', mid: '#8cc06a', ground: '#7a5232', groundD: '#5a3a22', accent: '#fff6c8', hazard: '#6a4a2a', hazardD: '#4a3020', coin: '#ffffff', label: 'seeds' },
  blossom: { sky: ['#f4d8b0', '#fcf4e2'], far: '#d8c890', mid: '#b8c868', ground: '#8a9a4a', groundD: '#6a7a34', accent: '#f4a0b4', hazard: '#8a6aa0', hazardD: '#5a4470', coin: '#f8c040', label: 'nectar' },
  burrow: { sky: ['#2a1e16', '#5a4430'], far: '#4a3828', mid: '#6a523a', ground: '#a07850', groundD: '#7a5a3a', accent: '#ffd890', hazard: '#3a2a1e', hazardD: '#2a1e16', coin: '#c0f0a0', label: 'books' },
  clouds: { sky: ['#a8c8e8', '#f2f6fa'], far: '#c8dcf0', mid: '#dce8f6', ground: '#ffffff', groundD: '#d0dcea', accent: '#ffffff', hazard: '#8a909a', hazardD: '#5a606a', coin: '#f8d040', label: 'stars' },
  storm: { sky: ['#0a0a18', '#2a2a48'], far: '#1a1a30', mid: '#2e2e4a', ground: '#4a4a62', groundD: '#2a2a3e', accent: '#fff4a0', hazard: '#3a3a52', hazardD: '#1a1a2a', coin: '#6af0d0', label: 'tokens' },
};

/** what waits at the far end: a treasure (until it is taken) and a door to the next land */
export interface TrialEnd { treasure: boolean; door: boolean }

export function runTrial(place: SecretPlace, hero: HTMLCanvasElement, far: TrialEnd = { treasure: false, door: false }): Promise<TrialResult> {
  return new Promise(resolve => {
    const th = THEMES[place.trial.theme] ?? THEMES.storm;
    const el = layer(`<div class="city-root">
      <canvas class="city-canvas"></canvas>
      <div class="city-hud"><span class="city-title">${esc(place.trial.name)}</span><span class="city-info"></span></div>
      <div class="city-prompt"></div>
      <div class="city-pad">
        <div class="city-dpad"><button class="btn" data-k="left">◀</button><button class="btn" data-k="right">▶</button></div>
        <div class="city-act"><button class="btn" data-k="down">▼</button><button class="btn primary" data-k="up">▲</button></div>
      </div>
      <button class="btn city-leave"><span class="kbd">Esc</span>Leave</button>
    </div>`, 'city-layer');
    const canvas = el.querySelector('canvas') as HTMLCanvasElement;
    const g = canvas.getContext('2d')!;
    const info = el.querySelector('.city-info') as HTMLElement;
    const promptEl = el.querySelector('.city-prompt') as HTMLElement;
    if (!isTouch) (el.querySelector('.city-pad') as HTMLElement).style.display = 'none';

    let lives = 3, coins = 0, inv = 0, time = 0, started = false, over = false, hurtFlash = 0;
    const ctx: Ctx = {
      hurt: () => { if (inv > 0 || over) return; lives--; inv = 1.6; hurtFlash = 0.25; if (lives <= 0) end('failed'); },
      coin: () => { coins++; },
      invuln: () => inv > 0,
      t: () => time,
    };
    const mode: Mode = place.trial.mode === 'runner' ? runner(th, hero, ctx, place.trial.theme)
      : place.trial.mode === 'flyer' ? flyer(th, hero, ctx, place.trial.theme)
      : place.trial.mode === 'climber' ? climber(th, hero, ctx, place.trial.theme)
      : platformer(th, hero, ctx, place.trial.theme);
    lives = mode.lives;

    // ---------- input ----------
    const held = { left: false, right: false, up: false, down: false };
    const taps = { up: false, down: false, left: false, right: false };
    const map: Record<string, keyof typeof held> = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'up', w: 'up', ' ': 'up', arrowdown: 'down', s: 'down' };
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'escape') { e.preventDefault(); e.stopPropagation(); end('left'); return; }
      const m = map[k];
      if (!m) return;
      e.preventDefault(); e.stopPropagation();
      if (!started) { start(); return; }
      if (!held[m]) taps[m] = true;
      held[m] = true;
    };
    const onUp = (e: KeyboardEvent) => { const m = map[e.key.toLowerCase()]; if (m) { held[m] = false; e.preventDefault(); } };
    window.addEventListener('keydown', onDown, true);
    window.addEventListener('keyup', onUp, true);
    el.querySelectorAll<HTMLButtonElement>('[data-k]').forEach(b => {
      const k = b.dataset.k as keyof typeof held;
      b.addEventListener('pointerdown', e => { e.preventDefault(); if (!started) { start(); return; } if (!held[k]) taps[k] = true; held[k] = true; });
      const up = () => { held[k] = false; };
      b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
    });
    canvas.addEventListener('pointerdown', () => { if (!started) start(); });
    (el.querySelector('.city-leave') as HTMLButtonElement).onclick = () => end('left');

    promptEl.style.display = 'block';
    promptEl.innerHTML = `<div style="text-align:center;max-width:420px"><div class="gold" style="font-family:Cinzel,serif;font-size:18px;margin-bottom:4px">${esc(place.trial.name)}</div>
      <div style="font-style:italic;margin-bottom:8px">${esc(place.trial.line)}</div><div class="meta">${mode.help}</div>
      ${far.treasure || far.door ? `<div class="meta" style="margin-top:6px;color:${th.coin}">${far.treasure ? 'Something glints at the far end.' : 'A door waits at the far end.'}</div>` : ''}
      <div class="meta city-go" style="margin-top:6px">${lives} lives · no saving: fall and you start over · press any arrow or Space to begin</div></div>`;
    promptEl.style.display = 'none';
    // a short drop into the trial first, so it is clear the way down worked (keys wait until it lands)
    const INTRO = 1.8;
    let intro = INTRO;
    const introT0 = performance.now();
    const leaves = Array.from({ length: 26 }, () => ({ x: Math.random() * VW, y: Math.random() * VH, s: 40 + Math.random() * 80, w: Math.random() * 6 }));
    function start() { if (intro > 0) return; started = true; promptEl.style.display = 'none'; }

    let last = performance.now(), raf = 0;
    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(r.width * dpr) || canvas.height !== Math.round(r.height * dpr)) { canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr); }
      if (started && !over && !document.hidden) {
        time += dt; inv = Math.max(0, inv - dt); hurtFlash = Math.max(0, hurtFlash - dt);
        mode.update(dt, { ...held, tapUp: taps.up, tapDown: taps.down, tapLeft: taps.left, tapRight: taps.right });
        if (mode.progress() >= 1 && !over) end('won');
      }
      taps.up = taps.down = taps.left = taps.right = false;
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, canvas.width, canvas.height);
      const sc = Math.min(canvas.width / VW, canvas.height / VH);
      g.setTransform(sc, 0, 0, sc, (canvas.width - VW * sc) / 2, (canvas.height - VH * sc) / 2);
      g.imageSmoothingEnabled = false;
      g.save(); g.beginPath(); g.rect(0, 0, VW, VH); g.clip();
      mode.draw(g);
      if (intro > 0) {
        intro = Math.max(0, INTRO - (performance.now() - introT0) / 1000);
        const k = 1 - intro / INTRO; // 0 → 1
        // first the hero falls through a dark shaft of drifting leaves, then a circle opens onto the trial
        const now = performance.now() / 1000;
        const r = Math.max(0, (k - 0.55) / 0.45) ** 1.3 * Math.hypot(VW, VH) * 0.6;
        g.fillStyle = '#000'; g.beginPath(); g.rect(0, 0, VW, VH); g.arc(VW / 2, VH / 2, r, 0, Math.PI * 2, true); g.fill();
        g.fillStyle = th.accent;
        for (const l of leaves) { g.globalAlpha = 0.75 * Math.min(1, (1 - k) * 2.5); g.fillRect(Math.round(l.x + Math.sin(now * 3 + l.w) * 4), Math.round(((l.y - now * l.s * 2) % VH + VH) % VH), 2, 2); }
        g.globalAlpha = 1;
        if (k < 0.6) {
          const fall = k / 0.6, hy = -4 + (VH / 2 + HF / 2 + 4) * (1 - (1 - fall) ** 2);
          g.globalAlpha = Math.min(1, (0.6 - k) * 8);
          g.drawImage(hero, 2 * HF, 0, HF, HF, Math.round(VW / 2 - HF / 2), Math.round(hy - HF), HF, HF);
          g.globalAlpha = 1;
        }
        g.font = '12px serif'; g.textAlign = 'center'; g.fillStyle = th.accent; g.globalAlpha = Math.min(1, (1 - k) * 3);
        g.fillText('down you go…', VW / 2, VH - 40); g.globalAlpha = 1; g.textAlign = 'left';
        if (intro <= 0) promptEl.style.display = 'block';
      }
      if (hurtFlash > 0) { g.fillStyle = `rgba(255,40,40,${hurtFlash})`; g.fillRect(0, 0, VW, VH); }
      // progress bar
      const p = Math.min(1, mode.progress());
      g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(VW / 2 - 80, VH - 10, 160, 4);
      g.fillStyle = th.accent; g.fillRect(VW / 2 - 80, VH - 10, 160 * p, 4);
      // what waits at the far end, pulsing at the end of the bar: a little chest, or a door
      if (far.treasure || far.door) {
        const ex = VW / 2 + 84, ey = VH - 14, pulse = 0.6 + 0.4 * Math.sin(performance.now() / 260);
        g.globalAlpha = 0.25 * pulse; g.fillStyle = th.coin; g.beginPath(); g.arc(ex + 4, ey + 4, 8, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
        if (far.treasure) {
          g.fillStyle = '#151018'; g.fillRect(ex - 1, ey + 1, 10, 8);
          g.fillStyle = '#8a5a2a'; g.fillRect(ex, ey + 2, 8, 6);
          g.fillStyle = th.coin; g.fillRect(ex, ey + 4, 8, 1); g.fillRect(ex + 3, ey + 4, 2, 2);
        } else {
          g.fillStyle = '#151018'; g.fillRect(ex, ey, 8, 10);
          g.fillStyle = th.coin; g.fillRect(ex + 1, ey + 1, 6, 9); g.fillStyle = '#151018'; g.fillRect(ex + 2, ey + 2, 4, 8);
        }
      }
      g.restore();
      info.textContent = `${'♥'.repeat(Math.max(0, lives))}${'♡'.repeat(Math.max(0, mode.lives - lives))} · ${Math.floor(p * 100)}% · ${coins} ${th.label}`;
      if (!over) raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    function end(result: TrialResult['result']) {
      if (over) return;
      over = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onDown, true);
      window.removeEventListener('keyup', onUp, true);
      const msg = result === 'won' ? (far.treasure ? 'You made it through. Something glints ahead…' : far.door ? 'You made it through. A door stands open ahead.' : 'You made it through.') : result === 'failed' ? 'The trial throws you back out.' : '';
      if (msg) {
        promptEl.style.display = 'block';
        promptEl.innerHTML = `<div class="gold" style="font-family:Cinzel,serif;font-size:18px;text-align:center">${msg}</div>`;
      }
      setTimeout(() => { closeLayer(el); resolve({ result, coins }); }, msg ? 1400 : 0);
    }
  });
}

// ---------- shared drawing helpers ----------
function sky(g: CanvasRenderingContext2D, th: Theme) {
  const gr = g.createLinearGradient(0, 0, 0, VH); gr.addColorStop(0, th.sky[0]); gr.addColorStop(1, th.sky[1]);
  g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
}
const box = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string, d: string) => {
  g.fillStyle = '#151018'; g.fillRect(Math.round(x) - 1, Math.round(y) - 1, Math.round(w) + 2, Math.round(h) + 2);
  g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  g.fillStyle = d; g.fillRect(Math.round(x), Math.round(y + h * 0.7), Math.round(w), Math.max(1, Math.round(h * 0.3)));
};
function heroAt(g: CanvasRenderingContext2D, hero: HTMLCanvasElement, frame: number, x: number, y: number, size: number, blink: boolean) {
  if (blink && Math.floor(performance.now() / 80) % 2) return;
  size = HF; // the hero is drawn 1:1 so its pixels stay crisp
  g.drawImage(hero, frame * HF, 0, HF, HF, Math.round(x - size / 2), Math.round(y - size), size, size);
}
function coinAt(g: CanvasRenderingContext2D, th: Theme, x: number, y: number, s: number, t: number) {
  const w = Math.max(1, Math.abs(Math.cos(t * 4)) * 5 * s);
  g.fillStyle = '#151018'; g.fillRect(x - w / 2 - 1, y - 5 * s - 1, w + 2, 10 * s + 2);
  g.fillStyle = th.coin; g.fillRect(x - w / 2, y - 5 * s, w, 10 * s);
}

// =====================================================================
// RUNNER: three lanes rushing toward you (switch lanes, jump, slide)
// =====================================================================
function runner(th: Theme, hero: HTMLCanvasElement, c: Ctx, theme: string): Mode {
  const HY = 92, BY = 252, ZMAX = 60, GOAL = 1500;
  const proj = (z: number) => 1 / (1 + Math.max(-0.9, z) * 0.13);
  const yAt = (z: number) => HY + (BY - HY) * proj(z);
  const xAt = (lane: number, z: number) => VW / 2 + (lane - 1) * 92 * proj(z);
  type Ob = { z: number; lane: number; kind: 'wall' | 'low' | 'high' | 'coin'; hit: boolean };
  const obs: Ob[] = [];
  let dist = 0, speed = 20, lane = 1, laneX = 1, air = 0, slide = 0, nextRow = 18;
  const rnd = (n: number) => Math.floor(Math.random() * n);
  function spawnRow(z: number) {
    const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
    const n = Math.random() < 0.35 ? 2 : 1;
    for (let i = 0; i < 3; i++) {
      if (i < n) { const r = Math.random(); obs.push({ z, lane: lanes[i], kind: r < 0.4 ? 'wall' : r < 0.7 ? 'low' : 'high', hit: false }); }
      else if (Math.random() < 0.4) for (let k = 0; k < 3; k++) obs.push({ z: z + k * 2.2, lane: lanes[i], kind: 'coin', hit: false });
    }
  }
  return {
    lives: 3,
    help: '◀ ▶ switch lanes · ▲ / Space jump · ▼ slide',
    progress: () => dist / GOAL,
    update(dt, i) {
      speed = Math.min(34, 20 + dist / 90);
      const dz = speed * dt;
      dist += dz;
      if (i.tapLeft) lane = Math.max(0, lane - 1);
      if (i.tapRight) lane = Math.min(2, lane + 1);
      if (i.tapUp && air <= 0 && slide <= 0) air = 0.7;
      // ▼ slides, even from mid-air (drops you straight down); holding it keeps you low
      if (i.tapDown) { air = 0; slide = 0.7; }
      else if (i.down && slide > 0) slide = Math.max(slide, 0.2);
      air = Math.max(0, air - dt); slide = Math.max(0, slide - dt);
      laneX += (lane - laneX) * Math.min(1, dt * 14);
      nextRow -= dz;
      if (nextRow <= 0) { spawnRow(ZMAX); nextRow = 9 + rnd(6) - Math.min(3, dist / 500); }
      for (const o of obs) {
        o.z -= dz;
        if (o.hit || o.z > 0.9 || o.z < -0.6) continue;
        if (Math.abs(o.lane - laneX) > 0.45) continue;
        if (o.kind === 'coin') { if (air < 0.45) { o.hit = true; c.coin(); } continue; }
        const airborne = air > 0.08 && air < 0.62, ducking = slide > 0.05;
        if (o.kind === 'low' && airborne) continue;
        if (o.kind === 'high' && ducking) continue;
        o.hit = true; c.hurt();
      }
      for (let k = obs.length - 1; k >= 0; k--) if (obs[k].z < -2 || (obs[k].hit && obs[k].kind === 'coin')) obs.splice(k, 1);
    },
    draw(g) {
      sky(g, th);
      // distant silhouettes
      g.fillStyle = th.far;
      for (let k = 0; k < 12; k++) { const w = 26 + (k * 37) % 30, h = 20 + (k * 53) % 46; g.fillRect(k * 44 - ((dist * 0.6) % 44), HY - h, w, h); }
      g.fillStyle = th.mid; g.fillRect(0, HY, VW, VH - HY);
      // the road
      const roadW = (z: number) => 150 * proj(z);
      g.fillStyle = th.ground;
      g.beginPath(); g.moveTo(VW / 2 - roadW(ZMAX), yAt(ZMAX)); g.lineTo(VW / 2 + roadW(ZMAX), yAt(ZMAX)); g.lineTo(VW / 2 + roadW(-0.9), VH); g.lineTo(VW / 2 - roadW(-0.9), VH); g.fill();
      // cross stripes (sleepers on the rails, dashes on the highway)
      for (let z = -(dist % 4); z < ZMAX; z += 4) {
        const y = yAt(z), h = Math.max(1, 3 * proj(z));
        g.fillStyle = th.groundD; g.fillRect(VW / 2 - roadW(z), y, roadW(z) * 2, h);
      }
      // lane lines / rails
      for (const lx of theme === 'mines' ? [-0.35, 0.35, 0.65, 1.35, 1.65, 2.35] : [0.5, 1.5]) {
        g.strokeStyle = theme === 'mines' ? '#9a8a7a' : th.accent; g.lineWidth = 1.5; g.globalAlpha = theme === 'mines' ? 0.9 : 0.6;
        g.beginPath(); g.moveTo(xAt(lx, ZMAX), yAt(ZMAX)); g.lineTo(xAt(lx, -0.9), VH); g.stroke(); g.globalAlpha = 1;
      }
      // roadside posts
      for (let z = -(dist % 7); z < ZMAX; z += 7) {
        const p = proj(z), y = yAt(z);
        for (const side of [-1, 1]) {
          const x = VW / 2 + side * (roadW(z) + 14 * p);
          if (theme === 'mines') { box(g, x - 3 * p, y - 46 * p, 6 * p, 46 * p, '#6a4a2a', '#4a3018'); if (side > 0) box(g, VW / 2 - roadW(z) - 14 * p, y - 50 * p, roadW(z) * 2 + 28 * p, 5 * p, '#6a4a2a', '#4a3018'); }
          else { box(g, x - 2 * p, y - 40 * p, 4 * p, 40 * p, '#5a5468', '#3a3448'); g.fillStyle = th.accent; g.fillRect(x - 4 * p, y - 44 * p, 8 * p, 4 * p); }
        }
      }
      // obstacles, far to near
      const t = c.t();
      for (const o of [...obs].sort((a, b) => b.z - a.z)) {
        if (o.z > ZMAX || o.hit && o.kind !== 'coin') { if (o.hit) continue; }
        const p = proj(o.z), x = xAt(o.lane, o.z), y = yAt(o.z), w = 70 * p;
        if (o.kind === 'coin') { coinAt(g, th, x, y - 14 * p, p * 1.4, t + o.z); continue; }
        if (o.kind === 'wall') {
          box(g, x - w / 2, y - 62 * p, w, 62 * p, th.hazard, th.hazardD);
          if (theme === 'highway') { g.fillStyle = '#ffd870'; for (let k = 0; k < 4; k++) g.fillRect(x - w / 2 + (k * 2 + 0.5) * w / 8, y - 62 * p - 6 * p * (1 + Math.sin(t * 9 + k)), w / 10, 6 * p); }
          else { g.fillStyle = '#151018'; g.fillRect(x - w / 4, y - 40 * p, w / 2, 2 * p); g.fillRect(x - w / 3, y - 24 * p, w / 1.6, 2 * p); }
        } else if (o.kind === 'low') {
          box(g, x - w / 2, y - 18 * p, w, 18 * p, theme === 'mines' ? '#7a6a5a' : '#c8c0d8', theme === 'mines' ? '#4a3e32' : '#8a84a0');
          g.fillStyle = th.hazard; for (let k = 0; k < 4; k++) g.fillRect(x - w / 2 + k * w / 4, y - 18 * p, w / 8, 18 * p);
        } else {
          box(g, x - w / 2, y - 64 * p, 5 * p, 64 * p, '#5a5468', '#3a3448'); box(g, x + w / 2 - 5 * p, y - 64 * p, 5 * p, 64 * p, '#5a5468', '#3a3448');
          box(g, x - w / 2, y - 64 * p, w, 26 * p, th.hazard, th.hazardD);
          if (theme === 'highway') { g.fillStyle = '#ffd870'; g.fillRect(x - 3 * p, y - 60 * p, 6 * p, 18 * p); g.fillStyle = th.hazardD; g.fillRect(x - 2 * p, y - 52 * p, 4 * p, 2 * p); }
        }
      }
      // the runner (seen from behind)
      const hx = VW / 2 + (laneX - 1) * 92, jump = air > 0 ? Math.sin((1 - air / 0.7) * Math.PI) * 34 : 0;
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(hx, BY + 2, 14, 4, 0, 0, Math.PI * 2); g.fill();
      if (theme === 'mines') { box(g, hx - 18, BY - 20 - jump, 36, 18, '#6a6a72', '#3a3a42'); g.fillStyle = '#151018'; g.fillRect(hx - 14, BY - 3 - jump, 6, 4); g.fillRect(hx + 8, BY - 3 - jump, 6, 4); }
      if (slide > 0) {
        // flat and low: squashed sprite plus a trail of dust, so the slide is easy to see
        const by = BY - (theme === 'mines' ? 10 : 0);
        g.fillStyle = th.accent;
        for (let k = 0; k < 4; k++) { const ph = (c.t() * 6 + k * 0.25) % 1; g.globalAlpha = 0.6 * (1 - ph); g.fillRect(Math.round(hx - 14 + k * 9 - ph * 4), Math.round(by - 2 - ph * 6), 3, 3); }
        g.globalAlpha = 1;
        if (!(c.invuln() && Math.floor(performance.now() / 80) % 2)) g.drawImage(hero, 2 * HF, 0, HF, HF, Math.round(hx - HF * 0.7), Math.round(by - HF * 0.5), Math.round(HF * 1.4), Math.round(HF * 0.5));
      }
      else heroAt(g, hero, 2 + (Math.floor(c.t() * 8) % 2 ? 8 : 0), hx, BY - jump - (theme === 'mines' ? 14 : 0), 34, c.invuln());
    },
  };
}

// =====================================================================
// FLYER: glide between pillars, tap to rise
// =====================================================================
function flyer(th: Theme, hero: HTMLCanvasElement, c: Ctx, theme: string): Mode {
  const GOAL = 5200;
  let x = 0, y = VH / 2, vy = 0, speed = 95, nextCol = 260;
  type Col = { x: number; gap: number; h: number; hit: boolean };
  type Orb = { x: number; y: number; vy: number; kind: 'coin' | 'zap'; hit: boolean; y0: number };
  const cols: Col[] = []; const orbs: Orb[] = [];
  const bolts: { x: number; t: number }[] = [];
  return {
    lives: 3,
    help: '▲ / Space to rise (tap it again and again) · let go to sink',
    progress: () => x / GOAL,
    update(dt, i) {
      speed = Math.min(135, 95 + x / 120);
      x += speed * dt;
      if (i.tapUp) vy = -175;
      if (i.up) vy -= 120 * dt; // holding helps a little
      vy = Math.min(220, vy + 480 * dt);
      y += vy * dt;
      if (y < 16) { y = 16; vy = 40; }
      if (y > VH - 22) { y = VH - 30; vy = -170; c.hurt(); }
      if (x + VW > nextCol) {
        const gap = Math.max(78, 112 - x / 120), h = 40 + Math.random() * (VH - 80 - gap);
        cols.push({ x: nextCol, gap, h, hit: false });
        if (Math.random() < 0.7) orbs.push({ x: nextCol, y: h + gap / 2, y0: h + gap / 2, vy: 0, kind: 'coin', hit: false });
        if (x > 900 && Math.random() < 0.45) orbs.push({ x: nextCol + 85, y: 40 + Math.random() * (VH - 80), y0: 0, vy: (Math.random() < 0.5 ? -1 : 1) * 40, kind: 'zap', hit: false });
        nextCol += 175 + Math.random() * 40;
      }
      const hx = x + 110;
      for (const cl of cols) {
        if (cl.hit || hx + 6 < cl.x - 13 || hx - 6 > cl.x + 13) continue;
        if (y - 10 < cl.h || y > cl.h + cl.gap) { cl.hit = true; c.hurt(); }
      }
      for (const o of orbs) {
        if (o.kind === 'zap') { o.y += o.vy * dt; if (o.y < 30 || o.y > VH - 40) o.vy *= -1; }
        if (o.hit || Math.abs(o.x - hx) > 10 || Math.abs(o.y - (y - 6)) > 12) continue;
        o.hit = true; if (o.kind === 'coin') c.coin(); else c.hurt();
      }
      if (theme === 'storm' && Math.random() < dt * 0.6) bolts.push({ x: x + 80 + Math.random() * 380, t: 0.25 });
      for (const b of bolts) b.t -= dt;
      for (let k = bolts.length - 1; k >= 0; k--) if (bolts[k].t <= 0) bolts.splice(k, 1);
      while (cols.length && cols[0].x < x - 40) cols.shift();
      while (orbs.length && orbs[0].x < x - 40) orbs.shift();
    },
    draw(g) {
      sky(g, th);
      const t = c.t();
      // far layer
      g.fillStyle = th.far;
      for (let k = 0; k < 10; k++) { const bx = k * 60 - ((x * 0.25) % 60); if (theme === 'storm') { g.beginPath(); g.ellipse(bx + 30, 60 + (k * 37) % 50, 40, 16, 0, 0, Math.PI * 2); g.fill(); } else { g.beginPath(); g.moveTo(bx, 0); g.lineTo(bx + 30, 40 + (k * 31) % 40); g.lineTo(bx + 60, 0); g.fill(); g.beginPath(); g.moveTo(bx, VH); g.lineTo(bx + 30, VH - 40 - (k * 23) % 40); g.lineTo(bx + 60, VH); g.fill(); } }
      for (const b of bolts) { g.globalAlpha = b.t * 3; g.fillStyle = '#fff8c0'; g.fillRect(0, 0, VW, VH); g.globalAlpha = Math.min(1, b.t * 4); g.strokeStyle = '#fff4a0'; g.lineWidth = 2; g.beginPath(); let bx = b.x - x, by = 0; g.moveTo(bx, by); while (by < VH) { bx += (Math.random() - 0.5) * 30; by += 20; g.lineTo(bx, by); } g.stroke(); g.globalAlpha = 1; }
      // columns
      for (const cl of cols) {
        const cx = cl.x - x;
        if (theme === 'caverns') {
          g.fillStyle = '#151018';
          g.beginPath(); g.moveTo(cx - 15, 0); g.lineTo(cx + 15, 0); g.lineTo(cx + 3, cl.h + 1); g.lineTo(cx - 3, cl.h + 1); g.fill();
          g.beginPath(); g.moveTo(cx - 15, VH); g.lineTo(cx + 15, VH); g.lineTo(cx + 3, cl.h + cl.gap - 1); g.lineTo(cx - 3, cl.h + cl.gap - 1); g.fill();
          g.fillStyle = th.ground;
          g.beginPath(); g.moveTo(cx - 13, 0); g.lineTo(cx + 13, 0); g.lineTo(cx + 2, cl.h); g.lineTo(cx - 2, cl.h); g.fill();
          g.beginPath(); g.moveTo(cx - 13, VH); g.lineTo(cx + 13, VH); g.lineTo(cx + 2, cl.h + cl.gap); g.lineTo(cx - 2, cl.h + cl.gap); g.fill();
          g.fillStyle = th.accent; g.fillRect(cx - 6, 0, 2, cl.h * 0.6); g.fillRect(cx - 6, cl.h + cl.gap + 10, 2, VH);
        } else {
          for (const [y0, y1] of [[0, cl.h], [cl.h + cl.gap, VH]]) {
            for (let yy = y0; yy < y1; yy += 12) { g.fillStyle = '#151018'; g.beginPath(); g.ellipse(cx, yy + 6, 18, 9, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = (yy / 12) % 2 ? th.ground : th.mid; g.beginPath(); g.ellipse(cx, yy + 6, 16, 8, 0, 0, Math.PI * 2); g.fill(); }
          }
          if (Math.floor(t * 6 + cl.x) % 7 === 0) { g.strokeStyle = th.accent; g.beginPath(); g.moveTo(cx - 6, cl.h - 20); g.lineTo(cx + 4, cl.h - 10); g.lineTo(cx - 2, cl.h); g.stroke(); }
        }
      }
      for (const o of orbs) {
        if (o.hit) continue;
        const ox = o.x - x;
        if (o.kind === 'coin') coinAt(g, th, ox, o.y, 1, t + o.x);
        else { g.fillStyle = '#151018'; g.beginPath(); g.arc(ox, o.y, 7, 0, Math.PI * 2); g.fill(); g.fillStyle = theme === 'storm' ? '#fff4a0' : '#e8f8ff'; g.beginPath(); g.arc(ox, o.y, 5, 0, Math.PI * 2); g.fill(); g.fillStyle = theme === 'storm' ? '#f0c040' : '#60e0ff'; g.fillRect(ox - 1, o.y - 9 - Math.sin(t * 12) * 2, 2, 4); g.fillRect(ox - 1, o.y + 5 + Math.sin(t * 12) * 2, 2, 4); }
      }
      // the glider and its pilot
      const hx = 110, tilt = Math.max(-0.4, Math.min(0.5, vy / 400));
      g.save(); g.translate(hx, y - 14); g.rotate(tilt);
      g.fillStyle = '#151018'; g.beginPath(); g.moveTo(-20, 1); g.lineTo(18, -3); g.lineTo(0, -9); g.fill();
      g.fillStyle = theme === 'storm' ? '#c0392b' : '#e8f8ff'; g.beginPath(); g.moveTo(-18, 0); g.lineTo(16, -3); g.lineTo(0, -7); g.fill();
      g.restore();
      heroAt(g, hero, 4, hx, y + 4, 22, c.invuln());
    },
  };
}

// =====================================================================
// CLIMBER: bounce upward from platform to platform (sides wrap around)
// =====================================================================
function climber(th: Theme, hero: HTMLCanvasElement, c: Ctx, theme: string): Mode {
  const L = VW / 2 - 120, R = VW / 2 + 120, GOAL = 3200;
  type Plat = { x: number; y: number; w: number; kind: 'n' | 'move' | 'crumble' | 'spring'; vx: number; gone: boolean; born: number; col: string };
  type Drop = { x: number; y: number; vy: number };
  const plats: Plat[] = []; const drops: Drop[] = [];
  const BOOKS = ['#8a3a3a', '#3a6a8a', '#4a7a3a', '#8a6a2a', '#6a3a7a'];
  let px = VW / 2, py = 0, vx = 0, vy = -380, camY = -VH + 60, top = 0, best = 0, face = 4;
  const add = (y: number) => {
    const r = Math.random(), h = Math.max(0, -y);
    const kind: Plat['kind'] = h > 400 && r < 0.18 ? 'move' : h > 700 && r < 0.32 ? 'crumble' : r > 0.93 ? 'spring' : 'n';
    plats.push({ x: L + 8 + Math.random() * (R - L - 56), y, w: 40, kind, vx: kind === 'move' ? (Math.random() < 0.5 ? -40 : 40) : 0, gone: false, born: c.t(), col: BOOKS[Math.floor(Math.random() * BOOKS.length)] });
  };
  plats.push({ x: VW / 2 - 30, y: 10, w: 60, kind: 'n', vx: 0, gone: false, born: -9, col: BOOKS[0] });
  for (top = -40; top > -VH * 1.5; top -= 48 + Math.random() * 18) add(top);
  return {
    lives: 3,
    help: '◀ ▶ steer · you bounce on your own · the sides wrap around',
    progress: () => best / GOAL,
    update(dt, i) {
      const dir = (i.left ? -1 : 0) + (i.right ? 1 : 0);
      if (dir) face = dir < 0 ? 6 : 4;
      vx += (dir * 220 - vx) * Math.min(1, dt * 8);
      px += vx * dt;
      if (px < L - 6) px = R + 6; if (px > R + 6) px = L - 6;
      const prevY = py;
      vy = Math.min(420, vy + 760 * dt);
      py += vy * dt;
      for (const p of plats) {
        if (p.gone) continue;
        if (p.kind === 'move') { p.x += p.vx * dt; if (p.x < L + 2 || p.x + p.w > R - 2) p.vx *= -1; }
        if (vy > 0 && prevY <= p.y && py >= p.y && px > p.x - 4 && px < p.x + p.w + 4) {
          py = p.y; vy = p.kind === 'spring' ? -620 : -400;
          if (p.kind === 'crumble') p.gone = true;
        }
      }
      best = Math.max(best, -py);
      // camera follows upward only
      camY = Math.min(camY, py - VH * 0.55);
      while (top > camY - 60) { top -= Math.min(78, 46 + Math.random() * 20 + best / 300); add(top); }
      for (let k = plats.length - 1; k >= 0; k--) if (plats[k].y > camY + VH + 40) plats.splice(k, 1);
      // falling hazards
      if (best > 300 && Math.random() < dt * Math.min(0.9, 0.25 + best / 4000)) drops.push({ x: L + 10 + Math.random() * (R - L - 20), y: camY - 10, vy: 90 });
      for (const d of drops) { d.y += d.vy * dt; if (Math.abs(d.x - px) < 9 && Math.abs(d.y - (py - 10)) < 12) { d.y = 1e9; c.hurt(); } }
      for (let k = drops.length - 1; k >= 0; k--) if (drops[k].y > camY + VH + 20) drops.splice(k, 1);
      // fell off the bottom: lose a life, land on a fresh platform
      if (py > camY + VH + 10) {
        c.hurt();
        const y = camY + VH - 50;
        plats.push({ x: px - 25, y, w: 50, kind: 'n', vx: 0, gone: false, born: c.t(), col: BOOKS[1] });
        py = y - 1; vy = -440;
      }
    },
    draw(g) {
      sky(g, th);
      const t = c.t();
      if (theme === 'spire') {
        g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1;
        for (let gx = 0; gx < VW; gx += 16) { g.beginPath(); g.moveTo(gx + 0.5, 0); g.lineTo(gx + 0.5, VH); g.stroke(); }
        for (let gy = -((camY * 0.5) % 16 + 16) % 16; gy < VH; gy += 16) { g.beginPath(); g.moveTo(0, gy + 0.5); g.lineTo(VW, gy + 0.5); g.stroke(); }
      }
      // tower walls
      for (const [x0, x1] of [[0, L - 4], [R + 4, VW]]) {
        g.fillStyle = th.far; g.fillRect(x0, 0, x1 - x0, VH);
        const off = ((-camY * 0.8) % 24 + 24) % 24;
        for (let yy = -24 + off; yy < VH; yy += 24) {
          if (theme === 'stacks') for (let bx = x0 + 4; bx < x1 - 6; bx += 7) { g.fillStyle = BOOKS[Math.abs(Math.floor(bx * 7 + yy * 3 - camY)) % BOOKS.length]; g.fillRect(bx, yy + 4, 5, 18); }
          else { g.strokeStyle = 'rgba(255,255,255,.45)'; g.strokeRect(x0 + 6.5, yy + 4.5, x1 - x0 - 13, 16); }
          g.fillStyle = th.mid; g.fillRect(x0, yy + 22, x1 - x0, 2);
        }
      }
      g.fillStyle = '#151018'; g.fillRect(L - 4, 0, 2, VH); g.fillRect(R + 2, 0, 2, VH);
      for (const p of plats) {
        if (p.gone) continue;
        const y = p.y - camY, fade = Math.min(1, (t - p.born) * 3 + 0.2);
        g.globalAlpha = theme === 'spire' ? fade : 1;
        if (theme === 'stacks') { box(g, p.x, y, p.w, 7, p.kind === 'crumble' ? '#6a6070' : p.col, '#151018'); g.fillStyle = '#e8c170'; g.fillRect(p.x + 3, y + 2, p.w - 6, 1); }
        else { box(g, p.x, y, p.w, 5, p.kind === 'crumble' ? '#9ab0d8' : '#ffffff', th.groundD); g.fillStyle = '#2a5290'; for (let k = 4; k < p.w; k += 8) g.fillRect(p.x + k, y + 1, 1, 3); }
        if (p.kind === 'crumble') { g.fillStyle = '#151018'; g.fillRect(p.x + p.w / 2, y, 1, 6); }
        if (p.kind === 'spring') { box(g, p.x + p.w / 2 - 5, y - 6, 10, 6, th.accent, th.groundD); }
        if (p.kind === 'move') { g.fillStyle = th.accent; g.fillRect(p.x - 3, y + 2, 2, 2); g.fillRect(p.x + p.w + 1, y + 2, 2, 2); }
        g.globalAlpha = 1;
      }
      for (const d of drops) {
        const y = d.y - camY;
        if (theme === 'stacks') { g.fillStyle = '#151018'; g.beginPath(); g.arc(d.x, y, 5, 0, Math.PI * 2); g.fill(); g.fillStyle = '#3a2a6a'; g.beginPath(); g.arc(d.x, y, 4, 0, Math.PI * 2); g.fill(); g.fillRect(d.x - 1, y - 8, 2, 5); }
        else box(g, d.x - 6, y - 4, 12, 7, '#ff8a8a', '#a02a2a');
      }
      heroAt(g, hero, face + (vy < 0 ? 0 : 8), px, py - camY + 1, 22, c.invuln());
      g.fillStyle = th.accent; g.font = '600 9px Inter, sans-serif'; g.textAlign = 'right';
      g.fillText(`${Math.floor(best / 10)} / ${GOAL / 10} m`, R - 4, 14);
    },
  };
}

// =====================================================================
// PLATFORMER: run and jump to the end; vents, presses, conveyors, walkers
// =====================================================================
function buildLevel(theme: string): string[] {
  const W = 160, H = 17;
  const g: string[][] = Array.from({ length: H }, () => Array(W).fill('.'));
  const ground = (x0: number, x1: number, top: number, ch = '#') => { for (let x = x0; x <= x1; x++) for (let y = top; y < H; y++) g[y][x] = ch; };
  const plat = (x0: number, x1: number, y: number, ch = '=') => { for (let x = x0; x <= x1; x++) g[y][x] = ch; };
  const put = (x: number, y: number, ch: string) => { g[y][x] = ch; };
  const pool = (x0: number, x1: number) => { for (let x = x0; x <= x1; x++) { g[15][x] = '~'; g[16][x] = '#'; } };
  if (theme === 'pipes') {
    ground(0, 14, 13); put(2, 12, 'P'); for (let x = 6; x < 12; x += 2) put(x, 10, 'o');
    ground(18, 31, 13); put(23, 12, '^'); put(24, 12, '^'); put(28, 12, 'm');
    ground(32, 41, 13); put(35, 12, 'v'); put(39, 12, 'v');
    ground(42, 50, 11); put(45, 10, 'C');
    pool(51, 71); plat(53, 55, 11); plat(58, 60, 10); put(59, 8, 'o'); plat(63, 65, 11); plat(68, 70, 11);
    ground(72, 86, 12); put(77, 11, 'm'); put(81, 11, '^'); put(82, 11, '^'); put(84, 9, 'o');
    ground(87, 96, 12); put(88, 11, 'C'); put(91, 11, 'v'); put(94, 11, 'v');
    ground(97, 101, 10); ground(104, 109, 9); put(106, 7, 'o');
    ground(110, 127, 12); put(114, 11, 'm'); put(118, 11, '^'); put(122, 11, 'm');
    ground(128, 137, 12); put(130, 11, 'C'); put(134, 11, 'v');
    pool(138, 141); plat(139, 140, 10);
    ground(142, 159, 12); put(150, 11, 'G');
  } else {
    ground(0, 12, 13); put(2, 12, 'P');
    plat(13, 20, 13, '>'); for (let y = 14; y < H; y++) for (let x = 13; x <= 20; x++) g[y][x] = '#';
    ground(21, 28, 13); put(25, 12, 'm');
    pool(29, 33); plat(30, 32, 11, '>');
    ground(34, 44, 12); put(36, 11, 'C'); put(40, 11, 'v'); put(41, 9, 'o');
    plat(45, 56, 12, '<'); for (let y = 13; y < H; y++) for (let x = 45; x <= 56; x++) g[y][x] = '#'; put(50, 11, '^');
    ground(57, 64, 12); put(60, 11, 'm');
    pool(65, 80); plat(66, 68, 11, '>'); plat(71, 73, 10, '>'); put(72, 8, 'o'); plat(76, 78, 11, '<');
    ground(81, 92, 12); put(83, 11, 'C'); put(87, 11, 'v'); put(90, 11, 'v');
    ground(93, 98, 10); plat(99, 108, 10, '>'); for (let y = 11; y < H; y++) for (let x = 99; x <= 108; x++) g[y][x] = '#'; put(103, 9, '^'); put(104, 9, '^');
    ground(109, 122, 12); put(112, 11, 'm'); put(117, 11, 'm'); put(120, 9, 'o');
    ground(123, 132, 12); put(125, 11, 'C'); put(129, 11, 'v');
    pool(133, 136); plat(134, 135, 10, '<');
    ground(137, 159, 12); put(141, 11, 'm'); put(150, 11, 'G');
  }
  return g.map(r => r.join(''));
}

function platformer(th: Theme, hero: HTMLCanvasElement, c: Ctx, theme: string): Mode {
  const TS = 16, GRAV = 980, JUMP = 345, RUN = 115, MAXFALL = 420;
  const LV = buildLevel(theme), rows = LV.length, cols = LV[0].length;
  const at = (cx: number, cy: number) => LV[cy]?.[cx] ?? '.';
  const solid = (cx: number, cy: number) => '#=<>'.includes(at(cx, cy)) && at(cx, cy) !== '.';
  let start = { x: 40, y: 200 }, goal = { x: cols * TS - 40, y: 0 };
  const checkpoints: { x: number; y: number; lit: boolean }[] = [];
  const walkers: { x: number; y: number; vx: number; dead: boolean }[] = [];
  const vents: { x: number; y: number; ph: number }[] = [];
  const coins: { x: number; y: number; got: boolean }[] = [];
  LV.forEach((row, cy) => [...row].forEach((ch, cx) => {
    const x = cx * TS + 8, y = cy * TS + TS;
    if (ch === 'P') start = { x, y };
    else if (ch === 'G') goal = { x, y };
    else if (ch === 'C') checkpoints.push({ x, y, lit: false });
    else if (ch === 'm') walkers.push({ x, y, vx: 26, dead: false });
    else if (ch === 'v') vents.push({ x, y, ph: (cx * 0.37) % 3 });
    else if (ch === 'o') coins.push({ x, y: y - 8, got: false });
  }));
  const P = { x: start.x, y: start.y, vx: 0, vy: 0, ground: false, face: 4 };
  // no saving: lanterns are only lights now. A hit puts you back on the last safe ground you stood on.
  let spawn = { ...start }, safeT = 0, camX = 0, won = false, coyote = 0, buffer = 0;
  const respawn = () => { P.x = spawn.x; P.y = spawn.y; P.vx = 0; P.vy = 0; };
  const hurt = () => { if (c.invuln()) return; c.hurt(); respawn(); };
  const ventOn = (v: { ph: number }) => { const k = (c.t() + v.ph) % 3; return k > 1.6 && k < 2.8; };
  const ventWarn = (v: { ph: number }) => { const k = (c.t() + v.ph) % 3; return k > 1.1 && k <= 1.6; };
  return {
    lives: 5,
    help: '◀ ▶ run · ▲ / Space jump · stomp the walkers',
    progress: () => won ? 1 : Math.min(0.99, Math.max(0, (P.x - start.x) / (goal.x - start.x))),
    update(dt, i) {
      const dir = (i.left ? -1 : 0) + (i.right ? 1 : 0);
      if (dir) P.face = dir < 0 ? 6 : 4;
      // conveyor push
      const under = at(Math.floor(P.x / TS), Math.floor((P.y + 1) / TS));
      const belt = P.ground ? (under === '>' ? 55 : under === '<' ? -55 : 0) : 0;
      P.vx = dir * RUN + belt;
      coyote = P.ground ? 0.1 : Math.max(0, coyote - dt);
      buffer = i.tapUp ? 0.12 : Math.max(0, buffer - dt);
      if (buffer > 0 && coyote > 0) { P.vy = -JUMP; coyote = 0; buffer = 0; }
      if (!i.up && P.vy < -120) P.vy = -120; // short hop when released early
      P.vy = Math.min(MAXFALL, P.vy + GRAV * dt);
      // move x
      P.x += P.vx * dt;
      for (const yy of [P.y - 2, P.y - 12]) {
        const cy = Math.floor(yy / TS);
        if (P.vx > 0 && solid(Math.floor((P.x + 5) / TS), cy)) P.x = Math.floor((P.x + 5) / TS) * TS - 5.01;
        if (P.vx < 0 && solid(Math.floor((P.x - 5) / TS), cy)) P.x = Math.floor((P.x - 5) / TS) * TS + TS + 5.01;
      }
      P.x = Math.max(6, P.x);
      // move y
      P.y += P.vy * dt; P.ground = false;
      for (const xx of [P.x - 4, P.x + 4]) {
        const cx = Math.floor(xx / TS);
        if (P.vy >= 0 && solid(cx, Math.floor(P.y / TS))) { P.y = Math.floor(P.y / TS) * TS; P.vy = 0; P.ground = true; }
        else if (P.vy < 0 && solid(cx, Math.floor((P.y - 14) / TS))) { P.y = Math.floor((P.y - 14) / TS) * TS + TS + 14; P.vy = 0; }
      }
      // hazards
      const feet = at(Math.floor(P.x / TS), Math.floor((P.y - 3) / TS));
      if (feet === '^' || feet === '~') hurt();
      if (P.y > rows * TS + 20) hurt();
      for (const v of vents) if (ventOn(v) && Math.abs(P.x - v.x) < 9 && P.y > v.y - 56 && P.y - 14 < v.y) hurt();
      for (const w of walkers) {
        if (w.dead) continue;
        const nx = w.x + w.vx * dt, cx = Math.floor((nx + Math.sign(w.vx) * 6) / TS), cy = Math.floor((w.y - 4) / TS);
        if (solid(cx, cy) || !solid(cx, cy + 1) || at(cx, cy) === '^') w.vx *= -1; else w.x = nx;
        if (Math.abs(P.x - w.x) < 11 && Math.abs(P.y - w.y) < 14) {
          if (P.vy > 40 && P.y < w.y - 4) { w.dead = true; P.vy = -260; c.coin(); }
          else hurt();
        }
      }
      for (const k of checkpoints) if (!k.lit && Math.abs(P.x - k.x) < 12 && Math.abs(P.y - k.y) < 20) k.lit = true;
      // remember where you last stood safely (on solid ground, nothing harmful underfoot) for a moment
      safeT += dt;
      if (P.ground && safeT > 0.5) {
        const fx = Math.floor(P.x / TS), fy = Math.floor((P.y - 1) / TS);
        if (at(fx, fy) !== '^' && at(fx, fy + 1) !== '^' && solid(fx, fy + 1) && !vents.some(v => Math.abs(v.x - P.x) < 24)) { spawn = { x: P.x, y: P.y }; safeT = 0; }
      }
      for (const o of coins) if (!o.got && Math.abs(P.x - o.x) < 10 && Math.abs(P.y - 8 - o.y) < 14) { o.got = true; c.coin(); }
      if (Math.abs(P.x - goal.x) < 12 && Math.abs(P.y - goal.y) < 24) won = true;
      camX = Math.max(0, Math.min(cols * TS - VW, P.x - VW * 0.4));
    },
    draw(g) {
      sky(g, th);
      const t = c.t(), oy = VH - rows * TS;
      // background: big pipes or smokestacks
      for (let k = 0; k < 14; k++) {
        const bx = k * 70 - ((camX * 0.3) % 70);
        if (theme === 'pipes') { g.fillStyle = th.far; g.fillRect(bx, 0, 18, VH); g.fillStyle = th.mid; g.fillRect(bx + 3, 0, 4, VH); g.fillRect(bx - 4, 60 + (k * 29) % 90, 26, 8); }
        else { g.fillStyle = th.far; g.fillRect(bx + 10, 70 + (k * 31) % 50, 20, VH); g.fillStyle = 'rgba(120,90,70,.25)'; g.beginPath(); g.arc(bx + 20 + Math.sin(t + k) * 4, 60 + (k * 31) % 50 - ((t * 10 + k * 7) % 40), 9, 0, Math.PI * 2); g.fill(); }
      }
      g.save(); g.translate(-Math.round(camX), oy);
      const c0 = Math.floor(camX / TS), c1 = c0 + Math.ceil(VW / TS) + 1;
      for (let cy = 0; cy < rows; cy++) for (let cx = c0; cx <= c1; cx++) {
        const ch = at(cx, cy), x = cx * TS, y = cy * TS;
        if (ch === '#') {
          const topEdge = !solid(cx, cy - 1);
          g.fillStyle = th.groundD; g.fillRect(x, y, TS, TS);
          g.fillStyle = th.ground; g.fillRect(x + 1, y + (topEdge ? 3 : 1), TS - 2, TS - (topEdge ? 4 : 2));
          if (topEdge) { g.fillStyle = theme === 'pipes' ? th.accent : th.hazard; g.fillRect(x, y, TS, 2); }
          g.fillStyle = th.groundD; g.fillRect(x + 3, y + 6, 2, 2); g.fillRect(x + 11, y + 12, 2, 2);
        } else if (ch === '=') { g.fillStyle = '#151018'; g.fillRect(x, y, TS, 6); g.fillStyle = th.ground; g.fillRect(x, y + 1, TS, 4); g.fillStyle = th.accent; g.fillRect(x, y + 1, TS, 1); }
        else if (ch === '>' || ch === '<') {
          g.fillStyle = '#151018'; g.fillRect(x, y, TS, TS); g.fillStyle = '#3a3a42'; g.fillRect(x, y + 1, TS, 6);
          const off = Math.floor((t * 40 * (ch === '>' ? 1 : -1)) % 8 + 8) % 8;
          g.fillStyle = th.accent; for (let k = -8; k < TS; k += 8) g.fillRect(x + k + off, y + 3, 3, 2);
          g.fillStyle = th.groundD; g.fillRect(x, y + 8, TS, 8);
        } else if (ch === '^') { g.fillStyle = '#151018'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x + k * 4, y + TS); g.lineTo(x + k * 4 + 2, y + 6); g.lineTo(x + k * 4 + 4, y + TS); g.fill(); } g.fillStyle = '#c8ccd8'; for (let k = 0; k < 4; k++) g.fillRect(x + k * 4 + 2, y + 8, 1, 7); }
        else if (ch === '~') { g.fillStyle = th.hazardD; g.fillRect(x, y + 2, TS, TS - 2); g.fillStyle = th.hazard; g.fillRect(x, y + 2 + Math.sin(t * 4 + cx) * 1.5, TS, 4); }
      }
      for (const v of vents) {
        g.fillStyle = '#151018'; g.fillRect(v.x - 7, v.y - 4, 14, 4); g.fillStyle = '#6a6a72'; g.fillRect(v.x - 6, v.y - 3, 12, 2);
        if (ventWarn(v)) { g.fillStyle = th.hazard; g.fillRect(v.x - 2 + Math.sin(t * 40) * 2, v.y - 7, 4, 3); }
        if (ventOn(v)) for (let k = 0; k < 10; k++) { g.globalAlpha = 0.5 + Math.random() * 0.4; g.fillStyle = theme === 'pipes' ? '#e8f0f8' : th.hazard; g.beginPath(); g.arc(v.x + (Math.random() - 0.5) * 10, v.y - 6 - k * 5, 4 + Math.random() * 3, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }
      }
      for (const k of checkpoints) { g.fillStyle = '#151018'; g.fillRect(k.x - 1, k.y - 22, 2, 22); g.fillStyle = k.lit ? th.accent : '#5a5468'; g.fillRect(k.x - 4, k.y - 28, 8, 7); if (k.lit) { g.globalAlpha = 0.3; g.beginPath(); g.arc(k.x, k.y - 24, 10, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; } }
      for (const o of coins) if (!o.got) coinAt(g, th, o.x, o.y, 1, t + o.x);
      for (const w of walkers) {
        if (w.dead) continue;
        box(g, w.x - 7, w.y - 12, 14, 12, theme === 'pipes' ? '#8a5a3a' : '#5a5a62', '#151018');
        g.fillStyle = th.hazard; g.fillRect(w.x + (w.vx > 0 ? 1 : -5), w.y - 9, 4, 3);
        g.fillStyle = '#151018'; g.fillRect(w.x - 6, w.y - 1, 3, 1 + (Math.floor(t * 8) % 2)); g.fillRect(w.x + 3, w.y - 1, 3, 2 - (Math.floor(t * 8) % 2));
      }
      // the exit
      g.fillStyle = '#151018'; g.fillRect(goal.x - 11, goal.y - 34, 22, 34); g.fillStyle = th.accent; g.globalAlpha = 0.5 + 0.3 * Math.sin(t * 3); g.fillRect(goal.x - 9, goal.y - 32, 18, 32); g.globalAlpha = 1;
      heroAt(g, hero, P.face + (Math.abs(P.vx) > 10 && P.ground && Math.floor(t * 8) % 2 ? 8 : 0), P.x, P.y + 1, 16, c.invuln());
      g.restore();
    },
  };
}
