// The Python harness used by the Forge and by write-it-yourself grading, run with the local python3.
import { describe, it, expect } from 'vitest';
import { HARNESS } from './forge';

// node modules, loaded by name (the client's tsconfig has no node types)
const node = (name: string): Promise<any> => import(/* @vite-ignore */ name);
const { execFileSync } = await node('node:child_process');
const { mkdtempSync, writeFileSync } = await node('node:fs');
const { tmpdir } = await node('node:os');
const { join } = await node('node:path');

function run(code: string, tests: string): { status: string; detail: string; out: string; restored: boolean } {
  const dir = mkdtempSync(join(tmpdir(), 'harness-'));
  const f = join(dir, 'h.py');
  writeFileSync(f, `${HARNESS}
import json
real = sys.stdout
try:
    st, de, out = __run(${JSON.stringify(code)}, ${JSON.stringify(tests)})
except BaseException as e:
    st, de, out = "escaped", repr(e), ""
restored = sys.stdout is real
sys.stdout = sys.__stdout__
print(json.dumps({"status": st, "detail": de, "out": out, "restored": restored}))
`);
  return JSON.parse(execFileSync('python3', [f]).toString());
}

describe('python harness', () => {
  it('passes a right answer and fails a wrong one', () => {
    expect(run('def f():\n    return 1', 'assert f() == 1').status).toBe('pass');
    expect(run('def f():\n    return 2', 'assert f() == 1').status).toBe('fail');
  });
  it('exit() in the code is an error that stays inside the harness', () => {
    const r = run('exit()', 'assert False');
    expect(r.status).toBe('error');
    expect(r.restored).toBe(true);
  });
  it('sys.exit() raised while the tests run is an error too', () => {
    const r = run('import sys\ndef f():\n    sys.exit(0)', 'assert f() == 1');
    expect(r.status).toBe('error');
    expect(r.restored).toBe(true);
  });
});
