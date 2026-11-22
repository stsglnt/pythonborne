// Mini-games for the Angular path: two shrines in each land of the lamplit city.
// Most are built on two small engines: a sorting game (read a card, pick where it belongs before
// the lamp burns down) and an ordering game (tap the steps in the right order).
import { type MiniGame, type MiniApi, W, H, C, rr, text, wrap, mono, shuffled } from './core';

// ---------------- engine 1: sort the card ----------------
interface SortSpec {
  id: string; name: string; shrine: string; region: string; host: string; hostName: string; how: string; lesson: string;
  medals: [number, number, number]; time?: number;
  bins: string[];
  /** [card text, index of the right bin, optional one-line reason shown when you miss] */
  cards: [string, number, string?][];
  /** seconds to answer a card: starts at the first, shrinks towards the second */
  pace?: [number, number];
  /** render the card in a monospace font */
  code?: boolean;
}
function sortGame(sp: SortSpec): MiniGame {
  const n = sp.bins.length;
  return {
    id: sp.id, name: sp.name, shrine: sp.shrine, region: sp.region, host: sp.host, hostName: sp.hostName, how: sp.how, lesson: sp.lesson,
    medals: sp.medals, time: sp.time ?? 50,
    buttons: sp.bins.map((b, i) => ({ id: String(i), label: b, key: String(i + 1) })),
    make(api: MiniApi) {
      const [slow, fast] = sp.pace ?? [7, 3];
      let deck = shuffled(sp.cards, api.rng), i = 0, left = slow, combo = 0, flash = 0, flashOk = true, note = '';
      const card = () => deck[i % deck.length];
      const next = () => { i++; if (i % deck.length === 0) deck = shuffled(sp.cards, api.rng); left = Math.max(fast, slow - api.t * ((slow - fast) / 40)); };
      const answer = (b: number) => {
        const [, right, why] = card();
        if (b === right) { combo++; const p = combo >= 5 ? 2 : 1; api.add(p); api.float(p === 2 ? '+2' : '+1', W / 2, 250, C.good); flashOk = true; note = ''; }
        else { combo = 0; api.add(-1); api.float(sp.bins[right], W / 2, 250, C.bad); flashOk = false; note = why ?? `It was: ${sp.bins[right]}`; }
        flash = 0.5; next();
      };
      const binW = (W - 16) / n;
      return {
        update(dt) {
          flash = Math.max(0, flash - dt);
          left -= dt;
          if (left <= 0) { combo = 0; api.add(-1); api.float('too slow', W / 2, 250, C.bad); flashOk = false; note = `It was: ${sp.bins[card()[1]]}`; flash = 0.5; next(); }
        },
        draw(g) {
          text(g, combo >= 3 ? `combo ${combo}` : sp.name, W / 2, 18, 13, combo >= 3 ? C.gold : C.muted);
          // the lamp burning down
          const full = Math.max(fast, slow - api.t * ((slow - fast) / 40));
          rr(g, 30, 34, W - 60, 6, 3, C.panel);
          rr(g, 30, 34, Math.max(0, (W - 60) * (left / full)), 6, 3, left < 1.5 ? C.bad : C.gold);
          rr(g, 20, 60, W - 40, 220, 8, flash > 0 ? (flashOk ? 'rgba(122,192,112,.18)' : 'rgba(224,90,74,.18)') : C.panel2, C.gold);
          const font = sp.code ? mono : undefined;
          const lines = card()[0].split('\n').flatMap(l => wrap(g, l, W - 70, sp.code ? 14 : 16, font));
          const y0 = 170 - (lines.length - 1) * 11;
          lines.forEach((l, k) => text(g, l, W / 2, y0 + k * 22, sp.code ? 14 : 16, C.text, 'center', font));
          if (note) wrap(g, note, W - 40, 12).forEach((l, k) => text(g, l, W / 2, 300 + k * 16, 12, C.bad));
          sp.bins.forEach((b, k) => {
            rr(g, 8 + k * binW, 380, binW - 4, 88, 6, C.panel, C.line);
            wrap(g, b, binW - 10, 12).forEach((l, j) => text(g, l, 8 + k * binW + binW / 2 - 2, 412 + j * 15, 12, C.gold));
            text(g, String(k + 1), 8 + k * binW + binW / 2 - 2, 456, 11, C.muted);
          });
        },
        tap(x, y) { if (y > 370) answer(Math.max(0, Math.min(n - 1, Math.floor((x - 8) / binW)))); },
        button(id) { answer(+id); },
        key(k) { const v = +k; if (v >= 1 && v <= n) answer(v - 1); },
      };
    },
  };
}

