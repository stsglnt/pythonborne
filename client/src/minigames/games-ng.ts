// Mini-games for the Angular path: two shrines in each land of the lamplit city. All of them are
// action games: some carry a little JavaScript or Angular, some are just for fun.
// Controls everywhere: arrows / WASD or drag on the canvas to move, Space or a tap to act.
import { type MiniGame, type MiniApi, W, H, C, rr, text, mono, pick } from './core';

// ---------------- shared bits ----------------
const G = { brass: '#c89a48', ember: '#ff8a3a', bone: '#e8e0d0' };
/** -1, 0 or 1 from held keys */
const axis = (api: MiniApi, neg: string[], pos: string[]) => (pos.some(k => api.held.has(k)) ? 1 : 0) - (neg.some(k => api.held.has(k)) ? 1 : 0);
const LEFT = ['arrowleft', 'a'], RIGHT = ['arrowright', 'd'], UP = ['arrowup', 'w'], DOWN = ['arrowdown', 's'];
/** steer an x position by keys, or toward the pointer while it is pressed */
function steerX(api: MiniApi, x: number, speed: number, dt: number, min: number, max: number) {
  const k = axis(api, LEFT, RIGHT);
  if (k) x += k * speed * dt;
  else if (api.pointer.down) x += Math.max(-speed * dt, Math.min(speed * dt, api.pointer.x - x));
  return Math.max(min, Math.min(max, x));
}
const sky = (g: CanvasRenderingContext2D, top: string, bottom: string) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, W, H); };
const circle = (g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
const near = (ax: number, ay: number, bx: number, by: number, r: number) => (ax - bx) ** 2 + (ay - by) ** 2 < r * r;

// =============== the Lamplit Ward ===============
/** whack-a-beast: beasts glare from the windows, townsfolk peek out too */
export const beastWindows: MiniGame = {
  id: 'beast-windows', name: 'Beasts at the Windows', shrine: 'Shrine of Shuttered Windows', region: 'js-core', host: 'GoldRacoon', hostName: 'Gilt, Who Counts the Shutters',
  how: 'Red eyes glare from the windows: tap them (or press 1-9) before they vanish. Lamplit faces are frightened townsfolk. Leave them be.',
  lesson: 'Nothing to learn here. Just a hunt, and a good one. (The townsfolk thank you for your restraint.)',
  medals: [18, 32, 46], time: 40,
  make(api) {
    type Win = { kind: 0 | 1 | 2; t: number; life: number };
    const wins: Win[] = Array.from({ length: 9 }, () => ({ kind: 0, t: 0, life: 0 }));
    let spawn = 0.6, combo = 0;
    const pos = (i: number) => ({ x: 50 + (i % 3) * 110, y: 120 + Math.floor(i / 3) * 110 });
    const smack = (i: number) => {
      const w = wins[i]; const p = pos(i);
      if (w.kind === 1) { combo++; const pts = combo >= 5 ? 2 : 1; api.add(pts); api.float(`+${pts}`, p.x + 40, p.y, C.good); w.kind = 0; }
      else if (w.kind === 2) { combo = 0; api.add(-2); api.float('a townsman!', p.x + 40, p.y, C.bad); w.kind = 0; }
      else combo = 0;
    };
    return {
      update(dt) {
        spawn -= dt;
        for (const w of wins) if (w.kind) { w.t += dt; if (w.t > w.life) { if (w.kind === 1) combo = 0; w.kind = 0; } }
        if (spawn <= 0) {
          const free = wins.map((w, i) => (w.kind ? -1 : i)).filter(i => i >= 0);
          if (free.length) { const w = wins[pick(free, api.rng)]; w.kind = api.rng() < 0.75 ? 1 : 2; w.t = 0; w.life = Math.max(0.55, 1.4 - api.t / 45); }
          spawn = Math.max(0.28, 0.75 - api.t / 70);
        }
      },
      draw(g) {
        sky(g, '#0c0a12', '#2a1820');
        circle(g, 300, 50, 26, '#e8d8c8');
        g.fillStyle = '#1a1218'; g.fillRect(20, 90, W - 40, H - 110);
        g.beginPath(); g.moveTo(10, 92); g.lineTo(W / 2, 40); g.lineTo(W - 10, 92); g.fill();
        wins.forEach((w, i) => {
          const p = pos(i);
          rr(g, p.x, p.y, 80, 80, 4, w.kind ? '#2a1a12' : '#0a0608', G.brass);
          if (w.kind === 1) { g.globalAlpha = Math.min(1, w.t * 6); for (const ex of [26, 54]) { circle(g, p.x + ex, p.y + 38, 7, '#ff3020'); circle(g, p.x + ex, p.y + 38, 2, '#fff0a0'); } g.globalAlpha = 1; }
          else if (w.kind === 2) { rr(g, p.x + 8, p.y + 8, 64, 64, 4, 'rgba(255,190,90,.35)'); circle(g, p.x + 40, p.y + 42, 14, '#e8c8a0'); circle(g, p.x + 35, p.y + 40, 2, '#222'); circle(g, p.x + 45, p.y + 40, 2, '#222'); circle(g, p.x + 40, p.y + 49, 3, '#222'); }
          else { g.fillStyle = '#3a2a22'; g.fillRect(p.x + 38, p.y, 4, 80); g.fillRect(p.x, p.y + 38, 80, 4); }
          text(g, String(i + 1), p.x + 8, p.y + 10, 9, C.muted, 'left');
        });
        if (combo >= 3) text(g, `combo ${combo}`, W / 2, 24, 14, C.gold);
      },
      tap(x, y) { wins.forEach((_, i) => { const p = pos(i); if (x >= p.x && x <= p.x + 80 && y >= p.y && y <= p.y + 80) smack(i); }); },
      key(k) { const n = +k; if (n >= 1 && n <= 9) smack(n - 1); },
    };
  },
};

/** catch what typeof says; dodge the rest */
export const typeofCatch: MiniGame = {
  id: 'typeof-catch', name: 'Typeof Catch', shrine: 'Shrine of the Lying Lamps', region: 'js-core', host: 'GreyTrex', hostName: 'Ponder, Who Asks typeof',
  how: 'Values fall from the lamps. The sign says which typeof to catch: move your basket (arrows or drag) and catch only those. Wrong catches cost a life. The sign changes every few seconds.',
  lesson: 'typeof null is "object", typeof NaN is "number", arrays are "object" and classes are "function". The lamps lie the way JavaScript does.',
  medals: [14, 26, 38], time: 50, lives: 3,
  make(api) {
    const VALS: [string, string][] = [['42', 'number'], ['NaN', 'number'], ['3.14', 'number'], ['-0', 'number'], ['"hi"', 'string'], ['`x`', 'string'], ['"42"', 'string'], ['true', 'boolean'], ['!0', 'boolean'], ['false', 'boolean'],
      ['null', 'object'], ['[]', 'object'], ['{}', 'object'], ['new Date()', 'object'], ['() => {}', 'function'], ['class A {}', 'function'], ['Math.max', 'function'], ['undefined', 'undefined'], ['void 0', 'undefined']];
    const TARGETS = ['number', 'string', 'boolean', 'object', 'function', 'undefined'];
    let x = W / 2, target = pick(TARGETS, api.rng), change = 10, spawn = 0;
    let drops: { s: string; t: string; x: number; y: number; v: number }[] = [];
    return {
      update(dt) {
        x = steerX(api, x, 300, dt, 40, W - 40);
        change -= dt; if (change <= 0) { target = pick(TARGETS.filter(t => t !== target), api.rng); change = 10; api.float(`now: ${target}`, W / 2, 120, C.gold); }
        spawn -= dt;
        if (spawn <= 0) {
          const want = api.rng() < 0.45, pool = VALS.filter(v => (v[1] === target) === want);
          const [s, t] = pick(pool, api.rng);
          drops.push({ s, t, x: 40 + api.rng() * (W - 80), y: 70, v: 70 + api.t * 2 + api.rng() * 30 });
          spawn = Math.max(0.45, 1.1 - api.t / 60);
        }
        for (const d of drops) d.y += d.v * dt;
        for (const d of drops) if (d.y > 400 && d.y < 430 && Math.abs(d.x - x) < 44) {
          if (d.t === target) { api.add(1); api.float('+1', d.x, 390, C.good); } else api.hurt(`that was ${d.t}`);
          d.y = 999;
        }
        drops = drops.filter(d => d.y < H);
      },
      draw(g) {
        sky(g, '#0e0a12', '#24161a');
        rr(g, W / 2 - 100, 14, 200, 40, 6, '#2a1c14', G.brass);
        text(g, `typeof === "${target}"`, W / 2, 34, 14, G.ember, 'center', mono);
        rr(g, W / 2 - 100, 56, 200 * (change / 10), 3, 1, G.brass);
        for (let i = 0; i < 4; i++) { g.fillStyle = '#2a2026'; g.fillRect(30 + i * 100, 62, 3, 12); circle(g, 31 + i * 100, 76, 5, '#ffb040'); }
        for (const d of drops) { rr(g, d.x - 36, d.y - 12, 72, 24, 12, 'rgba(255,190,90,.15)', '#ffb040'); text(g, d.s, d.x, d.y, 12, C.text, 'center', mono); }
        g.fillStyle = '#3a2a1a'; g.fillRect(x - 40, 410, 80, 22); g.fillStyle = G.brass; g.fillRect(x - 44, 406, 88, 5);
        circle(g, x, 444, 7, '#ffb040');
      },
    };
  },
};

// =============== the Cathedral of Strict Types ===============
/** a four-lane rhythm game: the choir's hymn */
export const choirRhythm: MiniGame = {
  id: 'choir-rhythm', name: 'Hymn of the Strict', shrine: 'Shrine of the Strict Confession', region: 'ts-cathedral', host: 'HeartRed', hostName: 'Contrita, Who Keeps the Beat',
  how: 'Notes fall down four lanes. Hit each lane as its note crosses the golden line: keys D F J K (or 1-4), or tap the lane. Misses break your streak.',
  lesson: 'The choir thanks you. (In TypeScript, as in a hymn, exactly right beats roughly right.)',
  medals: [30, 60, 90], time: 45,
  make(api) {
    const LINE = 400, KEYS = ['d', 'f', 'j', 'k'];
    let notes: { lane: number; y: number; done: boolean }[] = [], next = 0.6, streak = 0, flash = [0, 0, 0, 0];
    const lx = (i: number) => 30 + i * 78;
    const press = (lane: number) => {
      flash[lane] = 0.15;
      const n = notes.filter(n => !n.done && n.lane === lane).sort((a, b) => Math.abs(a.y - LINE) - Math.abs(b.y - LINE))[0];
      if (n && Math.abs(n.y - LINE) < 34) { n.done = true; streak++; const p = Math.abs(n.y - LINE) < 12 ? 2 : 1; api.add(p + (streak >= 10 ? 1 : 0)); api.float(p === 2 ? 'perfect' : 'good', lx(lane) + 36, LINE - 30, p === 2 ? C.gold : C.good); }
      else streak = 0;
    };
    return {
      update(dt) {
        const speed = 170 + api.t * 3;
        next -= dt;
        if (next <= 0) { notes.push({ lane: Math.floor(api.rng() * 4), y: -10, done: false }); if (api.t > 15 && api.rng() < 0.25) notes.push({ lane: Math.floor(api.rng() * 4), y: -10, done: false }); next = Math.max(0.28, 0.7 - api.t / 80); }
        for (const n of notes) { n.y += speed * dt; if (!n.done && n.y > LINE + 40) { n.done = true; streak = 0; api.float('miss', lx(n.lane) + 36, LINE + 20, C.bad); } }
        notes = notes.filter(n => !n.done);
        flash = flash.map(f => Math.max(0, f - dt));
      },
      draw(g) {
        sky(g, '#0c0c18', '#1e1430');
        for (let i = 0; i < 4; i++) {
          g.fillStyle = flash[i] > 0 ? 'rgba(232,193,112,.18)' : 'rgba(255,255,255,.03)'; g.fillRect(lx(i), 0, 72, H);
          text(g, KEYS[i].toUpperCase(), lx(i) + 36, 460, 14, C.muted);
        }
        g.fillStyle = G.brass; g.fillRect(20, LINE, W - 40, 3);
        for (const n of notes) { circle(g, lx(n.lane) + 36, n.y, 15, '#e8e0f8'); circle(g, lx(n.lane) + 36, n.y, 9, '#9a2030'); }
        if (streak >= 5) text(g, `${streak} in a row`, W / 2, 24, 14, C.gold);
      },
      key(k) { const i = KEYS.indexOf(k); if (i >= 0) press(i); else if (/^[1-4]$/.test(k)) press(+k - 1); },
      tap(x) { press(Math.max(0, Math.min(3, Math.floor((x - 30) / 78)))); },
    };
  },
};

/** a lane shooter at the cathedral gate: only strings may pass */
export const typeGuard: MiniGame = {
  id: 'type-guard', name: 'Type Guard', shrine: 'Shrine of the Shaping Hands', region: 'ts-cathedral', host: 'KappaRed', hostName: 'Mold, Warden of the Gate',
  how: 'The gate is declared `: string`. Values march down three lanes: shoot (Space, or tap a lane) everything that is not a string and let the strings through. Move between lanes with the arrows.',
  lesson: 'A type annotation is a gate: TypeScript lets through only what fits and stops the rest before it ever runs.',
  medals: [14, 26, 38], time: 50, lives: 3,
  make(api) {
    const VALS: [string, boolean][] = [['"lamp"', true], ['`hymn`', true], ["'a'", true], ['"42"', true], ['String(1)', true], ['42', false], ['null', false], ['true', false], ['[]', false], ['{}', false], ['undefined', false], ['0n', false], ['NaN', false]];
    let lane = 1, cool = 0, spawn = 0.4;
    let foes: { s: string; ok: boolean; lane: number; y: number }[] = [], bolts: { lane: number; y: number }[] = [];
    const lx = (i: number) => 70 + i * 110;
    const fire = () => { if (cool > 0) return; bolts.push({ lane, y: 400 }); cool = 0.22; };
    return {
      update(dt) {
        cool -= dt; spawn -= dt;
        if (spawn <= 0) { const [s, ok] = pick(VALS, api.rng); foes.push({ s, ok, lane: Math.floor(api.rng() * 3), y: 40 }); spawn = Math.max(0.5, 1.2 - api.t / 50); }
        const v = 55 + api.t * 1.6;
        for (const f of foes) f.y += v * dt;
        for (const b of bolts) b.y -= 420 * dt;
        for (const b of bolts) for (const f of foes) if (f.lane === b.lane && Math.abs(f.y - b.y) < 18 && b.y > -10 && f.y < 900) {
          b.y = -99; f.y = 999;
          if (f.ok) { api.add(-1); api.float('it was a string!', lx(f.lane), 300, C.bad); } else { api.add(1); api.float('+1', lx(f.lane), 300, C.good); }
        }
        for (const f of foes) if (f.y > 420 && f.y < 900) { if (f.ok) { api.add(1); api.float('passes', lx(f.lane), 400, C.good); } else api.hurt(`${f.s} got through`); f.y = 999; }
        foes = foes.filter(f => f.y < 900); bolts = bolts.filter(b => b.y > -20);
      },
      draw(g) {
        sky(g, '#10101a', '#26182a');
        for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(255,255,255,.03)'; g.fillRect(lx(i) - 50, 0, 100, H); }
        rr(g, 20, 420, W - 40, 16, 4, '#3a2a1a', G.brass); text(g, 'gate : string', W / 2, 428, 11, G.bone, 'center', mono);
        for (const f of foes) { rr(g, lx(f.lane) - 46, f.y - 14, 92, 28, 6, '#1e1626', '#9a8aa0'); text(g, f.s, lx(f.lane), f.y, 12, C.text, 'center', mono); }
        for (const b of bolts) { g.fillStyle = '#ffe080'; g.fillRect(lx(b.lane) - 2, b.y - 10, 4, 14); }
        g.fillStyle = G.bone; g.beginPath(); g.moveTo(lx(lane), 446); g.lineTo(lx(lane) - 14, 470); g.lineTo(lx(lane) + 14, 470); g.fill();
      },
      key(k) {
        if (k === ' ' || UP.includes(k)) fire();
        else if (LEFT.includes(k)) lane = Math.max(0, lane - 1);
        else if (RIGHT.includes(k)) lane = Math.min(2, lane + 1);
      },
      tap(x) { lane = Math.max(0, Math.min(2, Math.floor((x - 15) / 110))); fire(); },
    };
  },
};

// =============== the Painted Quarter ===============
/** stack the boxes: whatever hangs over the edge is cut away */
export const boxStacker: MiniGame = {
  id: 'box-stacker', name: 'Box Model Tower', shrine: 'Shrine of the Two Brushes', region: 'hc-quarter', host: 'Panda', hostName: 'Smudge, Who Stacks the Easels',
  how: 'A box slides back and forth. Drop it (Space or tap) onto the tower. Whatever hangs over the edge is cut off, so the tower narrows. Perfect drops keep it wide and score double.',
  lesson: 'Content, padding, border, margin: every layer adds up. box-sizing: border-box keeps the width you asked for.',
  medals: [10, 20, 32],
  make(api) {
    const BH = 20, colors = ['#d06a9a', '#5a9ae0', '#f0c040', '#5ad09a', '#c890ff', '#ff8a40'];
    let stack: { x: number; w: number; c: string }[] = [{ x: 90, w: 180, c: '#5a4a6a' }], cur = { x: 0, w: 180, dir: 1 }, dead = false, cam = 0;
    const drop = () => {
      if (dead) return;
      const top = stack[stack.length - 1];
      const l = Math.max(cur.x, top.x), r = Math.min(cur.x + cur.w, top.x + top.w);
      if (r <= l) { dead = true; api.float('it fell', W / 2, 200, C.bad); window.setTimeout(() => api.end(), 700); return; }
      let w = r - l, x = l;
      if (Math.abs(cur.x - top.x) < 5) { w = top.w; x = top.x; api.float('perfect', W / 2, 160, C.gold); api.add(1); }
      stack.push({ x, w, c: colors[stack.length % colors.length] }); api.add(1);
      cur = { x: stack.length % 2 ? -w : W, w, dir: stack.length % 2 ? 1 : -1 };
    };
    return {
      update(dt) {
        if (dead) return;
        cur.x += cur.dir * (140 + stack.length * 9) * dt;
        if (cur.x > W - cur.w + 40) cur.dir = -1;
        if (cur.x < -40) cur.dir = 1;
        cam += (Math.max(0, stack.length - 12) * BH - cam) * Math.min(1, dt * 4);
      },
      draw(g) {
        sky(g, '#1a1020', '#3a2030');
        const base = 460 + cam;
        stack.forEach((b, i) => { g.fillStyle = b.c; g.fillRect(b.x, base - (i + 1) * BH, b.w, BH - 2); g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(b.x, base - (i + 1) * BH, b.w, 3); });
        if (!dead) { const y = base - (stack.length + 1) * BH; g.fillStyle = colors[stack.length % colors.length]; g.fillRect(cur.x, y, cur.w, BH - 2); g.strokeStyle = G.bone; g.strokeRect(cur.x, y, cur.w, BH - 2); }
        text(g, `${stack.length - 1} floors`, W / 2, 24, 14, C.gold);
      },
      key(k) { if (k === ' ' || k === 'enter') drop(); },
      tap() { drop(); },
    };
  },
};

/** a shooting gallery of frames; never hit the painter */
export const paintSplat: MiniGame = {
  id: 'paint-splat', name: 'Paint the Frames', shrine: 'Shrine of the Hanging Frames', region: 'hc-quarter', host: 'LanternGreen', hostName: 'Hang, Who Lets You Throw Paint',
  how: 'Empty frames glide across the gallery. Tap them to splash them with paint (or aim with the arrows and press Space). Never splash the painter\'s own portrait.',
  lesson: 'Just for fun. Somewhere a designer is screaming about contrast ratios.',
  medals: [16, 30, 44], time: 45,
  make(api) {
    const COLS = ['#d06a9a', '#5a9ae0', '#f0c040', '#5ad09a', '#ff8a40'];
    let frames: { x: number; y: number; v: number; painter: boolean; splat: string | null; t: number }[] = [], spawn = 0, ax = W / 2, ay = 250;
    const shoot = (x: number, y: number) => {
      const f = frames.find(f => !f.splat && x > f.x - 32 && x < f.x + 32 && y > f.y - 38 && y < f.y + 38);
      if (!f) return;
      f.splat = pick(COLS, api.rng); f.t = 0;
      if (f.painter) { api.add(-3); api.float('the painter!', f.x, f.y, C.bad); } else { api.add(1); api.float('+1', f.x, f.y - 40, C.good); }
    };
    return {
      update(dt) {
        spawn -= dt;
        if (spawn <= 0) { const row = Math.floor(api.rng() * 3), dir = row % 2 ? -1 : 1; frames.push({ x: dir > 0 ? -40 : W + 40, y: 130 + row * 120, v: dir * (70 + api.t * 2.2 + api.rng() * 40), painter: api.rng() < 0.2, splat: null, t: 0 }); spawn = Math.max(0.35, 0.9 - api.t / 60); }
        for (const f of frames) { f.x += f.v * dt; if (f.splat) f.t += dt; }
        frames = frames.filter(f => f.x > -60 && f.x < W + 60 && f.t < 0.6);
        ax = Math.max(10, Math.min(W - 10, ax + axis(api, LEFT, RIGHT) * 260 * dt)); ay = Math.max(60, Math.min(H - 20, ay + axis(api, UP, DOWN) * 260 * dt));
      },
      draw(g) {
        sky(g, '#1a1018', '#2a1a20');
        for (let r = 0; r < 3; r++) { g.fillStyle = '#3a2a22'; g.fillRect(0, 86 + r * 120, W, 4); }
        for (const f of frames) {
          rr(g, f.x - 30, f.y - 36, 60, 72, 2, f.splat ?? '#1a1622', G.brass);
          if (f.painter && !f.splat) { circle(g, f.x, f.y - 4, 14, '#f0ece8'); g.fillStyle = '#3a2a4a'; g.fillRect(f.x - 16, f.y - 22, 32, 6); circle(g, f.x - 5, f.y - 6, 2, '#222'); circle(g, f.x + 5, f.y - 6, 2, '#222'); g.fillStyle = '#c0392b'; g.fillRect(f.x - 6, f.y + 4, 12, 2); }
          if (f.splat) for (let k = 0; k < 6; k++) circle(g, f.x + Math.cos(k) * 44 * f.t, f.y + Math.sin(k * 2) * 44 * f.t, 4, f.splat);
        }
        if (!api.pointer.seen) { g.strokeStyle = G.ember; g.beginPath(); g.arc(ax, ay, 10, 0, 7); g.stroke(); g.fillStyle = G.ember; g.fillRect(ax - 1, ay - 14, 2, 28); g.fillRect(ax - 14, ay - 1, 28, 2); }
      },
      tap(x, y) { shoot(x, y); },
      key(k) { if (k === ' ') shoot(ax, ay); },
    };
  },
};

// =============== the Choir Cathedral ===============
/** snake: lead the candle procession */
export const candleSnake: MiniGame = {
  id: 'candle-snake', name: 'Candle Procession', shrine: 'Shrine of the Ordered Hymn', region: 'ng-cathedral', host: 'Octopus2', hostName: 'Cantus, Who Leads the Procession',
  how: 'Lead the procession of choristers (arrows, or tap to the side you want to turn to). Each candle you gather adds a chorister to the line. Don\'t walk into the walls or into your own procession.',
  lesson: 'Order matters: every chorister follows the one before, like lifecycle hooks: constructor, ngOnChanges, ngOnInit, always in the same order.',
  medals: [8, 16, 26], lives: 1,
  make(api) {
    const N = 15, S = 22, OX = (W - N * S) / 2, OY = 100;
    let body = [{ x: 7, y: 9 }, { x: 6, y: 9 }, { x: 5, y: 9 }], dir = { x: 1, y: 0 }, want = dir, tick = 0, candle = { x: 10, y: 5 }, dead = false;
    const place = () => { do { candle = { x: Math.floor(api.rng() * N), y: Math.floor(api.rng() * N) }; } while (body.some(b => b.x === candle.x && b.y === candle.y)); };
    const turn = (x: number, y: number) => { if (x !== -dir.x || y !== -dir.y) want = { x, y }; };
    return {
      update(dt) {
        if (dead) return;
        tick += dt;
        if (tick < Math.max(0.07, 0.17 - body.length * 0.004)) return;
        tick = 0; dir = want;
        const h = { x: body[0].x + dir.x, y: body[0].y + dir.y };
        if (h.x < 0 || h.y < 0 || h.x >= N || h.y >= N || body.some(b => b.x === h.x && b.y === h.y)) { dead = true; api.hurt('the procession stumbles'); return; }
        body.unshift(h);
        if (h.x === candle.x && h.y === candle.y) { api.add(1); api.float('+1', OX + h.x * S, OY + h.y * S, C.gold); place(); } else body.pop();
      },
      draw(g) {
        sky(g, '#0e0c18', '#1c1630');
        rr(g, OX - 4, OY - 4, N * S + 8, N * S + 8, 4, '#16121e', G.brass);
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if ((i + j) % 2) { g.fillStyle = 'rgba(255,255,255,.02)'; g.fillRect(OX + i * S, OY + j * S, S, S); }
        g.fillStyle = '#e8e0d0'; g.fillRect(OX + candle.x * S + 8, OY + candle.y * S + 7, 6, 12); circle(g, OX + candle.x * S + 11, OY + candle.y * S + 5, 4, '#ffb040');
        body.forEach((b, i) => { circle(g, OX + b.x * S + 11, OY + b.y * S + 11, i ? 8 : 10, i ? '#d8dce8' : '#9ab8ff'); if (i) circle(g, OX + b.x * S + 11, OY + b.y * S + 4, 3, '#ffd060'); });
        text(g, `${body.length - 3} candles`, W / 2, 60, 14, C.gold);
      },
      key(k) { if (UP.includes(k)) turn(0, -1); else if (DOWN.includes(k)) turn(0, 1); else if (LEFT.includes(k)) turn(-1, 0); else if (RIGHT.includes(k)) turn(1, 0); },
      tap(x, y) { const h = body[0], dx = x - (OX + h.x * S + 11), dy = y - (OY + h.y * S + 11); if (Math.abs(dx) > Math.abs(dy)) turn(Math.sign(dx), 0); else turn(0, Math.sign(dy)); },
    };
  },
};

/** flappy flight between organ pipes */
export const organFlight: MiniGame = {
  id: 'organ-flight', name: 'Organ Flight', shrine: 'Shrine of the Four Bells', region: 'ng-cathedral', host: 'SpiderYellow', hostName: 'Ringer, Who Flies Between the Pipes',
  how: 'Fly a little bell between the organ pipes. Space or tap to flap. Every gap you pass rings out a point.',
  lesson: 'Just for fun. The organ plays a note for every gap you pass.',
  medals: [6, 14, 24], lives: 1,
  make(api) {
    let y = 220, vy = 0, pipes: { x: number; gap: number; passed: boolean }[] = [], spawn = 0, dead = false;
    const flap = () => { if (!dead) vy = -260; };
    return {
      update(dt) {
        if (dead) return;
        vy += 720 * dt; y += vy * dt;
        spawn -= dt; if (spawn <= 0) { pipes.push({ x: W + 30, gap: 110 + api.rng() * 240, passed: false }); spawn = 1.6; }
        const sp = 120 + Math.min(80, api.t * 2);
        for (const p of pipes) {
          p.x -= sp * dt;
          if (!p.passed && p.x < 80) { p.passed = true; api.add(1); api.float('♪', 80, y - 20, C.gold); }
          if (p.x > 50 && p.x < 110 && (y < p.gap - 62 || y > p.gap + 62)) { dead = true; api.hurt('clang!'); }
        }
        if (y > H - 10 || y < 0) { dead = true; api.hurt('clang!'); }
        pipes = pipes.filter(p => p.x > -60);
      },
      draw(g) {
        sky(g, '#0a0c1a', '#22183a');
        for (const p of pipes) for (const [y0, y1] of [[0, p.gap - 62], [p.gap + 62, H]]) {
          const gr = g.createLinearGradient(p.x - 30, 0, p.x + 30, 0); gr.addColorStop(0, '#7a5a2a'); gr.addColorStop(0.4, '#e8c170'); gr.addColorStop(1, '#5a3e1a');
          g.fillStyle = gr; g.fillRect(p.x - 26, y0, 52, y1 - y0);
          g.fillStyle = '#3a2a12'; g.fillRect(p.x - 30, y0 === 0 ? y1 - 10 : y0, 60, 10);
        }
        g.fillStyle = G.brass; g.beginPath(); g.moveTo(68, y + 10); g.quadraticCurveTo(80, y - 22, 92, y + 10); g.fill(); circle(g, 80, y + 12, 3, '#fff0a0');
        const wing = Math.sin(api.t * 20) > 0 ? 6 : 0;
        g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(58 - wing, y - 4, 8, 2); g.fillRect(94 + wing, y - 4, 8, 2);
      },
      key(k) { if (k === ' ' || UP.includes(k)) flap(); },
      tap() { flap(); },
    };
  },
};

// =============== the Tidewatch Hamlet ===============
export const leakHunt: MiniGame = {
  id: 'leak-hunt', name: 'Leak Hunt', shrine: 'Shrine of the Rising Water', region: 'rx-hamlet', host: 'RedOctopus', hostName: 'Bilge, Who Never Lets Go',
  how: 'Subscriptions bubble up. Tap the ones that would leak when the component is destroyed. Leave the safe ones alone; they float away by themselves. A leak that reaches the surface costs a life.',
  lesson: 'HTTP calls complete on their own; the async pipe, takeUntilDestroyed and toSignal clean up. An interval or a valueChanges subscription with no teardown lives forever.',
  medals: [12, 22, 32], time: 50, lives: 4,
  make(api) {
    const LEAKY = ['interval(1000).subscribe()', 'form.valueChanges.subscribe(f)', 'store.select(s).subscribe(f)', 'fromEvent(window, "resize")…', 'subject.subscribe(f)', 'router.events.subscribe(f)'];
    const SAFE = ['http.get(u).subscribe(f)', 'obs$ | async', 'x$.pipe(takeUntilDestroyed())', 'toSignal(x$)', 'of(1, 2).subscribe(f)', 'x$.pipe(take(1)).subscribe()'];
    let bubbles: { s: string; leak: boolean; x: number; y: number; v: number; ph: number }[] = [], spawn = 0;
    const bx = (b: { x: number; ph: number }) => b.x + Math.sin(b.ph) * 10;
    return {
      update(dt) {
        spawn -= dt;
        if (spawn <= 0) { const leak = api.rng() < 0.55; bubbles.push({ s: pick(leak ? LEAKY : SAFE, api.rng), leak, x: 100 + api.rng() * (W - 200), y: H + 20, v: 40 + api.t * 1.1 + api.rng() * 20, ph: api.rng() * 6 }); spawn = Math.max(0.55, 1.3 - api.t / 45); }
        for (const b of bubbles) { b.y -= b.v * dt; b.ph += dt * 2; }
        for (const b of bubbles) if (b.y < 50) { if (b.leak) api.hurt('a leak reached the surface'); b.y = -99; }
        bubbles = bubbles.filter(b => b.y > -50);
      },
      draw(g) {
        sky(g, '#0a1a22', '#062a30');
        g.fillStyle = 'rgba(200,240,255,.08)'; g.fillRect(0, 40, W, 6);
        for (const b of bubbles) {
          g.font = `500 11px ${mono}`; const w = Math.min(W - 20, g.measureText(b.s).width + 18);
          rr(g, bx(b) - w / 2, b.y - 13, w, 26, 13, 'rgba(200,240,255,.12)', '#9ad8ff');
          text(g, b.s, bx(b), b.y, 11, C.text, 'center', mono);
        }
      },
      tap(x, y) {
        const b = bubbles.find(b => Math.abs(b.y - y) < 16 && Math.abs(bx(b) - x) < 110);
        if (!b) return;
        b.y = -99;
        if (b.leak) { api.add(1); api.float('+1 unsubscribed', x, y, C.good); } else { api.add(-1); api.float('that one was safe', x, y, C.bad); }
      },
    };
  },
};

/** an endless runner along the shore */
export const tideRunner: MiniGame = {
  id: 'tide-runner', name: 'Tide Runner', shrine: 'Shrine of the Turning Tide', region: 'rx-hamlet', host: 'AxolotBlue', hostName: 'Ebb, Who Races the Waves',
  how: 'Run along the shore. Jump crabs and breaking waves with Space or a tap (again in the air for a second jump). Grab the floating pearls.',
  lesson: 'Just for fun. The tide never completes; neither does this run, until you trip.',
  medals: [12, 25, 40], lives: 1,
  make(api) {
    const GROUND = 400;
    let y = GROUND, vy = 0, jumps = 0, obs: { x: number; kind: 0 | 1 }[] = [], pearls: { x: number; y: number }[] = [], spawn = 1, dist = 0, dead = false;
    const jump = () => { if (dead || jumps >= 2) return; vy = -440; jumps++; };
    return {
      update(dt) {
        if (dead) return;
        const sp = 170 + api.t * 4;
        dist += sp * dt; if (dist > 100) { dist -= 100; api.add(1); }
        vy += 1300 * dt; y += vy * dt; if (y >= GROUND) { y = GROUND; vy = 0; jumps = 0; }
        spawn -= dt;
        if (spawn <= 0) { obs.push({ x: W + 20, kind: api.rng() < 0.6 ? 0 : 1 }); if (api.rng() < 0.5) pearls.push({ x: W + 90, y: GROUND - 80 - api.rng() * 60 }); spawn = Math.max(0.6, 1.4 - api.t / 50) + api.rng() * 0.5; }
        for (const o of obs) o.x -= sp * dt;
        for (const p of pearls) p.x -= sp * dt;
        for (const o of obs) { const h = o.kind ? 34 : 18; if (o.x > 52 && o.x < 88 && y > GROUND - h) { dead = true; api.hurt(o.kind ? 'the wave takes you' : 'pinched!'); } }
        for (const p of pearls) if (near(70, y - 14, p.x, p.y, 20)) { p.x = -99; api.add(3); api.float('+3', 70, y - 40, C.gold); }
        obs = obs.filter(o => o.x > -40); pearls = pearls.filter(p => p.x > -40);
      },
      draw(g) {
        sky(g, '#0c1420', '#2a3a48');
        circle(g, 290, 70, 22, '#d8e0e8');
        g.fillStyle = '#1a2a30'; g.fillRect(0, GROUND, W, H - GROUND);
        g.fillStyle = '#3a5a6a'; for (let x = -((api.t * 60) % 40); x < W; x += 40) { g.beginPath(); g.arc(x + 20, GROUND + 2, 20, Math.PI, 0); g.fill(); }
        for (const o of obs) {
          if (o.kind) { g.fillStyle = '#9ad8f0'; g.beginPath(); g.moveTo(o.x - 22, GROUND); g.quadraticCurveTo(o.x, GROUND - 60, o.x + 22, GROUND); g.fill(); g.fillStyle = '#e8f8ff'; g.fillRect(o.x - 6, GROUND - 34, 14, 3); }
          else { circle(g, o.x, GROUND - 8, 10, '#c0482a'); g.fillStyle = '#c0482a'; g.fillRect(o.x - 16, GROUND - 14, 6, 3); g.fillRect(o.x + 10, GROUND - 14, 6, 3); circle(g, o.x - 4, GROUND - 14, 2, '#fff'); circle(g, o.x + 4, GROUND - 14, 2, '#fff'); }
        }
        for (const p of pearls) { circle(g, p.x, p.y, 7, '#f0f0ff'); circle(g, p.x - 2, p.y - 2, 2, '#fff'); }
        g.fillStyle = '#3a2a22'; g.fillRect(62, y - 28, 16, 20); circle(g, 70, y - 34, 7, '#e8c8a0'); g.fillStyle = '#2a2026'; g.fillRect(60, y - 44, 20, 5);
        const leg = Math.sin(api.t * 18) * 4; g.fillStyle = '#1a1418'; g.fillRect(64 + leg, y - 8, 4, 8); g.fillRect(72 - leg, y - 8, 4, 8);
      },
      key(k) { if (k === ' ' || UP.includes(k)) jump(); },
      tap() { jump(); },
    };
  },
};

// =============== the Fogbound Wharf ===============
/** breakout among the cargo */
export const harbourBreakout: MiniGame = {
  id: 'harbour-breakout', name: 'Harbour Breakout', shrine: 'Shrine of Sealed Crates', region: 'wp-wharf', host: 'GreenOctopus', hostName: 'Wax, Who Breaks the Seals',
  how: 'Bounce the lantern off your plank (arrows or drag) and smash the crates. Golden crates are worth more. Don\'t let the lantern sink. Space or tap launches it.',
  lesson: 'Just for fun. Every crate carried a payload; none of them had a Content-Type.',
  medals: [20, 40, 60], lives: 3,
  make(api) {
    let px = W / 2, ball = { x: W / 2, y: 380, vx: 130, vy: -230 }, held = true;
    let crates: { x: number; y: number; hp: number; gold: boolean }[] = [];
    const build = () => { crates = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) crates.push({ x: 14 + c * 48, y: 70 + r * 24, hp: 1, gold: api.rng() < 0.12 }); };
    build();
    const launch = () => { if (held) { held = false; ball.vx = (api.rng() - 0.5) * 260; ball.vy = -260; } };
    return {
      update(dt) {
        px = steerX(api, px, 340, dt, 40, W - 40);
        if (held) { ball.x = px; ball.y = 400; return; }
        ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        if (ball.x < 6 || ball.x > W - 6) { ball.vx = -ball.vx; ball.x = Math.max(6, Math.min(W - 6, ball.x)); }
        if (ball.y < 50) ball.vy = Math.abs(ball.vy);
        if (ball.vy > 0 && ball.y > 404 && ball.y < 418 && Math.abs(ball.x - px) < 44) { ball.vy = -Math.min(520, Math.abs(ball.vy) * 1.02); ball.vx = (ball.x - px) * 6; }
        if (ball.y > H) { api.hurt('the lantern sinks'); held = true; }
        for (const c of crates) if (c.hp && ball.x > c.x - 4 && ball.x < c.x + 48 && ball.y > c.y - 4 && ball.y < c.y + 24) {
          c.hp = 0; ball.vy = -ball.vy; api.add(c.gold ? 3 : 1); api.float(c.gold ? '+3' : '+1', c.x + 22, c.y, c.gold ? C.gold : C.good); break;
        }
        if (crates.every(c => !c.hp)) { build(); held = true; api.add(5); api.float('cleared! +5', W / 2, 240, C.gold); }
      },
      draw(g) {
        sky(g, '#10141a', '#1e2a30');
        for (const c of crates) if (c.hp) { rr(g, c.x, c.y, 44, 20, 2, c.gold ? '#c89a48' : '#6a4a2a', '#2a1a10'); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(c.x + 20, c.y, 3, 20); }
        g.fillStyle = '#5a4a3a'; g.fillRect(px - 40, 410, 80, 10); g.fillStyle = G.brass; g.fillRect(px - 40, 410, 80, 2);
        circle(g, ball.x, ball.y, 6, '#ffcf60'); g.globalAlpha = 0.2; circle(g, ball.x, ball.y, 16, '#ffcf60'); g.globalAlpha = 1;
        g.fillStyle = 'rgba(80,120,140,.4)'; g.fillRect(0, 440, W, H - 440);
        if (held) text(g, 'Space or tap to launch', W / 2, 300, 13, C.muted);
      },
      key(k) { if (k === ' ') launch(); },
      tap() { launch(); },
    };
  },
};

