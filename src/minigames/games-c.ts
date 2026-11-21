// Mini-games for the Emberworks, the Architect's Bloomwood and the Cloudreach Ruins.
import { type MiniGame, W, H, C, rr, text, wrap, mono, pick, shuffled } from './core';

// ---------------- Flaky Test Whack ----------------
export const flakyWhack: MiniGame = {
  id: 'flaky-whack', name: 'Flaky Test Whack', shrine: 'Shrine of Flickering Tests', region: 'workshop', host: 'MouseBlack', hostName: 'Twitch, the Restless',
  how: 'Tests pop up from the anvil. Smash the FLAKY ones (they flicker red and green). Leave steady green ones alone, and never smash a steady red one: that is a real bug telling the truth.',
  lesson: 'A flaky test erodes trust in the whole suite. Fix or quarantine it; never silence a test that fails for a real reason.',
  medals: [12, 20, 28], time: 40,
  make(api) {
    type T = { i: number; kind: 'flaky' | 'red' | 'green'; life: number; name: string };
    const NAMES = ['test_login', 'test_cart', 'test_api', 'test_sum', 'test_cache', 'test_db', 'test_email', 'test_tz', 'test_retry'];
    let tests: T[] = [], timer = 0.4;
    const cell = (i: number) => ({ x: 20 + (i % 3) * 110, y: 70 + Math.floor(i / 3) * 120 });
    return {
      update(dt) {
        tests.forEach(t => (t.life -= dt)); tests = tests.filter(t => t.life > 0);
        timer -= dt;
        if (timer <= 0) {
          timer = Math.max(0.35, 0.8 - api.t / 80);
          const free = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(i => !tests.some(t => t.i === i));
          if (free.length) { const r = Math.random(); tests.push({ i: pick(free), kind: r < 0.45 ? 'flaky' : r < 0.7 ? 'red' : 'green', life: Math.max(0.9, 1.6 - api.t / 60), name: pick(NAMES) }); }
        }
      },
      draw(g) {
        for (let i = 0; i < 9; i++) { const c = cell(i); rr(g, c.x, c.y, 100, 100, 10, C.panel, C.line); }
        for (const t of tests) {
          const c = cell(t.i);
          const red = t.kind === 'red' || (t.kind === 'flaky' && Math.floor(api.t * 9 + t.i) % 2 === 0);
          rr(g, c.x + 6, c.y + 6, 88, 88, 8, red ? '#6a1e1e' : '#1e4a2a', red ? C.bad : C.good);
          text(g, red ? 'FAIL' : 'PASS', c.x + 50, c.y + 40, 16, red ? '#ffb0a0' : '#b0f0b0', 'center', 'Inter', 800);
          text(g, t.name, c.x + 50, c.y + 68, 10, C.text, 'center', mono);
        }
        text(g, 'smash the flickering ones', W / 2, 450, 12, C.muted);
      },
      tap(x, y) {
        const t = tests.find(t => { const c = cell(t.i); return x >= c.x && x <= c.x + 100 && y >= c.y && y <= c.y + 100; });
        if (!t) return;
        const c = cell(t.i);
        if (t.kind === 'flaky') { api.add(1); api.float('+1', c.x + 50, c.y, C.good); }
        else if (t.kind === 'red') { api.add(-2); api.float('that bug was real!', c.x + 50, c.y, C.bad); }
        else { api.add(-1); api.float('it was fine', c.x + 50, c.y, C.bad); }
        tests = tests.filter(o => o !== t);
      },
    };
  },
};