// ---------------- engine 2: tap the steps in order ----------------
interface OrderSpec {
  id: string; name: string; shrine: string; region: string; host: string; hostName: string; how: string; lesson: string;
  medals: [number, number, number]; time?: number;
  rounds: { title: string; steps: string[] }[];
}
function orderGame(sp: OrderSpec): MiniGame {
  return {
    id: sp.id, name: sp.name, shrine: sp.shrine, region: sp.region, host: sp.host, hostName: sp.hostName, how: sp.how, lesson: sp.lesson,
    medals: sp.medals, time: sp.time ?? 60,
    make(api: MiniApi) {
      let rounds = shuffled(sp.rounds, api.rng), r = 0, at = 0, tiles: { s: string; i: number; x: number; y: number; w: number; h: number; done: boolean }[] = [], shake = 0, wrong = -1;
      const layout = () => {
        const steps = rounds[r % rounds.length].steps;
        const order = shuffled(steps.map((s, i) => ({ s, i })), api.rng);
        const cols = steps.length > 6 ? 2 : 1, tw = cols === 2 ? 160 : 300, th = steps.length > 6 ? 40 : 44;
        tiles = order.map((o, k) => ({ ...o, x: cols === 2 ? 16 + (k % 2) * 168 : 30, y: 110 + Math.floor(k / cols) * (th + 8), w: tw, h: th, done: false }));
        at = 0;
      };
      layout();
      const tapTile = (t: typeof tiles[number]) => {
        if (t.done) return;
        if (t.i === at) { t.done = true; at++; api.add(1); api.float('+1', t.x + t.w / 2, t.y, C.good);
          if (at >= tiles.length) { api.add(2); api.float('+2 round', W / 2, 90, C.gold); r++; layout(); } }
        else { api.add(-1); shake = 0.3; wrong = t.i; api.float('not yet', t.x + t.w / 2, t.y, C.bad); }
      };
      return {
        update(dt) { shake = Math.max(0, shake - dt); if (shake === 0) wrong = -1; },
        draw(g) {
          const round = rounds[r % rounds.length];
          wrap(g, round.title, W - 40, 15).forEach((l, k) => text(g, l, W / 2, 30 + k * 18, 15, C.gold));
          text(g, `next: step ${at + 1} of ${tiles.length}`, W / 2, 82, 12, C.muted);
          for (const t of tiles) {
            const dx = t.i === wrong ? Math.sin(shake * 60) * 3 : 0;
            rr(g, t.x + dx, t.y, t.w, t.h, 6, t.done ? 'rgba(122,192,112,.2)' : C.panel2, t.done ? C.good : C.line);
            text(g, t.done ? `${t.i + 1}. ${t.s}` : t.s, t.x + dx + t.w / 2, t.y + t.h / 2, t.w < 200 ? 11 : 13, t.done ? C.good : C.text, 'center', mono);
          }
        },
        tap(x, y) { const t = tiles.find(t => x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h); if (t) tapTile(t); },
        key(k) { const v = +k; const t = tiles[v - 1]; if (t) tapTile(t); },
      };
    },
  };
}

