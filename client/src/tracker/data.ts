// Shared study content for the Study Quest tracker: the topic list and the quiz questions.
// Same for every player. User progress lives in the database (see store.ts), never here.
import topicsJson from './data/topics.json';

export interface Topic { id: string; level: string; name: string; sub: string[]; links: string[] }
export interface Subject { id: string; name: string; levels: string[]; topics: Topic[] }
/** one quiz question; options[0] is the correct answer (shuffled when shown) */
export interface Question { id: string; q: string; code?: string; options: string[]; explain: string; run?: boolean | string; from?: string }

export const SUBJECTS: Subject[] = topicsJson.subjects;
export const allTopics = (): Topic[] => SUBJECTS.flatMap(s => s.topics);

// one file per topic in data/questions/<topic id>.json
const files = import.meta.glob<Question[]>('./data/questions/*.json', { eager: true, import: 'default' });
export const QUESTIONS: Record<string, Question[]> = {};
for (const [path, list] of Object.entries(files)) {
  const id = path.split('/').pop()!.replace(/\.json$/, '');
  QUESTIONS[id] = list;
}
