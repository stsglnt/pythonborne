// Study Quest tracker rules: topic states, quiz scoring, retention and question picking.
// Pure functions (no DOM, no database) so they can be tested. Ported from the old claude.ai tracker:
// info() and schedule() keep its behaviour; only the old "progress" / "ready" states are gone.
import type { Question, Topic } from './data';

export const PASS = 0.8;
export const DAY = 864e5;
/** questions per attempt */
export const N = 8;
const FIRST_HALF_LIFE = 14;
const MAX_HALF_LIFE = 180;
const MIN_HALF_LIFE = 7;

/** one answered question, kept per user so the next quiz can prefer unseen and missed ones */
export interface QuestionStat { seen: string; missed: boolean }

/** one topic's progress for one user (a row of tracker_progress). No row = not studied. */
export interface Progress {
  topicId: string;
  studiedAt: string | null;
  /** set once the topic is passed (80%+); retention counts from here */
  reviewedAt?: string | null;
  halfLife?: number | null;
  refill?: number | null;
  reviews?: number | null;
  lastScore?: number | null;
  lastAttemptAt?: string | null;
  attempts?: number | null;
  /** when retention falls to 50% (passed topics only); for future reminders */
  dueAt?: string | null;
  history?: { at: string; score: number }[];
  questions?: Record<string, QuestionStat>;
}

export type TopicState = 'new' | 'studied' | 'passed';

export const stateOf = (p: Progress | undefined): TopicState =>
  !p ? 'new' : p.reviewedAt ? 'passed' : p.studiedAt ? 'studied' : 'new';

/** a local calendar day, e.g. 2026-11-27 */
export const day = (d: Date) => d.toLocaleDateString('en-CA');

export function ago(iso: string, now = new Date()): string {
  const n = Math.max(0, Math.round((new Date(day(now)).getTime() - new Date(day(new Date(iso))).getTime()) / DAY));
  return n === 0 ? 'today' : n === 1 ? '1 day ago' : `${n} days ago`;
}

/** retention in percent right now, from the saved values (nothing lowers it in the database) */
export function retention(p: Progress, now = new Date()): number {
  const d = Math.max(0, (now.getTime() - new Date(p.reviewedAt!).getTime()) / DAY);
  return Math.round((p.refill ?? 100) * Math.pow(0.5, d / (p.halfLife || FIRST_HALF_LIFE)));
}

export interface Info { state: TopicState; r?: number; label: string; col: string; when: string }

export function info(p: Progress | undefined, now = new Date()): Info {
  const state = stateOf(p);
  if (state === 'passed') {
    const r = retention(p!, now);
    const [label, col] = r >= 70 ? ['FRESH', 'var(--green)'] : r >= 40 ? ['FADING', 'var(--amber)'] : ['REVIEW NOW', 'var(--red)'];
    return { state, r, label, col, when: `Reviewed ${ago(p!.reviewedAt!, now)} · ${p!.reviews || 1} pass(es)` };
  }
  if (state === 'studied') {
    const last = p!.lastScore != null ? ` · last quiz ${Math.round(p!.lastScore * 100)}%` : '';
    return { state, label: 'STUDIED', col: 'var(--blue)', when: `Studied ${ago(p!.studiedAt!, now)}${last}` };
  }
  return { state, label: 'LOCKED IN FOG', col: 'var(--dim)', when: 'Not studied yet' };
}

/** when retention reaches 50%: reviewedAt + halfLife * log2(refill / 50) days; refill <= 50 means now */
export function dueAt(reviewedAt: string, halfLife: number, refill: number): string {
  const t = new Date(reviewedAt).getTime();
  if (refill <= 50) return new Date(t).toISOString();
  return new Date(t + halfLife * Math.log2(refill / 50) * DAY).toISOString();
}

/** the new progress after a quiz with this score (0-1) */
export function schedule(old: Progress, score: number, now: Date): Progress {
  const at = now.toISOString();
  const p: Progress = { ...old, lastScore: score, lastAttemptAt: at, attempts: (old.attempts ?? 0) + 1 };
  p.history = [...(old.history ?? []), { at, score }].slice(-20);
  const pass = score >= PASS;
  if (stateOf(old) === 'passed') {
    const later = day(new Date(old.reviewedAt!)) !== day(now), hl = old.halfLife || FIRST_HALF_LIFE;
    if (pass) { p.halfLife = later ? Math.min(MAX_HALF_LIFE, hl * 2) : hl; p.reviews = (old.reviews || 1) + (later ? 1 : 0); p.refill = 100; }
    else { p.halfLife = Math.max(MIN_HALF_LIFE, hl / 2); p.refill = Math.round(score * 100); }
    p.reviewedAt = at;
  } else if (pass) {
    Object.assign(p, { reviewedAt: at, halfLife: FIRST_HALF_LIFE, reviews: 1, refill: 100 });
  }
  // a failed first quiz leaves the topic studied
  if (p.reviewedAt) p.dueAt = dueAt(p.reviewedAt, p.halfLife!, p.refill!);
  return p;
}

/** "studied" can be undone until the first quiz attempt */
export const canUndo = (p: Progress | undefined) =>
  stateOf(p) === 'studied' && !p!.attempts && !p!.lastAttemptAt && !(p!.history?.length);

