// Mini-games for the Cradle of Syntax, the Starlit Athenaeum and the Gilded Citadel.
import { type MiniGame, W, H, C, rr, text, wrap, mono, inRect, pick, shuffled } from './core';

// ---------------- Type Catcher ----------------
const TYPES = ['int', 'float', 'str', 'list', 'None'] as const;
const VALUES: [string, number][] = [
  ['3', 0], ['-7', 0], ['0', 0], ['len("abc")', 0], ['10 // 3', 0], ['int("8")', 0], ['2 ** 10', 0],
  ['3.0', 1], ['.5', 1], ['1e3', 1], ['10 / 2', 1], ['float("inf")', 1], ['round(2.5, 1)', 1],
  ['"3"', 2], ["'abc'", 2], ['""', 2], ['str(4)', 2], ['"a" * 3', 2], ['f"{1+1}"', 2], ['"x".upper()', 2],
  ['[3]', 3], ['[]', 3], ['list("ab")', 3], ['[None]', 3], ['"a b".split()', 3], ['sorted({3, 1})', 3],
  ['None', 4], ['print("hi")', 4], ['[].append(1)', 4], ['[3, 1].sort()', 4], ['{}.get("k")', 4],
];
export const typeCatcher: MiniGame = {
  id: 'type-catcher', name: 'Type Catcher', shrine: 'Shrine of Falling Values', region: 'python-core', host: 'Racoon', hostName: 'Rummage, the Value Hoarder',
  how: 'Values fall from the sky. Tap the bin (or press 1-5) for the type each one evaluates to before it lands. Careful: some calls return None.',
  lesson: 'list.append() and list.sort() change the list in place and return None. "/" always gives a float, "//" an int.',
  medals: [12, 22, 32], time: 45,
  buttons: TYPES.map((t, i) => ({ id: String(i), label: t, key: String(i + 1) })),
  make(api) {
    let cur = pick(VALUES), y = 40, speed = 38, fly: { v: string; to: number; t: number; ok: boolean } | null = null, combo = 0;
    const binX = (i: number) => 8 + i * 70;
    const send = (i: number) => {
      if (fly) return;
      const ok = i === cur[1];
      fly = { v: cur[0], to: i, t: 0, ok };
      if (ok) { combo++; api.add(combo >= 5 ? 2 : 1); api.float(combo >= 5 ? '+2' : '+1', binX(i) + 32, 380); }
      else { combo = 0; api.add(-1); api.float(`it's ${TYPES[cur[1]]}`, W / 2, 300, C.bad); }
      cur = pick(VALUES); y = 40; speed = Math.min(120, speed + 3);
    };
    return {
      update(dt) {
        if (fly) { fly.t += dt * 3; if (fly.t >= 1) fly = null; return; }
        y += speed * dt;
        if (y > 360) { combo = 0; api.add(-1); api.float(`missed: ${TYPES[cur[1]]}`, W / 2, 300, C.bad); cur = pick(VALUES); y = 40; }
      },
      draw(g) {
        text(g, combo >= 3 ? `combo ${combo}` : 'What type is it?', W / 2, 18, 13, combo >= 3 ? C.gold : C.muted);
        if (!fly) { rr(g, 40, y - 18, W - 80, 36, 6, C.panel2, C.gold); text(g, cur[0], W / 2, y, 17, C.text, 'center', mono); }
        else { const sx = W / 2, sy = 200, ex = binX(fly.to) + 32, ey = 400; text(g, fly.v, sx + (ex - sx) * fly.t, sy + (ey - sy) * fly.t, 13, fly.ok ? C.good : C.bad, 'center', mono); }
        TYPES.forEach((t, i) => { rr(g, binX(i), 390, 64, 80, 6, C.panel, C.line); text(g, t, binX(i) + 32, 430, 15, C.gold); text(g, String(i + 1), binX(i) + 32, 455, 11, C.muted); });
      },
      tap(x, yy) { if (yy > 380) send(Math.max(0, Math.min(4, Math.floor((x - 8) / 70)))); },
      button(id) { send(+id); },
      key(k) { if (/^[1-5]$/.test(k)) send(+k - 1); },
    };
  },
};

