// Where the tracker keeps each user's progress.
//  - signed in (deployed site): the Supabase table tracker_progress, read and written straight from the browser.
//    Row-level security lets a user touch only rows where user_id is their own id (migrations 0006, 0007).
//  - local dev without Supabase settings: this browser's localStorage, so the page can be tried offline.
// The game's save, embers and leaderboard are never touched from here.
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Progress } from './logic';

export interface Store {
  kind: 'cloud' | 'local';
  load(): Promise<Record<string, Progress>>;
  save(p: Progress): Promise<void>;
  remove(topicId: string): Promise<void>;
}

// its own schema, so Supabase's Data API exposes only "study" and never the game's tables in "public" (migration 0007)
const SCHEMA = 'study';
const TABLE = 'tracker_progress';

interface Row {
  topic_id: string; studied_at: string | null; reviewed_at: string | null; half_life: number | null; refill: number | null;
  reviews: number | null; last_score: number | null; last_attempt_at: string | null; attempts: number | null; due_at: string | null;
  history: Progress['history'] | null; questions: Progress['questions'] | null;
}

export const toRow = (p: Progress, userId: string) => ({
  user_id: userId, topic_id: p.topicId, studied_at: p.studiedAt, reviewed_at: p.reviewedAt ?? null, half_life: p.halfLife ?? null,
  refill: p.refill ?? null, reviews: p.reviews ?? null, last_score: p.lastScore ?? null, last_attempt_at: p.lastAttemptAt ?? null,
  attempts: p.attempts ?? 0, due_at: p.dueAt ?? null, history: p.history ?? [], questions: p.questions ?? {},
  updated_at: new Date().toISOString(),
});

export const fromRow = (r: Row): Progress => ({
  topicId: r.topic_id, studiedAt: r.studied_at, reviewedAt: r.reviewed_at, halfLife: r.half_life, refill: r.refill, reviews: r.reviews,
  lastScore: r.last_score, lastAttemptAt: r.last_attempt_at, attempts: r.attempts, dueAt: r.due_at,
  history: r.history ?? [], questions: r.questions ?? {},
});

export function cloudStore(sb: SupabaseClient, userId: string): Store {
  return {
    kind: 'cloud',
    async load() {
      const { data, error } = await sb.schema(SCHEMA).from(TABLE).select('*');
      if (error) throw error;
      return Object.fromEntries((data as Row[]).map(r => [r.topic_id, fromRow(r)]));
    },
    async save(p) {
      const { error } = await sb.schema(SCHEMA).from(TABLE).upsert(toRow(p, userId), { onConflict: 'user_id,topic_id' });
      if (error) throw error;
    },
    async remove(topicId) {
      const { error } = await sb.schema(SCHEMA).from(TABLE).delete().eq('topic_id', topicId);
      if (error) throw error;
    },
  };
}

const LOCAL_KEY = 'study-quest.progress.v1';
export function localStore(): Store {
  const read = (): Record<string, Progress> => { try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}'); } catch { return {}; } };
  const write = (all: Record<string, Progress>) => localStorage.setItem(LOCAL_KEY, JSON.stringify(all));
  return {
    kind: 'local',
    async load() { return read(); },
    async save(p) { const all = read(); all[p.topicId] = p; write(all); },
    async remove(id) { const all = read(); delete all[id]; write(all); },
  };
}