/** a harbour cannon against the fishmen's boats */
export const cannonWatch: MiniGame = {
  id: 'cannon-watch', name: 'Cannon Watch', shrine: 'Shrine of the Harbour Guns', region: 'wp-wharf', host: 'FishRed', hostName: 'Tally, the Gunner Carp',
  how: 'Boats of fishmen row in through the fog. Aim the harbour cannon (arrows, or point) and fire with Space or a tap. Leave the white-sailed fishing boats alone.',
  lesson: 'Just for fun. Though a good CORS policy is a harbour cannon too: let the friendly boats in, turn the rest away.',
  medals: [12, 24, 36], time: 50, lives: 3,
  make(api) {
    const CX = W / 2, CY = 450;
    let ang = -Math.PI / 2, shots: { x: number; y: number; vx: number; vy: number }[] = [], boats: { x: number; y: number; v: number; friend: boolean }[] = [], spawn = 0.5, cool = 0;
    const fire = () => { if (cool > 0) return; cool = 0.35; shots.push({ x: CX + Math.cos(ang) * 30, y: CY + Math.sin(ang) * 30, vx: Math.cos(ang) * 380, vy: Math.sin(ang) * 380 }); };
    const clampA = (a: number) => Math.max(-Math.PI + 0.2, Math.min(-0.2, a));
    return {
      update(dt) {
        cool -= dt;
        const k = axis(api, LEFT, RIGHT);
        if (k) ang = clampA(ang + k * 2 * dt);
        else if (api.pointer.seen) ang = clampA(Math.atan2(api.pointer.y - CY, api.pointer.x - CX));
        spawn -= dt;
        if (spawn <= 0) { boats.push({ x: 30 + api.rng() * (W - 60), y: 40, v: 22 + api.t * 0.8 + api.rng() * 14, friend: api.rng() < 0.2 }); spawn = Math.max(0.6, 1.6 - api.t / 40); }
        for (const b of boats) b.y += b.v * dt;
        for (const s of shots) { s.x += s.vx * dt; s.y += s.vy * dt; }
        for (const s of shots) for (const b of boats) if (b.y < 900 && near(s.x, s.y, b.x, b.y, 22)) {
          s.y = -99; b.y = 999;
          if (b.friend) { api.add(-2); api.float('fishermen!', b.x, 200, C.bad); } else { api.add(1); api.float('+1', b.x, 200, C.good); }
        }
        for (const b of boats) if (b.y > 390 && b.y < 900) { if (!b.friend) api.hurt('they reached the pier'); else api.add(1); b.y = 999; }
        boats = boats.filter(b => b.y < 900); shots = shots.filter(s => s.y > -20 && s.x > -20 && s.x < W + 20);
      },
      draw(g) {
        sky(g, '#141a22', '#26343c');
        for (let i = 0; i < 6; i++) { g.globalAlpha = 0.12; g.fillStyle = '#c8d0d8'; g.fillRect(((i * 97 + api.t * 10) % (W + 100)) - 100, 60 + i * 55, 140, 18); }
        g.globalAlpha = 1;
        for (const b of boats) {
          g.fillStyle = '#4a3a2a'; g.beginPath(); g.ellipse(b.x, b.y + 8, 22, 8, 0, 0, Math.PI); g.fill();
          if (b.friend) { g.fillStyle = '#e8e8f0'; g.beginPath(); g.moveTo(b.x, b.y - 22); g.lineTo(b.x + 14, b.y + 4); g.lineTo(b.x, b.y + 4); g.fill(); }
          else { circle(g, b.x - 8, b.y, 6, '#6a8a8a'); circle(g, b.x + 8, b.y, 6, '#6a8a8a'); circle(g, b.x - 6, b.y - 2, 1.5, '#f0e040'); circle(g, b.x + 10, b.y - 2, 1.5, '#f0e040'); }
        }
        for (const s of shots) circle(g, s.x, s.y, 4, '#1a1a1a');
        g.fillStyle = '#3a3a3a'; g.save(); g.translate(CX, CY); g.rotate(ang); g.fillRect(0, -6, 34, 12); g.restore();
        circle(g, CX, CY, 16, '#5a4a3a'); g.fillStyle = '#3a2a1a'; g.fillRect(0, 466, W, 14);
      },
      key(k) { if (k === ' ') fire(); },
      tap() { fire(); },
    };
  },
};

