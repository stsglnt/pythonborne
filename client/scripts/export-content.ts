// Exports all game content to ../content as JSON, split in two:
//   content/public/   what any player's browser may see (prompts, options, starter code)
//   content/private/  what only the server may see (answers, explanations, solutions, hidden tests)
// The TypeScript files in client/src/content stay the authoring source; run `npm run export` after editing.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_REGIONS as regions, pathOfRegion, SECRET_PLACES, BRUTAL, loadAllPaths } from '../src/content/index.ts';
import { LEGACY_QS, LEGACY_HARD, LEGACY_WRITES } from '../src/content/legacy.ts';
import { OW_QS, OW_HARD } from '../src/content/angular/oldward.ts';
import type { Question, ForgeChallenge } from '../src/content/types.ts';

await loadAllPaths();

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'server', 'content');
const answers: Record<string, unknown> = {};
const publics: Record<string, unknown> = {};

/** deterministic per-question shuffle, so the public file never reveals that the right option comes first */
function seeded(id: string) {
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
}

/** keys that reveal the answer: they never leave the server */
const PRIVATE_KEYS = ['answer', 'answers', 'notes', 'explain', 'why', 'solution', 'check', 'accept', 'alts', 'probe'] as const;

/** stable, answer-independent order for "put the lines in order" questions */
const scramble = (lines: string[]) => [...lines].sort((a, b) => a.localeCompare(b));

function split(q: Question) {
  const pub: Record<string, unknown> = {};
  const priv: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(q)) {
    if ((PRIVATE_KEYS as readonly string[]).includes(k)) priv[k] = v;
    else pub[k] = v;
  }
  if (q.type === 'order') { priv.lines = q.lines; pub.lines = scramble(q.lines); }
  if (q.type === 'multi') {
    const r = seeded(q.id);
    const order = q.options.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    pub.options = order.map(i => q.options[i]);
    priv.answers = q.answers.map(a => order.indexOf(a));
    priv.notes = order.map(i => q.notes[i]);
  }
  if (q.type === 'mcq') {
    const r = seeded(q.id);
    const order = q.options.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    pub.options = order.map(i => q.options[i]);
    priv.answer = order.indexOf(q.answer);
  }
  answers[q.id] = priv;
  publics[q.id] = pub;
  return pub;
}
function splitForge(c: ForgeChallenge) {
  answers[c.id] = { tests: c.tests, solution: c.solution };
  return { id: c.id, title: c.title, prompt: c.prompt, starter: c.starter, hint: c.hint };
}

const publicRegions = regions.map(r => ({
  path: pathOfRegion(r.id),
  ...r,
  quests: r.quests.map(q => ({
    ...q,
    questions: q.questions.map(split),
    write: (q.write ?? []).map(split),
    deep: (q.deep ?? []).map(split),
  })),
  bosses: r.bosses.map(({ duel, design, ...b }) => {
    // the Blueprint Path's duels and design boards hold their answers (fits, fixes, survival rules): server only
    if (duel) answers[`${b.id}.duel`] = duel;
    if (design) answers[`${b.id}.design`] = design;
    return { ...b, hard: b.hard.map(split), brutal: (BRUTAL[b.id] ?? []).map(split), ...(duel ? { fight: 'duel' } : design ? { fight: 'design' } : {}) };
  }),
  forges: r.forges.map(f => ({ ...f, challenges: f.challenges.map(splitForge) })),
}));
// both hidden cities: the Eternal City (Python) and the Old Ward (Angular)
const legacy = { questions: [...LEGACY_QS, ...OW_QS].map(split), hard: [...LEGACY_HARD, ...OW_HARD].map(split), writes: LEGACY_WRITES.map(split) };
const secrets = SECRET_PLACES.map(p => ({ ...p, qs: p.qs.map(split), hard: p.hard.map(split) }));

const write = (path: string, data: unknown) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(data, null, 1) + '\n');
};
write(join(root, 'public', 'regions.json'), publicRegions);
write(join(root, 'public', 'legacy.json'), legacy);
write(join(root, 'public', 'secrets.json'), secrets);
write(join(root, 'private', 'answers.json'), answers);

// safety net: a question's own public data must not contain its solution or hidden checks
let leaks = 0;
for (const [id, a] of Object.entries(answers) as [string, Record<string, unknown>][]) {
  const own = JSON.stringify(publics[id] ?? {});
  for (const key of ['solution', 'check'] as const) {
    const v = a[key];
    if (typeof v === 'string' && v.length > 8 && own.includes(JSON.stringify(v).slice(1, -1))) { leaks++; console.error(`✗ ${id}.${key} appears in its own public data`); }
  }
}
const n = Object.keys(answers).length;
if (leaks) { console.error(`✗ ${leaks} leaks`); process.exit(1); }
console.log(`✓ exported ${n} questions and challenges: public → server/content/public, answers → server/content/private`);