// ---------------- the Lamplit Ward ----------------
export const typeofTumble = sortGame({
  id: 'typeof-tumble', name: 'Typeof Tumble', shrine: 'Shrine of the Lying Lamps', region: 'js-core', host: 'GoldRacoon', hostName: 'Gilt, Who Hoards Primitives',
  how: 'A value appears under the lamp. Pick what `typeof` says about it (keys 1-6) before the flame burns down. Remember the old lies.',
  lesson: 'typeof null is "object" (a historic bug), typeof NaN is "number", arrays are "object" (use Array.isArray) and classes are "function".',
  medals: [12, 22, 32], bins: ['number', 'string', 'boolean', 'object', 'function', 'undefined'], code: true, pace: [6, 3],
  cards: [['42', 0], ['NaN', 0, 'NaN is a number that is "not a number"'], ['Infinity', 0], ['0.1 + 0.2', 0], ['"42"', 1], ['`hi ${1}`', 1], ['String(9)', 1], ['typeof 1', 1, 'typeof always returns a string'],
    ['true', 2], ['!0', 2], ['1 < 2', 2], ['null', 3, 'typeof null is "object": a bug kept for compatibility'], ['[]', 3, 'arrays are objects; use Array.isArray'], ['{}', 3], ['new Date()', 3],
    ['() => 1', 4], ['class A {}', 4, 'classes are functions under the hood'], ['Math.max', 4], ['undefined', 5], ['void 0', 5], ['[].foo', 5], ['(function(){})()', 5]],
});
export const queueKeeper = sortGame({
  id: 'queue-keeper', name: 'Queue Keeper', shrine: 'Shrine of Two Queues', region: 'js-core', host: 'GreyTrex', hostName: 'Ponder, Keeper of the Loop',
  how: 'Each callback must go to the right queue: the microtask queue (runs right after the current script) or the task queue (runs on a later turn of the event loop).',
  lesson: 'Promise reactions, await continuations and queueMicrotask are microtasks; timers, events and message callbacks are tasks. All microtasks run before the next task.',
  medals: [12, 21, 30], bins: ['Microtask', 'Task (macrotask)'], code: true, pace: [5, 2.5],
  cards: [['Promise.resolve().then(f)', 0], ['queueMicrotask(f)', 0], ['await x; /* the rest */', 0, 'code after await continues in a microtask'], ['new MutationObserver(f)', 0, 'mutation observer callbacks are microtasks'],
    ['fetch(u).then(f)', 0, 'the .then reaction is a microtask (once the response arrives)'], ['setTimeout(f, 0)', 1], ['setInterval(f, 10)', 1], ['button.onclick = f', 1, 'user events are tasks'],
    ['worker.onmessage = f', 1], ['MessageChannel port.onmessage', 1], ['setTimeout(() => {}, 1000)', 1], ['async function f() {} ; f().then(g)', 0]],
});

// ---------------- the Cathedral of Strict Types ----------------
export const compilesOrNot = sortGame({
  id: 'compiles-or-not', name: 'Confession of Types', shrine: 'Shrine of the Strict Confession', region: 'ts-cathedral', host: 'HeartRed', hostName: 'Contrita, Who Hears Every Error',
  how: 'A line of TypeScript confesses. Does it compile with strict on (1), or does the compiler refuse it (2)?',
  lesson: 'unknown accepts anything but gives nothing back until you narrow it; never accepts nothing; literal types and tuples are exact.',
  medals: [12, 21, 30], bins: ['Compiles', 'Error'], code: true, pace: [7, 3],
  cards: [['let a: string = 42;', 1], ['let u: unknown = 42;', 0], ['let n: number = u as number;', 0, 'a type assertion is allowed (and risky)'], ['let x: never = 1;', 1, 'nothing is assignable to never'],
    ['const t: [number, string] = [1, "a"];', 0], ['const t: [number, string] = ["a", 1];', 1], ['let d: "on" | "off" = "dim";', 1], ['let o: { a?: number } = {};', 0],
    ['let s: string = null;', 1, 'strictNullChecks forbids null here'], ['let v: void = undefined;', 0], ['const r: readonly number[] = [1];\nr.push(2);', 1, 'readonly arrays have no push'],
    ['let f: (x: number) => void = () => {};', 0, 'fewer parameters are fine'], ['let k: keyof { a: 1 } = "b";', 1], ['let id = <T,>(x: T) => x;\nconst n: number = id(5);', 0]],
});
export const utilityAltar = sortGame({
  id: 'utility-altar', name: 'Utility Altar', shrine: 'Shrine of the Shaping Hands', region: 'ts-cathedral', host: 'KappaRed', hostName: 'Mold, the Type-Shaper',
  how: 'Given `type User = { id: number; name: string; email?: string }`, which utility type turns it into the shape described?',
  lesson: 'Partial makes everything optional, Required the opposite, Pick keeps keys, Omit drops keys, Readonly freezes, Record builds a map type.',
  medals: [10, 18, 26], bins: ['Partial', 'Required', 'Pick', 'Omit', 'Readonly'], pace: [8, 4],
  cards: [['Every field may be missing (a PATCH body)', 0], ['email is no longer optional', 1], ['Only id and name', 2], ['Everything except email', 3], ['Nothing can be reassigned', 4],
    ['A form draft where any field can be blank', 0], ['A complete record after validation', 1], ['Just the id, for a lookup', 2], ['Drop the id before sending a create request', 3], ['A frozen config passed to a pure function', 4]],
});