// ---------------- Indent Rhythm ----------------
const SNIPPETS: [number, string][][] = [
  [[0, 'def total(xs):'], [1, 's = 0'], [1, 'for x in xs:'], [2, 's += x'], [1, 'return s']],
  [[0, 'for i in range(3):'], [1, 'if i % 2:'], [2, 'print("odd")'], [1, 'else:'], [2, 'print("even")'], [0, 'print("done")']],
  [[0, 'class Cat:'], [1, 'def __init__(self, name):'], [2, 'self.name = name'], [1, 'def speak(self):'], [2, 'return "meow"']],
  [[0, 'try:'], [1, 'n = int(s)'], [0, 'except ValueError:'], [1, 'n = 0'], [0, 'finally:'], [1, 'print(n)']],
  [[0, 'with open("f.txt") as f:'], [1, 'for line in f:'], [2, 'if line.strip():'], [2, 'print(line)'], [0, 'print("closed")']],
  [[0, 'while True:'], [1, 'cmd = input()'], [1, 'if cmd == "q":'], [2, 'break'], [1, 'run(cmd)']],
];
export const indentRhythm: MiniGame = {
  id: 'indent-rhythm', name: 'Indent Rhythm', shrine: 'Shrine of the Steady Margin', region: 'python-core', host: 'Bamboo', hostName: 'Stalk, Keeper of Whitespace',
  how: 'Lines of code rise toward the glowing bar. As each line reaches it, tap its indentation: 0, 4 or 8 spaces (keys 1, 2, 3). Read the lines above it.',
  lesson: 'In Python the indentation IS the block: a colon opens one, and dedenting closes it.',
  medals: [10, 18, 26], time: 50,
  buttons: [{ id: '0', label: '0 spaces', key: '1' }, { id: '1', label: '4 spaces', key: '2' }, { id: '2', label: '8 spaces', key: '3' }],
  make(api) {
    type L = { d: number; s: string; y: number; state: 0 | 1 | 2 };
    const BAR = 150, LH = 34, WIN = 40;
    let lines: L[] = [], speed = 26, nextY = H + 20;
    const queue = () => { const sn = pick(SNIPPETS); for (const [d, s] of sn) { lines.push({ d, s, y: nextY, state: 0 }); nextY += LH; } nextY += LH; };
    queue(); queue();
    const hit = (d: number) => {
      const l = lines.find(l => l.state === 0);
      if (!l) return;
      const off = Math.abs(l.y - BAR);
      if (off > WIN) { api.float('not yet', W / 2, BAR + 50, C.muted); return; }
      if (l.d === d) { l.state = 1; const p = off < 12 ? 2 : 1; api.add(p); api.float(p === 2 ? 'perfect' : 'good', 300, l.y, C.good); }
      else { l.state = 2; api.add(-1); api.float(`${l.d * 4} spaces`, 300, l.y, C.bad); }
    };
    return {
      update(dt) {
        speed = 26 + api.t * 1.0; // starts gently, then quickens
        for (const l of lines) { l.y -= speed * dt; if (l.state === 0 && l.y < BAR - WIN) { l.state = 2; api.add(-1); api.float('missed', 300, BAR, C.bad); } }
        nextY -= speed * dt;
        lines = lines.filter(l => l.y > -20);
        if (nextY < H + LH * 4) queue();
      },
      draw(g) {
        rr(g, 10, BAR - 18, W - 20, 36, 4, 'rgba(232,193,112,.12)', C.gold);
        for (const l of lines) {
          if (l.y > H + 20) continue;
          const col = l.state === 1 ? C.good : l.state === 2 ? C.bad : C.text;
          if (l.state !== 0) { g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(16, l.y - 12, l.d * 28, 24); }
          text(g, l.s, 20 + (l.state === 0 ? 0 : l.d * 28), l.y, 14, col, 'left', mono);
        }
        text(g, 'indent each line as it reaches the bar', W / 2, H - 14, 11, C.muted);
      },
      button(id) { hit(+id); },
      key(k) { if (/^[1-3]$/.test(k)) hit(+k - 1); },
      tap(x) { hit(x < W / 3 ? 0 : x < (2 * W) / 3 ? 1 : 2); },
    };
  },
};

