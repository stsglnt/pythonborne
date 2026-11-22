// Two paths share one save: each keeps its own progress, and their questions never collide.
import { describe, it, expect, afterEach } from 'vitest';
import { freshState, switchPath } from './state';
import { ALL_REGIONS, PATHS, regions, setActivePath, pathOfRegion, questionById } from '../content';
import { SECRET_PLACES } from '../content/secrets';

afterEach(() => setActivePath('python'));

describe('paths', () => {
  it('no question id is used twice across all paths', () => {
    const seen = new Map<string, number>();
    const bump = (id: string) => seen.set(id, (seen.get(id) ?? 0) + 1);
    for (const r of ALL_REGIONS) {
      for (const q of r.quests) for (const x of [...q.questions, ...(q.write ?? [])]) bump(x.id);
      for (const b of r.bosses ?? []) for (const x of b.hard ?? []) bump(x.id);
    }
    for (const p of SECRET_PLACES) for (const x of [...p.qs, ...p.hard]) bump(x.id);
    expect([...seen].filter(([, n]) => n > 1).map(([id]) => id)).toEqual([]);
  });

  it('every land has a hidden place except the first land of the Python and Angular paths (they have a hidden city)', () => {
    for (const r of ALL_REGIONS) {
      const has = SECRET_PLACES.some(p => p.region === r.id);
      expect(has, r.id).toBe(r.id !== 'python-core' && r.id !== 'js-core');
    }
  });

  it('setActivePath swaps the visible lands in place', () => {
    const ref = regions;
    setActivePath('angular');
    expect(regions).toBe(ref);
    expect(regions.map(r => r.id)).toEqual(PATHS.angular.map(r => r.id));
    expect(pathOfRegion('js-core')).toBe('angular');
    expect(questionById('js-vars.1')).toBeTruthy();
  });

  it('switchPath keeps each path\'s progress apart and round-trips', () => {
    const py = freshState('python');
    py.embers = 777; py.level = 5;
    const ng = switchPath(py, 'angular');
    expect(ng.path).toBe('angular');
    expect(ng.region).toBe('js-core');
    expect(ng.embers).toBe(0);
    ng.embers = 42;
    const back = switchPath(ng, 'python');
    expect(back.path).toBe('python');
    expect(back.embers).toBe(777);
    expect(back.level).toBe(5);
    expect(back.paths?.angular?.embers).toBe(42);
    expect(back.paths?.python).toBeUndefined();
  });

  it('the Neon Path has three districts and keeps both other saves asleep', () => {
    expect(PATHS.llm.map(r => r.id)).toEqual(['ai-rain', 'ai-vaults', 'ai-spire']);
    setActivePath('llm');
    expect(regions[0].id).toBe('ai-rain');
    expect(pathOfRegion('ai-spire')).toBe('llm');
    const py = freshState('python'); py.embers = 10;
    const ng = switchPath(py, 'angular'); ng.embers = 20;
    const ai = switchPath(ng, 'llm');
    expect(ai.region).toBe('ai-rain');
    expect(ai.embers).toBe(0);
    expect(ai.paths?.python?.embers).toBe(10);
    expect(ai.paths?.angular?.embers).toBe(20);
    expect(switchPath(ai, 'python').embers).toBe(10);
  });
});
