import type { Forge, ForgeChallenge } from '../content/types';
import { game } from '../game/service';
import { codeEditor, completionOpen } from './code';
import { type SaveState, saveState } from '../game/state';
import { activePath } from '../content';
import { layer, closeLayer, esc, richText, highlight, toast } from './overlay';
import { runJs } from './jsrun';

// Tried in order. The /pyodide/ path is the official CDN; the npm mirror is a fallback.
const PYODIDE_URLS = [
  'https://cdn.jsdelivr.net/pyodide/v0.29.3/full/',
  'https://cdn.jsdelivr.net/npm/pyodide@0.29.3/',
];
let pyodidePromise: Promise<any> | null = null;

function loadScript(src: string): Promise<void> {
  return new Promise((res, rej) => {
    const sc = document.createElement('script');
    sc.src = src;
    sc.onload = () => res();
    sc.onerror = () => { sc.remove(); rej(new Error('script failed: ' + src)); };
    document.head.appendChild(sc);
  });
}

export function loadPyodide(): Promise<any> {
  if (pyodidePromise) return pyodidePromise;
  pyodidePromise = (async () => {
    const w = window as any;
    let lastErr: unknown;
    for (const base of PYODIDE_URLS) {
      try {
        if (!w.loadPyodide) await loadScript(base + 'pyodide.js');
        return await w.loadPyodide({ indexURL: base });
      } catch (e) { lastErr = e; delete w.loadPyodide; }
    }
    throw lastErr ?? new Error('Could not load the Python runtime');
  })();
  pyodidePromise.catch(() => { pyodidePromise = null; });
  return pyodidePromise;
}

// Runs user code + tests in a fresh namespace, captures stdout and the first failure.
// BaseException, not Exception: exit() / sys.exit() must count as an error, not escape the harness
// (it would leave stdout redirected and make the grader think the runtime failed to load).
export const HARNESS = `
import sys, io, traceback
def __run(user_code, tests):
    buf = io.StringIO()
    old = sys.stdout
    sys.stdout = buf
    ns = {"__name__": "__forge__"}
    status, detail = "pass", ""
    try:
        exec(compile(user_code, "your_code.py", "exec"), ns)
    except BaseException:
        status, detail = "error", traceback.format_exc(limit=2)
    if status == "pass":
        try:
            exec(compile(tests, "tests.py", "exec"), ns)
        except AssertionError as e:
            status, detail = "fail", "Test failed: " + (str(e) or "assertion failed")
        except BaseException:
            status, detail = "error", traceback.format_exc(limit=2)
    sys.stdout = old
    return status, detail, buf.getvalue()
`;

export async function runCode(code: string, tests: string): Promise<{ status: string; detail: string; out: string }> {
  const py = await loadPyodide();
  if (!py.globals.get('__run')) py.runPython(HARNESS);
  const fn = py.globals.get('__run');
  const res = fn(code, tests);
  const [status, detail, out] = res.toJs();
  res.destroy?.();
  return { status, detail, out };
}

const WEAPON_NAMES = ['Rusty Iterator', 'Iterator', 'Honed Iterator', 'Tempered Blade', 'Serpent Fang', 'Pythonic Edge', 'Zen Greatsword'];
const WEAPON_NAMES_NG = ['Rusty Cleaver', 'Serrated Cleaver', 'Honed Cleaver', 'Whip-Cane', 'Closure Blade', 'Moonlit Selector', 'Blade of the Zoneless'];
const WEAPON_NAMES_AI = ['Bent Rebar', 'Shock Baton', 'Tuned Baton', 'Arc Blade', 'Neon Edge', 'Attention Blade', 'Blade of the Last Token'];
const WEAPON_NAMES_FW = ['Twig', 'Hazel Stick', 'Whittled Wand', 'Ribboned Wand', 'Blossom Wand', 'Moonlit Wand', 'Wand of the Great Oak'];
export const weaponName = (lvl: number) => { const names = activePath() === 'angular' ? WEAPON_NAMES_NG : activePath() === 'llm' ? WEAPON_NAMES_AI : activePath() === 'forest' ? WEAPON_NAMES_FW : WEAPON_NAMES; return `${names[Math.min(lvl, names.length - 1)]}${lvl ? ` +${lvl}` : ''}`; };