// ---------------- Event Loop Juggler ----------------
export const loopJuggler: MiniGame = {
  id: 'loop-juggler', name: 'Event Loop Juggler', shrine: 'Shrine of Spinning Plates', region: 'deep-python', host: 'Octopus', hostName: 'Eightfold, who never blocks',
  how: 'Every plate is a coroutine waiting on I/O. When its I/O finishes it glows gold: tap it before it falls. Tapping a plate that is still waiting blocks the loop and costs a life.',
  lesson: 'An event loop runs whichever task is ready. Awaiting lets others run; blocking (time.sleep, CPU work) freezes them all.',
  medals: [15, 28, 40], time: 45, lives: 3, scoreLabel: 'Resumed',
  make(api) {
    type P = { x: number; y: number; wait: number; win: number; ready: boolean };
    const spots = [[90, 120], [270, 120], [90, 250], [270, 250], [90, 380], [270, 380]];
    const mk = (i: number): P => ({ x: spots[i][0], y: spots[i][1], wait: 1.2 + Math.random() * 2.8, win: 0, ready: false });
    let plates: P[] = [0, 1, 2].map(mk);
    return {
      update(dt) {
        if (plates.length < 6 && api.t > plates.length * 7) plates.push(mk(plates.length));
        for (const p of plates) {
          if (!p.ready) { p.wait -= dt; if (p.wait <= 0) { p.ready = true; p.win = Math.max(0.9, 2 - api.t / 40); } }
          else { p.win -= dt; if (p.win <= 0) { api.hurt('dropped!'); Object.assign(p, { ready: false, wait: 1.5 + Math.random() * 2.5 }); } }
        }
      },
      draw(g) {
        for (const p of plates) {
          g.save(); g.translate(p.x, p.y);
          g.fillStyle = p.ready ? 'rgba(232,193,112,.25)' : 'rgba(255,255,255,.04)';
          g.beginPath(); g.arc(0, 0, 50, 0, Math.PI * 2); g.fill();
          g.strokeStyle = p.ready ? C.gold : C.line; g.lineWidth = 3;
          g.beginPath(); g.ellipse(0, 0, 40, 14, 0, 0, Math.PI * 2); g.stroke();
          if (!p.ready) { const a = api.t * 6 + p.x; g.strokeStyle = C.muted; g.beginPath(); g.arc(0, -30, 7, a, a + 4); g.stroke(); text(g, 'await io', 0, 26, 11, C.muted); }
          else { text(g, 'READY', 0, 0, 13, C.gold, 'center', 'Inter', 800); g.fillStyle = C.gold; g.fillRect(-30, 24, 60 * Math.max(0, p.win / 2), 4); }
          g.restore();
        }
      },
      tap(x, y) {
        const p = plates.find(p => Math.hypot(p.x - x, p.y - y) < 52);
        if (!p) return;
        if (p.ready) { api.add(1); api.float('+1', p.x, p.y - 40, C.good); Object.assign(p, { ready: false, wait: 1.2 + Math.random() * 3 }); }
        else api.hurt('blocked the loop!');
      },
    };
  },
};