// =============== the Clinic of the Last Vigil ===============
/** steer the needle down a winding passage */
export const steadyHand: MiniGame = {
  id: 'steady-hand', name: 'Steady Hand', shrine: 'Shrine of the Steady Hand', region: 'qa-clinic', host: 'HeartGreen', hostName: 'Pulse, Who Never Trembles',
  how: 'Guide the needle down the winding passage (arrows or drag left and right). Touching the walls costs a life. Green vials on the way are worth 3.',
  lesson: 'A steady hand, like a deterministic test: same input, same path, every time. No flakes.',
  medals: [20, 40, 60], lives: 3,
  make(api) {
    const SEG = 10, NEEDLE = 405;
    let x = W / 2, scroll = 0, inv = 0, bonus = 0, c = W / 2, w = 200;
    const segs: { c: number; w: number }[] = [], vials: { d: number; x: number }[] = [];
    const grow = () => {
      c = Math.max(w / 2 + 10, Math.min(W - w / 2 - 10, c + (api.rng() - 0.5) * 40));
      w = Math.max(90, 200 - api.t * 2.2);
      segs.push({ c, w });
      if (segs.length > 60 && api.rng() < 0.05) vials.push({ d: segs.length * SEG, x: c + (api.rng() - 0.5) * (w - 40) });
    };
    for (let i = 0; i < 60; i++) segs.push({ c, w });
    const yOf = (d: number) => H - (d - scroll);
    return {
      update(dt) {
        scroll += (90 + api.t * 3) * dt;
        while (segs.length * SEG < scroll + H + 40) grow();
        x = steerX(api, x, 260, dt, 6, W - 6);
        inv = Math.max(0, inv - dt);
        const s = segs[Math.floor((scroll + H - NEEDLE) / SEG)];
        if (s && inv <= 0 && (x < s.c - s.w / 2 + 6 || x > s.c + s.w / 2 - 6)) { api.hurt('you touched the wall'); inv = 1.2; x = s.c; }
        for (const v of vials) if (Math.abs(yOf(v.d) - NEEDLE) < 14 && Math.abs(v.x - x) < 14) { v.d = -9999; bonus += 3; api.float('+3', x, NEEDLE - 30, C.good); }
        api.score = Math.floor(scroll / 100) + bonus;
      },
      draw(g) {
        g.fillStyle = '#2a1416'; g.fillRect(0, 0, W, H);
        const first = Math.floor(scroll / SEG);
        for (let i = first; i < first + H / SEG + 2; i++) { const s = segs[i]; if (s) { g.fillStyle = '#d8d0c0'; g.fillRect(s.c - s.w / 2, yOf(i * SEG) - SEG, s.w, SEG + 1); } }
        for (const v of vials) { const y = yOf(v.d); if (y > -20 && y < H + 20) rr(g, v.x - 5, y - 9, 10, 18, 3, '#7ad08a', '#2a5a30'); }
        if (!(inv > 0 && Math.floor(api.t * 12) % 2)) { g.fillStyle = '#c8d0d8'; g.fillRect(x - 2, NEEDLE - 13, 4, 26); g.fillStyle = '#5a8aa0'; g.fillRect(x - 6, NEEDLE + 7, 12, 14); g.fillStyle = '#fff'; g.fillRect(x - 1, NEEDLE - 17, 2, 6); }
      },
    };
  },
};

