// Grades write-it-yourself answers. Python and SQL run in the browser with Pyodide (loaded on
// first use, the same runtime as the Forge); short code/command answers are compared as text.
import type { WriteQuestion } from '../content/types';
import { loadPyodide, runCode } from './forge';
import { runJs } from './jsrun';

export interface Grade { ok: boolean; detail: string; unavailable?: boolean }

/** ignore case, whitespace, quote style and a trailing semicolon */
export const normalize = (s: string) =>
  s.trim().replace(/^\$\s*/, '').replace(/;+\s*$/, '').replace(/[‘’`']/g, '"').replace(/[“”]/g, '"').replace(/\s+/g, '').toLowerCase();

const SQL_HARNESS = `
import sqlite3
def __sql(setup, user, sol, probe, ordered):
    def run(q):
        db = sqlite3.connect(":memory:", isolation_level=None)
        db.executescript(setup)
        if probe:
            db.executescript(q)
            return db.execute(probe).fetchall()
        return db.execute(q.strip().rstrip(";")).fetchall()
    want = run(sol)
    try:
        got = run(user)
    except Exception as e:
        return "error", "SQLite says: " + str(e)
    norm = lambda rows: [tuple(round(v, 6) if isinstance(v, float) else v for v in r) for r in rows]
    w, g = norm(want), norm(got)
    if not ordered:
        w, g = sorted(w, key=repr), sorted(g, key=repr)
    if w == g:
        return "pass", ""
    shown = ", ".join(repr(r) for r in got[:4]) + (" ..." if len(got) > 4 else "")
    return "fail", f"Your result ({len(got)} rows): {shown or 'nothing'}"
`;
let sqlReady: Promise<any> | null = null;

export function isLoadingNeeded(q: WriteQuestion) { return q.mode === 'py' || q.mode === 'sql'; }

export async function grade(q: WriteQuestion, answer: string): Promise<Grade> {
  if (q.mode === 'text') {
    const a = normalize(answer);
    return { ok: !!a && (q.accept ?? [q.solution]).some(x => normalize(x) === a), detail: '' };
  }
  if (q.mode === 'js') {
    const r = await runJs(answer, q.check ?? '');
    return { ok: r.status === 'pass', detail: r.status === 'pass' ? '' : r.detail };
  }
  try {
    if (q.mode === 'py') {
      const r = await runCode(answer, q.check ?? '');
      // show the user's own error, not the harness frames
      const lines = r.detail.trim().split('\n').filter(l => !l.includes('<exec>') && !l.startsWith('Traceback'));
      return { ok: r.status === 'pass', detail: r.status === 'pass' ? '' : lines.slice(-2).join('\n') };
    }
    sqlReady ??= (async () => { const py = await loadPyodide(); await py.loadPackage('sqlite3'); py.runPython(SQL_HARNESS); return py; })();
    const py = await sqlReady;
    const res = py.globals.get('__sql')(q.setup ?? '', answer, q.solution, q.probe ?? '', !!q.ordered);
    const [status, detail] = res.toJs();
    res.destroy?.();
    return { ok: status === 'pass', detail };
  } catch (e) {
    sqlReady = null;
    return { ok: false, detail: String(e), unavailable: true };
  }
}