// ---------------- Generator Fishing ----------------
const PONDS: { code: string; yields: (number | string)[] }[] = [
  { code: 'fish = (x for x in [4, 7, 9, 12, 15] if x % 3 == 0)', yields: [9, 12, 15] },
  { code: 'fish = iter(range(2, 11, 3))', yields: [2, 5, 8] },
  { code: 'fish = (w.upper() for w in "a bb ccc".split())', yields: ['A', 'BB', 'CCC'] },
  { code: 'fish = (n * n for n in range(5) if n)', yields: [1, 4, 9, 16] },
  { code: 'fish = zip("abc", [1, 2])', yields: ['("a", 1)', '("b", 2)'] },
  { code: 'fish = itertools.islice(itertools.count(10), 4)', yields: [10, 11, 12, 13] },
  { code: 'fish = (c for c in "Python" if c in "aeiouy")', yields: ['y', 'o'] },
  { code: 'fish = enumerate(["koi", "carp"], start=1)', yields: ['(1, "koi")', '(2, "carp")'] },
  { code: 'fish = (x for x in [] )', yields: [] },
  { code: 'fish = reversed([1, 2, 3, 4, 5])', yields: [5, 4, 3, 2, 1] },
  { code: 'fish = (len(s) for s in ["", "a", "ab"] if s)', yields: [1, 2] },
  { code: 'fish = map(int, "1 2 3".split())', yields: [1, 2, 3] },
];
export const genFishing: MiniGame = {
  id: 'gen-fishing', name: 'Generator Fishing', shrine: 'Shrine of the Lazy Pond', region: 'deep-python', host: 'KappaGreen', hostName: 'Nexus, the Patient Kappa',
  how: 'Read the generator, then cast next(fish) once per fish it will yield and Keep the catch. Casting into an empty pond raises StopIteration and loses the round. Keeping too early wastes fish.',
  lesson: 'A generator produces values lazily; next() on an exhausted one raises StopIteration (a for loop catches it for you).',
  medals: [3, 5, 7], time: 75, scoreLabel: 'Perfect catches',
  buttons: [{ id: 'cast', label: 'next(fish)', key: 'N' }, { id: 'keep', label: 'Keep catch', key: 'K' }],
  make(api) {
    let ponds = shuffled(PONDS), i = 0, caught: (number | string)[] = [], msg = '', msgC = C.muted, pause = 0;
    const pond = () => ponds[i % ponds.length];
    const next = (m: string, c: string) => { msg = m; msgC = c; pause = 1.4; };
    return {
      update(dt) { if (pause > 0) { pause -= dt; if (pause <= 0) { i++; caught = []; msg = ''; } } },
      draw(g) {
        text(g, `Pond ${i + 1}`, W / 2, 20, 13, C.muted);
        rr(g, 12, 36, W - 24, 92, 6, C.panel, C.line);
        wrap(g, pond().code, W - 44, 13, mono).forEach((l, k) => text(g, l, 22, 58 + k * 20, 13, C.text, 'left', mono));
        // water
        const grd = g.createLinearGradient(0, 150, 0, 400); grd.addColorStop(0, '#1e3a5a'); grd.addColorStop(1, '#0e1e30');
        g.fillStyle = grd; g.fillRect(12, 150, W - 24, 250);
        for (let k = 0; k < 5; k++) { g.strokeStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.ellipse(70 + k * 55, 200 + (k % 2) * 90, 24 + Math.sin(api.t * 2 + k) * 4, 6, 0, 0, 7); g.stroke(); }
        caught.forEach((c, k) => { rr(g, 22 + (k % 3) * 108, 170 + Math.floor(k / 3) * 50, 100, 38, 8, '#2a5a7a', C.blue); text(g, String(c), 72 + (k % 3) * 108, 189 + Math.floor(k / 3) * 50, 13, C.text, 'center', mono); });
        text(g, `${caught.length} caught`, W / 2, 380, 13, C.muted);
        if (msg) text(g, msg, W / 2, 430, 15, msgC, 'center', 'Inter', 700);
        else text(g, 'How many will it yield?', W / 2, 430, 13, C.muted);
      },
      button(id) {
        if (pause > 0) return;
        const p = pond();
        if (id === 'cast') {
          if (caught.length >= p.yields.length) next('StopIteration! The line snaps.', C.bad);
          else caught.push(p.yields[caught.length]);
        } else {
          if (caught.length === p.yields.length) { api.add(1); next('Perfect: the pond is empty.', C.good); }
          else next(`${p.yields.length - caught.length} fish left behind.`, C.gold);
        }
      },
    };
  },
};

