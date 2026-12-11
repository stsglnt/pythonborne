// Validates content: unique question ids, answer indexes in range, and that every Forge
// solution passes its own tests (and the starter code does not). Needs python3 on PATH.
// Run: npm run check
import { ALL_REGIONS as regions, pathOfRegion, SECRET_PLACES, BRUTAL, loadAllPaths } from '../src/content/index.ts';
import { OW_QS, OW_HARD } from '../src/content/angular/oldward.ts';
import { LEGACY_QS, LEGACY_HARD, LEGACY_WRITES } from '../src/content/legacy.ts';
import { BRUTAL_VERIFY } from '../src/content/brutal.ts';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

await loadAllPaths();
const dir = mkdtempSync(join(tmpdir(), 'pb-'));
const ids = new Set<string>();
let problems = 0, count = 0, altCount = 0, whyCount = 0, choiceCount = 0;
const fail = (m: string) => { problems++; console.error('✗ ' + m); };

for (const r of regions) {
  const all = [...r.quests.flatMap(q => [...q.questions, ...(q.deep ?? []), ...(q.write ?? [])]), ...r.bosses.flatMap(b => [...b.hard, ...(BRUTAL[b.id] ?? [])])];
  // Hearthwood is the gentle game: no brutal sets, lighter hidden glades (8 questions and 4 hard ones)
  const gentle = pathOfRegion(r.id) === 'forest';
  // a boss fought on the design board (the Blueprint Path) has no question fight to make brutal
  for (const b of r.bosses) if (!gentle && !b.field && !b.hidden && !b.design && (BRUTAL[b.id]?.length ?? 0) < 7) fail(`${b.id}: needs at least 7 brutal questions`);
  for (const q of all) if (q.type === 'multi' && (q.notes.length !== q.options.length || !q.answers.length || q.answers.length >= q.options.length || q.answers.some(i => i < 0 || i >= q.options.length))) fail(`${q.id}: pick-all needs a note per option and some (not all) right options`);
  for (const q of all) if (q.type === 'mcq' && q.flow && [...q.flow].sort().join('|') !== [...q.options].sort().join('|')) fail(`${q.id}: a spot diagram must draw every option once`);
  // the Angular path has forges but no write-it-yourself questions (by design)
  if (pathOfRegion(r.id) === 'python') for (const q of r.quests) if (!q.write?.length) fail(`${q.id}: has no write question`);
  if (r.id === 'python-core') all.push(...LEGACY_QS, ...LEGACY_HARD, ...LEGACY_WRITES);
  if (r.id === 'js-core') all.push(...OW_QS, ...OW_HARD);
  for (const p of SECRET_PLACES.filter(pp => pp.region === r.id)) { all.push(...p.qs, ...p.hard); if (gentle ? p.qs.length < 8 || p.hard.length < 4 : p.qs.length < 12 || p.hard.length < 6) fail(`${p.boss.id}: needs ${gentle ? '8 questions and 4' : '12 questions and 6'} hard ones`); }
  for (const w of [...r.quests.flatMap(q => q.write ?? []), ...(r.id === 'python-core' ? LEGACY_WRITES : [])]) {
    if (w.mode === 'py') {
      const f = join(dir, 'w.py');
      writeFileSync(f, w.solution + '\n' + w.check + '\n');
      try { execFileSync('python3', [f], { stdio: 'pipe' }); } catch (e: any) { fail(`${w.id}: solution fails its check\n${e.stderr}`); }
      writeFileSync(f, (w.starter ?? '') + '\n' + w.check + '\n');
      try { execFileSync('python3', [f], { stdio: 'pipe' }); fail(`${w.id}: starter already passes`); } catch { /* expected */ }
      for (const a of w.alts ?? []) {
        writeFileSync(f, a.code + '\n' + w.check + '\n');
        try { execFileSync('python3', [f], { stdio: 'pipe' }); altCount++; } catch (e: any) { fail(`${w.id}: alternative "${a.label}" fails its check\n${e.stderr}`); }
      }
    } else if (w.mode === 'sql') {
      const f = join(dir, 'w.py');
      writeFileSync(f, `import sqlite3, json, sys\nsetup, sol, probe = json.loads(sys.argv[1])\ndb = sqlite3.connect(':memory:', isolation_level=None)\ndb.executescript(setup)\nif probe:\n    db.executescript(sol)\n    rows = db.execute(probe).fetchall()\nelse:\n    rows = db.execute(sol).fetchall()\nassert rows, 'no rows'\nprint(rows)`);
      try { execFileSync('python3', [f, JSON.stringify([w.setup, w.solution, w.probe ?? ''])], { stdio: 'pipe' }); } catch (e: any) { fail(`${w.id}: SQL solution fails\n${e.stderr}`); }
      for (const a of w.alts ?? []) {
        try {
          const run = (code: string) => execFileSync('python3', [f, JSON.stringify([w.setup, code, w.probe ?? ''])], { stdio: 'pipe' }).toString();
          if (run(a.code) !== run(w.solution)) fail(`${w.id}: alternative "${a.label}" gives a different result`);
          altCount++;
        } catch (e: any) { fail(`${w.id}: alternative "${a.label}" fails\n${e.stderr}`); }
      }
    } else if (!w.accept?.length) fail(`${w.id}: text question without accepted answers`);
  }
  for (const q of all) {
    count++;
    if (ids.has(q.id)) fail(`duplicate question id ${q.id}`);
    ids.add(q.id);
    if (q.type === 'mcq' && (q.answer < 0 || q.answer >= q.options.length)) fail(`${q.id}: answer index out of range`);
    if ((q.type === 'mcq' || q.type === 'multi') && new Set(q.options).size !== q.options.length) fail(`${q.id}: duplicate options`);
    if (q.type !== 'write' && q.type !== 'multi' && q.why) {
      whyCount++;
      if (q.why.length !== 2 || new Set(q.why).size !== 2 || q.why.some(w => !w.trim() || w === q.explain)) fail(`${q.id}: "why" needs two different wrong reasons, neither equal to the explanation`);
    }
    // pick-all questions explain every option in their own notes instead
    if (q.type !== 'write' && q.type !== 'multi') choiceCount++;
    // the Angular path has no Python in its world
    if (pathOfRegion(r.id) === 'angular' && /\bpython\b|\bpip install\b|\bdef \w+\(|\bprint\(/i.test(JSON.stringify(q))) fail(`${q.id}: Python text on the Angular path`);
  }
  for (const q of r.quests) if (q.questions.length < 8) fail(`${q.id}: needs at least 8 questions (has ${q.questions.length})`);
  for (const f of r.forges) for (const c of f.challenges) {
    const js = c.lang === 'js';
    const sol = join(dir, js ? 'sol.mjs' : 'sol.py'), start = join(dir, js ? 'start.mjs' : 'start.py');
    const harness = (code: string) => js ? `const assert = (c, m) => { if (!c) throw new Error(m || 'assertion failed'); };\nconst eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);\n${code}\n;\n${c.tests}\n` : code + '\n' + c.tests + '\n';
    writeFileSync(sol, harness(c.solution));
    writeFileSync(start, harness(c.starter));
    const bin = js ? 'node' : 'python3';
    try { execFileSync(bin, [sol], { stdio: 'pipe' }); } catch (e: any) { fail(`${c.id}: solution fails its tests\n${e.stderr}`); }
    try { execFileSync(bin, [start], { stdio: 'pipe' }); fail(`${c.id}: starter code already passes the tests`); } catch { /* expected */ }
  }
}
// brutal boss questions: every snippet must really print its first option
for (const qs of Object.values(BRUTAL)) for (const q of qs) {
  if (q.type !== 'mcq' || !q.code) continue;
  if (/^brutal\.(js|ts|hc|ng|rx|wp|qa|ar)-boss\./.test(q.id)) {
    // the Angular path's snippets are JavaScript
    const f = join(dir, 'b.mjs');
    writeFileSync(f, q.code);
    try {
      const out = execFileSync('node', [f], { stdio: 'pipe' }).toString().trim().replace(/\n/g, ' ').replace(/"/g, '');
      if (out !== q.options[q.answer].replace(/"/g, '')) fail(`${q.id}: logs "${out}", expected "${q.options[q.answer]}"`);
    } catch (e: any) { fail(`${q.id}: snippet fails\n${e.stderr}`); }
    continue;
  }
  const v = BRUTAL_VERIFY[q.id];
  const f = join(dir, 'b.py');
  writeFileSync(f, v ? v.code : q.code);
  try {
    const out = execFileSync('python3', ['-W', 'ignore', f], { stdio: 'pipe' }).toString().trim().replace(/\n/g, ' ');
    const want = v ? v.out : q.options[q.answer];
    if (out !== want) fail(`${q.id}: prints "${out}", expected "${want}"`);
  } catch (e: any) { fail(`${q.id}: snippet fails\n${e.stderr}`); }
}
console.log(problems ? `${problems} problem(s)` : `✓ ${count} questions, ${altCount} alternative solutions and all forge challenges OK · ${whyCount}/${choiceCount} choice questions have their own wrong reasons for the why-prompt`);
process.exit(problems ? 1 : 0);
