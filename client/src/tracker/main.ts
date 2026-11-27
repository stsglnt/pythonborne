// Study Quest tracker page (/tracker). Plain TypeScript: no Phaser and no game code.
// Sign-in is the game's own Supabase Google sign-in (same origin, same stored session).
import { apiMode, currentSession, signInWithGoogle, supabase } from '../platform';
import { SUBJECTS, QUESTIONS, allTopics, type Question, type Topic } from './data';
import {
  N, PASS, canUndo, convertOld, info, lessonPrompt, nextTopic, pickQuestions, recordAnswers, schedule, shouldImport, shuffle, stateOf,
  type OldProgress, type OldStart, type Progress,
} from './logic';
import { cloudStore, localStore, type Store } from './store';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const topicById = (id: string) => allTopics().find(t => t.id === id)!;
const hasQuiz = (id: string) => (QUESTIONS[id]?.length ?? 0) > 0;

let store: Store | null = null;
let prog: Record<string, Progress> = {};
let loaded = false;
/** topics with a save in flight (ignore double clicks on the same topic) */
const busy = new Set<string>();

// ---------- tabs ----------
const TABS: [string, string[]][] = [['Core', ['Python Language', 'Web Services']], ['Frameworks', ['Django', 'Flask', 'FastAPI']], ['Front-end', ['JavaScript/HTML/CSS', 'Framework Basics']], ['Data', ['RDBMS', 'NoSQL']], ['Design', ['OOD', 'Security']], ['Config', ['CI/CD & Version Control', 'Python Tools Ecosystem', 'Clouds', 'Networking']], ['Quality', ['Automated Testing', 'GenAI Productivity']], ['Processes', ['Processes']]];
let tab = 0, subTab = 0;
const lastSub: Record<number, number> = {};
try { const v = JSON.parse(localStorage.getItem('sq-tab') || 'null'); if (TABS[v[0]] && TABS[v[0]][1][v[1]]) [tab, subTab] = v; } catch { /* first visit */ }

function renderNav() {
  const btn = (a: string, k: number, label: string, on: boolean) => `<button data-a="${a}" data-k="${k}" aria-pressed="${on}">${esc(label)}</button>`;
  const subs = TABS[tab][1];
  $('#nav').innerHTML = `<div class="tabs">${TABS.map((t, k) => btn('tab', k, t[0].toUpperCase(), k === tab)).join('')}</div>${subs.length > 1 ? `<div class="tabs sub">${subs.map((n, k) => btn('sub', k, n, k === subTab)).join('')}</div>` : ''}`;
}

// ---------- list ----------
const bar = (pct: number, col: string) => `<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%;background-color:${col}"></i></div>`;

function actions(t: Topic) {
  const p = prog[t.id], st = stateOf(p), name = esc(t.name);
  const b: string[] = [];
  if (st === 'new') b.push(`<button class="go" data-a="studied" data-t="${t.id}" aria-label="Mark studied: ${name}">MARK STUDIED</button>`);
  else if (hasQuiz(t.id)) b.push(`<button class="go" data-a="quiz" data-t="${t.id}" aria-label="Take quiz: ${name}">QUIZ</button>`);
  else b.push('<span class="soon">Quiz coming soon</span>');
  if (canUndo(p)) b.push(`<button data-a="undo" data-t="${t.id}" aria-label="Undo studied: ${name}" title="Undo: not studied yet">UNDO</button>`);
  b.push(`<button data-a="prompt" data-t="${t.id}" aria-label="Copy a lesson prompt: ${name}" title="Copies a lesson prompt for an AI chat. Changes nothing here.">LEARN WITH AI</button>`);
  return `<div class="acts">${b.join('')}</div>`;
}