/** squash the bugs crawling over the specimen tray */
export const bugWard: MiniGame = {
  id: 'bug-ward', name: 'Bug Ward', shrine: 'Shrine of the Stacked Stones', region: 'qa-clinic', host: 'Cyclope2', hostName: 'Plumb, Keeper of the Tray',
  how: 'Bugs crawl over the specimen tray. Squash them with a tap before they escape off the edge. Purple bugs flicker in and out: the flaky ones, worth double. Green cells are healthy. Don\'t squash those.',
  lesson: 'Flaky bugs only show up some of the time. That is exactly why they are worth double the effort to catch.',
  medals: [16, 30, 44], time: 45, lives: 5,
  make(api) {
    let bugs: { x: number; y: number; vx: number; vy: number; kind: 0 | 1 | 2; t: number }[] = [], spawn = 0;
    return {
      update(dt) {
        spawn -= dt;
        if (spawn <= 0) { const a = api.rng() * Math.PI * 2, sp = 40 + api.t * 1.5; bugs.push({ x: W / 2 + (api.rng() - 0.5) * 80, y: H / 2 + (api.rng() - 0.5) * 80, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, kind: api.rng() < 0.2 ? 2 : api.rng() < 0.3 ? 1 : 0, t: 0 }); spawn = Math.max(0.35, 0.9 - api.t / 60); }
        for (const b of bugs) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; if (api.rng() < dt * 1.5) { const a = Math.atan2(b.vy, b.vx) + (api.rng() - 0.5) * 2, sp = Math.hypot(b.vx, b.vy); b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; } }
        for (const b of bugs) if (b.x < -10 || b.x > W + 10 || b.y < 40 || b.y > H + 10) { if (b.kind !== 2) api.hurt('a bug escaped'); b.x = -999; }
        bugs = bugs.filter(b => b.x > -900);
      },
      draw(g) {
        g.fillStyle = '#1a2018'; g.fillRect(0, 0, W, H);
        rr(g, 10, 50, W - 20, H - 60, 10, '#c8d0c0', '#5a6a58');
        for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.arc(W / 2, H / 2 + 20, 30 + i * 30, 0, 7); g.stroke(); }
        for (const b of bugs) {
          if (b.kind === 1 && Math.sin(b.t * 9) < -0.2) continue;
          if (b.kind === 2) { circle(g, b.x, b.y, 10, '#7ad08a'); circle(g, b.x, b.y, 4, '#3a7a40'); continue; }
          g.save(); g.translate(b.x, b.y); g.rotate(Math.atan2(b.vy, b.vx));
          g.fillStyle = b.kind === 1 ? '#8a3aa0' : '#3a2a1a'; g.beginPath(); g.ellipse(0, 0, 9, 6, 0, 0, 7); g.fill();
          g.strokeStyle = '#1a1010'; for (const s of [-1, 1]) for (const k of [-4, 0, 4]) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + Math.sin(api.t * 20 + k) * 2, s * 10); g.stroke(); }
          g.restore();
        }
      },
      tap(x, y) {
        const b = bugs.find(b => near(x, y, b.x, b.y, 18) && !(b.kind === 1 && Math.sin(b.t * 9) < -0.2));
        if (!b) return;
        if (b.kind === 2) { api.add(-2); api.float('healthy cell!', x, y, C.bad); }
        else { const pts = b.kind === 1 ? 2 : 1; api.add(pts); api.float(`+${pts}`, x, y, C.good); }
        b.x = -999;
      },
    };
  },
};

