import { describe, expect, it } from 'vitest';
import {
  DAY, canUndo, convertOld, dueAt, info, nextTopic, pickQuestions, recordAnswers, retention, schedule, shouldImport, stateOf,
  lessonPrompt, type Progress,
} from './logic';
import { QUESTIONS, allTopics } from './data';
import type { Question } from './data';

// midday local times, so "same day" vs "later day" never depends on the time zone
const at = (d: string, h = 12) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`);
const studied = (d = '2026-11-01'): Progress => ({ topicId: 'zen', studiedAt: at(d).toISOString() });
const days = (a: string, b: string) => (new Date(b).getTime() - new Date(a).getTime()) / DAY;

describe('topic flow', () => {
  it('no row is not studied; marking studied gives a studied topic that can be undone', () => {
    expect(stateOf(undefined)).toBe('new');
    expect(info(undefined).label).toBe('LOCKED IN FOG');
    const p = studied();
    expect(stateOf(p)).toBe('studied');
    expect(info(p, at('2026-11-04')).when).toBe('Studied 3 days ago');
    expect(canUndo(p)).toBe(true);
  });

  it('first pass: passed, half-life 14, full bar, due when it falls to 50%', () => {
    const now = at('2026-11-02');
    const p = schedule(studied(), 0.875, now);
    expect(stateOf(p)).toBe('passed');
    expect(p).toMatchObject({ halfLife: 14, refill: 100, reviews: 1, attempts: 1, reviewedAt: now.toISOString(), lastScore: 0.875 });
    expect(days(p.reviewedAt!, p.dueAt!)).toBeCloseTo(14); // 14 * log2(100 / 50)
    expect(retention(p, new Date(p.dueAt!))).toBe(50);
    expect(canUndo(p)).toBe(false);
  });

  it('failed first attempt: stays studied, no retention, no due date, no undo', () => {
    const p = schedule(studied(), 0.5, at('2026-11-02'));
    expect(stateOf(p)).toBe('studied');
    expect(p.reviewedAt).toBeUndefined();
    expect(p.dueAt).toBeUndefined();
    expect(p.attempts).toBe(1);
    expect(info(p, at('2026-11-02')).when).toBe('Studied 1 day ago · last quiz 50%');
    expect(canUndo(p)).toBe(false);
  });

  it('same-day review pass keeps the half-life and pass count', () => {
    const first = schedule(studied(), 1, at('2026-11-02', 9));
    const p = schedule(first, 0.875, at('2026-11-02', 18));
    expect(p).toMatchObject({ halfLife: 14, reviews: 1, refill: 100 });
    expect(p.reviewedAt).toBe(at('2026-11-02', 18).toISOString());
    expect(days(p.reviewedAt!, p.dueAt!)).toBeCloseTo(14);
  });

  it('later-day review pass doubles the half-life (capped at 180) and counts a pass', () => {
    const first = schedule(studied(), 1, at('2026-11-02'));
    const p = schedule(first, 0.875, at('2026-11-20'));
    expect(p).toMatchObject({ halfLife: 28, reviews: 2, refill: 100 });
    expect(days(p.reviewedAt!, p.dueAt!)).toBeCloseTo(28);
    expect(schedule({ ...first, halfLife: 120 }, 1, at('2026-11-20')).halfLife).toBe(180);
  });

  it('failed review halves the half-life (min 7) and refills only to the score', () => {
    const first = { ...schedule(studied(), 1, at('2026-11-02')), halfLife: 28, reviews: 2 };
    const p = schedule(first, 0.625, at('2026-11-20'));
    expect(stateOf(p)).toBe('passed');
    expect(p).toMatchObject({ halfLife: 14, refill: 63, reviews: 2 });
    expect(days(p.reviewedAt!, p.dueAt!)).toBeCloseTo(14 * Math.log2(63 / 50));
    expect(schedule({ ...first, halfLife: 10 }, 0.5, at('2026-11-20')).halfLife).toBe(7);
  });

  it('due_at is reviewed_at when the refill is 50 or lower', () => {
    const t = '2026-11-02T10:00:00.000Z';
    expect(dueAt(t, 14, 50)).toBe(t);
    expect(dueAt(t, 14, 38)).toBe(t);
    expect(days(t, dueAt(t, 14, 100))).toBeCloseTo(14);
    expect(days(t, dueAt(t, 28, 75))).toBeCloseTo(28 * Math.log2(1.5));
    const failed = schedule({ ...schedule(studied(), 1, at('2026-11-02')) }, 0.375, at('2026-11-05'));
    expect(failed.dueAt).toBe(failed.reviewedAt);
  });

  it('retention labels follow the saved values', () => {
    const p = schedule(studied(), 1, at('2026-11-02'));
    expect(info(p, at('2026-11-02')).label).toBe('FRESH');
    expect(info(p, at('2026-11-16')).r).toBe(50);
    expect(info(p, at('2026-11-16')).label).toBe('FADING');
    expect(info(p, at('2026-12-20')).label).toBe('REVIEW NOW');
  });
});

describe('questions', () => {
  const qs: Question[] = Array.from({ length: 12 }, (_, i) => ({ id: `q${i}`, q: '', options: ['a', 'b'], explain: '' }));

  it('picks unseen first, then missed, then seen longest ago', () => {
    const stats = recordAnswers({}, qs.slice(0, 10).map((q, i) => ({ id: q.id, right: i !== 3 })), at('2026-11-01'));
    stats.q0 = { seen: at('2026-10-01').toISOString(), missed: false };
    const ids = pickQuestions(qs, stats, 4).map(q => q.id).sort();
    expect(ids).toEqual(['q0', 'q10', 'q11', 'q3']);
  });

  it('never returns more than there are', () => {
    expect(pickQuestions(qs.slice(0, 3), {}, 8)).toHaveLength(3);
  });

  it('every question has a unique stable id, 4 options and an explanation', () => {
    const seen = new Set<string>();
    for (const [topic, list] of Object.entries(QUESTIONS)) {
      expect(allTopics().some(t => t.id === topic)).toBe(true);
      for (const q of list) {
        expect(q.id.startsWith(topic + '-')).toBe(true);
        expect(seen.has(q.id)).toBe(false);
        seen.add(q.id);
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(q.options.length).toBeGreaterThanOrEqual(3);
        expect(q.explain.length).toBeGreaterThan(0);
      }
    }
    expect(seen.size).toBeGreaterThanOrEqual(41);
  });
});

describe('next quest and lesson prompt', () => {
  it('prefers a fading passed topic, then a studied one with a quiz', () => {
    const topics = allTopics();
    const has = (id: string) => !!QUESTIONS[id];
    expect(nextTopic(topics, {}, has)![0].id).toBe('zen');
    const prog = { interpreter: studied() };
    expect(nextTopic(topics, prog, has)![0].id).toBe('interpreter');
    const fading = { ...schedule(studied(), 1, at('2026-10-01')), topicId: 'control-flow' };
    expect(nextTopic(topics, { ...prog, 'control-flow': fading }, has, at('2026-11-01'))![0].id).toBe('control-flow');
  });

  it('the lesson prompt has no tracker or database instructions', () => {
    const t = allTopics()[0];
    const text = lessonPrompt(t, studied());
    expect(text).toContain('How to teach me');
    expect(text).not.toMatch(/tracker|database|claude\.ai|collection/i);
  });
});

describe('import from the old tracker', () => {
  const ids = ['zen', 'interpreter', 'control-flow', 'modules-classes', 'exceptions'];
  const start = {
    zen: { studied: null, state: null },
    interpreter: { studied: '2026-06-29', state: 'ready' },
    'control-flow': { studied: '2026-06-29', state: 'ready' },
    'modules-classes': { studied: '2026-06-29', state: 'progress' },
  };
  const backup = {
    zen: { halfLife: 14, history: [{ at: '2026-11-27T09:54:17.456Z', score: 0.875 }], lastAttemptAt: '2026-11-27T09:54:17.456Z', lastScore: 0.875, refill: 100, reviewedAt: '2026-11-27T09:54:17.456Z', reviews: 1, state: 'done', studiedAt: '2026-11-27T09:50:00Z' },
    'control-flow': { state: 'ready', studiedAt: '2026-07-01T10:00:00Z', lastScore: 0.5, lastAttemptAt: '2026-07-01T11:00:00Z', history: [{ at: '2026-07-01T11:00:00Z', score: 0.5 }] },
  };

  it('done -> passed with history, ready -> studied, progress or nothing -> no row; backup wins', () => {
    const rows = Object.fromEntries(convertOld(start, backup, ids).map(r => [r.topicId, r]));
    expect(Object.keys(rows).sort()).toEqual(['control-flow', 'interpreter', 'zen']);
    expect(stateOf(rows.zen)).toBe('passed');
    expect(rows.zen).toMatchObject({ halfLife: 14, refill: 100, reviews: 1, attempts: 1, studiedAt: '2026-11-27T09:50:00.000Z' });
    expect(rows.zen.dueAt).toBe(dueAt('2026-11-27T09:54:17.456Z', 14, 100));
    expect(stateOf(rows.interpreter)).toBe('studied');
    expect(rows['control-flow']).toMatchObject({ studiedAt: '2026-07-01T10:00:00.000Z', lastScore: 0.5, attempts: 1 });
  });

  it('running it twice changes nothing and never overwrites newer progress', () => {
    const [zen] = convertOld(start, backup, ['zen']);
    expect(shouldImport(undefined, zen)).toBe(true);
    expect(shouldImport(zen, zen)).toBe(false);
    const newer = schedule(zen, 1, new Date('2026-12-20T12:00:00Z'));
    expect(shouldImport(newer, zen)).toBe(false);
  });
});
