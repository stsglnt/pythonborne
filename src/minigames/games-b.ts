// Mini-games for Thunderspire of Routes, the Relational Depths and the Frostpeaks.
import { type MiniGame, W, H, C, rr, text, wrap, mono, pick, shuffled } from './core';

// ---------------- Router Maze ----------------
type Route = { m: string; p: string; name: string };
const APPS: Route[][] = [
  [{ m: 'GET', p: '/items/{item_id}', name: 'read_item' }, { m: 'GET', p: '/items/me', name: 'read_my_items' }, { m: 'POST', p: '/items', name: 'create_item' }, { m: 'GET', p: '/users/{uid}/items', name: 'user_items' }],
  [{ m: 'GET', p: '/users/me', name: 'me' }, { m: 'GET', p: '/users/{uid}', name: 'get_user' }, { m: 'DELETE', p: '/users/{uid}', name: 'delete_user' }, { m: 'GET', p: '/files/{path:path}', name: 'serve_file' }],
  [{ m: 'GET', p: '/', name: 'root' }, { m: 'GET', p: '/health', name: 'health' }, { m: 'PUT', p: '/orders/{oid}', name: 'update_order' }, { m: 'GET', p: '/orders/{oid}', name: 'get_order' }],
];
const REQS: Record<number, string[]> = {
  0: ['GET /items/42', 'GET /items/me', 'POST /items', 'GET /users/7/items', 'DELETE /items/3', 'GET /items', 'PUT /items/me', 'GET /users/7'],
  1: ['GET /users/me', 'GET /users/5', 'DELETE /users/5', 'GET /files/img/cat.png', 'POST /users/5', 'GET /files', 'DELETE /users/me', 'GET /user/5'],
  2: ['GET /', 'GET /health', 'PUT /orders/9', 'GET /orders/9', 'DELETE /orders/9', 'GET /healthz', 'POST /'],
};
function matchPath(pattern: string, path: string): boolean {
  const ps = pattern.split('/').filter(Boolean), xs = path.split('/').filter(Boolean);
  for (let i = 0; i < ps.length; i++) {
    if (ps[i].endsWith(':path}')) return xs.length > i;
    if (i >= xs.length) return false;
    if (!(ps[i].startsWith('{') || ps[i] === xs[i])) return false;
  }
  return ps.length === xs.length;
}
function resolve(app: Route[], req: string): string {
  const [m, path] = req.split(' ');
  const paths = app.filter(r => matchPath(r.p, path));
  if (!paths.length) return '404';
  const hit = paths.find(r => r.m === m);
  return hit ? hit.name : '405';
}
export const routerMaze: MiniGame = {
  id: 'router-maze', name: 'Router Maze', shrine: 'Shrine of the Crossroads', region: 'fastapi', host: 'SpiderRed', hostName: 'Weaver of Paths',
  how: 'Requests arrive at the crossroads. Routes are checked top to bottom and the FIRST matching path wins. Tap the handler that answers, or 404 / 405.',
  lesson: 'Declare fixed paths like /items/me before /items/{item_id}, or the parameter route swallows them. Right path + wrong method = 405.',
  medals: [10, 16, 22], time: 50,
  make(api) {
    let appI = 0, app = APPS[0], req = '', answer = '', count = 0, feedback = 0;
    const newReq = () => {
      if (count && count % 6 === 0) { appI = (appI + 1) % APPS.length; app = APPS[appI]; }
      req = pick(REQS[appI].filter(r => r !== req)); answer = resolve(app, req); count++;
    };
    newReq();
    const opts = () => [...app.map(r => r.name), '404', '405'];
    const rect = (k: number) => ({ x: 16 + (k % 2) * 168, y: 300 + Math.floor(k / 2) * 46, w: 160, h: 38 });
    return {
      update(dt) { feedback = Math.max(0, feedback - dt); },
      draw(g) {
        rr(g, 12, 14, W - 24, 160, 6, C.panel, C.line);
        text(g, 'app = FastAPI()', 22, 32, 12, C.muted, 'left', mono);
        app.forEach((r, k) => text(g, `@app.${r.m.toLowerCase()}("${r.p}")  → ${r.name}`, 22, 56 + k * 28, 12, C.text, 'left', mono));
        rr(g, 40, 196, W - 80, 56, 8, feedback ? (feedback > 0 ? C.panel2 : C.panel2) : C.panel2, C.gold);
        text(g, req, W / 2, 224, 18, C.gold, 'center', mono, 700);
        opts().forEach((o, k) => { const b = rect(k); rr(g, b.x, b.y, b.w, b.h, 6, C.panel, C.line); text(g, o === '404' ? '404 Not Found' : o === '405' ? '405 Not Allowed' : o, b.x + b.w / 2, b.y + b.h / 2, 13, C.text, 'center', mono); });
      },
      tap(x, y) {
        const k = opts().findIndex((_, i) => { const b = rect(i); return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; });
        if (k < 0) return;
        const pickd = opts()[k];
        if (pickd === answer) { api.add(1); api.float('+1', W / 2, 270, C.good); }
        else { api.add(-1); api.float(`it was ${answer}`, W / 2, 270, C.bad); }
        newReq();
      },
    };
  },
};