// ---------------- Pipeline Simon ----------------
const STAGES = [{ n: 'lint', c: '#b07ad8' }, { n: 'test', c: '#7ac070' }, { n: 'build', c: '#e8c170' }, { n: 'deploy', c: '#6ab0f0' }];
export const pipelineSimon: MiniGame = {
  id: 'pipeline-simon', name: 'Pipeline Simon', shrine: 'Shrine of the Endless Pipeline', region: 'workshop', host: 'LanternRed', hostName: 'Glim, the Signal Lantern',
  how: 'Watch the pipeline stages light up, then repeat the sequence (tap or keys 1-4). Every round adds a stage. One mistake and the build breaks.',
  lesson: 'CI runs the same steps in the same order every time: that repeatability is the whole point.',
  medals: [5, 8, 11], scoreLabel: 'Longest run',
  buttons: STAGES.map((s, i) => ({ id: String(i), label: s.n, key: String(i + 1) })),
  make(api) {
    let seq: number[] = [], pos = 0, showing = true, showT = 0, lit = -1, litT = 0, dead = false;
    const grow = () => { seq.push(Math.floor(Math.random() * 4)); pos = 0; showing = true; showT = -0.6; };
    grow();
    const press = (i: number) => {
      if (showing || dead) return;
      lit = i; litT = 0.25;
      if (seq[pos] !== i) { dead = true; api.float('build broken!', W / 2, 60, C.bad); setTimeout(() => api.end(), 700); return; }
      pos++;
      if (pos === seq.length) { api.score = seq.length; api.float('green build', W / 2, 60, C.good); setTimeout(grow, 600); showing = true; showT = -10; }
    };
    return {
      update(dt) {
        litT -= dt; if (litT <= 0 && !showing) lit = -1;
        if (showing && showT > -5) {
          showT += dt;
          const step = Math.floor(showT / 0.6), within = showT - step * 0.6;
          if (showT < 0) lit = -1;
          else if (step < seq.length) lit = within < 0.4 ? seq[step] : -1;
          else { showing = false; lit = -1; }
        }
      },
      draw(g) {
        text(g, showing ? 'watch…' : `your turn: ${pos} / ${seq.length}`, W / 2, 30, 15, showing ? C.muted : C.gold);
        STAGES.forEach((s, i) => {
          const x = 30 + (i % 2) * 160, y = 80 + Math.floor(i / 2) * 170;
          g.globalAlpha = lit === i ? 1 : 0.35;
          rr(g, x, y, 140, 150, 14, s.c);
          g.globalAlpha = 1;
          text(g, s.n, x + 70, y + 75, 20, '#15121b', 'center', 'Inter', 800);
          text(g, String(i + 1), x + 70, y + 108, 12, '#15121b');
        });
      },
      tap(x, y) { if (y < 80 || y > 420) return; press((x > W / 2 ? 1 : 0) + (y > 245 ? 2 : 0)); },
      button(id) { press(+id); },
      key(k) { if (/^[1-4]$/.test(k)) press(+k - 1); },
    };
  },
};

