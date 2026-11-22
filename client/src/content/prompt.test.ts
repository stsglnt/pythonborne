// The study prompt must fit the path: the Angular path has no Python in its world.
import { describe, it, expect } from 'vitest';
import { studyPrompt } from './prompt';
import { PATHS } from './index';

describe('studyPrompt', () => {
  it('never mentions Python on the Angular path', () => {
    for (const r of PATHS.angular) for (const q of r.quests) {
      const p = studyPrompt(q, r);
      expect(p, q.id).not.toMatch(/python|fastapi|backend code/i);
      expect(p, q.id).toContain(r.subject!);
      expect(p, q.id).toContain(q.topic);
    }
  });

  it('keeps the Python mentor prompt on the Python path', () => {
    const r = PATHS.python[0];
    const p = studyPrompt(r.quests[0], r);
    expect(p).toContain('Python 3.12+');
    expect(p).toContain(r.quests[0].topic);
  });
});
