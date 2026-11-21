// The Eternal City of Legacy: a side-scrolling rooftop run under a false night sky.
// Runs in its own overlay; World supplies callbacks for the warden fights and the boss.
import { layer, closeLayer, esc, toast } from '../ui/overlay';
import { LEVEL } from './level';
import { isTouch } from '../ui/touch';

const TS = 16, VW = 480, VH = 272;
const GRAV = 980, JUMP = 345, RUN = 115, MAXFALL = 420;

export interface CityHooks {
  hero: HTMLCanvasElement;
  wardenImg: (id: string) => HTMLImageElement | undefined;
  monsterImg: (id: string) => HTMLImageElement | undefined;
  beaten: Record<string, boolean>;
  /** fight a warden; resolves 'win' | 'lose' | 'fled' */
  warden: (id: string) => Promise<string>;
  /** the final fight; resolves 'win' | 'lose' | 'fled' */
  boss: () => Promise<string>;
  /** the old chest under the hammer: already opened on an earlier visit? */
  chestOpened: boolean;
  /** grant the chest's loot; returns a short line describing it */
  openChest: () => string;
}
export type CityResult = 'left' | 'died' | 'won' | 'roots';

type Ent = { kind: 's' | 'b' | 'f'; x: number; y: number; vx: number; x0: number; t: number; dead: boolean };

