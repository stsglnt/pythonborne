// The JavaScript sandbox's worker body, run here with a stand-in for the worker's `self`.
import { describe, it, expect } from 'vitest';
import { WORKER } from './jsrun';

function run(code: string, tests: string): Promise<{ status: string; detail: string }> {
  return new Promise(resolve => {
    const self: any = { postMessage: resolve };
    new Function('self', WORKER)(self);
    self.onmessage({ data: { code, tests } });
  });
}

describe('js runner', () => {
  it('passes a right answer and fails a wrong one', async () => {
    expect((await run('const f = () => 1;', 'assert(f() === 1, "one");')).status).toBe('pass');
    expect((await run('const f = () => 2;', 'assert(f() === 1, "one");')).status).toBe('fail');
  });
  it('a bare return in the answer does not skip the tests', async () => {
    const r = await run('return;', 'assert(false, "never reached");');
    expect(r.status).not.toBe('pass');
  });
  it('async tests still pass', async () => {
    expect((await run('const wait = ms => new Promise(r => setTimeout(r, ms));', 'await wait(5); assert(true);')).status).toBe('pass');
  });
});
