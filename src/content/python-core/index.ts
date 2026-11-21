import type { Region } from '../types';
import { q1, q2, q3, q4 } from './quests-a';
import { q5, q6, q7, q8 } from './quests-b';
import { hoarder, ouroboros, wyrm } from './bosses';
import { forgeFirstFlame, forgeSerpentAnvil } from './forges';
import { STUDY, DEEP } from './deep';

export const pythonCore: Region = {
  id: 'python-core',
  name: 'The Cradle of Syntax',
  subtitle: 'Python Core',
  stat: 'Core',
  style: 'wild',
  subject: 'Python',
  tagline: 'Green meadows, autumn woods, a scarlet rot and the ashen road to the Endless Loop.',
  quests: [q1, q2, q3, q4, q5, q6, q7, q8].map(q => ({ ...q, study: STUDY[q.id], deep: DEEP[q.id] ?? [] })),
  bosses: [hoarder, wyrm, ouroboros],
  forges: [forgeFirstFlame, forgeSerpentAnvil],
};