// ---------------- the Painted Quarter ----------------
export const specificityDuel = sortGame({
  id: 'specificity-duel', name: 'Specificity Duel', shrine: 'Shrine of the Two Brushes', region: 'hc-quarter', host: 'Panda', hostName: 'Smudge, Judge of Selectors',
  how: 'Two selectors target the same element. Which one wins (1 left, 2 right)? Equal specificity: the later rule (the right) wins.',
  lesson: 'Count ids, then classes/attributes/pseudo-classes, then elements. !important beats them all; inline styles beat selectors; :where() adds nothing.',
  medals: [10, 18, 26], bins: ['Left wins', 'Right wins'], code: true, pace: [8, 4],
  cards: [['#a  vs  .b.c.d', 0, 'one id beats any number of classes'], ['.a p  vs  .b', 0], ['p  vs  div p', 1], ['.a  vs  .b', 1, 'equal: the later rule wins'], ['a:hover  vs  .x', 0, 'a:hover is (0,1,1): one more element than .x'],
    ['ul li  vs  li.item', 1], [':where(#a)  vs  p', 1, ':where() always has zero specificity'], [':is(#a) p  vs  .x.y p', 0, ':is() takes its most specific argument'], ['[type=text]  vs  input', 0], ['p::before  vs  .x::before', 1]],
});
export const flexFling = sortGame({
  id: 'flex-fling', name: 'Flexbox Fling', shrine: 'Shrine of the Hanging Frames', region: 'hc-quarter', host: 'LanternGreen', hostName: 'Hang, Who Spaces the Frames',
  how: 'Three frames hang on a row. Which justify-content value put them there?',
  lesson: 'space-between puts no gap at the edges, space-around half a gap, space-evenly a full gap; center packs them in the middle.',
  medals: [10, 18, 26], bins: ['flex-start', 'center', 'flex-end', 'space-between', 'space-evenly'], code: true, pace: [6, 3],
  cards: [['[■■■         ]', 0], ['[    ■■■     ]', 1], ['[         ■■■]', 2], ['[■     ■     ■]', 3], ['[  ■   ■   ■  ]', 4],
    ['[■ ■ ■           ]', 0], ['[      ■ ■ ■      ]', 1], ['[           ■ ■ ■]', 2], ['[■        ■        ■]', 3], ['[    ■    ■    ■    ]', 4]],
});

// ---------------- the Choir Cathedral ----------------
export const lifecycleLitany = orderGame({
  id: 'lifecycle-litany', name: 'Lifecycle Litany', shrine: 'Shrine of the Ordered Hymn', region: 'ng-cathedral', host: 'Octopus2', hostName: 'Cantus, Who Sings in Order',
  how: 'Tap the steps in the order Angular performs them (or press their numbers). Each finished litany earns a bonus.',
  lesson: 'constructor → ngOnChanges → ngOnInit → ngDoCheck → content hooks → view hooks → ngOnDestroy. Inputs are set before ngOnInit, view children exist in ngAfterViewInit.',
  medals: [14, 26, 38], time: 70,
  rounds: [
    { title: 'A component is born', steps: ['constructor', 'ngOnChanges', 'ngOnInit', 'ngDoCheck', 'ngAfterContentInit', 'ngAfterViewInit'] },
    { title: 'The full hymn', steps: ['constructor', 'ngOnChanges', 'ngOnInit', 'ngDoCheck', 'ngAfterContentInit', 'ngAfterContentChecked', 'ngAfterViewInit', 'ngAfterViewChecked', 'ngOnDestroy'] },
    { title: 'Bootstrapping an app', steps: ['main.ts runs', 'bootstrapApplication()', 'providers created', 'root component created', 'first change detection', 'app is stable'] },
    { title: 'An HTTP call with an interceptor', steps: ['http.get() called', 'subscribe()', 'interceptor runs', 'request sent', 'response arrives', 'subscriber gets data'] },
    { title: 'Navigating to a lazy route', steps: ['router.navigate()', 'guards run (canMatch)', 'chunk loaded', 'resolvers run', 'component created', 'NavigationEnd'] },
  ],
});
export const bindingBells = sortGame({
  id: 'binding-bells', name: 'Binding Bells', shrine: 'Shrine of the Four Bells', region: 'ng-cathedral', host: 'SpiderYellow', hostName: 'Ringer, Who Knows Every Bracket',
  how: 'A template fragment rings out. Which kind of binding is it?',
  lesson: '{{ }} interpolates text, [prop] binds a value into the DOM, (event) listens, [(x)] is both: a property plus an xChange event.',
  medals: [12, 22, 32], bins: ['Interpolation', 'Property [ ]', 'Event ( )', 'Two-way [( )]'], code: true, pace: [5, 2.5],
  cards: [['{{ user.name }}', 0], ['<img [src]="url">', 1], ['<button (click)="save()">', 2], ['<input [(ngModel)]="q">', 3], ['<p title="{{ hint }}">', 0, 'interpolation in an attribute is still interpolation'],
    ['[class.active]="on"', 1], ['(keyup.enter)="go()"', 2], ['[(value)]="v"', 3, 'works with an input value and output valueChange (or model())'], ['[attr.aria-label]="l"', 1], ['(ngSubmit)="send()"', 2],
    ['{{ price | currency }}', 0], ['[style.width.px]="w"', 1]],
});