const openSet = new Set<string>();
function render() {
  renderNav();
  const current = TABS[tab][1][subTab];
  if (current !== 'Python Language') {
    $('#app').innerHTML = `<section class="box"><h2>${esc(current)}</h2>${bar(0, 'var(--green)')}<p class="dim">No topics yet. This quest map is waiting for its topic list.</p></section>`;
    return;
  }
  const now = new Date();
  const nx = nextTopic(allTopics(), prog, hasQuiz, now);
  let h = '';
  if (nx) {
    const [t, i] = nx;
    h += `<section class="box"><div class="px dim" style="font-size:8px">NEXT QUEST</div><div class="head"><span class="name">${esc(t.name)}</span>${actions(t)}</div><div class="tag" style="color:${i.col}">${i.state === 'passed' ? i.r + '% · ' : ''}${i.label}</div></section>`;
  }
  for (const s of SUBJECTS) {
    const done = s.topics.filter(t => stateOf(prog[t.id]) === 'passed').length, pct = Math.round(done / s.topics.length * 100);
    const low = s.topics.filter(t => { const i = info(prog[t.id], now); return i.state === 'passed' && i.r! < 40; }).length;
    h += `<section class="box"><div class="row between"><h2>Python Language</h2><span class="px" style="font-size:12px;color:var(--green)">${pct}%</span></div>${bar(pct, 'var(--green)')}<div class="dim">${done} of ${s.topics.length} topics done${low ? ` · ${low} need review` : ''}</div>`;
    for (const lv of s.levels) {
      const ts = s.topics.filter(t => t.level === lv);
      h += `<h3>${lv.toUpperCase()} ${ts.filter(t => stateOf(prog[t.id]) === 'passed').length}/${ts.length}</h3>`;
      for (const t of ts) {
        const i = info(prog[t.id], now), passed = i.state === 'passed';
        h += `<div class="topic"><div class="head"><span class="name">${esc(t.name)}</span>${actions(t)}</div>${passed ? bar(i.r!, i.col) : ''}<details data-d="${t.id}" ${openSet.has(t.id) ? 'open' : ''}><summary><span style="color:${i.col}">${i.label}${passed ? ' ' + i.r + '%' : ''}</span> · ${esc(i.when)}</summary>${t.sub.length ? `<ul>${t.sub.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${t.links.map(l => `<div><a href="${esc(l)}" target="_blank" rel="noopener">${esc(l)}</a></div>`).join('')}</details></div>`;
      }
    }
    h += '</section>';
  }
  h += `<section class="box"><h3 style="margin-top:0">RULES</h3><div>Mark a topic studied when you have learned it, then score ${PASS * 100}%+ in its quiz to mark it done (up to ${N} questions a try). Retention is a review-timing estimate, not a memory measurement. It halves every 14 days after the first pass. A pass on a later day doubles that time. A failed review refills the bar only to your score and halves that time. Your progress here is separate from the game: no embers, no leaderboard.</div><div style="margin-top:10px"><button data-a="backup">COPY BACKUP</button></div></section>`;
  $('#app').innerHTML = h;
  document.querySelectorAll<HTMLDetailsElement>('details[data-d]').forEach(d => d.ontoggle = () => d.open ? openSet.add(d.dataset.d!) : openSet.delete(d.dataset.d!));
}

// ---------- dialogs ----------
function showDialog(html: string) { const d = $<HTMLDialogElement>('#dlg'); d.innerHTML = html; if (!d.open) d.showModal(); }

async function copy(text: string, title: string, note: string) {
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch { /* not allowed here */ }
  showDialog(`<h3 style="margin-top:0">${esc(title)}</h3><p>${ok ? esc(note) : 'Copy did not work here. Select the text below and copy it.'}</p><textarea readonly>${esc(text)}</textarea><div class="row"><button data-a="close">CLOSE</button></div>`);
}

/** save one topic; on failure keep the old value and say so */
async function persist(p: Progress): Promise<boolean> {
  if (!store) return false;
  try { await store.save(p); prog[p.topicId] = p; return true; } catch (e) { console.error(e); return false; }
}

// ---------- quiz ----------
interface QuizState { t: Topic; items: { q: Question; opts: string[] }[]; n: number; right: number; pick: number | null; answers: { id: string; right: boolean }[] }
let Q: QuizState | null = null;

function startQuiz(id: string) {
  const t = topicById(id);
  const items = pickQuestions(QUESTIONS[id], prog[id]?.questions).map(q => ({ q, opts: shuffle(q.options) }));
  Q = { t, items, n: 0, right: 0, pick: null, answers: [] };
  showQ();
}

function showQ() {
  const { q, opts } = Q!.items[Q!.n], p = Q!.pick, correct = q.options[0];
  showDialog(`<div class="dim">${esc(Q!.t.name)} · ${Q!.n + 1}/${Q!.items.length}</div><p class="name">${esc(q.q)}</p>${q.code ? `<pre>${esc(q.code)}</pre>` : ''}${opts.map((o, k) => `<button class="opt ${p === null ? '' : o === correct ? 'ok' : p === k ? 'bad' : ''}" data-a="pick" data-k="${k}" ${p === null ? '' : 'disabled'}>${p === null ? '' : o === correct ? '[✓] ' : p === k ? '[✗] ' : ''}${esc(o)}</button>`).join('')}${p === null ? '' : `<p>${esc(q.explain)}</p>`}<div class="row between"><button data-a="close">QUIT</button>${p === null ? '' : `<button class="go" data-a="next">${Q!.n + 1 < Q!.items.length ? 'NEXT' : 'FINISH'}</button>`}</div>`);
}

async function finish() {
  const q = Q!; Q = null;
  const score = q.right / q.items.length, pass = score >= PASS, now = new Date();
  const old = prog[q.t.id];
  const p = { ...schedule(old, score, now), questions: recordAnswers(old.questions, q.answers, now) };
  showDialog(`<h3 style="margin-top:0;color:${pass ? 'var(--green)' : 'var(--red)'}">${pass ? 'QUEST CLEARED' : 'NOT YET'}</h3><p class="name">${Math.round(score * 100)}%. You need ${PASS * 100}%.</p><p id="saved">Saving…</p><button data-a="close">CLOSE</button>`);
  const ok = await persist(p);
  const s = document.getElementById('saved');
  if (s) s.textContent = ok ? 'Progress saved.' : 'NOT SAVED: the save file is unavailable. This result was not recorded.';
  render();
}

// ---------- studied / undo ----------
async function markStudied(id: string) {
  if (busy.has(id) || prog[id]) return;
  busy.add(id);
  const ok = await persist({ topicId: id, studiedAt: new Date().toISOString(), attempts: 0, history: [], questions: {} });
  busy.delete(id);
  if (!ok) flash('NOT SAVED: could not reach the save file. Try again.');
  render();
}

async function undoStudied(id: string) {
  if (busy.has(id) || !canUndo(prog[id]) || !store) return;
  busy.add(id);
  try { await store.remove(id); delete prog[id]; } catch (e) { console.error(e); flash('NOT SAVED: could not reach the save file. Try again.'); }
  busy.delete(id);
  render();
}

function flash(text: string) { const m = $('#msg'); m.hidden = false; m.textContent = text; }

// ---------- one-time import of the old claude.ai tracker (hidden: /tracker/?import) ----------
function showImport() {
  showDialog(`<h3 style="margin-top:0">IMPORT OLD PROGRESS</h3>
    <p>Paste the import JSON: <code>{"start": {…}, "backup": {…}}</code>. It goes into the account you are signed in with. Topics that already have newer progress here are left alone, so running it twice is safe.</p>
    <textarea id="imp" spellcheck="false"></textarea><p id="impmsg" class="dim"></p>
    <div class="row between"><button data-a="close">CLOSE</button><button class="go" data-a="doimport">IMPORT</button></div>`);
}

async function doImport() {
  const out = document.getElementById('impmsg')!;
  let data: { start?: Record<string, OldStart>; backup?: Record<string, OldProgress> };
  try { data = JSON.parse(($('#imp') as unknown as HTMLTextAreaElement).value); } catch { out.textContent = 'That is not valid JSON.'; return; }
  if (!store) { out.textContent = 'The save file is unavailable.'; return; }
  const rows = convertOld(data.start ?? {}, data.backup ?? {}, allTopics().map(t => t.id));
  let wrote = 0, skipped = 0, failed = 0;
  try { prog = await store.load(); } catch { out.textContent = 'Could not read your current progress, so nothing was imported.'; return; }
  for (const r of rows) {
    if (!shouldImport(prog[r.topicId], r)) { skipped++; continue; }
    if (await persist(r)) wrote++; else failed++;
  }
  out.textContent = `Imported ${wrote} topic(s), left ${skipped} unchanged${failed ? `, ${failed} FAILED` : ''}.`;
  render();
}

// ---------- events ----------
document.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-a]');
  if (!b) return;
  const a = b.dataset.a!, id = b.dataset.t!;
  if (a === 'tab' || a === 'sub') {
    if (a === 'tab') { lastSub[tab] = subTab; tab = +b.dataset.k!; subTab = lastSub[tab] || 0; } else subTab = +b.dataset.k!;
    try { localStorage.setItem('sq-tab', JSON.stringify([tab, subTab])); } catch { /* storage off */ }
    render(); $(`#nav [data-a="${a}"][data-k="${b.dataset.k}"]`)?.focus(); return;
  }
  if (a === 'game') { location.href = '/'; return; }
  if (a === 'signin') { void signInWithGoogle(); return; }
  if (a === 'signout') { void supabase().then(sb => sb.auth.signOut()).then(() => location.reload()); return; }
  if ((a === 'quiz' || a === 'studied' || a === 'undo') && !loaded) { $('#msg').scrollIntoView(); return; }
  if (a === 'quiz') startQuiz(id);
  if (a === 'studied') void markStudied(id);
  if (a === 'undo') void undoStudied(id);
  if (a === 'prompt') { const t = topicById(id); void copy(lessonPrompt(t, prog[id]), 'LESSON PROMPT', 'Copied. Paste it into a new AI chat. Nothing changed here.'); }
  if (a === 'backup') void copy(JSON.stringify(prog, null, 1), 'BACKUP', 'Copied your progress as JSON.');
  if (a === 'close') { Q = null; $<HTMLDialogElement>('#dlg').close(); }
  if (a === 'doimport') void doImport();
  if (a === 'pick' && Q && Q.pick === null) {
    Q.pick = +b.dataset.k!;
    const it = Q.items[Q.n], right = it.opts[Q.pick] === it.q.options[0];
    if (right) Q.right++;
    Q.answers.push({ id: it.q.id, right });
    showQ();
  }
  if (a === 'next' && Q) { if (++Q.n < Q.items.length) { Q.pick = null; showQ(); } else void finish(); }
});
$('#dlg').addEventListener('cancel', () => { Q = null; });

// ---------- start ----------
async function start() {
  render();
  const m = $('#msg');
  try {
    if (apiMode) {
      const session = await currentSession();
      if (!session) {
        m.innerHTML = `<div>Sign in to keep your study progress on any device. It's the same Google sign-in as the game.</div><div class="row" style="margin-top:10px"><button class="go" data-a="signin">SIGN IN WITH GOOGLE</button></div>`;
        loaded = false;
        return;
      }
      $('#who').textContent = session.user.email ?? '';
      $('#topbtns').innerHTML = '<button data-a="signout">SIGN OUT</button>';
      store = cloudStore(await supabase(), session.user.id);
    } else {
      store = localStore();
      $('#who').textContent = 'local mode: this browser only';
    }
    prog = await store.load();
    loaded = true;
    m.hidden = true;
    render();
    if (new URLSearchParams(location.search).has('import')) showImport();
  } catch (e) {
    console.error(e);
    loaded = false;
    m.hidden = false;
    m.textContent = 'Save file unavailable, so saved progress is not shown and changes will not be recorded. Check your connection and reload.';
  }
}
void start();
// keep the retention bars current if the page stays open
setInterval(() => { if (!$<HTMLDialogElement>('#dlg').open) render(); }, 3600e3);