// =============== the Celestial Clocktower ===============
/** stop the clock hand inside the lit arc */
export const clockStop: MiniGame = {
  id: 'clock-stop', name: 'Stop the Clock', shrine: 'Shrine of the Turning Gears', region: 'ar-clocktower', host: 'DragonYellow', hostName: 'Cog, Who Keeps the Hour',
  how: 'The great hand sweeps round the dial. Press Space or tap the moment it is inside the lit arc. Each hit moves the arc, narrows it and reverses the hand. Three misses and the clock stops you.',
  lesson: 'Just for fun. Timing, like a release window: hit it when it is open, not when you feel like it.',
  medals: [10, 20, 32], lives: 3,
  make(api) {
    let a = 0, dir = 1, speed = 1.6, arc = { at: 2, w: 0.7 }, flash = 0, flashOk = true;
    const TAU = Math.PI * 2, norm = (x: number) => ((x % TAU) + TAU) % TAU;
    const press = () => {
      const d = Math.abs(((norm(a) - norm(arc.at) + Math.PI * 3) % TAU) - Math.PI);
      if (d < arc.w / 2) { api.add(1); flashOk = true; arc = { at: api.rng() * TAU, w: Math.max(0.22, arc.w * 0.94) }; speed = Math.min(5, speed * 1.07); dir = -dir; api.float('+1', W / 2, 90, C.good); }
      else { flashOk = false; api.hurt('missed'); }
      flash = 0.3;
    };
    return {
      update(dt) { a += dir * speed * dt; flash = Math.max(0, flash - dt); },
      draw(g) {
        sky(g, '#0a0a18', '#1a1430');
        const cx = W / 2, cy = 260, R = 140;
        circle(g, cx, cy, R + 12, '#2a2236'); circle(g, cx, cy, R, flash > 0 ? (flashOk ? '#2a3a2a' : '#3a1a1a') : '#e8e0d0');
        for (let i = 0; i < 12; i++) { const t = (i / 12) * TAU; g.fillStyle = '#3a2a1a'; g.fillRect(cx + Math.cos(t) * (R - 14) - 3, cy + Math.sin(t) * (R - 14) - 3, 6, 6); }
        g.strokeStyle = 'rgba(232,193,112,.85)'; g.lineWidth = 18; g.beginPath(); g.arc(cx, cy, R - 34, arc.at - arc.w / 2, arc.at + arc.w / 2); g.stroke();
        g.strokeStyle = '#1a1018'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * (R - 12), cy + Math.sin(a) * (R - 12)); g.stroke(); g.lineWidth = 1;
        circle(g, cx, cy, 8, G.brass);
      },
      key(k) { if (k === ' ' || k === 'enter') press(); },
      tap() { press(); },
    };
  },
};

