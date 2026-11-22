// Runs JavaScript challenges (the Angular path's forges and write-it-yourself questions) in a throwaway
// Web Worker: your code, then the tests, with a time limit so an endless loop can't freeze the game.
export const WORKER = `
self.onmessage = async (e) => {
  const { code, tests } = e.data;
  const out = [];
  const fmt = (v) => { try { return typeof v === 'string' ? v : JSON.stringify(v); } catch { return String(v); } };
  const console = { log: (...a) => out.push(a.map(fmt).join(' ')), error: (...a) => out.push(a.map(fmt).join(' ')), warn: (...a) => out.push(a.map(fmt).join(' ')) };
  const assert = (cond, msg) => { if (!cond) throw new Error(msg || 'assertion failed'); };
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  try {
    // __done is set only after the tests: a bare \`return\` in the answer must not skip them and pass
    const done = { ok: false };
    const run = new Function('console', 'assert', 'eq', '__done', '"use strict";\\nreturn (async () => {\\n' + code + '\\n;\\n' + tests + '\\n;__done.ok = true;\\n})();');
    await run(console, assert, eq, done);
    if (!done.ok) throw new Error('Your code returned before the tests could run');
    self.postMessage({ status: 'pass', detail: '', out: out.join('\\n') });
  } catch (err) {
    const msg = err && err.message ? (err.name && err.name !== 'Error' ? err.name + ': ' : '') + err.message : String(err);
    self.postMessage({ status: err instanceof SyntaxError ? 'error' : 'fail', detail: msg, out: out.join('\\n') });
  }
};`;

let url: string | null = null;

export function runJs(code: string, tests: string, timeoutMs = 4000): Promise<{ status: string; detail: string; out: string }> {
  url ??= URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' }));
  return new Promise(resolve => {
    let w: Worker;
    try { w = new Worker(url!); } catch (e) { resolve({ status: 'error', detail: 'This browser could not start a JavaScript sandbox: ' + String(e), out: '' }); return; }
    const timer = window.setTimeout(() => { w.terminate(); resolve({ status: 'fail', detail: `Timed out after ${timeoutMs / 1000}s (an endless loop?)`, out: '' }); }, timeoutMs);
    w.onmessage = ev => { window.clearTimeout(timer); w.terminate(); resolve(ev.data); };
    w.onerror = ev => { window.clearTimeout(timer); w.terminate(); resolve({ status: 'error', detail: ev.message || 'error', out: '' }); ev.preventDefault(); };
    w.postMessage({ code, tests });
  });
}