// ---------------- Big-O Race ----------------
const CX = [
  { o: 'O(1)', f: () => 1, algos: ['dict lookup', 'list[i] by index', 'set.add'] },
  { o: 'O(log n)', f: (n: number) => Math.log2(n), algos: ['binary search', 'B-tree index lookup', 'heap push'] },
  { o: 'O(n)', f: (n: number) => n, algos: ['scan a list for x', 'sum(xs)', 'x in a list'] },
  { o: 'O(n log n)', f: (n: number) => n * Math.log2(n), algos: ['sorted(xs)', 'merge sort', 'build then sort an index'] },
  { o: 'O(n²)', f: (n: number) => n * n, algos: ['compare every pair', 'nested loops over xs', 'bubble sort'] },
  { o: 'O(2ⁿ)', f: (n: number) => Math.pow(2, Math.min(n, 60)), algos: ['try every subset', 'naive recursive fib', 'brute-force all combos'] },
];
export const bigoRace: MiniGame = {
  id: 'bigo-race', name: 'Big-O Race', shrine: 'Shrine of the Long Road', region: 'design', host: 'TRex', hostName: 'Rex, Who Runs in Linear Time',
  how: 'Three runners, each an algorithm, race over an input of size n. Tap the one that finishes FIRST (or last, when the shrine asks). Then watch the race.',
  lesson: 'For big n the growth rate beats everything: log n crushes n, and n² or 2ⁿ fall hopelessly behind.',
  medals: [7, 11, 15], time: 50,
  make(api) {
    type R = { k: number; label: string };
    let runners: R[] = [], n = 1000, askFirst = true, race = -1, chosen = -1, correctK = -1;
    const deal = () => {
      const ks = shuffled([0, 1, 2, 3, 4, 5]).slice(0, 3);
      n = pick([16, 1000, 1_000_000]);
      if (n > 16) ks.forEach((k, i) => { if (k === 5) ks[i] = pick([0, 1, 2, 3, 4].filter(x => !ks.includes(x))); });
      const named = Math.random() < 0.5;
      runners = ks.map(k => ({ k, label: named ? pick(CX[k].algos) : CX[k].o }));
      askFirst = Math.random() < 0.7;
      const costs = runners.map(r => CX[r.k].f(n));
      const best = askFirst ? Math.min(...costs) : Math.max(...costs);
      correctK = runners[costs.indexOf(best)].k; race = -1; chosen = -1;
    };
    deal();
    const lane = (i: number) => 150 + i * 90;
    return {
      update(dt) { if (race >= 0) { race += dt; if (race > 1.8) deal(); } },
      draw(g) {
        text(g, `n = ${n.toLocaleString('en')}`, W / 2, 30, 18, C.gold, 'center', mono, 700);
        text(g, askFirst ? 'Who finishes FIRST?' : 'Who finishes LAST?', W / 2, 64, 16, askFirst ? C.good : C.bad, 'center', 'Inter', 700);
        const costs = runners.map(r => CX[r.k].f(n)), lo = Math.log(Math.min(...costs) + 1), hi = Math.log(Math.max(...costs) + 1);
        runners.forEach((r, i) => {
          const y = lane(i);
          rr(g, 14, y - 30, W - 28, 60, 8, chosen === i ? '#3a2e1a' : C.panel, chosen === i ? C.gold : C.line);
          text(g, r.label, 26, y - 12, 14, C.text, 'left', mono);
          // the runner: speed falls with log(cost)
          const rel = hi > lo ? (Math.log(costs[i] + 1) - lo) / (hi - lo) : 0;
          const prog = race < 0 ? 0 : Math.min(1, race / (0.4 + rel * 1.4));
          g.fillStyle = r.k === correctK && race >= 0 ? C.good : C.gold;
          g.beginPath(); g.arc(30 + prog * (W - 80), y + 14, 7, 0, 7); g.fill();
          g.fillStyle = C.line; g.fillRect(W - 44, y + 4, 3, 20);
        });
      },
      tap(_x, y) {
        if (race >= 0) return;
        const i = runners.findIndex((_, k) => Math.abs(lane(k) - y) < 32);
        if (i < 0) return;
        chosen = i; race = 0;
        if (runners[i].k === correctK) { api.add(1); api.float('+1', W / 2, 110, C.good); }
        else { api.add(-1); api.float(`${CX[correctK].o} wins that`, W / 2, 110, C.bad); }
      },
    };
  },
};

// ---------------- Pattern Memory ----------------
const PATTERNS: [string, string][] = [
  ['Singleton', 'exactly one instance, shared'], ['Factory', 'creates objects without naming the class'], ['Observer', 'notifies subscribers of changes'],
  ['Adapter', 'makes one interface fit another'], ['Decorator', 'wraps an object to add behaviour'], ['Strategy', 'swap the algorithm at runtime'],
  ['Facade', 'one simple front for a complex system'], ['Proxy', 'a stand-in that controls access'], ['Command', 'a request wrapped as an object'],
  ['Iterator', 'walks a collection without exposing it'], ['Builder', 'constructs a complex object step by step'], ['Composite', 'treats a tree of parts like one part'],
];
export const patternMemory: MiniGame = {
  id: 'pattern-memory', name: 'Pattern Memory', shrine: 'Shrine of Remembered Patterns', region: 'design', host: 'ButterflyBlue', hostName: 'Mnemo, the Blue Moth',
  how: 'Flip two cards at a time and pair each design pattern with what it does. Clear the board and a new one is dealt.',
  lesson: 'Patterns are a shared vocabulary: saying "use an Adapter here" explains a whole design in two words.',
  medals: [6, 10, 14], time: 70, scoreLabel: 'Pairs',
  make(api) {
    type Card = { pair: number; face: string; up: boolean; done: boolean; isName: boolean };
    let cards: Card[] = [], open: number[] = [], wait = 0;
    const deal = () => {
      const ps = shuffled(PATTERNS).slice(0, 6);
      cards = shuffled(ps.flatMap((p, i) => [{ pair: i, face: p[0], up: false, done: false, isName: true }, { pair: i, face: p[1], up: false, done: false, isName: false }]));
      open = [];
    };
    deal();
    const rect = (i: number) => ({ x: 12 + (i % 3) * 114, y: 20 + Math.floor(i / 3) * 112, w: 108, h: 104 });
    return {
      update(dt) {
        if (wait > 0) { wait -= dt; if (wait <= 0) { open.forEach(i => (cards[i].up = false)); open = []; } }
      },
      draw(g) {
        cards.forEach((c, i) => {
          const r = rect(i);
          if (c.up || c.done) {
            rr(g, r.x, r.y, r.w, r.h, 8, c.done ? '#22382a' : C.panel2, c.done ? C.good : C.gold);
            const lines = wrap(g, c.face, r.w - 14, c.isName ? 15 : 11);
            lines.forEach((l, k) => text(g, l, r.x + r.w / 2, r.y + r.h / 2 + (k - (lines.length - 1) / 2) * (c.isName ? 18 : 14), c.isName ? 15 : 11, c.isName ? C.gold : C.text, 'center', 'Inter', c.isName ? 700 : 500));
          } else { rr(g, r.x, r.y, r.w, r.h, 8, '#2a2040', C.violet); text(g, '?', r.x + r.w / 2, r.y + r.h / 2, 30, C.violet, 'center', 'Georgia', 700); }
        });
      },
      tap(x, y) {
        if (wait > 0) return;
        const i = cards.findIndex((_, k) => { const r = rect(k); return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; });
        if (i < 0 || cards[i].up || cards[i].done) return;
        cards[i].up = true; open.push(i);
        if (open.length === 2) {
          const [a, b] = open;
          if (cards[a].pair === cards[b].pair) { cards[a].done = cards[b].done = true; open = []; api.add(1); if (cards.every(c => c.done)) setTimeout(deal, 500); }
          else wait = 0.9;
        }
      },
    };
  },
};

