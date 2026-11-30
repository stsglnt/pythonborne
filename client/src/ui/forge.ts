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

export function openForge(forge: Forge, s: SaveState): Promise<void> {
  return new Promise(resolve => {
    const el = layer(`<div class="panel" style="width:min(860px,94vw)"><div class="forge-body"></div></div>`);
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
            <span>${s.forges[c.id] ? '<span class="ok">Tempered ✓</span>' : '<span class="muted">Unforged</span>'}</span>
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
        runBtn.disabled = true;
        out.style.display = 'block';
        out.textContent = 'Running…';
        try {
          const r = c.lang === 'js' ? await runJs(ta.value, c.tests) : await runCode(ta.value, c.tests);
          const printed = r.out ? `\n--- your output ---\n${r.out}` : '';
          if (r.status === 'pass') {
            out.innerHTML = `<span class="ok">All tests passed.</span>${esc(printed)}`;
            if (!s.forges[c.id]) {
              void game.claim(s, { reason: 'forge-cleared', ref: c.id });
              saveState(s, true);
              toast(`Weapon tempered: ${weaponName(s.weapon)}  ·  +150 embers`, 4000);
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

    list();
  });
}
