// Where saves, the leaderboard and the "who is the owner" check come from.
//  - 'api':      the deployed game (VITE_API_URL is set): Google sign-in via Supabase + the FastAPI server
//  - 'artifact': the published claude.ai artifact: window.claude storage and user
//  - 'local':    local dev or playing signed out: this browser only
import type { SupabaseClient, Session } from '@supabase/supabase-js';

export interface BoardRow { id: string; data: Record<string, unknown> }
/** someone else's recorded footsteps: [x, y] pixel positions, one every `every` ms (see world/echoes.ts) */
export interface EchoRec { id?: number; kind: 'walk' | 'run'; every: number; points: number[][]; look: Record<string, unknown> }
/** one row of the owner's admin panel */
export interface AdminPlayer { guest?: boolean; email: string; handle: string; first_seen: string | null; last_seen: string | null; save_updated: string | null }
export interface Platform {
  kind: 'api' | 'artifact' | 'local';
  /** the admin panel's owner, as the server decided (the server checks again on every admin call) */
  isOwner?: boolean;
  /** owner only: everyone who has signed in, most recently seen first; null if refused or offline */
  adminPlayers?(): Promise<AdminPlayer[] | null>;
  userId: string | null;
  email: string | null;
  isAdmin: boolean;
  loadSave(): Promise<{ json: string; updatedAt: number } | null>;
  writeSave(json: string, updatedAt: number): Promise<void>;
  boardRows(): Promise<BoardRow[] | null>;
  publish(entry: Record<string, unknown>): Promise<'ok' | 'unavailable' | 'denied'>;
  unpublish(): Promise<boolean>;
  signOut?(): Promise<void>;
  /** the sign-in token for the co-op socket (api only) */
  token?(): Promise<string | null>;
  /** embers earned as a phantom that this save hasn't received yet (handed out once) */
  claimCoop?(): Promise<number>;
  /** a few random recordings of this area by other players (api only; never your own) */
  echoes?(area: string, kind: 'walk' | 'run', skip?: number[]): Promise<EchoRec[]>;
  /** upload one of your own recordings (api only; fire and forget); resolves to the new recording's id */
  addEcho?(area: string, rec: EchoRec): Promise<number | null>;
}

const env = import.meta.env as Record<string, string | undefined>;
export const API_URL = (env.VITE_API_URL ?? '').replace(/\/$/, '');
const SUPABASE_URL = env.VITE_SUPABASE_URL ?? '';
const SUPABASE_KEY = env.VITE_SUPABASE_ANON_KEY ?? '';
export const apiMode = !!(API_URL && SUPABASE_URL && SUPABASE_KEY);

let supa: SupabaseClient | null = null;
/** the one Supabase client (shared by the game and the Study Quest tracker, so both see the same sign-in) */
export async function supabase(): Promise<SupabaseClient> {
  if (!supa) {
    const { createClient } = await import('@supabase/supabase-js');
    supa = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, detectSessionInUrl: true, flowType: 'pkce' } });
  }
  return supa;
}

/** the current Supabase session, after finishing a Google redirect if there is one in the URL */
export async function currentSession(): Promise<Session | null> {
  if (!apiMode) return null;
  const sb = await supabase();
  const { data } = await sb.auth.getSession();
  if (data.session && /[?&](code|error)=/.test(location.search)) history.replaceState(null, '', location.pathname); // tidy the URL after the redirect
  return data.session;
}

export async function signInWithGoogle(): Promise<void> {
  const sb = await supabase();
  await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
}