export function runCity(h: CityHooks): Promise<CityResult> {
  return new Promise(resolve => {
    const el = layer(`<div class="city-root">
      <canvas class="city-canvas"></canvas>
      <div class="city-hud"><span class="city-title">The Eternal City of Legacy</span><span class="city-info"></span></div>
      <div class="city-prompt"></div>
      <div class="city-pad">
        <div class="city-dpad"><button class="btn" data-k="left">◀</button><button class="btn" data-k="right">▶</button></div>
        <div class="city-act"><button class="btn" data-k="use">E</button><button class="btn primary" data-k="jump">Jump</button></div>
      </div>
      <button class="btn city-leave"><span class="kbd">Esc</span>Leave</button>
    </div>`, 'city-layer');
    const canvas = el.querySelector('canvas') as HTMLCanvasElement;
    const g = canvas.getContext('2d')!;
    const promptEl = el.querySelector('.city-prompt') as HTMLElement;
    const info = el.querySelector('.city-info') as HTMLElement;
    if (!isTouch) (el.querySelector('.city-pad') as HTMLElement).style.display = 'none';

    // ---------- level ----------
    const rows = LEVEL.length, cols = LEVEL[0].length;
    const solid = (cx: number, cy: number) => { const c = LEVEL[cy]?.[cx]; return c === '#' || c === '='; };
    let start = { x: 32, y: 160 };
    const lanterns: { x: number; y: number; lit: boolean }[] = [];
    const ents: Ent[] = [];
    const wardens: { id: string; x: number; y: number }[] = [];
    let gate = { x: 0, y: 0 };
    let chest = null as { x: number; y: number; open: boolean } | null;
    let root = null as { x: number; y: number } | null;
    LEVEL.forEach((row, cy) => [...row].forEach((c, cx) => {
      const x = cx * TS, y = cy * TS;
      if (c === 'P') start = { x: x + 8, y: y + TS };
      else if (c === 'C') lanterns.push({ x: x + 8, y: y + TS, lit: false });
      else if (c === 's' || c === 'b' || c === 'f') ents.push({ kind: c, x: x + 8, y: y + TS, vx: c === 's' ? 28 : 0, x0: x + 8, t: Math.random() * 6, dead: false });
      else if (c === 'W') wardens.push({ id: 'warden-print', x: x + 8, y: y + TS });
      else if (c === 'V') wardens.push({ id: 'warden-div', x: x + 8, y: y + TS });
      else if (c === 'G') gate = { x: x + 8, y: y + TS };
      else if (c === 'T') chest = { x: x + 8, y: y + TS, open: h.chestOpened };
      else if (c === 'R') root = { x: x + 8, y: y + TS };
    }));

    // ---------- the hammer over the chest ----------
    // A pendulum hung from a stone frame. Opening the chest trips the latch: it shudders, then swings
    // left to right through the chest. Anyone still standing there is thrown off the roof.
    // It swings in depth: from far behind the roofs, through the chest, and on toward your face.
    const ARM = 72, HEAD_W = 22, HEAD_H = 15, DZ = 76, REST = -1.2;
    const hammer = chest ? { px: chest.x, py: chest.y - 9 - ARM, ang: REST, vel: 0, state: 'latched' as 'latched' | 'shudder' | 'swing' | 'spent', timer: 0, smashed: false } : null;
    /** z > 0 is toward the viewer; s is the perspective scale (1 in the plane of the roofs) */
    const headPos = () => {
      if (!hammer) return { x: 0, y: 0, z: 0, s: 1 };
      const z = Math.sin(hammer.ang) * ARM, s = 1 / (1 - z / DZ);
      return { x: hammer.px, y: hammer.py + Math.cos(hammer.ang) * ARM, z, s };
    };
    let impact = 0, impactX = 0, impactY = 0;

    // ---------- player ----------
    const P = { x: start.x, y: start.y, vx: 0, vy: 0, w: 10, h: 14, ground: false, face: 1, coyote: 0, buffer: 0, inv: 0, kb: 0, kbvx: 0 };
    let check = { ...start };
    const keys = new Set<string>();
    let paused = false, done = false, camX = 0, t = 0, fade = 1, deaths = 0;
    const startTime = performance.now();

    function boxHits(x: number, y: number, w: number, hgt: number) {
      const x0 = Math.floor((x - w / 2) / TS), x1 = Math.floor((x + w / 2 - 0.01) / TS);
      const y0 = Math.floor((y - hgt) / TS), y1 = Math.floor((y - 0.01) / TS);
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) if (solid(cx, cy)) return true;
      return false;
    }

    function respawn(msg: string) {
      deaths++;
      toast(msg, 1600);
      P.x = check.x; P.y = check.y; P.vx = P.vy = 0; P.inv = 1.2; P.kb = 0; fade = 0.6;
      for (const e of ents) if (e.kind !== 'f') { e.dead = false; e.x = e.x0; }
      if (hammer) { hammer.state = 'latched'; hammer.ang = REST; hammer.vel = 0; hammer.smashed = false; }
    }

    async function fight(fn: () => Promise<string>): Promise<string> {
      paused = true; keys.clear();
      const r = await fn();
      paused = false; last = performance.now();
      return r;
    }

    function near(x: number, y: number, r = 22) { return Math.abs(P.x - x) < r && Math.abs(P.y - y) < 28; }

    async function use() {
      if (root && near(root.x, root.y, 18)) return finish('roots');
      if (chest && !chest.open && near(chest.x, chest.y, 20)) {
        chest.open = true;
        toast(h.openChest(), 3200);
        return;
      }
      const w = wardens.find(w => !h.beaten[w.id] && near(w.x, w.y, 26));
      if (w) {
        const r = await fight(() => h.warden(w.id));
        if (r === 'lose') return finish('died');
        return;
      }
    }

    // ---------- loop ----------
    let last = performance.now(), raf = 0;
    function step(now: number) {
      if (done) return;
      const dt = Math.min(0.033, (now - last) / 1000); last = now;
      if (!paused && !document.hidden) update(dt);
      draw();
      raf = requestAnimationFrame(step);
    }

    function update(dt: number) {
      t += dt; fade = Math.max(0, fade - dt * 1.5); P.inv = Math.max(0, P.inv - dt);
      const dir = (keys.has('left') ? -1 : 0) + (keys.has('right') ? 1 : 0);
      P.vx = dir * RUN; if (dir) P.face = dir;
      if (P.kb > 0) { P.kb -= dt; P.vx = P.kbvx; }
      P.coyote = P.ground ? 0.1 : P.coyote - dt;
      P.buffer -= dt;
      if (P.buffer > 0 && P.coyote > 0) { P.vy = -JUMP; P.buffer = 0; P.coyote = 0; P.ground = false; }
      if (!keys.has('jump') && P.vy < -120) P.vy = -120; // short hop when released early
      P.vy = Math.min(MAXFALL, P.vy + GRAV * dt);
      // horizontal
      let nx = P.x + P.vx * dt;
      if (boxHits(nx, P.y, P.w, P.h)) { nx = P.vx > 0 ? Math.floor((P.x + P.w / 2 + P.vx * dt) / TS) * TS - P.w / 2 - 0.01 : Math.ceil((P.x - P.w / 2 + P.vx * dt) / TS) * TS + P.w / 2 + 0.01; if (boxHits(nx, P.y, P.w, P.h)) nx = P.x; }
      P.x = Math.max(6, Math.min(cols * TS - 6, nx));
      // vertical
      let ny = P.y + P.vy * dt;
      P.ground = false;
      if (boxHits(P.x, ny, P.w, P.h)) {
        if (P.vy > 0) { ny = Math.floor(ny / TS) * TS; P.ground = true; }
        else ny = Math.ceil((ny - P.h) / TS) * TS + P.h;
        P.vy = 0;
      }
      P.y = ny;
      if (P.y > rows * TS + 40) respawn('You fell into the dark between the roofs.');
      // lanterns
      for (const l of lanterns) if (!l.lit && Math.abs(P.x - l.x) < 14 && Math.abs(P.y - l.y) < 20) { l.lit = true; check = { x: l.x, y: l.y }; toast('A spirit lantern flickers to life.', 1500); }
      for (const l of lanterns) if (l.lit && l.x > check.x - 1 && Math.abs(P.x - l.x) < 14) check = { x: l.x, y: l.y };
      // enemies
      for (const e of ents) {
        if (e.dead) continue;
        e.t += dt;
        if (e.kind === 's') {
          const ahead = e.x + Math.sign(e.vx) * 8;
          const cy = Math.floor((e.y - 1) / TS);
          if (solid(Math.floor(ahead / TS), cy) || !solid(Math.floor(ahead / TS), cy + 1)) e.vx = -e.vx;
          e.x += e.vx * dt;
        } else if (e.kind === 'b') { e.x = e.x0 + Math.sin(e.t * 1.3) * 36; e.y += Math.cos(e.t * 2.6) * 0.4; }
        const ew = e.kind === 'f' ? 10 : 12, eh = e.kind === 'f' ? 12 : 12;
        if (Math.abs(P.x - e.x) < (P.w + ew) / 2 && P.y > e.y - eh && P.y - P.h < e.y) {
          if (e.kind !== 'f' && P.vy > 60 && P.y - e.y < -4) { e.dead = true; P.vy = -JUMP * 0.7; toast('The spirit scatters.', 900); }
          else if (P.inv <= 0) { respawn(e.kind === 'f' ? 'The spirit flame burns you.' : 'A spirit drags you back.'); return; }
        }
      }
      // the hammer
      impact = Math.max(0, impact - dt * 0.8);
      if (hammer) {
        const hm = hammer;
        // unseen until it comes: lingering by the chest is enough to wake it (once per life)
        if (hm.state === 'latched' && chest && near(chest.x, chest.y, 22)) { hm.state = 'shudder'; hm.timer = 0.55; hm.smashed = false; }
        if (hm.state === 'shudder') { hm.timer -= dt; if (hm.timer <= 0) { hm.state = 'swing'; hm.vel = 0; hm.timer = 4.2; } }
        else if (hm.state === 'swing') {
          hm.vel += -(GRAV * 1.1 / ARM) * Math.sin(hm.ang) * dt;
          hm.vel *= 1 - 0.18 * dt;
          hm.ang += hm.vel * dt;
          hm.timer -= dt;
          if (hm.timer <= 0) hm.state = 'spent';
          const hp = headPos();
          // passing through the plane of the roofs: anyone at the chest is struck
          if (Math.abs(hp.z) < 12 && Math.abs(hm.vel) > 1 && P.inv <= 0 && P.kb <= 0
            && Math.abs(P.x - hp.x) < 24 && P.y > hp.y - HEAD_H / 2 && P.y - P.h < hp.y + HEAD_H / 2) {
            P.kb = 0.5; P.kbvx = 330; P.vy = -170; P.ground = false;
            toast('The hammer of backward compatibility sends you flying.', 1800);
          }
          // and on its first great swing it slams into the glass between you and the city
          if (!hm.smashed && hm.vel > 0 && hp.s > 5) { hm.smashed = true; impact = 1; const sp = headScreen(); impactX = sp.x; impactY = sp.y; }
        }
      }
      // fog gate
      if (Math.abs(P.x - gate.x) < 10 && Math.abs(P.y - gate.y) < 30) {
        P.x = gate.x - 14;
        void fight(() => h.boss()).then(r => { if (r === 'win') finish('won'); else if (r === 'lose') finish('died'); });
      }
      camX = Math.max(0, Math.min(cols * TS - VW, P.x - VW * 0.4));
      // prompt
      const w = wardens.find(w => !h.beaten[w.id] && near(w.x, w.y, 26));
      const ch = chest && !chest.open && near(chest.x, chest.y, 20);
      const rt = root && near(root.x, root.y, 18);
      promptEl.style.display = w || ch || rt ? 'block' : 'none';
      if (rt) promptEl.innerHTML = '<span class="kbd">E</span>Step into the roots';
      else if (w) promptEl.innerHTML = `<span class="kbd">E</span>Challenge the ${esc(w.id === 'warden-print' ? 'Warden of the Old Print' : 'Warden of Floored Division')}`;
      else if (ch) promptEl.innerHTML = '<span class="kbd">E</span>Open the old chest';
      const beaten = wardens.filter(w => h.beaten[w.id]).length;
      info.textContent = `Lanterns ${lanterns.filter(l => l.lit).length}/${lanterns.length} · Wardens ${beaten}/2`;
    }

    // ---------- drawing ----------
    const stars = Array.from({ length: 90 }, () => ({ x: Math.random() * VW * 2, y: Math.random() * VH * 0.5, s: Math.random() < 0.15 ? 2 : 1, p: Math.random() * 6 }));
    const towers = Array.from({ length: 40 }, (_, i) => ({ x: i * 70 + Math.random() * 40, w: 18 + Math.random() * 30, h: 60 + Math.random() * 110, spire: Math.random() < 0.5 }));
    const castle = makeCastle();
    const aqueduct = makeAqueduct();
    const motes = Array.from({ length: 40 }, () => ({ x: Math.random() * VW, y: Math.random() * VH, v: 4 + Math.random() * 10, p: Math.random() * 6 }));
    function draw() {
      const W = canvas.width, H = canvas.height;
      const sc = Math.max(1, Math.min(W / VW, H / VH));
      const ox = Math.floor((W - VW * sc) / 2), oy = Math.floor((H - VH * sc) / 2);
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#02030a'; g.fillRect(0, 0, W, H);
      g.setTransform(sc, 0, 0, sc, ox, oy); g.imageSmoothingEnabled = false;
      g.save(); g.beginPath(); g.rect(0, 0, VW, VH); g.clip();
      if (impact > 0.5) g.translate((Math.random() - 0.5) * 10 * impact, (Math.random() - 0.5) * 10 * impact);
      else if (hammer?.state === 'shudder') g.translate((Math.random() - 0.5) * 1.5, 0);
      // false night sky
      const sky = g.createLinearGradient(0, 0, 0, VH); sky.addColorStop(0, '#040714'); sky.addColorStop(0.6, '#0a1430'); sky.addColorStop(1, '#14204a');
      g.fillStyle = sky; g.fillRect(0, 0, VW, VH);
      for (const s of stars) { const x = ((s.x - camX * 0.05) % (VW * 2) + VW * 2) % (VW * 2); g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + s.p); g.fillStyle = '#cfe0ff'; g.fillRect(Math.floor(x), Math.floor(s.y), s.s, s.s); }
      g.globalAlpha = 1;
      // the citadel on its cliff, far away (barely moves)
      g.drawImage(castle, Math.floor(250 - camX * 0.06), 12);
      // distant towers (parallax)
      { const layerK = 0.15, col = '#0c1630';
        g.fillStyle = col;
        for (const tw of towers) {
          const x = Math.floor(tw.x * (1 + layerK) - camX * layerK) % (VW + 200) - 100;
          const hh = tw.h * 0.75;
          g.fillRect(x, VH - hh, tw.w, hh);
          if (tw.spire) { g.beginPath(); g.moveTo(x, VH - hh); g.lineTo(x + tw.w / 2, VH - hh - 20); g.lineTo(x + tw.w, VH - hh); g.fill(); }
          g.fillStyle = 'rgba(160,200,255,.14)'; for (let wy = VH - hh + 10; wy < VH - 8; wy += 14) g.fillRect(x + 4, wy, 2, 3); g.fillStyle = col;
        }
      }
      // the aqueduct: two tiers of arches marching across the city
      { const k = 0.32, aw = aqueduct.width;
        const off = ((camX * k) % aw + aw) % aw;
        for (let x = -off; x < VW; x += aw) g.drawImage(aqueduct, Math.floor(x), VH - aqueduct.height);
      }
      // the only warning: grit sifting down over the chest, and a low rumble
      if (hammer && hammer.state === 'shudder') {
        g.fillStyle = 'rgba(200,210,230,.7)';
        for (let k = 0; k < 6; k++) { const fx = hammer.px - camX - 20 + ((k * 37 + Math.floor(t * 50)) % 40), fy = (chest!.y - 70) + ((t * 120 + k * 23) % 60); g.fillRect(Math.floor(fx), Math.floor(fy), 1, 2); }
      }
      // tiles
      const c0 = Math.floor(camX / TS), c1 = Math.min(cols - 1, c0 + Math.ceil(VW / TS) + 1);
      for (let cy = 0; cy < rows; cy++) for (let cx = c0; cx <= c1; cx++) {
        const c = LEVEL[cy][cx], x = cx * TS - Math.floor(camX), y = cy * TS;
        if (c === '#') {
          const top = LEVEL[cy - 1]?.[cx] !== '#';
          g.fillStyle = top ? '#3a4466' : '#1a2038'; g.fillRect(x, y, TS, TS);
          if (top) { g.fillStyle = '#5a6a98'; g.fillRect(x, y, TS, 3); g.fillStyle = '#2a3252'; for (let k = 0; k < 4; k++) g.fillRect(x + k * 4, y + 4 + (k % 2) * 3, 3, 2); }
          else if ((cx + cy) % 3 === 0) { g.fillStyle = `rgba(150,190,255,${0.25 + 0.15 * Math.sin(t + cx)})`; g.fillRect(x + 6, y + 5, 3, 5); }
        } else if (c === '=') { g.fillStyle = '#4a5684'; g.fillRect(x, y, TS, 5); g.fillStyle = '#7a8ac0'; g.fillRect(x, y, TS, 1); g.fillStyle = '#2a3252'; g.fillRect(x + 2, y + 5, 2, 4); g.fillRect(x + 12, y + 5, 2, 4); }
      }
      // lanterns
      for (const l of lanterns) {
        const x = l.x - camX;
        g.fillStyle = '#2a3252'; g.fillRect(x - 1, l.y - 18, 2, 18);
        g.fillStyle = l.lit ? '#9ad8ff' : '#3a4a6a'; g.fillRect(x - 3, l.y - 24, 6, 6);
        if (l.lit) { g.globalAlpha = 0.25 + 0.1 * Math.sin(t * 3); g.fillStyle = '#9ad8ff'; g.beginPath(); g.arc(x, l.y - 21, 12, 0, 7); g.fill(); g.globalAlpha = 1; }
      }
      // the old chest
      if (chest) {
        const x = chest.x - camX, y = chest.y;
        g.fillStyle = '#3a2a1a'; g.fillRect(x - 7, y - 10, 14, 10);
        g.fillStyle = '#6a4a28'; g.fillRect(x - 7, y - 10, 14, 2); g.fillRect(x - 7, y - 5, 14, 1);
        g.fillStyle = '#9ad8ff'; g.fillRect(x - 1, y - 7, 2, 3);
        if (chest.open) { g.fillStyle = '#2a1c10'; g.fillRect(x - 7, y - 14, 14, 4); g.fillStyle = '#6a4a28'; g.fillRect(x - 7, y - 14, 14, 1); }
        else if (Math.sin(t * 3) > 0.6) { g.fillStyle = 'rgba(232,193,112,.7)'; g.fillRect(x + 3 + Math.sin(t * 7) * 2, y - 13, 1, 1); }
      }
      if (hammer && hammer.state === 'swing' && headPos().z < 0) drawHammer(); // still behind the roofs
      // the root door: a dark arch with roots that glow faintly
      if (root) {
        const x = root.x - camX, y = root.y;
        const pulse = 0.45 + 0.25 * Math.sin(t * 2.2);
        g.fillStyle = '#0c0a10'; g.fillRect(x - 6, y - 18, 12, 18); g.fillRect(x - 4, y - 21, 8, 3);
        g.fillStyle = `rgba(120,220,140,${pulse})`;
        for (const [rx, ry, rh] of [[-5, -16, 14], [4, -14, 12], [-2, -19, 6], [1, -8, 8]]) g.fillRect(Math.floor(x + rx), Math.floor(y + ry), 1, rh);
        g.fillRect(x - 5, y - 3, 10, 1);
        g.fillStyle = `rgba(120,220,140,${pulse * 0.35})`; g.fillRect(x - 8, y - 22, 16, 22);
      }
      // wardens
      for (const w of wardens) {
        if (h.beaten[w.id]) continue;
        const img = h.wardenImg(w.id), x = w.x - camX;
        g.globalAlpha = 0.25; g.fillStyle = '#9ad8ff'; g.beginPath(); g.ellipse(x, w.y - 12, 16, 18, 0, 0, 7); g.fill(); g.globalAlpha = 0.9;
        if (img) g.drawImage(img, 0, (Math.floor(t * 4) % 4) * 16, 16, 16, x - 16, w.y - 32 + Math.sin(t * 2) * 2, 32, 32);
        g.globalAlpha = 1;
      }
      // fog gate
      { const x = gate.x - camX; for (let k = 0; k < 10; k++) { g.globalAlpha = 0.15 + 0.1 * Math.sin(t * 2 + k); g.fillStyle = '#cfe8ff'; g.fillRect(x - 6 + Math.sin(t + k) * 3, gate.y - 48 + k * 5, 12, 6); } g.globalAlpha = 1; }
      // enemies
      for (const e of ents) {
        if (e.dead) continue;
        const x = e.x - camX;
        if (e.kind === 'f') {
          for (let k = 0; k < 3; k++) { g.fillStyle = ['#2a6ad0', '#6ab0f0', '#d8f0ff'][k]; const fh = 12 - k * 3 + Math.sin(t * 12 + e.x + k) * 2; g.fillRect(x - 4 + k, e.y - fh, 8 - k * 2, fh); }
        } else {
          const img = h.monsterImg(e.kind === 's' ? 'SkullBlue' : 'BlueBat');
          const col = e.kind === 's' ? (e.vx > 0 ? 3 : 2) : 0;
          g.globalAlpha = 0.9;
          if (img) g.drawImage(img, col * 16, (Math.floor(t * 6) % 4) * 16, 16, 16, x - 8, e.y - 16, 16, 16);
          else { g.fillStyle = '#9ad8ff'; g.fillRect(x - 6, e.y - 12, 12, 12); }
          g.globalAlpha = 1;
        }
      }
      // player (hero sheet: frames 4/5 right, 6/7 left; 8+ for the second half of the walk)
      if (!(P.inv > 0 && Math.floor(t * 12) % 2)) {
        const base = P.face > 0 ? 4 : 6;
        const moving = Math.abs(P.vx) > 1 && P.ground;
        const fr = !P.ground ? base + 1 : moving ? [base, base + 1, base + 8, base + 9][Math.floor(t * 9) % 4] : base;
        g.drawImage(h.hero, fr * 16, 0, 16, 16, Math.floor(P.x - camX - 8), Math.floor(P.y - 16), 16, 16);
      }
      if (hammer && hammer.state === 'swing' && headPos().z >= 0) drawHammer(); // coming at you
      // spirit motes
      for (const m of motes) { m.y -= m.v * 0.016; if (m.y < 0) { m.y = VH; m.x = Math.random() * VW; } g.globalAlpha = 0.4 + 0.4 * Math.sin(t * 3 + m.p); g.fillStyle = '#bfe4ff'; g.fillRect(Math.floor(m.x), Math.floor(m.y), 1, 1); }
      g.globalAlpha = 1;
      if (impact > 0) drawCracks();
      if (fade > 0) { g.fillStyle = `rgba(0,0,0,${fade})`; g.fillRect(0, 0, VW, VH); }
      g.restore();
    }

    /** where the head is drawn: it grows with depth and drifts toward the middle of the screen as it nears */
    function headScreen() {
      const hp = headPos(), hm = hammer!;
      const k = Math.max(0, Math.min(1, (hp.s - 1) / 5));
      let x = hp.x - camX, y = hm.py + (hp.y - hm.py) * hp.s;
      x += (VW / 2 - x) * k * 0.8; y += (VH * 0.45 - y) * k * 0.85;
      if (hm.state === 'shudder') x += Math.sin(t * 60) * 1.5;
      return { x, y, s: hp.s, z: hp.z };
    }
    function drawHammer() {
      const hm = hammer!, sp = headScreen();
      const ax = hm.px - camX, ay = hm.py;
      if (sp.s < 2 && (ax < -120 || ax > VW + 120)) return;
      const w = HEAD_W * sp.s, hh = HEAD_H * sp.s;
      // far away it fades into the dark; close up it is lit by the spirit light
      const shade = Math.max(0, Math.min(1, 0.8 + sp.z / 200));
      // it comes out of the dark: invisible far back, solid by the time it nears the roofs
      const reveal = Math.max(0, Math.min(1, (sp.z + 55) / 30));
      if (reveal <= 0) return;
      g.globalAlpha = reveal;
      // chain, thickening as it comes closer
      g.fillStyle = '#5a5a70';
      const links = 14;
      for (let k = 0; k <= links; k++) {
        const f = k / links, sz = Math.max(1, Math.round(1 + (sp.s - 1) * f * 0.6));
        g.fillRect(Math.floor(ax + (sp.x - ax) * f) - sz / 2, Math.floor(ay + (sp.y - hh / 2 - ay) * f) - sz / 2, sz, sz);
      }
      // motion blur when it rushes toward you
      if (hm.state === 'swing' && Math.abs(hm.vel) > 2 && sp.z > -20) {
        g.globalAlpha = 0.12; g.fillStyle = '#cfe8ff';
        g.fillRect(sp.x - w * 0.4, sp.y - hh * 0.4, w * 0.8, hh * 0.8);
        g.globalAlpha = 1;
      }
      g.save(); g.translate(sp.x, sp.y);
      // a cold glow so it can be seen hanging in the dark before it falls
      g.globalAlpha = (0.18 + 0.08 * Math.sin(t * 3)) * reveal; g.fillStyle = '#9ad8ff';
      g.beginPath(); g.ellipse(0, 0, w * 0.9, hh * 0.95, 0, 0, 7); g.fill();
      g.globalAlpha = shade * reveal;
      g.fillStyle = 'rgba(190,225,255,.8)'; g.fillRect(-w / 2 - 1, -hh / 2 - 1, w + 2, hh + 2);
      g.fillStyle = '#2a2a38'; g.fillRect(-w / 2, -hh / 2, w, hh);
      g.fillStyle = '#4a4a62'; g.fillRect(-w / 2, -hh / 2, w, Math.max(1, hh * 0.16));
      g.fillStyle = '#6a6a88'; g.fillRect(-w / 2 + w * 0.12, -hh / 2, Math.max(1, w * 0.12), hh); g.fillRect(w / 2 - w * 0.24, -hh / 2, Math.max(1, w * 0.12), hh);
      g.fillStyle = '#1a1a26'; g.fillRect(-w / 2, hh / 2 - Math.max(1, hh * 0.14), w, Math.max(1, hh * 0.14));
      g.fillStyle = 'rgba(154,216,255,.55)'; g.fillRect(-w * 0.12, -hh * 0.08, w * 0.24, hh * 0.16);
      g.restore();
      g.globalAlpha = 1;
    }
    // the cracked "glass" where it struck: fixed seed so the cracks do not flicker
    const cracks = Array.from({ length: 11 }, (_, i) => ({ a: (i / 11) * Math.PI * 2 + Math.random() * 0.4, len: 60 + Math.random() * 140, kink: Math.random() * 0.5 - 0.25 }));
    function drawCracks() {
      const a = Math.min(1, impact * 1.4);
      if (impact > 0.85) { g.fillStyle = `rgba(230,240,255,${(impact - 0.85) * 3})`; g.fillRect(0, 0, VW, VH); }
      g.strokeStyle = `rgba(220,235,255,${0.7 * a})`; g.lineWidth = 1;
      g.beginPath();
      for (const c of cracks) {
        const mx = impactX + Math.cos(c.a) * c.len * 0.45, my = impactY + Math.sin(c.a) * c.len * 0.45;
        g.moveTo(impactX, impactY); g.lineTo(mx, my);
        g.lineTo(impactX + Math.cos(c.a + c.kink) * c.len, impactY + Math.sin(c.a + c.kink) * c.len);
      }
      for (const r of [14, 34]) { g.moveTo(impactX + r, impactY); for (let k = 1; k <= 12; k++) { const an = (k / 12) * Math.PI * 2; g.lineTo(impactX + Math.cos(an) * r * (0.85 + 0.3 * ((k * 7) % 3) / 3), impactY + Math.sin(an) * r); } }
      g.stroke();
    }

    function resize() { const r = canvas.getBoundingClientRect(); canvas.width = Math.max(VW, Math.floor(r.width * (window.devicePixelRatio || 1))); canvas.height = Math.max(VH, Math.floor(r.height * (window.devicePixelRatio || 1))); }
    window.addEventListener('resize', resize);

    // ---------- input ----------
    const map: Record<string, string> = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'jump', w: 'jump', ' ': 'jump', e: 'use', enter: 'use' };
    function down(k: string) {
      if (paused) return;
      if (k === 'jump' && !keys.has('jump')) P.buffer = 0.12;
      if (k === 'use') { void use(); return; }
      keys.add(k);
    }
    const onKey = (e: KeyboardEvent) => {
      if (paused) return;
      const k = e.key.toLowerCase();
      if (k === 'escape') { e.preventDefault(); e.stopPropagation(); leave(); return; }
      const m = map[k]; if (!m) return;
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) down(m);
    };
    const onUp = (e: KeyboardEvent) => { const m = map[e.key.toLowerCase()]; if (m) keys.delete(m); };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onUp, true);
    el.querySelectorAll<HTMLButtonElement>('.city-pad [data-k]').forEach(b => {
      b.addEventListener('pointerdown', e => { e.preventDefault(); down(b.dataset.k!); });
      const up = () => keys.delete(b.dataset.k!);
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
    });
    let leaveArm = 0;
    function leave() {
      if (Date.now() - leaveArm < 3000) return finish('left');
      leaveArm = Date.now(); toast('Press Leave again to ride the lift back up. Your lanterns will go dark.', 3000);
    }
    (el.querySelector('.city-leave') as HTMLButtonElement).onclick = leave;

    function finish(r: CityResult) {
      if (done) return;
      done = true; cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onUp, true); window.removeEventListener('resize', resize);
      closeLayer(el);
      void deaths; void startTime;
      resolve(r);
    }

    // a small handle for automated tests
    (window as any).__city = { P, wardens, gate, lanterns, chest, hammer, use, warp(x: number, y: number) { P.x = x; P.y = y; P.vx = P.vy = 0; } };
    requestAnimationFrame(() => { resize(); last = performance.now(); raf = requestAnimationFrame(step); });
  });
}