const ANVIL_CSS = `
.anv-over { position:absolute; inset:0; z-index:5; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px; background:rgba(8,6,4,.93); animation: fadein .25s; cursor:pointer; border-radius:inherit; }
.anv-stage { position:relative; width:240px; height:150px; image-rendering:pixelated; }
.anv-stage div { position:absolute; }
.anv-top { left:40px; top:92px; width:160px; height:18px; background:#5b5f66; box-shadow: inset 0 3px 0 #8a9099, inset 0 -3px 0 #3a3d42; clip-path: polygon(0 0, 100% 0, 100% 100%, 22% 100%, 0 45%); }
.anv-waist { left:92px; top:110px; width:56px; height:22px; background:#44474d; box-shadow: inset 4px 0 0 #565a61; }
.anv-foot { left:72px; top:132px; width:96px; height:14px; background:#3a3d42; box-shadow: inset 0 3px 0 #565a61; }
.anv-blade { left:56px; top:84px; width:132px; height:8px; background:#ffb347; clip-path: polygon(0 50%, 6% 0, 100% 0, 100% 100%, 6% 100%); animation: anvCool 2.2s forwards; }
.anv-guard { left:188px; top:78px; width:6px; height:20px; background:#b8892e; }
.anv-grip { left:194px; top:84px; width:26px; height:8px; background:#6b4423; box-shadow: inset 0 2px 0 #8a5a30; }
.anv-ham { left:96px; top:56px; width:112px; height:28px; transform-origin:100% 50%; transform: rotate(52deg); animation: anvSwing .6s ease-in 3 forwards; }
.anv-ham .h { left:0; top:0; width:28px; height:28px; background:#2f3237; box-shadow: inset 0 4px 0 #555a62, inset -4px 0 0 #1f2125; }
.anv-ham .s { left:28px; top:10px; width:84px; height:8px; background:#7a4f2a; box-shadow: inset 0 2px 0 #9a6a3a; }
.anv-spark { left:108px; top:82px; width:4px; height:4px; background:#ffd36b; box-shadow:0 0 6px #ffae35; opacity:0; animation: anvSpark .6s linear 3; }
.anv-flash { left:70px; top:60px; width:80px; height:40px; border-radius:50%; background:radial-gradient(#fff3c4, rgba(255,170,60,0) 70%); opacity:0; animation: anvFlash .6s linear 3; }
.anv-cap { font-size:22px; letter-spacing:2px; opacity:0; animation: fadein .4s 1.8s forwards; text-align:center; }
@keyframes anvSwing { 0% { transform: rotate(52deg) } 55% { transform: rotate(60deg) } 75% { transform: rotate(0deg) } 85% { transform: rotate(6deg) } 100% { transform: rotate(52deg) } }
@keyframes anvSpark { 0%, 74% { opacity:0; transform: translate(0,0) } 76% { opacity:1; transform: translate(0,0) } 100% { opacity:0; transform: translate(var(--dx), var(--dy)) } }
@keyframes anvFlash { 0%, 73% { opacity:0 } 76% { opacity:.9 } 100% { opacity:0 } }
@keyframes anvCool { 0% { background:#fff1b8; box-shadow:0 0 14px #ff9a2e } 60% { background:#ff8c3a; box-shadow:0 0 8px #ff6a1e } 100% { background:#d6dde6; box-shadow: inset 0 2px 0 #f4f7fb, 0 0 0 transparent } }
`;
let anvilCss = false;
const SPARKS: [number, number][] = [[-38, -30], [-22, -46], [-6, -52], [12, -44], [30, -34], [44, -14], [-48, -8], [24, -58]];

/** the hammer strikes the blade three times on the anvil; resolves when it is done or clicked away */
function anvilStrike(host: HTMLElement, weapon: string): Promise<void> {
  if (!anvilCss) { anvilCss = true; const st = document.createElement('style'); st.textContent = ANVIL_CSS; document.head.appendChild(st); }
  return new Promise(done => {
    const over = document.createElement('div');
    over.className = 'anv-over';
    over.innerHTML = `<div class="anv-stage">
        <div class="anv-flash"></div>
        <div class="anv-top"></div><div class="anv-waist"></div><div class="anv-foot"></div>
        <div class="anv-blade"></div><div class="anv-guard"></div><div class="anv-grip"></div>
        ${SPARKS.map(([dx, dy]) => `<div class="anv-spark" style="--dx:${dx}px;--dy:${dy}px"></div>`).join('')}
        <div class="anv-ham"><div class="h"></div><div class="s"></div></div>
      </div>
      <div class="anv-cap"><div class="gold">Weapon tempered</div><div style="font-size:15px;margin-top:6px">${esc(weapon)}</div></div>`;
    host.appendChild(over);
    let finished = false;
    const finish = () => { if (finished) return; finished = true; window.clearTimeout(t); over.remove(); done(); };
    const t = window.setTimeout(finish, 3000);
    over.onclick = finish;
  });
}

