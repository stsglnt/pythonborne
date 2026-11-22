import { describe, expect, it } from 'vitest';
import { coop, type CoopSession, type Msg } from './client';

describe('co-op client: coming back after the session ended offline', () => {
  it('ends the session when the server says hello without one', () => {
    const got: Msg[] = [];
    const off = coop.on('ended', m => got.push(m));
    coop.session = { id: 's1', role: 'phantom', area: 'python-core', peer: { id: 'h', handle: 'Host', look: {} }, world: {}, phantom_hp: 70, phantom_max: 70, embers: 30 } as CoopSession;
    (coop as unknown as { receive(m: Msg): void }).receive({ t: 'hello', presets: [], in_session: false });
    off();
    expect(coop.session).toBeNull();
    expect(got).toEqual([{ t: 'ended', reason: 'disconnected', embers: 30 }]);
  });

  it('keeps the session when the server still has it (or does not say)', () => {
    const got: Msg[] = [];
    const off = coop.on('ended', m => got.push(m));
    const ses = { id: 's2', role: 'host', area: 'python-core', peer: { id: 'p', handle: 'Ghost', look: {} }, world: {}, phantom_hp: 70, phantom_max: 70, embers: 0 } as CoopSession;
    coop.session = ses;
    (coop as unknown as { receive(m: Msg): void }).receive({ t: 'hello', presets: [], in_session: true });
    (coop as unknown as { receive(m: Msg): void }).receive({ t: 'hello', presets: [] });
    off();
    expect(coop.session).toBe(ses);
    expect(got).toEqual([]);
    coop.session = null;
  });
});
