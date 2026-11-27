// Checks the Study Quest tracker questions (src/tracker/data/questions/*.json): shape, unique ids, and that every
// question marked `run` really gives its first option. `run: true` runs `code`; a string runs `code` + that string.
// The last line printed must equal options[0], or, if it raises, the exception name must equal options[0].
// Needs python3. Part of `npm run check`.
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

interface Q { id: string; q: string; code?: string; options: string[]; explain: string; run?: boolean | string }
const dir = join(import.meta.dirname, '../src/tracker/data/questions');
const topics = (JSON.parse(readFileSync(join(import.meta.dirname, '../src/tracker/data/topics.json'), 'utf8')) as { subjects: { topics: { id: string }[] }[] })
  .subjects.flatMap(s => s.topics.map(t => t.id));

const errors: string[] = [];
const ids = new Set<string>();
let total = 0, ran = 0;
const counts: Record<string, number> = {};
for (const f of readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
  const topic = f.replace(/\.json$/, '');
  if (!topics.includes(topic)) errors.push(`${f}: no topic with id "${topic}"`);
  const list = JSON.parse(readFileSync(join(dir, f), 'utf8')) as Q[];
  counts[topic] = list.length;
  for (const q of list) {
    total++;
    const where = `${q.id ?? '(no id)'} (${f})`;
    if (!q.id?.startsWith(topic + '-')) errors.push(`${where}: id must start with "${topic}-"`);
    if (ids.has(q.id)) errors.push(`${where}: duplicate id`);
    ids.add(q.id);
    if (!q.q?.trim() || !q.explain?.trim()) errors.push(`${where}: needs q and explain`);
    if (!Array.isArray(q.options) || q.options.length < 3 || new Set(q.options).size !== q.options.length) errors.push(`${where}: needs 3+ distinct options`);
    if (!q.run) continue;
    const src = (q.code ?? '') + (typeof q.run === 'string' ? '\n' + q.run : '');
    let out = '', exc = '';
    try {
      out = execFileSync('python3', ['-I', '-c', src], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 10000 });
    } catch (e) {
      const err = String((e as { stderr?: string }).stderr ?? '');
      exc = (err.trim().split('\n').pop() ?? '').split(':')[0].trim();
    }
    ran++;
    const got = exc || (out.trimEnd().split('\n').pop() ?? '').trim();
    if (got !== q.options[0].trim()) errors.push(`${where}: running it gives "${got}", but the first option is "${q.options[0]}"`);
  }
}
if (errors.length) { console.error(errors.map(e => '✗ ' + e).join('\n')); process.exit(1); }
console.log(`✓ tracker: ${total} questions in ${Object.keys(counts).length} topics, ${ran} run and match · ${Object.entries(counts).map(([t, n]) => `${t} ${n}`).join(', ')}`);
