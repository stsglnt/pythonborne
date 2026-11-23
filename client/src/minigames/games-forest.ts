// Mini-games for Hearthwood: two cosy shrines in each realm. Gentle action games in picture-book
// colours; a couple carry a small lesson (memory pairs, sorting the pantry into the right store).
// Controls everywhere: arrows / WASD or drag on the canvas to move, Space or a tap to act.
import { type MiniGame, type MiniApi, W, H, rr, text, pick, shuffled } from './core';

const F = { ink: '#3a2e24', cream: '#fcf8ee', leaf: '#6a9a4a', leafL: '#a8d080', gold: '#e8b830', pink: '#f4a0b4', sky: '#cfe6ec', bad: '#c0584a', good: '#4a8a3a' };
const font = '"Patrick Hand", Nunito, Georgia, serif';
const axis = (api: MiniApi, neg: string[], pos: string[]) => (pos.some(k => api.held.has(k)) ? 1 : 0) - (neg.some(k => api.held.has(k)) ? 1 : 0);
const LEFT = ['arrowleft', 'a'], RIGHT = ['arrowright', 'd'];
function steerX(api: MiniApi, x: number, speed: number, dt: number, min: number, max: number) {
  const k = axis(api, LEFT, RIGHT);
  if (k) x += k * speed * dt;
  else if (api.pointer.down) x += Math.max(-speed * dt, Math.min(speed * dt, api.pointer.x - x));
  return Math.max(min, Math.min(max, x));
}
const sky = (g: CanvasRenderingContext2D, top: string, bottom: string) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, W, H); };
const circle = (g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
/** soft round trees along the bottom, like the edge of a picture book page */
function hedge(g: CanvasRenderingContext2D, base: number, c1 = '#8cc06a', c2 = '#6a9a4a') {
  for (let i = 0; i < 8; i++) { circle(g, i * 52 + 10, base, 34, i % 2 ? c1 : c2); }
  g.fillStyle = c2; g.fillRect(0, base, W, H - base);
}
function acorn(g: CanvasRenderingContext2D, x: number, y: number, s = 1, gold = false) {
  g.fillStyle = gold ? '#f0c840' : '#b07a40'; g.beginPath(); g.ellipse(x, y + 3 * s, 7 * s, 8 * s, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = gold ? '#c89a20' : '#6a4a2a'; g.beginPath(); g.ellipse(x, y - 3 * s, 8 * s, 4.5 * s, 0, 0, Math.PI * 2); g.fill();
  g.fillRect(x - 1, y - 9 * s, 2, 4 * s);
}

// =============== Thimblewick Hollow ===============
/** catch falling acorns in a basket; dodge the wasps */
export const acornCatch: MiniGame = {
  id: 'acorn-catch', name: 'Acorn Gathering', shrine: 'Shrine of the Falling Acorns', region: 'hw-hollow', host: 'Mouse', hostName: 'Nib, Who Counts Acorns',
  how: 'Acorns tumble from the great oak. Move the basket (arrows or drag) and catch them. Golden acorns are worth three. Wasps sting: catching one costs a heart.',
  lesson: 'A full basket comes from many small catches, not one big one. The same is true of learning.',
  medals: [15, 30, 46], time: 45, lives: 3,
  make(api) {
    let x = W / 2, spawn = 0;
    let drops: { kind: 'acorn' | 'gold' | 'wasp'; x: number; y: number; v: number; w: number }[] = [];
    return {
      update(dt) {
        x = steerX(api, x, 300, dt, 36, W - 36);
        spawn -= dt;
        if (spawn <= 0) {
          const r = api.rng();
          drops.push({ kind: r < 0.12 ? 'gold' : r < 0.32 ? 'wasp' : 'acorn', x: 30 + api.rng() * (W - 60), y: 70, v: 90 + api.t * 2 + api.rng() * 40, w: api.rng() * 6 });
          spawn = Math.max(0.35, 0.9 - api.t / 80);
        }
        for (const d of drops) { d.y += d.v * dt; if (d.kind === 'wasp') d.x += Math.sin(api.t * 4 + d.w) * 40 * dt; }
        for (const d of drops) if (d.y > 398 && d.y < 424 && Math.abs(d.x - x) < 38) {
          if (d.kind === 'wasp') api.hurt('bzzz!'); else { const n = d.kind === 'gold' ? 3 : 1; api.add(n); api.float(`+${n}`, d.x, 384, d.kind === 'gold' ? F.gold : F.good); }
          d.y = 999;
        }
        drops = drops.filter(d => d.y < H);
      },
      draw(g) {
        sky(g, '#cfe6ec', '#f6f0dc');
        g.fillStyle = '#7a5232'; g.fillRect(W / 2 - 30, 0, 60, 70); circle(g, 60, 30, 70, '#6a9a4a'); circle(g, 180, 10, 90, '#8cc06a'); circle(g, 300, 30, 70, '#6a9a4a');
        hedge(g, 440);
        for (const d of drops) {
          if (d.kind === 'wasp') { circle(g, d.x, d.y, 7, '#f0c840'); g.fillStyle = F.ink; g.fillRect(d.x - 2, d.y - 7, 2, 14); g.fillRect(d.x + 2, d.y - 7, 2, 14); circle(g, d.x - 6, d.y - 7, 4, 'rgba(255,255,255,.8)'); circle(g, d.x + 6, d.y - 7, 4, 'rgba(255,255,255,.8)'); }
          else acorn(g, d.x, d.y, 1.1, d.kind === 'gold');
        }
        g.fillStyle = '#c8945a'; g.beginPath(); g.moveTo(x - 40, 404); g.lineTo(x + 40, 404); g.lineTo(x + 32, 432); g.lineTo(x - 32, 432); g.closePath(); g.fill();
        g.strokeStyle = '#8a5a32'; g.lineWidth = 2; for (let k = -30; k <= 30; k += 10) { g.beginPath(); g.moveTo(x + k, 406); g.lineTo(x + k * 0.8, 430); g.stroke(); }
      },
    };
  },
};

/** find matching pairs under the toadstools */
export const toadstoolPairs: MiniGame = {
  id: 'toadstool-pairs', name: 'Toadstool Pairs', shrine: 'Shrine of the Toadstool Ring', region: 'hw-hollow', host: 'KappaGreen', hostName: 'Moss, the Turtle Who Never Forgets',
  how: 'Sixteen toadstools hide eight pairs: a thing and what it belongs with. Tap two to peek. Match them all. Fewer misses and more time left mean a better score.',
  lesson: 'list goes with [ ], dict with { key: value }, Go with goroutines, a queue with first in, first out. Recalling pairs like these, again and again, is how they stick.',
  medals: [60, 85, 105], time: 75, scoreLabel: 'points',
  make(api) {
    const PAIRS: [string, string][] = shuffled([['list', '[1, 2, 3]'], ['dict', '{"a": 1}'], ['tuple', '(1, 2)'], ['set', '{1, 2}'], ['Go', 'goroutine'], ['queue', 'first in, first out'], ['git', 'commit'], ['None', 'is None'], ['f-string', 'f"{x}"'], ['venv', 'isolated packages'], ['React', 'useState'], ['Angular', 'signal()']], api.rng).slice(0, 8) as [string, string][];
    const cards = shuffled(PAIRS.flatMap((p, i) => [{ s: p[0], pair: i }, { s: p[1], pair: i }]), api.rng).map((c, k) => ({ ...c, x: 18 + (k % 4) * 84, y: 70 + Math.floor(k / 4) * 96, open: false, done: false }));
    let first: typeof cards[number] | null = null, wait = 0, pending: typeof cards[number][] = [], found = 0;
    return {
      update(dt) {
        if (wait > 0) { wait -= dt; if (wait <= 0) { pending.forEach(c => (c.open = false)); pending = []; } }
      },
      tap(x, y) {
        if (wait > 0) return;
        const c = cards.find(k => !k.open && !k.done && x >= k.x && x <= k.x + 72 && y >= k.y && y <= k.y + 84);
        if (!c) return;
        c.open = true;
        if (!first) { first = c; return; }
        if (first.pair === c.pair) { first.done = c.done = true; api.add(10); api.float('+10', c.x + 36, c.y, F.good); found++; if (found === 8) { api.add(Math.max(0, Math.round(pairsTimeLeft(api)))); api.end(); } }
        else { api.add(-2); pending = [first, c]; wait = 0.9; }
        first = null;
      },
      draw(g) {
        sky(g, '#e8f0e4', '#d8e8c8');
        for (const c of cards) {
          if (c.done) { rr(g, c.x, c.y, 72, 84, 12, 'rgba(138,192,106,.25)'); text(g, c.s, c.x + 36, c.y + 42, 13, F.leaf, 'center', font); continue; }
          if (c.open) { rr(g, c.x, c.y, 72, 84, 12, F.cream, '#cdbb94'); const lines = c.s.length > 9 ? c.s.split(' ') : [c.s]; lines.forEach((l, i) => text(g, l, c.x + 36, c.y + 42 + (i - (lines.length - 1) / 2) * 16, 15, F.ink, 'center', font)); continue; }
          rr(g, c.x + 26, c.y + 40, 20, 40, 6, '#f4ead8');
          g.fillStyle = '#c0503a'; g.beginPath(); g.ellipse(c.x + 36, c.y + 40, 34, 26, 0, Math.PI, 0); g.fill();
          for (const [dx, dy] of [[-16, -10], [8, -18], [18, -6]]) circle(g, c.x + 36 + dx, c.y + 40 + dy, 4, '#fff6e4');
        }
      },
    };
  },
};
/** seconds left on a timed run (for bonus points) */
const pairsTimeLeft = (api: MiniApi) => Math.max(0, 75 - api.t);

// =============== Lanternmeadow ===============
/** tap the glowing fireflies to fill the jars; leave the moths alone */
export const fireflyJars: MiniGame = {
  id: 'firefly-jars', name: 'Firefly Jars', shrine: 'Shrine of the Firefly Jars', region: 'hw-meadow', host: 'LanternGreen', hostName: 'Pell, Who Lights the Fair',
  how: 'Fireflies drift over the meadow. Tap the ones that are glowing to put them in a jar (dark ones do not count). Tapping a moth costs a heart.',
  lesson: 'Act when the light is on: a good tester checks the moment something is ready, not a second before or after.',
  medals: [14, 26, 40], time: 45, lives: 3,
  make(api) {
    let bugs: { x: number; y: number; vx: number; vy: number; ph: number; moth: boolean }[] = [];
    let spawn = 0;
    const lit = (b: typeof bugs[number]) => Math.sin(api.t * 2.4 + b.ph) > 0.1;
    return {
      update(dt) {
        spawn -= dt;
        if (spawn <= 0 && bugs.length < 12) { bugs.push({ x: 30 + api.rng() * (W - 60), y: 80 + api.rng() * 300, vx: (api.rng() - 0.5) * 60, vy: (api.rng() - 0.5) * 40, ph: api.rng() * 6, moth: api.rng() < 0.2 }); spawn = 0.5; }
        for (const b of bugs) { b.x += b.vx * dt; b.y += b.vy * dt + Math.sin(api.t * 3 + b.ph) * 12 * dt; if (b.x < 20 || b.x > W - 20) b.vx *= -1; if (b.y < 60 || b.y > 400) b.vy *= -1; }
      },
      tap(x, y) {
        const b = bugs.find(k => Math.hypot(k.x - x, k.y - y) < 22);
        if (!b) return;
        if (b.moth) { api.hurt('a moth!'); bugs = bugs.filter(k => k !== b); return; }
        if (lit(b)) { api.add(1); api.float('+1', b.x, b.y - 10, F.gold); bugs = bugs.filter(k => k !== b); }
        else api.float('not lit', b.x, b.y - 10, '#806e5a');
      },
      draw(g) {
        sky(g, '#3a3a6a', '#d8a070');
        for (let i = 0; i < 30; i++) circle(g, (i * 71) % W, (i * 37) % 120, 1, 'rgba(255,255,255,.6)');
        hedge(g, 430, '#5a7a3a', '#465f2e');
        for (let i = 0; i < 5; i++) { rr(g, 20 + i * 68, 440, 46, 30, 8, 'rgba(255,255,255,.35)', '#fff'); }
        for (const b of bugs) {
          if (b.moth) { g.fillStyle = '#b8a0c8'; g.beginPath(); g.ellipse(b.x - 7, b.y, 8, 6, 0.4, 0, Math.PI * 2); g.ellipse(b.x + 7, b.y, 8, 6, -0.4, 0, Math.PI * 2); g.fill(); circle(g, b.x, b.y, 3, '#6a5a7a'); continue; }
          if (lit(b)) { circle(g, b.x, b.y, 14, 'rgba(255,240,140,.25)'); circle(g, b.x, b.y, 6, '#fff0a0'); } else circle(g, b.x, b.y, 4, '#5a4a3a');
          circle(g, b.x - 4, b.y - 4, 3, 'rgba(255,255,255,.7)'); circle(g, b.x + 4, b.y - 4, 3, 'rgba(255,255,255,.7)');
        }
      },
    };
  },
};

/** a butterfly drifts up through the flowers, sipping nectar and dodging thistles */
export const petalDrift: MiniGame = {
  id: 'petal-drift', name: 'Petal Drift', shrine: 'Shrine of the Painted Wings', region: 'hw-meadow', host: 'Butterfly', hostName: 'Iris, the Butterfly Who Paints',
  how: 'Steer the butterfly left and right (arrows or drag). Sip from the flowers drifting by. Thistles are prickly: touching one costs a heart.',
  lesson: 'Small, steady steering beats big jerky moves, in flying and in refactoring.',
  medals: [15, 30, 46], time: 50, lives: 3,
  make(api) {
    let x = W / 2, spawn = 0;
    let things: { x: number; y: number; thorn: boolean; c: string }[] = [];
    return {
      update(dt) {
        x = steerX(api, x, 260, dt, 24, W - 24);
        spawn -= dt;
        if (spawn <= 0) { const thorn = api.rng() < 0.3; things.push({ x: 24 + api.rng() * (W - 48), y: -20, thorn, c: pick(['#f4a0b4', '#f8c040', '#a0a0f8', '#ffffff'], api.rng) }); spawn = Math.max(0.3, 0.75 - api.t / 100); }
        const v = 110 + api.t * 2;
        for (const t of things) t.y += v * dt;
        for (const t of things) if (Math.abs(t.y - 390) < 18 && Math.abs(t.x - x) < 22) {
          if (t.thorn) api.hurt('ouch!'); else { api.add(1); api.float('+1', t.x, 370, F.good); }
          t.y = 999;
        }
        things = things.filter(t => t.y < H + 30);
      },
      draw(g) {
        sky(g, '#fae8c8', '#c8d890');
        for (let i = 0; i < 6; i++) { const y = (i * 90 + api.t * 30) % (H + 60) - 30; g.fillStyle = 'rgba(122,160,64,.35)'; g.fillRect(i % 2 ? 10 : W - 30, y, 20, 60); }
        for (const t of things) {
          if (t.thorn) { circle(g, t.x, t.y, 9, '#8a6aa0'); g.strokeStyle = '#5a7a3a'; g.lineWidth = 2; for (let a = 0; a < 6; a++) { g.beginPath(); g.moveTo(t.x, t.y); g.lineTo(t.x + Math.cos(a) * 15, t.y + Math.sin(a) * 15); g.stroke(); } }
          else { for (let a = 0; a < 5; a++) circle(g, t.x + Math.cos(a * 1.26) * 8, t.y + Math.sin(a * 1.26) * 8, 6, t.c); circle(g, t.x, t.y, 5, '#f0c040'); }
        }
        const flap = Math.sin(api.t * 14) * 0.5 + 0.7;
        g.fillStyle = '#f08ab0'; g.beginPath(); g.ellipse(x - 10 * flap, 386, 11 * flap, 9, -0.3, 0, Math.PI * 2); g.ellipse(x + 10 * flap, 386, 11 * flap, 9, 0.3, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#80a0f0'; g.beginPath(); g.ellipse(x - 7 * flap, 398, 7 * flap, 6, -0.3, 0, Math.PI * 2); g.ellipse(x + 7 * flap, 398, 7 * flap, 6, 0.3, 0, Math.PI * 2); g.fill();
        g.fillStyle = F.ink; g.fillRect(x - 1.5, 380, 3, 22);
      },
    };
  },
};

// =============== Rootcellar Deeps ===============
const PANTRY: { s: string; to: 0 | 1 | 2 }[] = [
  { s: 'Customers and their orders', to: 0 }, { s: 'An invoice with line items', to: 0 }, { s: 'Bank transfers between accounts', to: 0 },
  { s: 'Products, prices and stock', to: 0 }, { s: 'A report: sales per month', to: 0 },
  { s: 'A login session for 30 min', to: 1 }, { s: 'Today\'s weather, kept 10 min', to: 1 }, { s: 'A leaderboard by score', to: 1 },
  { s: 'Rate limit counter per user', to: 1 }, { s: 'A rendered page, kept 1 min', to: 1 },
  { s: 'Send a welcome email later', to: 2 }, { s: 'Resize uploaded photos', to: 2 }, { s: 'Order events for 3 services', to: 2 },
  { s: 'Nightly export job', to: 2 }, { s: 'Click events to replay later', to: 2 },
];
/** sort each jar onto the right shelf: a table, the cache, or the queue */
export const pantrySort: MiniGame = {
  id: 'pantry-sort', name: 'Pantry Shelves', shrine: 'Shrine of the Pantry Shelves', region: 'hw-roots', host: 'Panda', hostName: 'Barley, the Pantry Keeper',
  how: 'A jar slides down with something to keep. Send it to the right shelf: 1 Ledger (a SQL table), 2 Cold Box (a Redis cache), 3 Ferry (a message queue). A wrong shelf costs a heart.',
  lesson: 'Lasting facts with relations go in tables, short-lived fast lookups in a cache with a TTL, and work to do later (or to fan out) on a queue.',
  medals: [10, 20, 30], time: 60, lives: 3,
  buttons: [{ id: '0', label: '1 Ledger', key: '1' }, { id: '1', label: '2 Cold Box', key: '2' }, { id: '2', label: '3 Ferry', key: '3' }],
  make(api) {
    let deck = shuffled(PANTRY, api.rng), cur = deck.pop()!, y = 60, flash = 0, flashOk = true;
    const next = () => { if (!deck.length) deck = shuffled(PANTRY, api.rng); cur = deck.pop()!; y = 60; };
    const send = (to: number) => {
      if (to === cur.to) { api.add(1); flashOk = true; } else { api.hurt(['to the Ledger!', 'to the Cold Box!', 'to the Ferry!'][cur.to]); flashOk = false; }
      flash = 0.4; next();
    };
    return {
      update(dt) { y += (24 + api.t * 0.9) * dt; flash -= dt; if (y > 300) { api.hurt('too slow'); next(); } },
      button(id) { send(+id); },
      key(k) { if (k === '1' || k === '2' || k === '3') send(+k - 1); },
      tap(x, yy) { if (yy > 340) send(Math.min(2, Math.floor(x / (W / 3)))); },
      draw(g) {
        sky(g, '#4a3626', '#6a523a');
        for (let i = 0; i < 12; i++) circle(g, (i * 53) % W, 20 + (i * 29) % 60, 2, 'rgba(255,216,144,.5)');
        const names = ['Ledger', 'Cold Box', 'Ferry'], cols = ['#c8a070', '#a8d8e0', '#8ab06a'];
        for (let i = 0; i < 3; i++) { rr(g, 8 + i * 118, 350, 108, 110, 10, cols[i], '#3a2a20'); text(g, `${i + 1} ${names[i]}`, 62 + i * 118, 372, 18, F.ink, 'center', font); text(g, ['SQL table', 'Redis cache', 'queue'][i], 62 + i * 118, 396, 14, '#5a4a3a', 'center', font); }
        if (flash > 0) { g.fillStyle = flashOk ? 'rgba(138,200,106,.25)' : 'rgba(224,90,74,.25)'; g.fillRect(0, 0, W, H); }
        rr(g, W / 2 - 120, y, 240, 70, 14, '#fff6e4', '#8a6a3a');
        rr(g, W / 2 - 60, y - 12, 120, 16, 6, '#c0503a');
        text(g, cur.s, W / 2, y + 38, 16, F.ink, 'center', font);
      },
    };
  },
};

/** guide the glowworm through the tunnels, eating glowing spores (a snake game) */
export const glowworm: MiniGame = {
  id: 'glowworm', name: 'Glowworm Tunnels', shrine: 'Shrine of the Glowworm', region: 'hw-roots', host: 'Axolot', hostName: 'Lumi, Who Lights the Tunnels',
  how: 'Steer the glowworm with the arrows (or the buttons). Each spore you eat makes it longer. Bumping into the tunnel wall or your own tail ends the run.',
  lesson: 'Every step you add makes the next turn a little trickier. Plan a few moves ahead, like in a long refactor.',
  medals: [8, 16, 26], lives: 1, scoreLabel: 'spores',
  buttons: [{ id: 'l', label: '←', key: 'arrowleft' }, { id: 'u', label: '↑', key: 'arrowup' }, { id: 'd', label: '↓', key: 'arrowdown' }, { id: 'r', label: '→', key: 'arrowright' }],
  make(api) {
    const CW = 15, CH = 20, S = 24;
    let body = [{ x: 7, y: 10 }, { x: 6, y: 10 }, { x: 5, y: 10 }], dir = { x: 1, y: 0 }, want = dir, acc = 0;
    let food = { x: 11, y: 10 }, dead = false;
    const place = () => { do { food = { x: Math.floor(api.rng() * CW), y: Math.floor(api.rng() * CH) }; } while (body.some(b => b.x === food.x && b.y === food.y)); };
    const turn = (d: { x: number; y: number }) => { if (d.x !== -dir.x || d.y !== -dir.y) want = d; };
    const DIRS: Record<string, { x: number; y: number }> = { l: { x: -1, y: 0 }, r: { x: 1, y: 0 }, u: { x: 0, y: -1 }, d: { x: 0, y: 1 }, arrowleft: { x: -1, y: 0 }, arrowright: { x: 1, y: 0 }, arrowup: { x: 0, y: -1 }, arrowdown: { x: 0, y: 1 }, a: { x: -1, y: 0 }, d2: { x: 1, y: 0 }, w: { x: 0, y: -1 }, s: { x: 0, y: 1 } };
    return {
      update(dt) {
        if (dead) return;
        acc += dt;
        const step = Math.max(0.08, 0.17 - api.score * 0.003);
        if (acc < step) return;
        acc = 0; dir = want;
        const h = { x: body[0].x + dir.x, y: body[0].y + dir.y };
        if (h.x < 0 || h.y < 0 || h.x >= CW || h.y >= CH || body.some(b => b.x === h.x && b.y === h.y)) { dead = true; api.hurt('bonk'); return; }
        body.unshift(h);
        if (h.x === food.x && h.y === food.y) { api.add(1); place(); } else body.pop();
      },
      key(k) { const d = k === 'd' ? DIRS.d2 : DIRS[k]; if (d) turn(d); },
      button(id) { turn(DIRS[id]); },
      tap(x, y) { const hx = body[0].x * S + 12, hy = body[0].y * S; const dx = x - hx, dy = y - hy; turn(Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) }); },
      draw(g) {
        g.fillStyle = '#3a2a1e'; g.fillRect(0, 0, W, H);
        g.fillStyle = '#4a3626'; g.fillRect(0, 0, CW * S, CH * S);
        for (let i = 0; i < 40; i++) circle(g, (i * 97) % W, (i * 61) % H, 1.5, 'rgba(255,216,144,.18)');
        circle(g, food.x * S + 12, food.y * S + 12, 10 + Math.sin(api.t * 6) * 2, 'rgba(192,240,160,.3)'); circle(g, food.x * S + 12, food.y * S + 12, 5, '#c0f0a0');
        body.forEach((b, i) => { circle(g, b.x * S + 12, b.y * S + 12, i === 0 ? 11 : 9, i === 0 ? '#ffe090' : i % 2 ? '#f0c860' : '#e8b850'); });
        const h = body[0]; circle(g, h.x * S + 9, h.y * S + 10, 2, F.ink); circle(g, h.x * S + 15, h.y * S + 10, 2, F.ink);
      },
    };
  },
};

// =============== Windwhistle Heights ===============
/** hold to lift the kite, let go to let it sink; catch stars, avoid storm clouds */
export const kiteDay: MiniGame = {
  id: 'kite-day', name: 'Kite Day', shrine: 'Shrine of the High Kites', region: 'hw-heights', host: 'ButterflyBlue', hostName: 'Bao\'s Kite',
  how: 'Hold Space (or press and hold on the canvas) to catch the wind and rise; let go to sink. Collect the stars. Grey storm clouds tangle the string: touching one costs a heart.',
  lesson: 'Steady, small corrections keep a kite up. Steady, small deploys keep a service up.',
  medals: [12, 24, 38], time: 45, lives: 3,
  make(api) {
    let y = H / 2, v = 0, spawn = 0;
    let things: { x: number; y: number; storm: boolean }[] = [];
    const KX = 90;
    return {
      update(dt) {
        const lift = api.held.has(' ') || api.held.has('arrowup') || api.held.has('w') || api.pointer.down;
        v += (lift ? -380 : 300) * dt; v = Math.max(-220, Math.min(220, v)); y += v * dt;
        if (y < 30) { y = 30; v = 0; } if (y > 400) { y = 400; v = 0; }
        spawn -= dt;
        if (spawn <= 0) { things.push({ x: W + 20, y: 40 + api.rng() * 340, storm: api.rng() < 0.35 }); spawn = Math.max(0.45, 0.9 - api.t / 90); }
        const sp = 140 + api.t * 2;
        for (const t of things) t.x -= sp * dt;
        for (const t of things) if (Math.abs(t.x - KX) < (t.storm ? 26 : 18) && Math.abs(t.y - y) < (t.storm ? 20 : 18)) {
          if (t.storm) api.hurt('tangled!'); else { api.add(1); api.float('+1', t.x, t.y - 12, F.gold); }
          t.x = -99;
        }
        things = things.filter(t => t.x > -40);
      },
      draw(g) {
        sky(g, '#a8c8e8', '#f2f6fa');
        for (let i = 0; i < 4; i++) { const cx = (i * 140 - api.t * 12) % (W + 140) + 40; circle(g, cx, 60 + i * 30, 22, 'rgba(255,255,255,.7)'); circle(g, cx + 20, 56 + i * 30, 18, 'rgba(255,255,255,.7)'); }
        g.fillStyle = '#a8c890'; g.beginPath(); g.moveTo(0, H); g.quadraticCurveTo(W / 2, 400, W, H); g.fill();
        g.strokeStyle = 'rgba(90,70,50,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(KX, y + 14); g.quadraticCurveTo(KX - 20, (y + H) / 2, 40, H - 10); g.stroke();
        for (const t of things) {
          if (t.storm) { circle(g, t.x, t.y, 16, '#8a909a'); circle(g, t.x + 14, t.y - 4, 13, '#9aa0aa'); circle(g, t.x - 14, t.y + 2, 12, '#7a808a'); }
          else { g.fillStyle = '#f8d040'; g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 5 : 11, a = -Math.PI / 2 + k * Math.PI / 5; g.lineTo(t.x + Math.cos(a) * r, t.y + Math.sin(a) * r); } g.closePath(); g.fill(); }
        }
        g.fillStyle = '#e05a4a'; g.beginPath(); g.moveTo(KX, y - 16); g.lineTo(KX + 13, y); g.lineTo(KX, y + 16); g.lineTo(KX - 13, y); g.closePath(); g.fill();
        g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(KX, y - 16); g.lineTo(KX, y + 16); g.moveTo(KX - 13, y); g.lineTo(KX + 13, y); g.stroke();
      },
    };
  },
};