// ---------------- the Tidewatch Hamlet ----------------
export const operatorTide = sortGame({
  id: 'operator-tide', name: 'Operator Tide', shrine: 'Shrine of the Turning Tide', region: 'rx-hamlet', host: 'AxolotBlue', hostName: 'Ebb, Who Maps the Waves',
  how: 'A situation washes up. Which flattening operator handles it right?',
  lesson: 'switchMap cancels the old (search), concatMap queues in order (saves), mergeMap runs in parallel (independent loads), exhaustMap ignores while busy (submit buttons).',
  medals: [10, 18, 26], bins: ['switchMap', 'concatMap', 'mergeMap', 'exhaustMap'], pace: [8, 4],
  cards: [['Type-ahead search: only the latest query matters', 0], ['Save each edit to the server, strictly in order', 1], ['Download 20 thumbnails at the same time', 2], ['Login button: ignore extra clicks until the request finishes', 3],
    ['Route param changes: load the new item, drop the old request', 0], ['Upload files one after another', 1], ['Fire analytics events, order doesn\'t matter', 2], ['Refresh button mashed by an impatient user', 3],
    ['Autocomplete for city names', 0], ['A queue of chat messages that must arrive in order', 1]],
});
export const leakHunt: MiniGame = {
  id: 'leak-hunt', name: 'Leak Hunt', shrine: 'Shrine of the Rising Water', region: 'rx-hamlet', host: 'RedOctopus', hostName: 'Bilge, Who Never Lets Go',
  how: 'Subscriptions bubble up. Tap the ones that would leak when the component is destroyed. Leave the safe ones alone; they float away by themselves.',
  lesson: 'HTTP calls complete on their own; the async pipe, takeUntilDestroyed and toSignal clean up. An interval or a valueChanges subscription with no teardown lives forever.',
  medals: [10, 18, 26], time: 45,
  make(api) {
    const LEAKY = ['interval(1000).subscribe()', 'form.valueChanges.subscribe(f)', 'store.select(s).subscribe(f)', 'fromEvent(window, "resize").subscribe()', 'subject.subscribe(f)', 'router.events.subscribe(f)'];
    const SAFE = ['http.get(u).subscribe(f)', 'obs$ | async', 'x$.pipe(takeUntilDestroyed())', 'toSignal(x$)', 'of(1, 2).subscribe(f)', 'x$.pipe(take(1)).subscribe()'];
    type B = { s: string; leak: boolean; x: number; y: number; v: number; gone: boolean };
    let bubbles: B[] = [], spawn = 0;
    return {
      update(dt) {
        spawn -= dt;
        if (spawn <= 0) {
          const leak = api.rng() < 0.5;
          const list = leak ? LEAKY : SAFE;
          bubbles.push({ s: list[Math.floor(api.rng() * list.length)], leak, x: 30 + api.rng() * (W - 60), y: H + 20, v: 30 + api.t * 0.8 + api.rng() * 15, gone: false });
          spawn = Math.max(0.6, 1.5 - api.t / 50);
        }
        for (const b of bubbles) { b.y -= b.v * dt; if (!b.gone && b.y < 40) { b.gone = true; if (b.leak) { api.add(-1); api.float('leaked!', b.x, 60, C.bad); } } }
        bubbles = bubbles.filter(b => !b.gone);
      },
      draw(g) {
        text(g, 'tap the leaks', W / 2, 18, 13, C.muted);
        g.fillStyle = 'rgba(80,160,200,.15)'; g.fillRect(0, 40, W, H - 40);
        for (const b of bubbles) {
          g.font = `500 11px ${mono}`;
          const w = Math.min(W - 20, g.measureText(b.s).width + 18);
          rr(g, b.x - w / 2, b.y - 13, w, 26, 13, 'rgba(200,240,255,.15)', '#9ad8ff');
          text(g, b.s, b.x, b.y, 11, C.text, 'center', mono);
        }
      },
      tap(x, y) {
        const b = bubbles.find(b => Math.abs(b.y - y) < 15 && Math.abs(b.x - x) < 120);
        if (!b) return;
        b.gone = true;
        if (b.leak) { api.add(1); api.float('+1 unsubscribed', b.x, b.y, C.good); }
        else { api.add(-1); api.float('that one was safe', b.x, b.y, C.bad); }
      },
    };
  },
};