export function shuffle<T>(a: readonly T[], rand = Math.random): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = (rand() * (i + 1)) | 0; [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

/** up to n questions: unseen first, then ones missed last time, then those seen longest ago */
export function pickQuestions(list: Question[], stats: Record<string, QuestionStat> = {}, n = N, rand = Math.random): Question[] {
  const unseen = shuffle(list.filter(q => !stats[q.id]), rand);
  const bySeen = (a: Question, b: Question) => stats[a.id].seen.localeCompare(stats[b.id].seen);
  const missed = list.filter(q => stats[q.id]?.missed).sort(bySeen);
  const rest = list.filter(q => stats[q.id] && !stats[q.id].missed).sort(bySeen);
  return shuffle([...unseen, ...missed, ...rest].slice(0, n), rand);
}

export function recordAnswers(stats: Record<string, QuestionStat> = {}, answers: { id: string; right: boolean }[], now: Date) {
  const out = { ...stats };
  for (const a of answers) out[a.id] = { seen: now.toISOString(), missed: !a.right };
  return out;
}

/** what to do next: a fading passed topic, then a studied one with a quiz, then the next new one */
export function nextTopic(topics: Topic[], prog: Record<string, Progress>, hasQuiz: (id: string) => boolean, now = new Date()) {
  const x = topics.map(t => [t, info(prog[t.id], now)] as const);
  const low = x.filter(([, i]) => i.state === 'passed' && i.r! < 70).sort((a, b) => a[1].r! - b[1].r!)[0];
  return low
    ?? x.find(([t, i]) => i.state === 'studied' && hasQuiz(t.id))
    ?? x.find(([, i]) => i.state === 'new')
    ?? x.find(([, i]) => i.state === 'studied');
}

/** the copy-paste lesson prompt for LEARN WITH AI: teaching instructions only, no tracker or database details */
export function lessonPrompt(t: Topic, p: Progress | undefined, now = new Date()): string {
  const i = info(p, now), review = i.state === 'passed', studied = i.state === 'studied';
  return `Study session: Python → ${t.level} → ${t.name}
${t.sub.length ? 'Subtopics: ' + t.sub.join('; ') + '\n' : ''}References: ${t.links.join(' , ')}
Status: ${review ? `done, retention about ${i.r}% (${i.when})` : i.label.toLowerCase() + ' (' + i.when + ')'}

How to teach me (same as our other lessons in this project):
1. ${review ? 'This is a review: first check what I still remember, then re-teach only the gaps.' : studied ? 'Check this project\'s past chats and continue where we stopped; recap briefly first.' : 'Start from the beginning and give a short roadmap of the subtopics.'}
2. ${review ? 'For gaps, explain before giving more exercises.' : 'One subtopic at a time: theory and explanation FIRST, then exercises, then feedback and corrections. Never lead with exercises.'}
3. I type the code myself. Wait for my answers and questions before moving on, and explain any new term you introduce.
4. Keep it Python-specific, with depth based on interview relevance.
5. At the end, give both a quick-reference summary and a detailed summary.
6. Final check: I explain it and solve problems without hints.`;
}

// ---------- one-time import from the old claude.ai tracker ----------

/** a topic's starting values in the old page's DATA object */
export interface OldStart { studied?: string | null; state?: string | null }
/** a document of the old page's "progress" collection (its COPY BACKUP output) */
export interface OldProgress {
  state?: string; studiedAt?: string; reviewedAt?: string; halfLife?: number; refill?: number; reviews?: number;
  lastScore?: number; lastAttemptAt?: string; history?: { at: string; score: number }[];
}

const iso = (s: string | null | undefined) => (s ? new Date(s).toISOString() : null);

/**
 * Old progress -> new rows. Backup values win over the old starting values.
 * done -> passed (keeps its retention history); ready -> studied; progress or nothing -> not studied (no row).
 */
export function convertOld(start: Record<string, OldStart>, backup: Record<string, OldProgress>, topicIds: string[]): Progress[] {
  const out: Progress[] = [];
  for (const id of topicIds) {
    const s = start[id] ?? {}, b = backup[id] ?? {};
    const m: OldProgress = { state: s.state ?? undefined, studiedAt: s.studied ?? undefined, ...b };
    const history = (m.history ?? []).slice(-20);
    const common = {
      topicId: id, lastScore: m.lastScore ?? null, lastAttemptAt: iso(m.lastAttemptAt), history,
      attempts: history.length || (m.lastAttemptAt ? 1 : 0),
    };
    if (m.state === 'done' && m.reviewedAt) {
      const p: Progress = {
        ...common, studiedAt: iso(m.studiedAt) ?? iso(m.reviewedAt), reviewedAt: iso(m.reviewedAt),
        halfLife: m.halfLife || FIRST_HALF_LIFE, refill: m.refill ?? 100, reviews: m.reviews || 1, attempts: Math.max(1, common.attempts),
      };
      p.dueAt = dueAt(p.reviewedAt!, p.halfLife!, p.refill!);
      out.push(p);
    } else if (m.state === 'ready') {
      const studiedAt = iso(m.studiedAt) ?? iso(m.lastAttemptAt);
      if (studiedAt) out.push({ ...common, studiedAt });
    }
  }
  return out;
}

/** the latest moment anything happened on this topic */
export function lastActivity(p: Progress): number {
  return Math.max(...[p.studiedAt, p.reviewedAt, p.lastAttemptAt].map(s => (s ? new Date(s).getTime() : 0)));
}

/** import a row only if the topic has no progress yet, or the imported progress is strictly newer */
export const shouldImport = (existing: Progress | undefined, incoming: Progress) =>
  !existing || lastActivity(incoming) > lastActivity(existing);