/** pong among the stars, against the Astral Architect */
export const astralPong: MiniGame = {
  id: 'astral-pong', name: 'Astral Pong', shrine: 'Shrine of the Swinging Stars', region: 'ar-clocktower', host: 'BlueBat', hostName: 'Ledger, Who Plays With Stars',
  how: 'Bat a star back and forth against the Architect. Move your paddle with the arrows or by dragging. Every star that gets past the Architect is a point; three past you and the game ends.',
  lesson: 'Just for fun. The Architect never tires, but it gets slower to react as you score.',
  medals: [3, 6, 10], lives: 3,
  make(api) {
    let px = W / 2, ax = W / 2, b = { x: W / 2, y: H / 2, vx: 120, vy: 200 };
    const serve = (down: boolean) => { b = { x: W / 2, y: H / 2, vx: (api.rng() - 0.5) * 240, vy: down ? 200 : -200 }; };
    return {
      update(dt) {
        px = steerX(api, px, 360, dt, 40, W - 40);
        const react = Math.max(150, 330 - api.score * 18);
        ax += Math.max(-react * dt, Math.min(react * dt, b.x - ax)); ax = Math.max(40, Math.min(W - 40, ax));
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.x < 6 || b.x > W - 6) { b.vx = -b.vx; b.x = Math.max(6, Math.min(W - 6, b.x)); }
        if (b.vy > 0 && b.y > 430 && b.y < 446 && Math.abs(b.x - px) < 44) { b.vy = -Math.min(560, Math.abs(b.vy) * 1.05); b.vx = (b.x - px) * 7; }
        if (b.vy < 0 && b.y < 50 && b.y > 34 && Math.abs(b.x - ax) < 44) { b.vy = Math.min(560, Math.abs(b.vy) * 1.03); b.vx = (b.x - ax) * 6; }
        if (b.y > H + 10) { api.hurt('past you'); serve(false); }
        if (b.y < -10) { api.add(1); api.float('+1', W / 2, 80, C.gold); serve(true); }
      },
      draw(g) {
        sky(g, '#05060f', '#141a3a');
        for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect((i * 83) % W, (i * 47 + api.t * 10) % H, 1, 1); }
        g.setLineDash([4, 8]); g.strokeStyle = 'rgba(154,184,255,.3)'; g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke(); g.setLineDash([]);
        rr(g, ax - 40, 30, 80, 10, 5, '#5a6a9a'); rr(g, px - 40, 434, 80, 10, 5, G.brass);
        circle(g, b.x, b.y, 7, '#fff0a0'); g.globalAlpha = 0.25; circle(g, b.x, b.y, 16, '#fff0a0'); g.globalAlpha = 1;
      },
    };
  },
};

export const GAMES_NG: MiniGame[] = [
  beastWindows, typeofCatch, choirRhythm, typeGuard, boxStacker, paintSplat, candleSnake, organFlight,
  leakHunt, tideRunner, harbourBreakout, cannonWatch, steadyHand, bugWard, clockStop, astralPong,
];