// ---------------- Container Tetris ----------------
export const containerPack: MiniGame = {
  id: 'container-pack', name: 'Container Tetris', shrine: 'Shrine of the Laden Servers', region: 'sky', host: 'Fish', hostName: 'Moby, the Container Whale',
  how: 'Containers arrive with CPU and memory needs. Tap a server to place one; a server that fills up ships out and earns a bonus. If a container waits too long or fits nowhere, you lose a life.',
  lesson: 'Schedulers like Kubernetes bin-pack containers by their resource requests: efficient packing means fewer machines.',
  medals: [15, 25, 35], time: 60, lives: 3, scoreLabel: 'Placed',
  make(api) {
    const CAP = 8;
    let servers = [0, 1, 2].map(() => ({ cpu: 0, mem: 0, items: [] as [number, number][] })), cur: [number, number] = [2, 3], wait = 6;
    const nextBox = () => { cur = [1 + Math.floor(Math.random() * 4), 1 + Math.floor(Math.random() * 4)]; wait = Math.max(2.5, 6 - api.t / 15); };
    nextBox();
    const fits = (s: typeof servers[0]) => s.cpu + cur[0] <= CAP && s.mem + cur[1] <= CAP;
    return {
      update(dt) {
        wait -= dt;
        if (wait <= 0) { api.hurt('container timed out'); nextBox(); }
        if (!servers.some(fits)) { api.hurt('no server fits!'); servers.forEach(s => { if (s.cpu + s.mem > 10) { s.cpu = s.mem = 0; s.items = []; } }); nextBox(); }
      },
      draw(g) {
        rr(g, 110, 20, 140, 70, 8, '#1e2e44', C.blue);
        text(g, `cpu ${cur[0]} · mem ${cur[1]}`, W / 2, 46, 15, C.text, 'center', mono);
        g.fillStyle = C.gold; g.fillRect(120, 74, 120 * Math.max(0, wait / 6), 5);
        servers.forEach((s, i) => {
          const x = 14 + i * 116, y = 120;
          rr(g, x, y, 106, 300, 8, C.panel, fits(s) ? C.line : '#5a2a2a');
          text(g, `server ${i + 1}`, x + 53, y + 16, 12, C.muted);
          for (const [lbl, v, col, bx] of [['cpu', s.cpu, C.blue, x + 18], ['mem', s.mem, C.violet, x + 62]] as [string, number, string, number][]) {
            g.fillStyle = '#1a1622'; g.fillRect(bx, y + 40, 26, 220);
            g.fillStyle = col; g.fillRect(bx, y + 260 - (v / CAP) * 220, 26, (v / CAP) * 220);
            text(g, `${lbl} ${v}/${CAP}`, bx + 13, y + 278, 10, C.text);
          }
        });
        text(g, 'tap a server to place the container', W / 2, 455, 12, C.muted);
      },
      tap(x, y) {
        if (y < 110) return;
        const i = Math.floor((x - 14) / 116);
        const s = servers[i];
        if (!s) return;
        if (!fits(s)) { api.float('does not fit', x, 140, C.bad); return; }
        s.cpu += cur[0]; s.mem += cur[1]; s.items.push(cur); api.add(1);
        if (s.cpu >= CAP - 1 && s.mem >= CAP - 1) { api.add(3); api.float('shipped! +3', x, 140, C.good); s.cpu = s.mem = 0; s.items = []; }
        nextBox();
      },
    };
  },
};

