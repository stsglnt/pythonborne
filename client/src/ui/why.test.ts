import { describe, expect, it } from 'vitest';
import { whyDecoys } from './battle';
import { ago, adminTable } from './admin';
import type { McqQuestion } from '../content/types';

const q: McqQuestion = { id: 't1', type: 'mcq', q: 'What does `...` evaluate to?', options: ['Ellipsis', 'None'], answer: 0, explain: 'It is the Ellipsis singleton.' };

describe('why-prompt decoys', () => {
  it('uses the wrong reasons written for the question when it has them', () => {
    const own: McqQuestion = { ...q, why: ['It is a SyntaxError outside slices.', 'It is a short way to write None.'] };
    expect(whyDecoys(own, own.explain, ['Unrelated: regex raw strings.', 'Unrelated: file modes.'])).toEqual(own.why);
  });
  it('falls back to the fight\'s other explanations without them', () => {
    const got = whyDecoys(q, q.explain, ['A about files.', 'B about regex.', 'C about loops.']);
    expect(got).toHaveLength(2);
    expect(got).not.toContain(q.explain);
  });
});

describe('admin panel', () => {
  it('says how long ago someone was seen', () => {
    const now = Date.parse('2026-11-24T12:00:00Z');
    expect(ago(null, now)).toBe('—');
    expect(ago('2026-11-24T11:58:00Z', now)).toBe('2 min ago');
    expect(ago('2026-11-24T09:00:00', now)).toBe('3 h ago'); // naive times are UTC (SQLite)
    expect(ago('2026-11-23T10:00:00+00:00', now)).toBe('yesterday');
    expect(ago('2026-11-10T12:00:00Z', now)).toBe('14 days ago');
  });
  it('shows a guest as just "Guest" with a time', () => {
    const html = adminTable([{ guest: true, email: '', handle: '', first_seen: '2026-11-24T10:00:00Z', last_seen: '2026-11-24T11:00:00Z', save_updated: null }]);
    expect(html).toContain('Guest');
    expect(html).not.toContain('(no email)');
  });
});