// ---------------- Dependency Plumber ----------------
// pipe openings: N=1 E=2 S=4 W=8
const rot = (m: number) => ((m << 1) | (m >> 3)) & 15;
export const depPlumber: MiniGame = {
  id: 'dep-plumber', name: 'Dependency Plumber', shrine: 'Shrine of Pipes', region: 'fastapi', host: 'Axolot', hostName: 'Gill, the Pipe-Tender',
  how: 'Tap pipes to rotate them until get_db on the left flows all the way into the endpoint on the right. Each solved board is bigger.',
  lesson: 'Depends() wires providers into handlers: FastAPI resolves the whole chain of dependencies for every request.',
  medals: [2, 4, 6], time: 90, scoreLabel: 'Boards',
  make(api) {
    let cols = 4, rows = 4, grid: number[][] = [], r0 = 0, r1 = 0, solvedFlash = 0, flow = new Set<string>();
    const build = () => {
      grid = Array.from({ length: rows }, () => Array(cols).fill(0));
      r0 = Math.floor(Math.random() * rows); r1 = Math.floor(Math.random() * rows);
      // a path that snakes column by column: move up/down to a random row, then step right
      const path: [number, number][] = []; let r = r0;
      for (let c = 0; c < cols; c++) {
        const target = c === cols - 1 ? r1 : Math.floor(Math.random() * rows);
        path.push([r, c]);
        while (r !== target) { r += Math.sign(target - r); path.push([r, c]); }
      }
      const dir = (a: [number, number], b: [number, number]) => b[0] < a[0] ? 1 : b[1] > a[1] ? 2 : b[0] > a[0] ? 4 : 8;
      const opp = (d: number) => ({ 1: 4, 2: 8, 4: 1, 8: 2 } as Record<number, number>)[d];
      path.forEach((p, i) => {
        const inD = i === 0 ? 8 : opp(dir(path[i - 1], p));
        const outD = i === path.length - 1 ? 2 : dir(p, path[i + 1]);
        grid[p[0]][p[1]] = inD | outD;
      });
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!grid[y][x]) grid[y][x] = pick([5, 10, 3, 6, 12, 9, 7, 11]);
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) for (let k = Math.floor(Math.random() * 4); k > 0; k--) grid[y][x] = rot(grid[y][x]);
      check();
    };
    const check = () => {
      flow = new Set();
      if (!(grid[r0][0] & 8)) return false;
      const st: [number, number][] = [[r0, 0]]; flow.add(r0 + ',0');
      while (st.length) {
        const [y, x] = st.pop()!; const m = grid[y][x];
        for (const [d, dy, dx, back] of [[1, -1, 0, 4], [2, 0, 1, 8], [4, 1, 0, 1], [8, 0, -1, 2]]) {
          if (!(m & d)) continue;
          const ny = y + dy, nx = x + dx;
          if (ny < 0 || nx < 0 || ny >= rows || nx >= cols || !(grid[ny][nx] & back) || flow.has(ny + ',' + nx)) continue;
          flow.add(ny + ',' + nx); st.push([ny, nx]);
        }
      }
      return flow.has(r1 + ',' + (cols - 1)) && !!(grid[r1][cols - 1] & 2);
    };
    build();
    const cell = () => Math.min((W - 120) / cols, 360 / rows);
    const ox = () => (W - cell() * cols) / 2, oy = () => 70 + (360 - cell() * rows) / 2;
    return {
      update(dt) { if (solvedFlash > 0) { solvedFlash -= dt; if (solvedFlash <= 0) { cols = Math.min(7, cols + 1); rows = Math.min(7, rows + (cols % 2)); build(); } } },
      draw(g) {
        const s = cell(), x0 = ox(), y0 = oy();
        text(g, 'get_db', 4, y0 + r0 * s + s / 2 - 16, 11, C.blue, 'left', mono);
        g.fillStyle = C.blue; g.fillRect(4, y0 + r0 * s + s / 2 - 5, x0 - 4, 10);
        text(g, 'endpoint', W - 2, y0 + r1 * s + s / 2 - 16, 11, C.gold, 'right', mono);
        g.fillStyle = solvedFlash > 0 ? C.blue : C.line; g.fillRect(x0 + cols * s, y0 + r1 * s + s / 2 - 5, W - x0 - cols * s - 4, 10);
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
          const px = x0 + x * s, py = y0 + y * s, m = grid[y][x], wet = flow.has(y + ',' + x);
          rr(g, px + 2, py + 2, s - 4, s - 4, 4, C.panel, C.line);
          g.fillStyle = wet ? C.blue : '#6a6070';
          const c = s / 2, t = Math.max(6, s / 5);
          g.fillRect(px + c - t / 2, py + c - t / 2, t, t);
          if (m & 1) g.fillRect(px + c - t / 2, py + 2, t, c);
          if (m & 4) g.fillRect(px + c - t / 2, py + c, t, c - 2);
          if (m & 2) g.fillRect(px + c, py + c - t / 2, c - 2, t);
          if (m & 8) g.fillRect(px + 2, py + c - t / 2, c, t);
        }
        if (solvedFlash > 0) text(g, 'It flows!', W / 2, 40, 18, C.good, 'center', 'Inter', 800);
        else text(g, 'tap a pipe to turn it', W / 2, 40, 12, C.muted);
      },
      tap(x, y) {
        if (solvedFlash > 0) return;
        const s = cell(), cx = Math.floor((x - ox()) / s), cy = Math.floor((y - oy()) / s);
        if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return;
        grid[cy][cx] = rot(grid[cy][cx]);
        if (check()) { api.add(1); solvedFlash = 1.1; }
      },
    };
  },
};

