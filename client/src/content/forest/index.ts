// Hearthwood: a separate, cosy game about becoming a software engineer, played inside the same
// engine as Pythonborne (it is a path internally, id 'forest'). Four realms of a fairy-tale forest.
// What each camp teaches is mapped in docs/hearthwood-matrix.md and shown in game (forest/matrix.ts).
import type { Region } from '../types';
import { hollow } from './hollow';
import { meadow } from './meadow';
import { roots } from './roots';
import { heights } from './heights';
import { FOREST_EXTRA } from './extra';

export const FOREST_REGIONS: Region[] = [hollow, meadow, roots, heights];

// extra interview-style questions join their camps (ids `<camp>.<id>`, level as written)
for (const r of FOREST_REGIONS) for (const q of r.quests)
  for (const x of FOREST_EXTRA[q.id] ?? []) q.questions.push({ ...x, id: `${q.id}.${x.id}` });