// ---------------- the Fogbound Wharf ----------------
export const preflightCustoms = sortGame({
  id: 'preflight-customs', name: 'Preflight Customs', shrine: 'Shrine of the Harbour Papers', region: 'wp-wharf', host: 'FishRed', hostName: 'Tally, the Customs Carp',
  how: 'A cross-origin request docks. Will the browser send it straight away (simple), or send an OPTIONS preflight first?',
  lesson: 'GET, HEAD and POST with only simple headers and a form or text content type skip the preflight. JSON bodies, PUT/DELETE/PATCH or custom headers like Authorization trigger it.',
  medals: [10, 18, 26], bins: ['Simple', 'Preflight'], code: true, pace: [7, 3],
  cards: [['GET /items', 0], ['POST form-urlencoded', 0], ['POST application/json', 1, 'a JSON content type is not "simple"'], ['DELETE /items/3', 1], ['GET + Authorization header', 1, 'Authorization is a custom header'],
    ['HEAD /health', 0], ['PUT /profile', 1], ['POST text/plain', 0], ['GET + X-Request-Id', 1], ['PATCH /items/3', 1], ['POST multipart/form-data', 0]],
});
export const cookieCrates = sortGame({
  id: 'cookie-crates', name: 'Cookie Crates', shrine: 'Shrine of Sealed Crates', region: 'wp-wharf', host: 'GreenOctopus', hostName: 'Wax, Who Seals the Crates',
  how: 'A crate needs one more seal on its cookie. Which flag solves the problem described?',
  lesson: 'HttpOnly hides a cookie from JavaScript (XSS), Secure sends it only over HTTPS, SameSite limits cross-site sending (CSRF), Max-Age/Expires sets its life.',
  medals: [10, 18, 26], bins: ['HttpOnly', 'Secure', 'SameSite', 'Max-Age'], pace: [8, 4],
  cards: [['An XSS bug must not be able to read the session', 0], ['Never send it over plain HTTP', 1], ['Don\'t send it with a POST from another site', 2, 'SameSite=Lax or Strict blocks most CSRF'], ['Log the user out after 30 days', 3],
    ['document.cookie should not show the token', 0], ['A café\'s Wi-Fi sees unencrypted traffic', 1], ['An attacker\'s page embeds a form posting to your API', 2], ['A "remember me" cookie that survives closing the browser', 3]],
});