// ---------- the descent ----------
/** The lift sinks through the shaft, then the cavern opens onto the eternal city. */
export function playDescent(hero: HTMLCanvasElement): Promise<void> {
  return new Promise(resolve => {
    const el = layer(`<div class="city-root"><canvas class="city-canvas"></canvas></div>`, 'city-layer');
    const canvas = el.querySelector('canvas') as HTMLCanvasElement;
    const g = canvas.getContext('2d')!;
    const stars = Array.from({ length: 160 }, () => ({ x: Math.random() * VW, y: Math.random() * VH * 0.55, p: Math.random() * 6 }));
    const towers = Array.from({ length: 26 }, (_, i) => ({ x: i * 20 + Math.random() * 10, w: 8 + Math.random() * 14, h: 20 + Math.random() * 60 }));
    let t0 = performance.now(), raf = 0, done = false;
    // the ride cannot be skipped; keys are swallowed so nothing behind it reacts
    const swallow = (e: KeyboardEvent) => { e.preventDefault(); e.stopPropagation(); };
    const end = () => { if (done) return; done = true; cancelAnimationFrame(raf); window.removeEventListener('keydown', swallow, true); closeLayer(el); resolve(); };
    function frame(now: number) {
      const t = (now - t0) / 1000;
      const r = canvas.getBoundingClientRect(); canvas.width = Math.floor(r.width); canvas.height = Math.floor(r.height);
      const sc = Math.max(1, Math.min(canvas.width / VW, canvas.height / VH)), ox = (canvas.width - VW * sc) / 2, oy = (canvas.height - VH * sc) / 2;
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, canvas.width, canvas.height);
      g.setTransform(sc, 0, 0, sc, ox, oy); g.imageSmoothingEnabled = false;
      g.save(); g.beginPath(); g.rect(0, 0, VW, VH); g.clip();
      const open = Math.max(0, Math.min(1, (t - 3.2) / 2.2)); // 0 in the shaft, 1 fully revealed
      // the cavern behind
      const sky = g.createLinearGradient(0, 0, 0, VH); sky.addColorStop(0, '#03050f'); sky.addColorStop(0.7, '#0c1838'); sky.addColorStop(1, '#1a2a5a');
      g.fillStyle = sky; g.fillRect(0, 0, VW, VH);
      for (const s of stars) { g.globalAlpha = open * (0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + s.p))); g.fillStyle = '#d8e8ff'; g.fillRect(s.x, s.y, 1, 1); }
      g.globalAlpha = open;
      g.fillStyle = '#0a1228';
      for (const tw of towers) { g.fillRect(tw.x * 1.0, VH - tw.h - 10, tw.w, tw.h + 10); g.beginPath(); g.moveTo(tw.x, VH - tw.h - 10); g.lineTo(tw.x + tw.w / 2, VH - tw.h - 24); g.lineTo(tw.x + tw.w, VH - tw.h - 10); g.fill(); }
      g.fillStyle = 'rgba(160,210,255,.35)'; for (const tw of towers) for (let y = VH - tw.h; y < VH - 12; y += 10) g.fillRect(tw.x + 3, y, 1, 2);
      g.globalAlpha = 1;
      // shaft walls slide away as the lift leaves the shaft
      const wallW = 190 * (1 - open);
      const scroll = (t * 140) % 16;
      for (const side of [0, 1]) {
        const x0 = side ? VW - wallW : 0;
        g.fillStyle = '#1a1622'; g.fillRect(x0, 0, wallW, VH);
        g.fillStyle = '#2a2436';
        for (let y = -16 + scroll; y < VH; y += 16) for (let x = 0; x < wallW; x += 24) g.fillRect(x0 + x + ((Math.floor((y - scroll) / 16) % 2) * 12), y, 22, 14);
        // torches passing by
        const ty = ((t * 140) % 180) - 20;
        if (wallW > 20) { g.fillStyle = '#f0a040'; g.fillRect(side ? x0 + 6 : wallW - 10, ty, 4, 6); g.globalAlpha = 0.2; g.beginPath(); g.arc(side ? x0 + 8 : wallW - 8, ty + 3, 16, 0, 7); g.fill(); g.globalAlpha = 1; }
      }
      // the lift and you
      const ly = 150 + open * 40;
      g.fillStyle = '#4a4458'; g.fillRect(VW / 2 - 34, ly, 68, 6);
      g.fillStyle = '#6a6480'; g.fillRect(VW / 2 - 34, ly, 68, 2);
      g.fillStyle = `rgba(154,216,255,${0.4 + 0.3 * Math.sin(t * 4)})`; g.fillRect(VW / 2 - 20, ly + 2, 40, 2);
      g.drawImage(hero, 0, 0, 16, 16, VW / 2 - 16, ly - 32, 32, 32);
      // title
      if (t > 4.6) {
        const a = Math.min(1, (t - 4.6) / 1.2) * (t > 7.6 ? Math.max(0, 1 - (t - 7.6)) : 1);
        g.globalAlpha = a; g.fillStyle = '#e8c170'; g.font = '600 22px Cinzel, Georgia, serif'; g.textAlign = 'center';
        g.fillText('The Eternal City of Legacy', VW / 2, 70);
        g.font = 'italic 11px Georgia, serif'; g.fillStyle = '#cfd8f0'; g.fillText('Code that was never ported still lives down here, under a sky that is not a sky.', VW / 2, 90);
        g.globalAlpha = 1;
      }
      g.restore();
      if (t > 8.6) return end();
      raf = requestAnimationFrame(frame);
    }
    window.addEventListener('keydown', swallow, true);
    raf = requestAnimationFrame(frame);
  });
}