// ---------------- Binary Search Duel ----------------
export const binaryDuel: MiniGame = {
  id: 'binary-duel', name: 'Binary Search Duel', shrine: 'Shrine of the Halving Stair', region: 'rdbms', host: 'Skull', hostName: 'Bones, Keeper of the Index',
  how: 'A row id between 1 and 100 is hidden. Tap a number to guess; the skull says higher or lower. Find it within 7 guesses to win the round.',
  lesson: 'Halving the range each time finds any of 100 rows in at most 7 steps; an index (a B-tree) does the same for millions.',
  medals: [2, 4, 6], time: 80, scoreLabel: 'Rows found',
  make(api) {
    let secret = 0, lo = 1, hi = 100, tries = 0, hist: number[] = [], pause = 0, msg = '';
    const fresh = () => { secret = 1 + Math.floor(Math.random() * 100); lo = 1; hi = 100; tries = 0; hist = []; msg = ''; };
    fresh();
    const cs = 32, ox = (W - cs * 10) / 2, oy = 110;
    return {
      update(dt) { if (pause > 0) { pause -= dt; if (pause <= 0) fresh(); } },
      draw(g) {
        text(g, `guess ${tries} / 7`, W / 2, 24, 14, tries >= 6 ? C.bad : C.gold);
        text(g, msg || `the row is between ${lo} and ${hi}`, W / 2, 60, 15, msg.startsWith('Found') ? C.good : msg ? C.bad : C.text);
        for (let n = 1; n <= 100; n++) {
          const x = ox + ((n - 1) % 10) * cs, y = oy + Math.floor((n - 1) / 10) * cs;
          const alive = n >= lo && n <= hi;
          rr(g, x + 1, y + 1, cs - 2, cs - 2, 3, n === secret && pause > 0 ? C.good : hist.includes(n) ? '#4a2a2a' : alive ? C.panel2 : '#16131c', alive ? C.line : undefined);
          text(g, String(n), x + cs / 2, y + cs / 2, 11, alive ? C.text : '#3a3444');
        }
        hist.forEach((h, k) => text(g, `${h} ${h < secret ? '↑' : h > secret ? '↓' : '✓'}`, 30 + k * 46, 450, 13, C.muted));
      },
      tap(x, y) {
        if (pause > 0) return;
        const cx = Math.floor((x - ox) / cs), cy = Math.floor((y - oy) / cs);
        if (cx < 0 || cy < 0 || cx > 9 || cy > 9) return;
        const n = cy * 10 + cx + 1;
        if (n < lo || n > hi) return;
        tries++; hist.push(n);
        if (n === secret) { api.add(1); msg = `Found row ${n} in ${tries}!`; pause = 1.3; return; }
        if (n < secret) lo = n + 1; else hi = n - 1;
        if (tries >= 7) { msg = `Out of guesses: it was ${secret}`; pause = 1.6; }
      },
    };
  },
};

