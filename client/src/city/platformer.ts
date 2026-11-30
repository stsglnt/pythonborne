// The Eternal City of Legacy: a side-scrolling rooftop run under a false night sky.
// Runs in its own overlay; World supplies callbacks for the (optional) warden fights.
// No saving: 5 lives, a hit puts you back on the last safe ground, and losing them all starts the run
// over from the beginning. The root door at the far end is the way on to the next land.
import { layer, closeLayer, esc, toast } from '../ui/overlay';
import { HF } from '../art/hero';
import { LEVEL, OLD_WARD_LEVEL } from './level';
import { isTouch } from '../ui/touch';
import { RUN_EVERY, RUN_MAX, RUN_MIN, sampleAt } from '../game/echo';

const TS = 16, VW = 480, VH = 272;
const GRAV = 980, JUMP = 345, RUN = 115, MAXFALL = 420;

export interface CityHooks {
  hero: HTMLCanvasElement;
  wardenImg: (id: string) => HTMLImageElement | undefined;
  monsterImg: (id: string) => HTMLImageElement | undefined;
  beaten: Record<string, boolean>;
  /** fight a warden; resolves 'win' | 'lose' | 'fled' */
  warden: (id: string) => Promise<string>;
  /** the old chest under the hammer: already opened on an earlier visit? */
  chestOpened: boolean;
  /** grant the chest's loot; returns a short line describing it */
  openChest: () => string;
  /** other players' runs of this city, replayed as faint ghosts (arrives whenever the server answers) */
  echoes?: () => Promise<CityEcho[]>;
  /** your own run, handed over when you leave (positions every RUN_EVERY ms) */
  recorded?: (points: number[][]) => void;
  /** a run was shown to you (remembered so it is not picked first next time) */
  seen?: (id?: number) => void;
}
/** someone else's run: their (already pale) hero strip and positions every `every` ms */
export interface CityEcho { id?: number; hero: HTMLCanvasElement; every: number; points: number[][] }
/** 'died' only when a warden fight is lost; falling or being hit never kills you outside */
export type CityResult = 'left' | 'died' | 'roots';
export const CITY_LIVES = 5;

/** what makes one hidden city look and read differently from another; the mechanics stay the same */
export interface CityTheme {
  title: string;
  subtitle: string;
  level: string[];
  /** warden ids for the W and V marks, and their names */
  wardens: { W: string; V: string; names: Record<string, string> };
  sky: [string, string, string];
  star: string;
  roof: { top: string; body: string; edge: string; stud: string; window: string };
  ledge: { top: string; edge: string; leg: string };
  lantern: string;
  flame: [string, string, string];
  enemies: { s: string; b: string };
  mote: string;
  backdrop: 'eternal' | 'oldward';
  /** the trap over the chest, the lamp posts and the chest's glint */
  trap: { kind: 'hammer' | 'bell'; chain: string; body: string; top: string; band: string; glow: string; crack: string };
  post: string; unlit: string; glint: string;
  lines: { fall: string; hammer: string; scatter: string; burn: string; drag: string; leave: string; chest: string };
}
export const ETERNAL_CITY: CityTheme = {
  title: 'The Eternal City of Legacy', subtitle: 'Code that was never ported still lives down here, under a sky that is not a sky.',
  level: LEVEL,
  wardens: { W: 'warden-print', V: 'warden-div', names: { 'warden-print': 'Warden of the Old Print', 'warden-div': 'Warden of Floored Division' } },
  sky: ['#040714', '#0a1430', '#14204a'], star: '#cfe0ff',
  roof: { top: '#3a4466', body: '#1a2038', edge: '#5a6a98', stud: '#2a3252', window: '150,190,255' },
  ledge: { top: '#4a5684', edge: '#7a8ac0', leg: '#2a3252' },
  lantern: '#9ad8ff', flame: ['#2a6ad0', '#6ab0f0', '#d8f0ff'], enemies: { s: 'SkullBlue', b: 'BlueBat' }, mote: '#bfe4ff', backdrop: 'eternal',
  trap: { kind: 'hammer', chain: '#5a5a70', body: '#2a2a38', top: '#4a4a62', band: '#6a6a88', glow: '154,216,255', crack: '220,235,255' }, post: '#2a3252', unlit: '#3a4a6a', glint: '#9ad8ff',
  lines: { fall: 'You fell into the dark between the roofs.', hammer: 'The hammer of backward compatibility sends you flying.',
    scatter: 'The spirit scatters.', burn: 'The spirit flame burns you.', drag: 'A spirit drags you back.', leave: 'Press Leave again to ride the lift back up. Next time you start from the beginning.', chest: 'Open the old chest' },
};
/** the Old Ward under the Lamplit Ward: its own burned roofs under a blood moon */
export const OLD_WARD: CityTheme = {
  title: 'The Old Ward', subtitle: 'An AngularJS quarter that burned and was never rebuilt. Something still feeds on its scopes.',
  level: OLD_WARD_LEVEL,
  wardens: { W: 'warden-digest', V: 'warden-bind', names: { 'warden-digest': 'Warden of the Endless Digest', 'warden-bind': 'Warden of the Two-Way Bind' } },
  sky: ['#1a0608', '#4a1210', '#8a2a14'], star: '#ffb070',
  roof: { top: '#4a3230', body: '#22161a', edge: '#7a5048', stud: '#341e20', window: '255,150,60' },
  ledge: { top: '#5a3a30', edge: '#a0684a', leg: '#341e20' },
  lantern: '#ffb050', flame: ['#a02a10', '#ff7a20', '#ffe080'], enemies: { s: 'Skull', b: 'YellowsBat' }, mote: '#ffa050', backdrop: 'oldward',
  trap: { kind: 'bell', chain: '#4a3028', body: '#5a3a1e', top: '#a87a3a', band: '#d8a858', glow: '255,140,60', crack: '255,210,170' }, post: '#2a1a16', unlit: '#4a2a22', glint: '#ffb050',
  lines: { fall: 'You fell into the embers between the roofs.', hammer: 'The bell of the burned church knocks you clean off the roof.',
    scatter: 'The ash scatters.', burn: 'The fire takes you.', drag: 'A cinder-thing drags you back.', leave: 'Press Leave again to climb back up the grate. Next time you start from the beginning.', chest: 'Open the scorched chest' },
};