// ---------------- Status Code Archery ----------------
const SITUATIONS: [string, number][] = [
  ['Here is the page you asked for', 0], ['New user created', 0], ['Deleted, nothing to send back', 0], ['Accepted, will process later', 0],
  ['This page moved forever', 1], ['Not modified since your copy', 1], ['Temporarily over there', 1], ['See the other resource', 1],
  ['You are not logged in', 2], ['Logged in, but not allowed', 2], ['No such page', 2], ['Malformed JSON body', 2], ['Too many requests', 2], ['Method not allowed here', 2], ['Validation failed (422)', 2], ['Conflict: already exists', 2],
  ['Server code crashed', 3], ['Upstream gateway timed out', 3], ['Down for maintenance', 3], ['Bad gateway from proxy', 3], ['Not implemented', 3],
];
export const statusArchery: MiniGame = {
  id: 'status-archery', name: 'Status Code Archery', shrine: 'Archers\' Shrine of Replies', region: 'web-services', host: 'Cyclope', hostName: 'One-Eye, Herald of Numbers',
  how: 'A situation appears. Shoot the moving target with the right status class: 2xx success, 3xx redirect, 4xx the client\'s fault, 5xx the server\'s fault.',
  lesson: '4xx means the request was wrong (fix the client); 5xx means the server failed (retrying may help).',
  medals: [12, 20, 28], time: 45,
  make(api) {
    let sit = pick(SITUATIONS), arrows: { x: number; y: number; tx: number; ty: number; t: number }[] = [];
    const lanes = [0, 1, 2, 3].map(i => ({ i, x: Math.random() * 280, v: (40 + Math.random() * 40) * (i % 2 ? 1 : -1), y: 150 + i * 70 }));
    return {
      update(dt) {
        for (const l of lanes) { l.x += l.v * dt * (1 + api.t / 60); if (l.x < 10) { l.x = 10; l.v = Math.abs(l.v); } if (l.x > W - 90) { l.x = W - 90; l.v = -Math.abs(l.v); } }
        arrows = arrows.filter(a => (a.t += dt * 4) < 1);
      },
      draw(g) {
        rr(g, 16, 30, W - 32, 70, 8, C.panel2, C.gold);
        wrap(g, sit[0], W - 60, 16).forEach((l, k, a) => text(g, l, W / 2, 65 + (k - (a.length - 1) / 2) * 20, 16));
        for (const l of lanes) {
          g.fillStyle = ['#2a6a3a', '#2a4a8a', '#8a6a1a', '#8a2a2a'][l.i];
          g.beginPath(); g.arc(l.x + 40, l.y, 28, 0, 7); g.fill();
          g.fillStyle = '#f0e6d0'; g.beginPath(); g.arc(l.x + 40, l.y, 18, 0, 7); g.fill();
          g.fillStyle = ['#2a6a3a', '#2a4a8a', '#8a6a1a', '#8a2a2a'][l.i]; g.beginPath(); g.arc(l.x + 40, l.y, 9, 0, 7); g.fill();
          text(g, `${l.i + 2}xx`, l.x + 40, l.y + 40, 13, C.text, 'center', 'Inter', 700);
        }
        for (const a of arrows) { g.strokeStyle = C.gold; g.lineWidth = 2; g.beginPath(); const x = W / 2 + (a.tx - W / 2) * a.t, y = H - 20 + (a.ty - H + 20) * a.t; g.moveTo(x, y); g.lineTo(x - (a.tx - W / 2) * 0.08, y + 14); g.stroke(); }
        text(g, 'tap the right target', W / 2, H - 14, 11, C.muted);
      },
      tap(x, y) {
        const l = lanes.find(l => Math.hypot(l.x + 40 - x, l.y - y) < 34);
        if (!l) return;
        arrows.push({ x: W / 2, y: H, tx: x, ty: y, t: 0 });
        if (l.i === sit[1]) { api.add(1); api.float('+1', x, y - 30, C.good); }
        else { api.add(-1); api.float(`that's ${sit[1] + 2}xx`, x, y - 30, C.bad); }
        sit = pick(SITUATIONS.filter(s => s !== sit));
      },
    };
  },
};