// ---------------- Join Matcher ----------------
export const joinMatcher: MiniGame = {
  id: 'join-matcher', name: 'Join Matcher', shrine: 'Shrine of Pairs', region: 'rdbms', host: 'Butterfly', hostName: 'Twin-Wing, who pairs all things',
  how: 'INNER JOIN users and orders ON users.id = orders.user_id: tap a user, then an order with the same id. Rows without a partner stay unmatched. Clear the board to deal the next one.',
  lesson: 'An inner join keeps only matching pairs. Unmatched rows vanish (a LEFT JOIN would keep the users, with NULLs).',
  medals: [12, 22, 32], time: 60, scoreLabel: 'Pairs',
  make(api) {
    const NAMES = ['Ada', 'Linus', 'Grace', 'Guido', 'Barbara', 'Ken', 'Margaret', 'Dennis'];
    const ITEMS = ['book', 'lamp', 'mug', 'pen', 'desk', 'chair', 'cable', 'disk'];
    let users: { id: number; name: string }[] = [], orders: { uid: number; item: string; done: boolean }[] = [], sel = -1, links: [number, number][] = [];
    const deal = () => {
      const ids = shuffled([1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 5).sort((a, b) => a - b);
      users = ids.map(id => ({ id, name: NAMES[id - 1] }));
      const os: { uid: number; item: string; done: boolean }[] = [];
      for (const u of users.slice(0, 4)) for (let k = 0; k < (Math.random() < 0.35 ? 2 : 1); k++) os.push({ uid: u.id, item: pick(ITEMS), done: false });
      os.push({ uid: 9, item: pick(ITEMS), done: false }); // an orphan order
      orders = shuffled(os).slice(0, 6); sel = -1; links = [];
    };
    deal();
    const uy = (i: number) => 80 + i * 60, oyy = (i: number) => 70 + i * 56;
    const remaining = () => orders.filter(o => !o.done && users.some(u => u.id === o.uid)).length;
    return {
      draw(g) {
        text(g, 'users', 85, 40, 13, C.muted); text(g, 'orders', 275, 40, 13, C.muted);
        g.strokeStyle = C.good; g.lineWidth = 2;
        for (const [ui, oi] of links) { g.beginPath(); g.moveTo(160, uy(ui)); g.lineTo(200, oyy(oi)); g.stroke(); }
        users.forEach((u, i) => { rr(g, 10, uy(i) - 22, 150, 44, 6, sel === i ? '#4a3a1a' : C.panel, sel === i ? C.gold : C.line); text(g, `id ${u.id}`, 20, uy(i), 13, C.gold, 'left', mono); text(g, u.name, 150, uy(i), 13, C.text, 'right'); });
        orders.forEach((o, i) => { rr(g, 200, oyy(i) - 22, 150, 44, 6, o.done ? '#22382a' : C.panel, o.done ? C.good : C.line); text(g, `user_id ${o.uid}`, 210, oyy(i), 13, C.gold, 'left', mono); text(g, o.item, 340, oyy(i), 12, C.muted, 'right'); });
        text(g, `${remaining()} pairs left on this board`, W / 2, 450, 12, C.muted);
      },
      tap(x, y) {
        if (x < 165) { const i = users.findIndex((_, k) => Math.abs(uy(k) - y) < 24); if (i >= 0) sel = i; return; }
        const oi = orders.findIndex((_, k) => Math.abs(oyy(k) - y) < 24);
        if (oi < 0 || sel < 0 || orders[oi].done) return;
        if (orders[oi].uid === users[sel].id) { orders[oi].done = true; links.push([sel, oi]); api.add(1); api.float('+1', 275, oyy(oi) - 26, C.good); }
        else { api.add(-1); api.float(orders[oi].uid === 9 ? 'no such user!' : 'ids differ', 275, oyy(oi) - 26, C.bad); }
        if (!remaining()) { api.add(2); api.float('board cleared +2', W / 2, 420, C.gold); setTimeout(deal, 500); }
      },
    };
  },
};

// ---------------- Hash Ring Balance ----------------
export const hashRing: MiniGame = {
  id: 'hash-ring', name: 'Hash Ring Balance', shrine: 'Shrine of the Turning Ring', region: 'nosql', host: 'Flam', hostName: 'Ember-Ring, the Balancer',
  how: 'Keys land on the ring and belong to the next node clockwise. No node may hold more than 6 keys. Tap the ring to add a node (you earn more as you go). Keys expire after a while.',
  lesson: 'With consistent hashing, adding a node only moves the keys between it and its neighbour, not everything.',
  medals: [25, 45, 65], time: 60, scoreLabel: 'Keys stored',
  make(api) {
    const CX = W / 2, CY = 240, R = 130, CAP = 6;
    let nodes = [0.1, 0.6], keys: { a: number; life: number }[] = [], tokens = 2, timer = 0.5, stored = 0;
    const owner = (a: number) => { const s = [...nodes].sort((x, y) => x - y); return s.find(n => n >= a) ?? s[0]; };
    const load = (n: number) => keys.filter(k => owner(k.a) === n).length;
    return {
      update(dt) {
        keys.forEach(k => (k.life -= dt)); keys = keys.filter(k => k.life > 0);
        timer -= dt;
        if (timer <= 0) {
          timer = Math.max(0.45, 1.2 - api.t / 80);
          const k = { a: Math.random() < 0.35 ? (0.25 + Math.random() * 0.15) % 1 : Math.random(), life: 12 };
          keys.push(k); stored++; api.add(1);
          if (stored % 9 === 0) { tokens++; api.float('+1 node', CX, CY, C.gold); }
          if (load(owner(k.a)) > CAP) { api.float('a node overflowed!', CX, CY + 20, C.bad); api.end(); }
        }
      },
      draw(g) {
        g.strokeStyle = C.line; g.lineWidth = 10; g.beginPath(); g.arc(CX, CY, R, 0, 7); g.stroke();
        for (const k of keys) { const a = k.a * Math.PI * 2 - Math.PI / 2; g.fillStyle = `rgba(106,176,240,${Math.min(1, k.life / 3)})`; g.beginPath(); g.arc(CX + Math.cos(a) * R, CY + Math.sin(a) * R, 5, 0, 7); g.fill(); }
        for (const n of nodes) {
          const a = n * Math.PI * 2 - Math.PI / 2, l = load(n), x = CX + Math.cos(a) * (R + 28), y = CY + Math.sin(a) * (R + 28);
          g.fillStyle = l >= CAP ? C.bad : l >= CAP - 1 ? C.gold : C.good;
          g.beginPath(); g.arc(CX + Math.cos(a) * R, CY + Math.sin(a) * R, 11, 0, 7); g.fill();
          text(g, `${l}/${CAP}`, x, y, 12, C.text);
        }
        text(g, `${tokens} node${tokens === 1 ? '' : 's'} to place`, CX, CY, 15, C.gold);
        text(g, 'tap the ring to add a node', CX, 440, 12, C.muted);
      },
      tap(x, y) {
        const d = Math.hypot(x - CX, y - CY);
        if (d < R - 40 || d > R + 40 || tokens <= 0) return;
        let a = (Math.atan2(y - CY, x - CX) + Math.PI / 2) / (Math.PI * 2); if (a < 0) a += 1;
        nodes.push(a); tokens--;
      },
    };
  },
};

// ---------------- Cache Keeper ----------------
export const cacheKeeper: MiniGame = {
  id: 'cache-keeper', name: 'Cache Keeper', shrine: 'Shrine of Melting Keys', region: 'nosql', host: 'Bear', hostName: 'Hibern, who keeps things cold',
  how: 'Requests arrive at the top. A key in the cache is a hit; a missing key is loaded into a free slot, or missed if the cache is full. Tap a cached key to evict it. Keys melt (expire) when nobody asks for them.',
  lesson: 'Keep hot keys, evict cold ones: that is what LRU eviction and TTLs (SET ... EX) automate in Redis.',
  medals: [20, 32, 44], time: 45, scoreLabel: 'Hits',
  make(api) {
    const KEYS = ['user:1', 'user:2', 'cart:7', 'page:home', 'page:faq', 'feed:ada', 'stock:42', 'promo:x'];
    let slots: ({ k: string; ttl: number } | null)[] = [null, null, null, null], hot = shuffled(KEYS).slice(0, 3), req = '', timer = 0.8, shift = 10, flash = '';
    return {
      update(dt) {
        slots.forEach((s, i) => { if (s) { s.ttl -= dt; if (s.ttl <= 0) slots[i] = null; } });
        shift -= dt; if (shift <= 0) { shift = 10; hot = shuffled(KEYS).slice(0, 3); api.float('the crowd wants new things', W / 2, 120, C.muted); }
        timer -= dt;
        if (timer <= 0) {
          timer = Math.max(0.55, 1 - api.t / 90);
          req = Math.random() < 0.8 ? pick(hot) : pick(KEYS);
          const i = slots.findIndex(s => s?.k === req);
          if (i >= 0) { slots[i]!.ttl = 8; api.add(1); flash = 'HIT'; }
          else { const f = slots.findIndex(s => !s); if (f >= 0) { slots[f] = { k: req, ttl: 8 }; flash = 'miss: loaded'; } else flash = 'MISS: cache full'; }
        }
      },
      draw(g) {
        rr(g, 40, 30, W - 80, 60, 8, C.panel2, C.gold);
        text(g, req ? `GET ${req}` : 'waiting…', W / 2, 52, 17, C.text, 'center', mono);
        text(g, flash, W / 2, 76, 12, flash === 'HIT' ? C.good : flash.startsWith('MISS') ? C.bad : C.muted);
        slots.forEach((s, i) => {
          const x = 20 + (i % 2) * 165, y = 140 + Math.floor(i / 2) * 140;
          rr(g, x, y, 155, 120, 8, s ? '#1e2e44' : C.panel, s ? C.blue : C.line);
          if (s) { text(g, s.k, x + 77, y + 45, 15, C.text, 'center', mono); g.fillStyle = C.blue; g.fillRect(x + 15, y + 80, 125 * (s.ttl / 8), 6); text(g, 'tap to evict', x + 77, y + 102, 10, C.muted); }
          else text(g, 'free slot', x + 77, y + 60, 13, C.muted);
        });
        text(g, `hot right now: ${hot.join(', ')}`, W / 2, 440, 11, C.muted);
      },
      tap(x, y) {
        const i = slots.findIndex((_, k) => { const sx = 20 + (k % 2) * 165, sy = 140 + Math.floor(k / 2) * 140; return x >= sx && x <= sx + 155 && y >= sy && y <= sy + 120; });
        if (i >= 0 && slots[i]) { api.float(`evicted ${slots[i]!.k}`, W / 2, 120, C.gold); slots[i] = null; }
      },
    };
  },
};

export const GAMES_B = [routerMaze, depPlumber, binaryDuel, joinMatcher, hashRing, cacheKeeper];