/** drop swinging crates onto the cart; whatever hangs over the edge falls off */
export const crateStack: MiniGame = {
  id: 'crate-stack', name: 'Crate Stacking', shrine: 'Shrine of the Stacked Crates', region: 'hw-heights', host: 'Bear', hostName: 'Barnaby, Who Packs Crates',
  how: 'A crate slides back and forth. Tap or press Space to drop it onto the stack. Whatever hangs over the edge is trimmed off, so the next crate is narrower. Miss completely and the run ends.',
  lesson: 'Each layer rests on the one below it, like the layers of a Docker image: get the bottom ones right and everything above is easier.',
  medals: [8, 14, 21], lives: 1, scoreLabel: 'crates',
  make(api) {
    const CH = 26;
    let stack = [{ x: W / 2 - 60, w: 120 }], cur = { x: 0, w: 120 }, dirn = 1, falling: { x: number; w: number; y: number }[] = [], dead = false;
    const top = () => stack[stack.length - 1];
    const drop = () => {
      if (dead) return;
      const t = top(), l = Math.max(cur.x, t.x), r = Math.min(cur.x + cur.w, t.x + t.w);
      if (r - l <= 2) { falling.push({ ...cur, y: 0 }); dead = true; api.hurt('oops'); return; }
      if (cur.x < l) falling.push({ x: cur.x, w: l - cur.x, y: 0 });
      if (cur.x + cur.w > r) falling.push({ x: r, w: cur.x + cur.w - r, y: 0 });
      stack.push({ x: l, w: r - l }); api.add(1);
      cur = { x: dirn > 0 ? 0 : W - (r - l), w: r - l };
    };
    return {
      update(dt) {
        const sp = 140 + stack.length * 9;
        cur.x += dirn * sp * dt;
        if (cur.x + cur.w > W) { cur.x = W - cur.w; dirn = -1; } if (cur.x < 0) { cur.x = 0; dirn = 1; }
        for (const f of falling) f.y += 300 * dt;
        falling = falling.filter(f => f.y < 400);
      },
      tap() { drop(); },
      key(k) { if (k === ' ' || k === 'enter') drop(); },
      draw(g) {
        sky(g, '#bcd6ee', '#f2f6fa');
        g.fillStyle = '#a8c890'; g.fillRect(0, 440, W, 40);
        const view = Math.max(0, stack.length - 12) * CH;
        const yOf = (i: number) => 420 - i * CH + view;
        const crate = (x: number, y: number, w: number) => { rr(g, x, y, w, CH - 2, 3, '#c8945a', '#6a4a2a'); g.strokeStyle = '#8a5a32'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 3, y + 3); g.lineTo(x + w - 3, y + CH - 5); g.stroke(); };
        stack.forEach((c, i) => crate(c.x, yOf(i), c.w));
        for (const f of falling) crate(f.x, yOf(stack.length) + f.y, f.w);
        crate(cur.x, Math.min(60, yOf(stack.length) - 60), cur.w);
        g.strokeStyle = '#6a5a4a'; g.beginPath(); g.moveTo(cur.x + cur.w / 2, 0); g.lineTo(cur.x + cur.w / 2, Math.min(60, yOf(stack.length) - 60)); g.stroke();
      },
    };
  },
};

export const GAMES_FOREST: MiniGame[] = [acornCatch, toadstoolPairs, fireflyJars, petalDrift, pantrySort, glowworm, kiteDay, crateStack];