// ---------- backdrop art (drawn once, offscreen) ----------
/** Two tiers of arches with a broken stretch; the arches are cut out so the sky shows through. */
function makeAqueduct(): HTMLCanvasElement {
  const W = 640, H = 172;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const body = '#111d3e', edge = 'rgba(150,190,255,.16)';
  const lowTop = 58, upTop = 22;
  // lower tier: tall arches on piers
  g.fillStyle = body; g.fillRect(0, lowTop, W, H - lowTop);
  // upper tier: a band with small arches, broken in one place
  g.fillRect(0, upTop, 470, lowTop - upTop); g.fillRect(560, upTop, W - 560, lowTop - upTop);
  // the broken stretch: jagged ends
  g.fillRect(470, upTop + 10, 14, lowTop - upTop - 10); g.fillRect(484, upTop + 22, 8, lowTop - upTop - 22);
  g.fillRect(548, upTop + 14, 12, lowTop - upTop - 14);
  // water channel on top
  g.fillRect(0, upTop - 6, 470, 6); g.fillRect(560, upTop - 6, W - 560, 6);
  g.globalCompositeOperation = 'destination-out';
  for (let x = 8; x < W; x += 40) { g.beginPath(); g.moveTo(x, H); g.lineTo(x, lowTop + 26); g.arc(x + 14, lowTop + 26, 14, Math.PI, 0); g.lineTo(x + 28, H); g.closePath(); g.fill(); }
  for (let x = 4; x < W; x += 20) {
    if (x > 462 && x < 566) continue;
    g.beginPath(); g.moveTo(x, lowTop - 2); g.lineTo(x, upTop + 12); g.arc(x + 6, upTop + 12, 6, Math.PI, 0); g.lineTo(x + 12, lowTop - 2); g.closePath(); g.fill();
  }
  g.globalCompositeOperation = 'source-over';
  // moonlit edges and courses of stone
  g.fillStyle = edge;
  g.fillRect(0, upTop - 6, 470, 1); g.fillRect(560, upTop - 6, W - 560, 1);
  g.fillRect(0, lowTop, W, 1);
  for (let x = 8; x < W; x += 40) g.fillRect(x + 28, lowTop + 2, 1, H - lowTop);
  g.fillStyle = 'rgba(0,0,0,.25)';
  for (let y = lowTop + 8; y < H; y += 10) g.fillRect(0, y, W, 1);
  return c;
}