// ---------------- Firewall Defense ----------------
const GOOD = ['GET /products', 'POST /login (json)', 'GET /static/app.js', 'GET /api/cart', 'PUT /api/profile', 'GET /favicon.ico', 'POST /api/orders'];
const BAD = ["?id=1' OR '1'='1", '<script>steal()</script>', 'GET /../../etc/passwd', '10,000 req/s from one IP', 'GET /admin (no token)', "name='; DROP TABLE users;--", '<img onerror=alert(1)>', 'POST /transfer from evil.site'];
export const firewall: MiniGame = {
  id: 'firewall', name: 'Firewall Defense', shrine: 'Shrine of the Last Wall', region: 'sky', host: 'Dragon', hostName: 'Pyre, Warden of the Wall',
  how: 'Packets race toward your server. Tap the malicious ones to block them (SQL injection, XSS, path traversal, floods, forged requests). Let honest traffic through: blocking it costs a life, and so does letting an attack in.',
  lesson: 'Validate and escape input, use parameterised queries, rate-limit, check auth and CSRF tokens: each blocks a whole class of attacks.',
  medals: [12, 22, 32], time: 60, lives: 3, scoreLabel: 'Blocked',
  make(api) {
    type P = { x: number; lane: number; s: string; bad: boolean; v: number };
    let ps: P[] = [], timer = 0.5;
    const ly = (l: number) => 110 + l * 110;
    return {
      update(dt) {
        timer -= dt;
        if (timer <= 0) {
          timer = Math.max(0.55, 1.3 - api.t / 70);
          const bad = Math.random() < 0.5;
          ps.push({ x: -150, lane: Math.floor(Math.random() * 3), s: bad ? pick(BAD) : pick(GOOD), bad, v: 45 + Math.random() * 25 + api.t * 0.8 });
        }
        for (const p of ps) p.x += p.v * dt;
        for (const p of ps.filter(p => p.x > W - 60)) { if (p.bad) api.hurt('an attack got through!'); else api.float('served', W - 40, ly(p.lane) - 26, C.good); }
        ps = ps.filter(p => p.x <= W - 60);
      },
      draw(g) {
        for (let l = 0; l < 3; l++) { g.fillStyle = '#1a1622'; g.fillRect(0, ly(l) - 28, W - 50, 56); }
        rr(g, W - 50, 60, 40, 340, 6, '#2a2238', C.gold); text(g, 'SRV', W - 30, 230, 12, C.gold);
        for (const p of ps) {
          g.font = `500 12px ${mono}`;
          const w = Math.min(230, g.measureText(p.s).width + 16);
          rr(g, p.x, ly(p.lane) - 18, w, 36, 6, C.panel2, C.line);
          text(g, p.s, p.x + 8, ly(p.lane), 12, C.text, 'left', mono);
        }
        text(g, 'tap attacks to block them', W / 2, 455, 12, C.muted);
      },
      tap(x, y) {
        const p = ps.find(p => { g0.font = `500 12px ${mono}`; const w = Math.min(230, g0.measureText(p.s).width + 16); return x >= p.x && x <= p.x + w && Math.abs(ly(p.lane) - y) < 22; });
        if (!p) return;
        ps = ps.filter(o => o !== p);
        if (p.bad) { api.add(1); api.float('blocked', x, y - 26, C.good); }
        else { api.hurt('that was a real user!'); }
      },
    };
  },
};
const g0 = (typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null) as CanvasRenderingContext2D;

export const GAMES_C = [flakyWhack, pipelineSimon, bigoRace, patternMemory, containerPack, firewall];