// ---------------- the Clinic of the Last Vigil ----------------
export const matcherMatch = sortGame({
  id: 'matcher-match', name: 'Matcher Match', shrine: 'Shrine of the Steady Hand', region: 'qa-clinic', host: 'HeartGreen', hostName: 'Pulse, Who Checks Twice',
  how: 'Pick the matcher that makes this expectation correct and meaningful.',
  lesson: 'toBe compares by identity (===), toEqual compares structure, toBeCloseTo tolerates floating point, toThrow needs a function to call.',
  medals: [10, 18, 26], bins: ['toBe', 'toEqual', 'toBeCloseTo', 'toThrow'], code: true, pace: [7, 3.5],
  cards: [['expect(2 + 2).___(4)', 0], ['expect({ a: 1 }).___({ a: 1 })', 1, 'two different objects: compare structure'], ['expect(0.1 + 0.2).___(0.3)', 2], ['expect(() => parse("")).___()', 3],
    ['expect(user.name).___("Bo")', 0], ['expect([1, 2]).___([1, 2])', 1], ['expect(area(1)).___(3.14159, 4)', 2], ['expect(() => JSON.parse("{")).___()', 3], ['expect(cache.get(k)).___(sameObject)', 0, 'you want the very same instance']],
});
export const pyramidSort = sortGame({
  id: 'pyramid-sort', name: 'Pyramid of Trials', shrine: 'Shrine of the Stacked Stones', region: 'qa-clinic', host: 'Cyclope2', hostName: 'Plumb, Who Builds Upward',
  how: 'A test is described. Which layer of the testing pyramid does it belong to?',
  lesson: 'Many fast unit tests at the bottom, fewer integration tests in the middle, a handful of slow end-to-end journeys on top.',
  medals: [10, 18, 26], bins: ['Unit', 'Integration', 'End-to-end'], pace: [8, 4],
  cards: [['A pure function that formats prices', 0], ['A component with its real child components and a mocked HTTP backend', 1], ['Sign in, add to cart and pay in a real browser', 2],
    ['A reducer returns the new state for one action', 0], ['A service talking to a fake API server', 1], ['The whole checkout against a staging environment', 2], ['A pipe that truncates text', 0], ['A form, its validators and the submit service together', 1],
    ['Password reset email arrives and the link works', 2], ['A date utility handles leap years', 0]],
});

// ---------------- the Astral Clocktower ----------------
export const bundleBudget = sortGame({
  id: 'bundle-budget', name: 'Bundle Budget', shrine: 'Shrine of the Weighed Gears', region: 'ar-clocktower', host: 'BlueBat', hostName: 'Ledger, Who Weighs the Bytes',
  how: 'A piece of the app wants to load. Should it be in the first load (eager) or wait until it is needed (lazy / deferred)?',
  lesson: 'Ship only what the first screen needs: the shell, the hero and the critical CSS. Admin routes, editors, charts below the fold and chat widgets can wait.',
  medals: [10, 18, 26], bins: ['Eager', 'Lazy / defer'], pace: [6, 3],
  cards: [['The hero image of the landing page', 0], ['A 400 KB rich-text editor in the settings page', 1], ['The admin section that 2% of users open', 1], ['The app shell and its navigation', 0], ['A chat widget in the corner', 1],
    ['Critical CSS for the first screen', 0], ['Charts far below the fold', 1], ['The login form on the login page', 0], ['A PDF export library', 1], ['The router and the root component', 0]],
});
export const pipelineGears = orderGame({
  id: 'pipeline-gears', name: 'Pipeline Gears', shrine: 'Shrine of the Turning Gears', region: 'ar-clocktower', host: 'DragonYellow', hostName: 'Cog, Who Keeps the Order',
  how: 'Tap the stages of each pipeline in the order they should run.',
  lesson: 'Cheap, fast checks first (install, lint, type check, unit tests), then build, then slower checks, then deploy: fail fast and never ship an untested build.',
  medals: [12, 24, 36], time: 70,
  rounds: [
    { title: 'A frontend CI pipeline', steps: ['checkout', 'npm ci', 'lint', 'unit tests', 'build', 'e2e tests', 'deploy'] },
    { title: 'Releasing a library', steps: ['bump version', 'update changelog', 'build', 'run tests', 'publish to registry', 'tag the release'] },
    { title: 'A safe production rollout', steps: ['build once', 'deploy to staging', 'smoke tests', 'canary to 5%', 'watch metrics', 'roll out to 100%'] },
    { title: 'Handling an incident', steps: ['alert fires', 'acknowledge', 'mitigate (rollback)', 'verify recovery', 'find the root cause', 'blameless postmortem'] },
  ],
});

export const GAMES_NG: MiniGame[] = [
  typeofTumble, queueKeeper, compilesOrNot, utilityAltar, specificityDuel, flexFling, lifecycleLitany, bindingBells,
  operatorTide, leakHunt, preflightCustoms, cookieCrates, matcherMatch, pyramidSort, bundleBudget, pipelineGears,
];
void H;