/** A citadel on a sheer cliff: a temple front of Greek columns under a pediment, with two towers. */
function makeCastle(): HTMLCanvasElement {
  const W = 240, H = 262;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  // the cliff: a sheer crag that widens toward the bottom of the cavern
  const crag: [number, number][] = [[0, H], [14, 220], [8, 196], [24, 168], [18, 150], [34, 124], [30, 106], [44, 96], [56, 86],
    [164, 86], [176, 94], [186, 112], [182, 130], [198, 150], [194, 172], [212, 200], [206, 226], [232, H]];
  g.fillStyle = '#0f1a3a';
  g.beginPath(); crag.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill();
  // darker clefts and moonlit ridges
  g.fillStyle = '#0a1230';
  for (const [x, y, w, h] of [[70, 100, 6, 70], [120, 96, 4, 110], [150, 110, 8, 90], [52, 150, 5, 80], [96, 150, 7, 100], [176, 180, 6, 70]]) g.fillRect(x, y, w, h);
  g.strokeStyle = 'rgba(160,200,255,.22)'; g.lineWidth = 1;
  g.beginPath(); crag.slice(0, 9).forEach(([x, y], i) => i ? g.lineTo(x + 0.5, y + 0.5) : g.moveTo(x + 0.5, y + 0.5)); g.stroke();
  g.beginPath(); crag.slice(9).forEach(([x, y], i) => i ? g.lineTo(x - 0.5, y + 0.5) : g.moveTo(x - 0.5, y + 0.5)); g.stroke();
  // a thin waterfall from the aqueduct's source, high on the cliff
  g.fillStyle = 'rgba(154,216,255,.25)'; g.fillRect(186, 112, 2, 150);
  // stylobate (stepped base)
  g.fillStyle = '#1a2850'; g.fillRect(52, 80, 116, 6); g.fillRect(56, 76, 108, 4);
  // two towers behind the temple
  g.fillStyle = '#121e40';
  g.fillRect(48, 22, 18, 54); g.fillRect(154, 30, 18, 46);
  for (const x of [48, 154]) { g.beginPath(); g.moveTo(x - 2, x === 48 ? 22 : 30); g.lineTo(x + 9, x === 48 ? 2 : 12); g.lineTo(x + 20, x === 48 ? 22 : 30); g.fill(); }
  g.fillStyle = 'rgba(180,220,255,.45)'; g.fillRect(55, 34, 3, 5); g.fillRect(161, 42, 3, 5); g.fillRect(55, 52, 3, 5);
  // cella wall behind the columns, with a faint glow in the doorway
  g.fillStyle = '#16224a'; g.fillRect(64, 46, 92, 30);
  g.fillStyle = 'rgba(154,216,255,.35)'; g.fillRect(104, 56, 12, 20);
  // entablature and pediment
  g.fillStyle = '#26366a'; g.fillRect(58, 38, 104, 8);
  g.fillStyle = '#1e2c5a'; g.beginPath(); g.moveTo(56, 38); g.lineTo(110, 20); g.lineTo(164, 38); g.closePath(); g.fill();
  g.fillStyle = 'rgba(190,220,255,.35)'; g.fillRect(58, 38, 104, 1);
  g.beginPath(); g.moveTo(56, 38); g.lineTo(110, 20); g.lineTo(111, 21); g.lineTo(58, 38); g.fill();
  // columns, fluted, with capitals and bases
  for (let i = 0; i < 8; i++) {
    const x = 62 + i * 13;
    g.fillStyle = '#2c3e78'; g.fillRect(x, 46, 6, 30);
    g.fillStyle = 'rgba(200,225,255,.30)'; g.fillRect(x + 1, 46, 1, 30);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 4, 46, 1, 30);
    g.fillStyle = '#34488a'; g.fillRect(x - 1, 45, 8, 2); g.fillRect(x - 1, 75, 8, 1);
  }
  // one fallen column on the steps
  g.fillStyle = '#26366a'; g.fillRect(150, 82, 16, 4);
  return c;
}