// ---------- api ----------
async function apiPlatform(session: Session): Promise<Platform> {
  const sb = await supabase();
  const token = async () => (await sb.auth.getSession()).data.session?.access_token ?? session.access_token;
  const call = async (path: string, init: RequestInit = {}) => {
    const r = await fetch(API_URL + path, { ...init, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await token()}`, ...(init.headers ?? {}) } });
    return r;
  };
  let me: { player: { id: string; email: string; is_admin: boolean }; is_owner?: boolean } | null = null;
  try {
    // the free server sleeps when idle; the first request can take up to a minute to wake it
    const r = await call('/v1/me');
    if (r.ok) me = await r.json();
  } catch { /* offline: keep playing locally */ }
  return {
    kind: 'api',
    userId: me?.player.id ?? session.user.id,
    email: me?.player.email ?? session.user.email ?? null,
    isAdmin: !!me?.player.is_admin,
    isOwner: me?.is_owner === true,
    async adminPlayers() {
      try { const r = await call('/v1/admin/players'); return r.ok ? ((await r.json()) as AdminPlayer[]) : null; } catch { return null; }
    },
    async loadSave() {
      try {
        const r = await call('/v1/me/save');
        if (!r.ok) return null;
        const d = await r.json();
        return { json: JSON.stringify(d.state), updatedAt: d.updated_at };
      } catch { return null; }
    },
    async writeSave(json, updatedAt) {
      await call('/v1/me/save', { method: 'PUT', body: JSON.stringify({ state: JSON.parse(json), updated_at: updatedAt }) }).catch(() => {});
    },
    async boardRows() {
      try {
        const r = await fetch(API_URL + '/v1/leaderboard');
        if (!r.ok) return null;
        return ((await r.json()) as { id: string; entry: Record<string, unknown> }[]).map(x => ({ id: x.id, data: x.entry }));
      } catch { return null; }
    },
    async publish(entry) {
      try { const r = await call('/v1/me/leaderboard', { method: 'PUT', body: JSON.stringify({ on: true, entry }) }); return r.ok ? 'ok' : r.status === 422 ? 'denied' : 'unavailable'; } catch { return 'unavailable'; }
    },
    async unpublish() {
      try { return (await call('/v1/me/leaderboard', { method: 'PUT', body: JSON.stringify({ on: false }) })).ok; } catch { return false; }
    },
    async signOut() { await sb.auth.signOut(); },
    token,
    async claimCoop() {
      try { const r = await call('/v1/me/coop/claim', { method: 'POST' }); return r.ok ? (await r.json()).embers ?? 0 : 0; } catch { return 0; }
    },
    async echoes(area, kind, skip = []) {
      try {
        const sk = skip.length ? `&skip=${skip.slice(-300).join(',')}` : '';
        const r = await call(`/v1/echoes?area=${encodeURIComponent(area)}&kind=${kind}${sk}`);
        return r.ok ? ((await r.json()) as EchoRec[]) : [];
      } catch { return []; }
    },
    async addEcho(area, rec) {
      try {
        const r = await call('/v1/me/echoes', { method: 'POST', body: JSON.stringify({ area, ...rec }) });
        return r.ok ? ((await r.json()).id ?? null) : null;
      } catch { return null; }
    },
  };
}

// ---------- claude.ai artifact ----------
async function artifactPlatform(): Promise<Platform | null> {
  const w = window as any;
  if (!w.claude?.use) return null;
  try {
    const timeout = new Promise<null>(r => setTimeout(() => r(null), 6000));
    const db = await Promise.race([w.claude.use('db'), timeout]);
    const user = await Promise.race([w.claude.use('user'), timeout]);
    if (!db || !user) return null;
    const id: string | null = await user.id();
    if (!id) return null;
    const owner = !!(await user.isOwner?.());
    const doc = db.collection('data/users/' + id).doc('save');
    return {
      kind: 'artifact', userId: id, email: null, isAdmin: owner,
      async loadSave() { try { const snap = await doc.get(); const d = snap?.data ? snap.data() : snap; return d?.json ? { json: d.json, updatedAt: d.updatedAt ?? 0 } : null; } catch { return null; } },
      async writeSave(json, updatedAt) { await doc.set({ json, updatedAt }).catch(() => {}); },
      async boardRows() {
        try {
          const snap = await Promise.race([db.collection('leaderboard').limit(500).get(), new Promise<null>(r => setTimeout(() => r(null), 10000))]) as any;
          return snap ? (snap.docs ?? []).map((d: any) => ({ id: d.id, data: d.data?.() ?? {} })) : null;
        } catch { return null; }
      },
      async publish(entry) { try { await db.doc('leaderboard/' + id).set(entry); return 'ok'; } catch (e: any) { return e?.code === 'invalid_argument' ? 'denied' : 'unavailable'; } },
      async unpublish() { try { await db.doc('leaderboard/' + id).delete(); return true; } catch { return false; } },
    };
  } catch { return null; }
}

const localPlatform: Platform = {
  kind: 'local', userId: null, email: null,
  isAdmin: typeof location !== 'undefined' && ['localhost', '127.0.0.1'].includes(location.hostname),
  async loadSave() { return null; }, async writeSave() {}, async boardRows() { return null; },
  async publish() { return 'unavailable'; }, async unpublish() { return false; },
};

let current: Platform = localPlatform;
/** set once at boot, after sign-in */
export async function initPlatform(session: Session | null): Promise<Platform> {
  current = (session ? await apiPlatform(session) : apiMode ? null : await artifactPlatform()) ?? localPlatform;
  if (['localhost', '127.0.0.1'].includes(location.hostname)) current.isAdmin = true;
  return current;
}
export const platform = () => current;

/**
 * Playing the deployed game without signing in: tell the server "a guest is playing" now and then, so the owner's
 * admin panel can list guest visits. Only a random id this browser keeps is sent: no name, no save, no position.
 */
export function startGuestPings() {
  if (!API_URL || current.kind !== 'local') return;
  let id = '';
  try { id = localStorage.getItem('pb-guest-id') ?? ''; } catch { /* private window */ }
  if (!/^[0-9a-f-]{36}$/.test(id)) {
    id = crypto.randomUUID?.() ?? 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => ((Math.random() * 16) | (c === 'y' ? 8 : 0)).toString(16).slice(-1));
    try { localStorage.setItem('pb-guest-id', id); } catch { /* the id then lasts this visit */ }
  }
  const ping = () => { if (!document.hidden) void fetch(API_URL + '/v1/guests/ping', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) }).catch(() => {}); };
  ping();
  window.setInterval(ping, 5 * 60_000);
}