// ---------------- Packet Courier ----------------
const STEPS = ['DNS lookup', 'TCP handshake', 'TLS handshake', 'Send request', 'Read response'];
const ROUTES: { task: string; need: number[] }[] = [
  { task: 'Open https://shop.example', need: [0, 1, 2, 3, 4] },
  { task: 'Open http://blog.example (no TLS)', need: [0, 1, 3, 4] },
  { task: 'Open https://10.0.0.5 (an IP, no name to look up)', need: [1, 2, 3, 4] },
  { task: 'Second request on the same keep-alive HTTPS connection', need: [3, 4] },
  { task: 'Open http://192.168.1.1', need: [1, 3, 4] },
];
export const packetCourier: MiniGame = {
  id: 'packet-courier', name: 'Packet Courier', shrine: 'Courier\'s Waystone', region: 'web-services', host: 'Mouse', hostName: 'Pip, the Courier Mouse',
  how: 'Carry each request through the steps it really needs, in order. Tap the waystones one by one. A wrong step sends you back to the start of that delivery.',
  lesson: 'A name needs DNS, every connection needs TCP, https adds TLS; a reused connection skips straight to the request.',
  medals: [6, 12, 18], time: 60, scoreLabel: 'Deliveries',
  make(api) {
    let route = pick(ROUTES), step = 0, nodes: { i: number; x: number; y: number }[] = [], trail: [number, number][] = [];
    const layout = () => {
      const pos = shuffled([[70, 150], [270, 150], [180, 230], [70, 320], [270, 320]]);
      nodes = STEPS.map((_, i) => ({ i, x: pos[i][0], y: pos[i][1] }));
      trail = [[180, 430]];
    };
    layout();
    return {
      draw(g) {
        rr(g, 16, 24, W - 32, 64, 8, C.panel2, C.gold);
        wrap(g, route.task, W - 60, 15).forEach((l, k, a) => text(g, l, W / 2, 56 + (k - (a.length - 1) / 2) * 19, 15));
        g.strokeStyle = C.gold; g.lineWidth = 2; g.setLineDash([4, 4]); g.beginPath(); trail.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.setLineDash([]);
        for (const n of nodes) {
          const done = route.need.slice(0, step).includes(n.i);
          rr(g, n.x - 62, n.y - 24, 124, 48, 10, done ? '#2a4a2a' : C.panel, done ? C.good : C.line);
          text(g, STEPS[n.i], n.x, n.y, 13, done ? C.good : C.text);
        }
        g.fillStyle = C.gold; g.beginPath(); const [px, py] = trail[trail.length - 1]; g.arc(px, py, 7, 0, 7); g.fill();
        text(g, `step ${step + 1} of ${route.need.length}`, W / 2, 460, 12, C.muted);
      },
      tap(x, y) {
        const n = nodes.find(n => Math.abs(n.x - x) < 64 && Math.abs(n.y - y) < 26);
        if (!n) return;
        if (n.i === route.need[step]) {
          step++; trail.push([n.x, n.y]);
          if (step === route.need.length) { api.add(1); api.float('delivered!', W / 2, 400, C.good); route = pick(ROUTES.filter(r => r !== route)); step = 0; layout(); }
        } else { api.float(`not ${STEPS[n.i]} now`, n.x, n.y - 34, C.bad); step = 0; trail = [[180, 430]]; }
      },
    };
  },
};

export const GAMES_A = [typeCatcher, indentRhythm, loopJuggler, genFishing, statusArchery, packetCourier];