export function openForge(forge: Forge, s: SaveState): Promise<void> {
  return new Promise(resolve => {
    const el = layer(`<div class="panel" style="width:min(860px,94vw);position:relative"><div class="forge-body"></div></div>`);
    const panel = el.querySelector('.panel') as HTMLElement;
    const body = el.querySelector('.forge-body') as HTMLElement;
    const close = () => { window.removeEventListener('keydown', onKey, true); closeLayer(el); resolve(); };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { if (completionOpen()) return; e.preventDefault(); if (body.dataset.view === 'list') close(); else list(); }
    };
    window.addEventListener('keydown', onKey, true);
    const js = forge.challenges.every(c => c.lang === 'js');
    if (!js) loadPyodide().catch(() => {}); // warm up in the background

    function list() {
      body.dataset.view = 'list';
      body.innerHTML = `<div class="title">${esc(forge.name)}</div>
        <div class="subtitle">Write real ${js ? 'JavaScript' : 'Python'}. Pass the tests to temper your weapon. Current weapon: <span class="gold">${weaponName(s.weapon)}</span></div>
        <div class="list">${forge.challenges.map((c, i) => `
          <button class="btn item" data-i="${i}" style="width:100%">
            <span><b>${esc(c.title)}</b></span>
            <span>${s.forges[c.id] ? '<span class="ok">Tempered ✓</span> <span class="muted">· review</span>' : '<span class="muted">Unforged</span>'}</span>
          </button>`).join('')}</div>
        <div class="row" style="margin-top:16px"><button class="btn leave"><span class="kbd">Esc</span>Leave</button>
        <span class="meta pyStatus">${js ? 'JavaScript runs right here in your browser.' : 'Loading the Python runtime…'}</span></div>`;
      body.querySelectorAll<HTMLButtonElement>('[data-i]').forEach(b => b.onclick = () => challenge(forge.challenges[+b.dataset.i!]));
      (body.querySelector('.leave') as HTMLButtonElement).onclick = close;
      const st = body.querySelector('.pyStatus') as HTMLElement;
      if (!js) loadPyodide().then(() => (st.textContent = 'Python ready.'), () => (st.innerHTML = '<span class="bad">Python runtime could not load here. Try the local version (npm run dev).</span>'));
    }

    function challenge(c: ForgeChallenge) {
      body.dataset.view = 'challenge';
      const draftKey = 'pythonborne.draft.' + c.id;
      let draft = c.starter;
      try { draft = localStorage.getItem(draftKey) ?? c.starter; } catch { /* no storage */ }
      const keptKey = 'pythonborne.forged.' + c.id;
      if (s.forges[c.id]) { review(c, draft, keptKey); return; }
      let fails = 0;
      body.innerHTML = `<div class="title">${esc(c.title)}</div>
        <div style="line-height:1.55;margin:8px 0 12px">${richText(c.prompt)}</div>
        <textarea class="editor" spellcheck="false">${esc(draft)}</textarea>
        <div class="row" style="margin-top:10px">
          <button class="btn primary run"><span class="kbd">Ctrl+Enter</span>Strike the anvil (run tests)</button>
          <button class="btn hint">Use Hint Scroll (×${s.items.scroll})</button>
          <button class="btn sol" style="display:none">Show solution</button>
          <button class="btn back"><span class="kbd">Esc</span>Back</button>
        </div>
        <div class="out" style="display:none"></div>
        <div class="extra"></div>`;
      const ta = body.querySelector('textarea') as HTMLTextAreaElement;
      const out = body.querySelector('.out') as HTMLElement;
      const extra = body.querySelector('.extra') as HTMLElement;
      ta.focus();
      ta.addEventListener('keydown', e => {
        if (e.key === 'Tab') {
          e.preventDefault();
          const { selectionStart: a, selectionEnd: b } = ta;
          ta.setRangeText('    ', a, b, 'end');
        } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); }
        else if (e.key === 'Enter') {
          // keep indentation, add one level after a colon
          e.preventDefault();
          const before = ta.value.slice(0, ta.selectionStart);
          const lineStart = before.lastIndexOf('\n') + 1;
          const indent = before.slice(lineStart).match(/^\s*/)![0];
          const more = before.trimEnd().endsWith(':') ? '    ' : '';
          ta.setRangeText('\n' + indent + more, ta.selectionStart, ta.selectionEnd, 'end');
        }
        e.stopPropagation();
      });
      ta.addEventListener('input', () => { try { localStorage.setItem(draftKey, ta.value); } catch { /* no storage */ } });
      codeEditor(ta, { lang: c.lang === 'js' ? 'js' : 'py', onSubmit: () => void run(), minHeight: 260 });
      (body.querySelector('.back') as HTMLButtonElement).onclick = list;
      const hintBtn = body.querySelector('.hint') as HTMLButtonElement;
      hintBtn.disabled = s.items.scroll <= 0;
      hintBtn.onclick = () => {
        if (s.items.scroll <= 0) return;
        void game.useItem(s, 'scroll'); hintBtn.disabled = true; hintBtn.textContent = 'Hint revealed';
        extra.insertAdjacentHTML('beforeend', `<div class="explain"><b class="gold">Hint:</b> ${richText(c.hint)}</div>`);
        saveState(s);
      };
      const solBtn = body.querySelector('.sol') as HTMLButtonElement;
      solBtn.onclick = () => {
        solBtn.style.display = 'none';
        extra.insertAdjacentHTML('beforeend', `<div class="explain"><b class="gold">One solution</b> (type it yourself to temper the weapon):<pre class="code">${highlight(c.solution)}</pre></div>`);
      };
      const runBtn = body.querySelector('.run') as HTMLButtonElement;
      runBtn.onclick = run;

      async function run() {
        if (runBtn.disabled) return;
        runBtn.disabled = true;
        out.style.display = 'block';
        out.textContent = 'Running…';
        try {
          const r = c.lang === 'js' ? await runJs(ta.value, c.tests) : await runCode(ta.value, c.tests);
          const printed = r.out ? `\n--- your output ---\n${r.out}` : '';
          if (r.status === 'pass') {
            out.innerHTML = `<span class="ok">All tests passed.</span>${esc(printed)}`;
            if (!s.forges[c.id]) {
              try { localStorage.setItem(keptKey, ta.value); } catch { /* no storage */ }
              void game.claim(s, { reason: 'forge-cleared', ref: c.id });
              saveState(s, true);
              ta.readOnly = true;
              await anvilStrike(panel, weaponName(s.weapon));
              toast(`Weapon tempered: ${weaponName(s.weapon)}  ·  +150 embers`, 4000);
              if (body.dataset.view === 'challenge') list();
              return;
            }
          } else {
            fails++;
            out.innerHTML = `<span class="bad">${r.status === 'fail' ? 'Not yet.' : 'Error.'}</span>\n${esc(r.detail)}${esc(printed)}`;
            if (fails >= 2) solBtn.style.display = '';
          }
        } catch (err) {
          out.innerHTML = `<span class="bad">${esc(String((err as Error).message ?? err))}</span>`;
        }
        runBtn.disabled = false;
      }
    }

    /** a tempered anvil: the script that passed, read-only (an anvil yields only once) */
    function review(c: ForgeChallenge, draft: string, keptKey: string) {
      body.dataset.view = 'challenge';
      let code: string | null = null;
      try { code = localStorage.getItem(keptKey); } catch { /* no storage */ }
      const kept = code != null;
      body.innerHTML = `<div class="title">${esc(c.title)} <span class="ok" style="font-size:.7em">Tempered ✓</span></div>
        <div style="line-height:1.55;margin:8px 0 12px">${richText(c.prompt)}</div>
        <div class="meta" style="margin-bottom:8px">${kept ? 'This anvil has given its strength and yields only once. Your script that tempered it:' : 'This anvil has given its strength and yields only once. Your last draft on this device:'}</div>
        <textarea class="editor" spellcheck="false" readonly>${esc(code ?? draft)}</textarea>
        <div class="row" style="margin-top:10px">
          <button class="btn sol">Show reference solution</button>
          <button class="btn back"><span class="kbd">Esc</span>Back</button>
        </div>
        <div class="extra"></div>`;
      const ta = body.querySelector('textarea') as HTMLTextAreaElement;
      codeEditor(ta, { lang: c.lang === 'js' ? 'js' : 'py', minHeight: 200 });
      (body.querySelector('.back') as HTMLButtonElement).onclick = list;
      const solBtn = body.querySelector('.sol') as HTMLButtonElement;
      solBtn.onclick = () => {
        solBtn.style.display = 'none';
        body.querySelector('.extra')!.insertAdjacentHTML('beforeend', `<div class="explain"><b class="gold">One solution:</b><pre class="code">${highlight(c.solution)}</pre></div>`);
      };
    }

    list();
  });
}