type Ent = { kind: 's' | 'b' | 'f'; x: number; y: number; vx: number; x0: number; t: number; dead: boolean };

export function runCity(h: CityHooks, th: CityTheme = ETERNAL_CITY): Promise<CityResult> {
  const LEVEL = th.level;
  return new Promise(resolve => {
    const el = layer(`<div class="city-root">
      <canvas class="city-canvas"></canvas>
      <div class="city-hud"><span class="city-title">${esc(th.title)}</span><span class="city-info"></span></div>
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
    let chest = null as { x: number; y: number; open: boolean } | null;
    let root = null as { x: number; y: number } | null;
    LEVEL.forEach((row, cy) => [...row].forEach((c, cx) => {
      const x = cx * TS, y = cy * TS;
      if (c === 'P') start = { x: x + 8, y: y + TS };
      else if (c === 'C') lanterns.push({ x: x + 8, y: y + TS, lit: false });
      else if (c === 's' || c === 'b' || c === 'f') ents.push({ kind: c, x: x + 8, y: y + TS, vx: c === 's' ? 28 : 0, x0: x + 8, t: Math.random() * 6, dead: false });
      else if (c === 'W') wardens.push({ id: th.wardens.W, x: x + 8, y: y + TS });
      else if (c === 'V') wardens.push({ id: th.wardens.V, x: x + 8, y: y + TS });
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
    /** the last safe ground: where a hit puts you back (never a save: losing every life starts the run over) */
    let safe = { ...start }, safeT = 0;
    let lives = CITY_LIVES;
    const keys = new Set<string>();
    let paused = false, done = false, camX = 0, t = 0, fade = 1, deaths = 0;
    const startTime = performance.now();

    // ---------- echoes: other players' runs, and recording yours ----------
    // At least one ghost runs with you whenever anyone else has run this city. One that falls far behind
    // or races off screen catches up: it reappears from the moment its runner passed where you are now.
    const run: number[][] = [];
    let recT = 0, recOff = false;
    type Shade = { e: CityEcho; img: HTMLCanvasElement; t: number; fade: number; away: number };
    const shades: Shade[] = [];
    let echoList: CityEcho[] = [], echoNext = 0;
    /** the next run nobody has shown you yet in this visit (runs you have never seen come first) */
    const nextEcho = (): CityEcho | null => {
      if (echoNext >= echoList.length) return null;
      const e = echoList[echoNext++];
      h.seen?.(e.id);
      return e;
    };
    const addShade = () => {
      const e = nextEcho();
      if (!e) return;
      const sh: Shade = { e, img: e.hero, t: 0, fade: 0, away: 0 };
      catchUp(sh);
      shades.push(sh);
    };
    /** move a ghost to the first moment its runner was near you */
    function catchUp(sh: Shade) {
      const pts = sh.e.points;
      let best = -1;
      for (let i = 0; i < pts.length - 8; i++) {
        const dx = pts[i][0] - P.x;
        if (dx > -90 && dx < 140 && Math.abs(pts[i][1] - P.y) < 64) { best = i; break; }
      }
      sh.t = Math.max(0, best) * sh.e.every; sh.fade = 0; sh.away = 0;
    }
    if (h.echoes) void h.echoes().then(list => {
      echoList = list.filter(e => e.points.length >= 20);
      for (let k = 0; k < Math.min(2, echoList.length); k++) addShade();
    }).catch(() => {});
    function echoTick(dt: number) {
      // your own run (the steps near the root door are never kept)
      if (root && Math.hypot(P.x - root.x, P.y - root.y) < 72) recOff = true;
      if (!recOff && run.length < RUN_MAX) {
        recT += dt * 1000;
        while (recT >= RUN_EVERY) { recT -= RUN_EVERY; run.push([Math.round(Math.max(0, P.x)), Math.round(Math.max(0, P.y))]); }
      }
      for (const sh of shades) {
        sh.t += dt * 1000;
        const s = sampleAt(sh.e.points, sh.e.every, sh.t);
        const off = Math.abs(s.x - P.x) > VW * 0.75;
        sh.away = off ? sh.away + dt : 0;
        sh.fade = Math.min(1, sh.fade + dt * 1.5);
        // a run that has ended hands over to a run you haven't watched yet; with none left, the same runner comes back
        if (s.done) { const e = nextEcho(); if (e) { sh.e = e; sh.img = e.hero; } }
        if (s.done || sh.away > 3) catchUp(sh);
      }
    }
    function drawShades() {
      for (const sh of shades) {
        const s = sampleAt(sh.e.points, sh.e.every, sh.t);
        if (root && Math.hypot(s.x - root.x, s.y - root.y) < 72) continue;
        const face = s.dx < -0.3 ? -1 : 1, air = Math.abs(s.dy) > 1.5, moving = Math.abs(s.dx) > 0.3;
        const base = face > 0 ? 4 : 6;
        const fr = air ? base + 1 : moving ? [base, base + 1, base + 8, base + 9][Math.floor(t * 9) % 4] : base;
        g.globalAlpha = 0.55 * sh.fade;
        g.drawImage(sh.img, fr * 16, 0, 16, 16, Math.floor(s.x - camX - 8), Math.floor(s.y - 16), 16, 16);
      }
      g.globalAlpha = 1;
    }

    function boxHits(x: number, y: number, w: number, hgt: number) {
      const x0 = Math.floor((x - w / 2) / TS), x1 = Math.floor((x + w / 2 - 0.01) / TS);
      const y0 = Math.floor((y - hgt) / TS), y1 = Math.floor((y - 0.01) / TS);
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) if (solid(cx, cy)) return true;
      return false;
    }

    function respawn(msg: string) {
      deaths++;
      lives--;
      P.vx = P.vy = 0; P.inv = 1.2; P.kb = 0; fade = 0.6;
      if (hammer) { hammer.state = 'latched'; hammer.ang = REST; hammer.vel = 0; hammer.smashed = false; }
      if (lives <= 0) {
        // out of lives: the whole run starts over
        toast(`${msg} No lives left: back to the beginning.`, 2600);
        lives = CITY_LIVES; safe = { ...start }; fade = 1;
        for (const e of ents) if (e.kind !== 'f') { e.dead = false; e.x = e.x0; }
        for (const l of lanterns) l.lit = false;
      } else toast(`${msg} ${lives} ${lives === 1 ? 'life' : 'lives'} left.`, 1600);
      P.x = safe.x; P.y = safe.y;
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
      echoTick(dt);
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
      if (P.y > rows * TS + 40) respawn(th.lines.fall);
      // lanterns are only lights now
      for (const l of lanterns) if (!l.lit && Math.abs(P.x - l.x) < 14 && Math.abs(P.y - l.y) < 20) l.lit = true;
      // remember the last safe ground: standing still on solid footing for a moment, away from spirits and the chest
      if (P.ground && P.kb <= 0 && P.inv <= 0) {
        safeT += dt;
        const clear = ents.every(e => e.dead || Math.abs(e.x - P.x) > 48) && !(chest && Math.abs(chest.x - P.x) < 40);
        const footing = solid(Math.floor((P.x - 6) / TS), Math.floor(P.y / TS)) && solid(Math.floor((P.x + 6) / TS), Math.floor(P.y / TS));
        if (safeT > 0.25 && clear && footing) safe = { x: P.x, y: P.y };
      } else safeT = 0;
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
          if (e.kind !== 'f' && P.vy > 60 && P.y - e.y < -4) { e.dead = true; P.vy = -JUMP * 0.7; toast(th.lines.scatter, 900); }
          else if (P.inv <= 0) { respawn(e.kind === 'f' ? th.lines.burn : th.lines.drag); return; }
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
            toast(th.lines.hammer, 1800);
          }
          // and on its first great swing it slams into the glass between you and the city
          if (!hm.smashed && hm.vel > 0 && hp.s > 5) { hm.smashed = true; impact = 1; const sp = headScreen(); impactX = sp.x; impactY = sp.y; }
        }
      }
      camX = Math.max(0, Math.min(cols * TS - VW, P.x - VW * 0.4));
      // prompt
      const w = wardens.find(w => !h.beaten[w.id] && near(w.x, w.y, 26));
      const ch = chest && !chest.open && near(chest.x, chest.y, 20);
      const rt = root && near(root.x, root.y, 18);
      promptEl.style.display = w || ch || rt ? 'block' : 'none';
      if (rt) promptEl.innerHTML = '<span class="kbd">E</span>Step through the root door';
      else if (w) promptEl.innerHTML = `<span class="kbd">E</span>Challenge the ${esc(th.wardens.names[w.id] ?? 'Warden')}`;
      else if (ch) promptEl.innerHTML = `<span class="kbd">E</span>${esc(th.lines.chest)}`;
      const beaten = wardens.filter(w => h.beaten[w.id]).length;
      const far = root ? Math.min(100, Math.floor(Math.max(0, P.x - start.x) / Math.max(1, root.x - start.x) * 100)) : 0;
      info.textContent = `${'♥'.repeat(Math.max(0, lives))}${'♡'.repeat(Math.max(0, CITY_LIVES - lives))} · ${far}% · Wardens ${beaten}/2`;
    }

    // ---------- drawing ----------
    const stars = Array.from({ length: 90 }, () => ({ x: Math.random() * VW * 2, y: Math.random() * VH * 0.5, s: Math.random() < 0.15 ? 2 : 1, p: Math.random() * 6 }));
    const towers = Array.from({ length: 40 }, (_, i) => ({ x: i * 70 + Math.random() * 40, w: 18 + Math.random() * 30, h: 60 + Math.random() * 110, spire: Math.random() < 0.5 }));
    const castle = th.backdrop === 'oldward' ? makeCathedral() : makeCastle();
    const aqueduct = th.backdrop === 'oldward' ? makeGables() : makeAqueduct();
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
      const sky = g.createLinearGradient(0, 0, 0, VH); sky.addColorStop(0, th.sky[0]); sky.addColorStop(0.6, th.sky[1]); sky.addColorStop(1, th.sky[2]);
      g.fillStyle = sky; g.fillRect(0, 0, VW, VH);
      if (th.backdrop === 'oldward') {
        // a huge pale moon, tinged with blood, and smoke drifting across it
        const mx = Math.floor(90 - camX * 0.02), my = 58;
        g.globalAlpha = 0.18; g.fillStyle = '#ffd0b0'; g.beginPath(); g.arc(mx, my, 54, 0, 7); g.fill();
        g.globalAlpha = 1; g.fillStyle = '#f0d8c8'; g.beginPath(); g.arc(mx, my, 38, 0, 7); g.fill();
        g.fillStyle = 'rgba(200,120,110,.35)'; g.beginPath(); g.arc(mx + 10, my - 6, 9, 0, 7); g.fill(); g.beginPath(); g.arc(mx - 14, my + 12, 6, 0, 7); g.fill();
        for (let k = 0; k < 5; k++) { g.globalAlpha = 0.18; g.fillStyle = '#2a1012'; g.beginPath(); g.ellipse(((k * 130 + t * 8 - camX * 0.03) % (VW + 200)) - 20, 34 + k * 18, 90, 5, 0, 0, 7); g.fill(); }
        g.globalAlpha = 1;
      }
      for (const s of stars) { const x = ((s.x - camX * 0.05) % (VW * 2) + VW * 2) % (VW * 2); g.globalAlpha = (th.backdrop === 'oldward' ? 0.3 : 0.5) + 0.5 * Math.sin(t * 2 + s.p); g.fillStyle = th.star; g.fillRect(Math.floor(x), Math.floor(s.y), s.s, s.s); }
      g.globalAlpha = 1;
      // the citadel on its cliff, far away (barely moves)
      g.drawImage(castle, Math.floor(250 - camX * 0.06), 12);
      // distant towers (parallax)
      { const layerK = 0.15, col = th.backdrop === 'oldward' ? '#1e0a0c' : '#0c1630';
        g.fillStyle = col;
        for (const tw of towers) {
          const x = Math.floor(tw.x * (1 + layerK) - camX * layerK) % (VW + 200) - 100;
          const hh = tw.h * 0.75;
          g.fillRect(x, VH - hh, tw.w, hh);
          if (tw.spire) { g.beginPath(); g.moveTo(x, VH - hh); g.lineTo(x + tw.w / 2, VH - hh - 20); g.lineTo(x + tw.w, VH - hh); g.fill(); }
          g.fillStyle = th.backdrop === 'oldward' ? `rgba(255,140,50,${0.25 + 0.15 * Math.sin(t * 5 + tw.x)})` : 'rgba(160,200,255,.14)'; for (let wy = VH - hh + 10; wy < VH - 8; wy += 14) g.fillRect(x + 4, wy, 2, 3); g.fillStyle = col;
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
          g.fillStyle = top ? th.roof.top : th.roof.body; g.fillRect(x, y, TS, TS);
          if (top) { g.fillStyle = th.roof.edge; g.fillRect(x, y, TS, 3); g.fillStyle = th.roof.stud; for (let k = 0; k < 4; k++) g.fillRect(x + k * 4, y + 4 + (k % 2) * 3, 3, 2); }
          else if ((cx + cy) % 3 === 0) { g.fillStyle = `rgba(${th.roof.window},${0.25 + 0.15 * Math.sin(t + cx)})`; g.fillRect(x + 6, y + 5, 3, 5); }
        } else if (c === '=') { g.fillStyle = th.ledge.top; g.fillRect(x, y, TS, 5); g.fillStyle = th.ledge.edge; g.fillRect(x, y, TS, 1); g.fillStyle = th.ledge.leg; g.fillRect(x + 2, y + 5, 2, 4); g.fillRect(x + 12, y + 5, 2, 4); }
      }
      // lanterns
      for (const l of lanterns) {
        const x = l.x - camX;
        g.fillStyle = th.post; g.fillRect(x - 1, l.y - 18, 2, 18);
        g.fillStyle = l.lit ? th.lantern : th.unlit; g.fillRect(x - 3, l.y - 24, 6, 6);
        if (l.lit) { g.globalAlpha = 0.25 + 0.1 * Math.sin(t * 3); g.fillStyle = th.lantern; g.beginPath(); g.arc(x, l.y - 21, 12, 0, 7); g.fill(); g.globalAlpha = 1; }
      }
      // the old chest
      if (chest) {
        const x = chest.x - camX, y = chest.y;
        g.fillStyle = '#3a2a1a'; g.fillRect(x - 7, y - 10, 14, 10);
        g.fillStyle = '#6a4a28'; g.fillRect(x - 7, y - 10, 14, 2); g.fillRect(x - 7, y - 5, 14, 1);
        g.fillStyle = th.glint; g.fillRect(x - 1, y - 7, 2, 3);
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
        g.globalAlpha = 0.25; g.fillStyle = th.lantern; g.beginPath(); g.ellipse(x, w.y - 12, 16, 18, 0, 0, 7); g.fill(); g.globalAlpha = 0.9;
        if (img) g.drawImage(img, 0, (Math.floor(t * 4) % 4) * 16, 16, 16, x - 16, w.y - 32 + Math.sin(t * 2) * 2, 32, 32);
        g.globalAlpha = 1;
      }
      // enemies
      for (const e of ents) {
        if (e.dead) continue;
        const x = e.x - camX;
        if (e.kind === 'f') {
          for (let k = 0; k < 3; k++) { g.fillStyle = th.flame[k]; const fh = 12 - k * 3 + Math.sin(t * 12 + e.x + k) * 2; g.fillRect(x - 4 + k, e.y - fh, 8 - k * 2, fh); }
        } else {
          const img = h.monsterImg(e.kind === 's' ? th.enemies.s : th.enemies.b);
          const col = e.kind === 's' ? (e.vx > 0 ? 3 : 2) : 0;
          g.globalAlpha = 0.9;
          if (img) g.drawImage(img, col * 16, (Math.floor(t * 6) % 4) * 16, 16, 16, x - 8, e.y - 16, 16, 16);
          else { g.fillStyle = '#9ad8ff'; g.fillRect(x - 6, e.y - 12, 12, 12); }
          g.globalAlpha = 1;
        }
      }
      drawShades();
      // player (hero sheet: frames 4/5 right, 6/7 left; 8+ for the second half of the walk)
      if (!(P.inv > 0 && Math.floor(t * 12) % 2)) {
        const base = P.face > 0 ? 4 : 6;
        const moving = Math.abs(P.vx) > 1 && P.ground;
        const fr = !P.ground ? base + 1 : moving ? [base, base + 1, base + 8, base + 9][Math.floor(t * 9) % 4] : base;
        g.drawImage(h.hero, fr * HF, 0, HF, HF, Math.floor(P.x - camX - HF / 2), Math.floor(P.y - HF), HF, HF);
      }
      if (hammer && hammer.state === 'swing' && headPos().z >= 0) drawHammer(); // coming at you
      // spirit motes
      for (const m of motes) { m.y -= m.v * 0.016; if (m.y < 0) { m.y = VH; m.x = Math.random() * VW; } g.globalAlpha = 0.4 + 0.4 * Math.sin(t * 3 + m.p); g.fillStyle = th.mote; g.fillRect(Math.floor(m.x), Math.floor(m.y), 1, 1); }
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
      g.fillStyle = th.trap.chain;
      const links = 14;
      for (let k = 0; k <= links; k++) {
        const f = k / links, sz = Math.max(1, Math.round(1 + (sp.s - 1) * f * 0.6));
        g.fillRect(Math.floor(ax + (sp.x - ax) * f) - sz / 2, Math.floor(ay + (sp.y - hh / 2 - ay) * f) - sz / 2, sz, sz);
      }
      // motion blur when it rushes toward you
      if (hm.state === 'swing' && Math.abs(hm.vel) > 2 && sp.z > -20) {
        g.globalAlpha = 0.12; g.fillStyle = `rgb(${th.trap.glow})`;
        g.fillRect(sp.x - w * 0.4, sp.y - hh * 0.4, w * 0.8, hh * 0.8);
        g.globalAlpha = 1;
      }
      g.save(); g.translate(sp.x, sp.y);
      // a cold glow so it can be seen hanging in the dark before it falls
      g.globalAlpha = (0.18 + 0.08 * Math.sin(t * 3)) * reveal; g.fillStyle = `rgb(${th.trap.glow})`;
      g.beginPath(); g.ellipse(0, 0, w * 0.9, hh * 0.95, 0, 0, 7); g.fill();
      g.globalAlpha = shade * reveal;
      if (th.trap.kind === 'bell') {
        // a church bell: narrow crown, flaring to a heavy lip
        const bw = w * 0.9, bh = hh * 1.5;
        g.fillStyle = `rgba(${th.trap.glow},.7)`;
        g.beginPath(); g.moveTo(-bw * 0.22 - 1, -bh / 2 - 1); g.lineTo(bw * 0.22 + 1, -bh / 2 - 1); g.quadraticCurveTo(bw * 0.3, bh * 0.1, bw / 2 + 1, bh / 2 + 1); g.lineTo(-bw / 2 - 1, bh / 2 + 1); g.quadraticCurveTo(-bw * 0.3, bh * 0.1, -bw * 0.22 - 1, -bh / 2 - 1); g.fill();
        g.fillStyle = th.trap.body;
        g.beginPath(); g.moveTo(-bw * 0.22, -bh / 2); g.lineTo(bw * 0.22, -bh / 2); g.quadraticCurveTo(bw * 0.3, bh * 0.1, bw / 2, bh / 2); g.lineTo(-bw / 2, bh / 2); g.quadraticCurveTo(-bw * 0.3, bh * 0.1, -bw * 0.22, -bh / 2); g.fill();
        g.fillStyle = th.trap.top; g.fillRect(-bw * 0.22, -bh / 2, bw * 0.44, Math.max(1, bh * 0.1));
        g.fillStyle = th.trap.band; g.fillRect(-bw * 0.42, bh * 0.28, bw * 0.84, Math.max(1, bh * 0.07)); g.fillRect(-bw / 2, bh / 2 - Math.max(1, bh * 0.08), bw, Math.max(1, bh * 0.08));
        g.fillStyle = 'rgba(255,230,180,.35)'; g.fillRect(-bw * 0.16, -bh * 0.3, Math.max(1, bw * 0.06), bh * 0.5);
      } else {
        g.fillStyle = `rgba(${th.trap.crack},.8)`; g.fillRect(-w / 2 - 1, -hh / 2 - 1, w + 2, hh + 2);
        g.fillStyle = th.trap.body; g.fillRect(-w / 2, -hh / 2, w, hh);
        g.fillStyle = th.trap.top; g.fillRect(-w / 2, -hh / 2, w, Math.max(1, hh * 0.16));
        g.fillStyle = th.trap.band; g.fillRect(-w / 2 + w * 0.12, -hh / 2, Math.max(1, w * 0.12), hh); g.fillRect(w / 2 - w * 0.24, -hh / 2, Math.max(1, w * 0.12), hh);
        g.fillStyle = '#1a1a26'; g.fillRect(-w / 2, hh / 2 - Math.max(1, hh * 0.14), w, Math.max(1, hh * 0.14));
        g.fillStyle = `rgba(${th.trap.glow},.55)`; g.fillRect(-w * 0.12, -hh * 0.08, w * 0.24, hh * 0.16);
      }
      g.restore();
      g.globalAlpha = 1;
    }
    // the cracked "glass" where it struck: fixed seed so the cracks do not flicker
    const cracks = Array.from({ length: 11 }, (_, i) => ({ a: (i / 11) * Math.PI * 2 + Math.random() * 0.4, len: 60 + Math.random() * 140, kink: Math.random() * 0.5 - 0.25 }));
    function drawCracks() {
      const a = Math.min(1, impact * 1.4);
      if (impact > 0.85) { g.fillStyle = `rgba(${th.trap.crack},${(impact - 0.85) * 3})`; g.fillRect(0, 0, VW, VH); }
      g.strokeStyle = `rgba(${th.trap.crack},${0.7 * a})`; g.lineWidth = 1;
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
      leaveArm = Date.now(); toast(th.lines.leave, 3000);
    }
    (el.querySelector('.city-leave') as HTMLButtonElement).onclick = leave;

    function finish(r: CityResult) {
      if (done) return;
      done = true; cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onUp, true); window.removeEventListener('resize', resize);
      closeLayer(el);
      void deaths; void startTime;
      if (run.length >= RUN_MIN) { try { h.recorded?.(run); } catch { /* never block leaving */ } }
      resolve(r);
    }

    // a small handle for automated tests
    (window as any).__city = { P, wardens, root, lanterns, lives: () => lives, chest, hammer, use, warp(x: number, y: number) { P.x = x; P.y = y; P.vx = P.vy = 0; } };
    requestAnimationFrame(() => { resize(); last = performance.now(); raf = requestAnimationFrame(step); });
    toast(`${CITY_LIVES} lives · no saving: lose them all and you start over. The roots wait at the far end.`, 4200);
  });
}

// ---------- the descent ----------
/** The lift sinks through the shaft, then the cavern opens onto the eternal city. */
export function playDescent(hero: HTMLCanvasElement, th: CityTheme = ETERNAL_CITY): Promise<void> {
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
      const sky = g.createLinearGradient(0, 0, 0, VH); sky.addColorStop(0, th.sky[0]); sky.addColorStop(0.7, th.sky[1]); sky.addColorStop(1, th.sky[2]);
      g.fillStyle = sky; g.fillRect(0, 0, VW, VH);
      for (const s of stars) { g.globalAlpha = open * (0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + s.p))); g.fillStyle = th.star; g.fillRect(s.x, s.y, 1, 1); }
      g.globalAlpha = open;
      g.fillStyle = th.backdrop === 'oldward' ? '#1e0a0c' : '#0a1228';
      for (const tw of towers) { g.fillRect(tw.x * 1.0, VH - tw.h - 10, tw.w, tw.h + 10); g.beginPath(); g.moveTo(tw.x, VH - tw.h - 10); g.lineTo(tw.x + tw.w / 2, VH - tw.h - 24); g.lineTo(tw.x + tw.w, VH - tw.h - 10); g.fill(); }
      g.fillStyle = th.backdrop === 'oldward' ? 'rgba(255,140,50,.5)' : 'rgba(160,210,255,.35)'; for (const tw of towers) for (let y = VH - tw.h; y < VH - 12; y += 10) g.fillRect(tw.x + 3, y, 1, 2);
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
      g.fillStyle = `rgba(${th.trap.glow},${0.4 + 0.3 * Math.sin(t * 4)})`; g.fillRect(VW / 2 - 20, ly + 2, 40, 2);
      g.drawImage(hero, 0, 0, HF, HF, VW / 2 - 12, ly - 24, 24, 24);
      // title
      if (t > 4.6) {
        const a = Math.min(1, (t - 4.6) / 1.2) * (t > 7.6 ? Math.max(0, 1 - (t - 7.6)) : 1);
        g.globalAlpha = a; g.fillStyle = '#e8c170'; g.font = '600 22px Cinzel, Georgia, serif'; g.textAlign = 'center';
        g.fillText(th.title, VW / 2, 70);
        g.font = 'italic 11px Georgia, serif'; g.fillStyle = '#cfd8f0'; g.fillText(th.subtitle, VW / 2, 90);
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

/** The Old Ward's distant cathedral: a gothic nave with a great spire and flying buttresses, lit from below by fire. */
function makeCathedral(): HTMLCanvasElement {
  const W = 240, H = 262;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#16080a';
  // hill
  g.beginPath(); g.moveTo(0, H); g.lineTo(30, 170); g.lineTo(80, 140); g.lineTo(170, 138); g.lineTo(214, 170); g.lineTo(240, H); g.closePath(); g.fill();
  // nave and towers
  g.fillRect(70, 90, 100, 52);
  g.beginPath(); g.moveTo(66, 90); g.lineTo(120, 60); g.lineTo(174, 90); g.closePath(); g.fill();
  g.fillRect(104, 30, 32, 62);
  g.beginPath(); g.moveTo(100, 32); g.lineTo(120, -4); g.lineTo(140, 32); g.closePath(); g.fill();
  for (const x of [72, 156]) { g.fillRect(x, 64, 12, 30); g.beginPath(); g.moveTo(x - 2, 66); g.lineTo(x + 6, 40); g.lineTo(x + 14, 66); g.closePath(); g.fill(); }
  // buttresses
  for (const x of [60, 176]) { g.beginPath(); g.moveTo(x, 142); g.lineTo(x + (x < 100 ? 12 : -12), 100); g.lineTo(x + (x < 100 ? 16 : -16), 104); g.lineTo(x + (x < 100 ? 6 : -6), 142); g.closePath(); g.fill(); }
  // rose window and lancet windows glowing with fire
  g.fillStyle = 'rgba(255,120,40,.55)'; g.beginPath(); g.arc(120, 54, 7, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,90,30,.45)';
  for (let x = 80; x < 166; x += 12) { g.fillRect(x, 104, 4, 16); g.beginPath(); g.arc(x + 2, 104, 2, Math.PI, 0); g.fill(); }
  g.fillStyle = 'rgba(255,180,120,.3)'; g.fillRect(118, 6, 2, 26);
  return c;
}

/** Burned gabled houses marching across the Ward, roofs broken, windows still glowing. */
function makeGables(): HTMLCanvasElement {
  const W = 640, H = 150;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  let x = 0, i = 0;
  while (x < W) {
    const w = 34 + ((i * 17) % 30), top = 40 + ((i * 29) % 46);
    g.fillStyle = i % 2 ? '#200c0e' : '#281012';
    g.fillRect(x, top, w, H - top);
    const broken = i % 4 === 2;
    g.beginPath(); g.moveTo(x - 2, top); g.lineTo(x + w / 2, top - 22 + (broken ? 12 : 0)); if (broken) g.lineTo(x + w * 0.65, top - 4); g.lineTo(x + w + 2, top); g.closePath(); g.fill();
    if (i % 3 === 0) { g.fillRect(x + w - 10, top - 30, 5, 22); }
    g.fillStyle = 'rgba(255,130,40,.5)';
    for (let wy = top + 12; wy < H - 14; wy += 18) for (let wx = x + 6; wx < x + w - 8; wx += 12) if ((wx + wy + i) % 3) g.fillRect(wx, wy, 4, 6);
    x += w + 2; i++;
  }
  g.fillStyle = 'rgba(0,0,0,.3)'; for (let y = 60; y < H; y += 12) g.fillRect(0, y, W, 1);
  return c;
}
