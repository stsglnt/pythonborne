// Study Quest review reminders (web push). The browser subscribes here and stores the subscription in
// study.push_subscriptions (RLS: own rows only). The server's hourly job (server/app/routers/reminders.py) sends at most
// one push a day, from 9:00 the player's local time, when a passed topic is due for review (due_at has passed).
import type { SupabaseClient } from '@supabase/supabase-js';

/** public half of the VAPID key pair; the private half is VAPID_PRIVATE_KEY on Render */
export const VAPID_PUBLIC_KEY = 'BGAGq-ZN_1UE2oJsmj8wUdS3llNZUnnwNPSX2weKT7vyXQlzyDzztg3amG1U8hcugAJKu_rH0EZtJYwo_cc2xpI';
export const REMIND_HOUR = 9;
const TABLE = 'push_subscriptions';

export type PushSupport = 'ok' | 'ios-install' | 'unsupported';

export function pushSupport(): PushSupport {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return ios && !installed ? 'ios-install' : 'unsupported';
  return 'ok';
}

function keyBytes(b64url: string): Uint8Array<ArrayBuffer> {
  const b64 = (b64url + '='.repeat((4 - (b64url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function registration() {
  await navigator.serviceWorker.register('/sw.js');
  return navigator.serviceWorker.ready;
}

/** is this browser subscribed (and stored) right now? */
export async function remindersOn(sb: SupabaseClient): Promise<boolean> {
  if (pushSupport() !== 'ok' || Notification.permission !== 'granted') return false;
  const reg = await navigator.serviceWorker.getRegistration('/');
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return false;
  const { data } = await sb.schema('study').from(TABLE).select('endpoint').eq('endpoint', sub.endpoint);
  return !!data?.length;
}

/** ask for permission, subscribe and store it; returns a short problem text, or null when it worked */
export async function enableReminders(sb: SupabaseClient, userId: string): Promise<string | null> {
  if (pushSupport() === 'ios-install') return 'On iPhone and iPad, reminders work only in the installed app: Share, then "Add to Home Screen", then open Study Quest from there.';
  if (pushSupport() !== 'ok') return 'This browser cannot show reminders.';
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return 'Notifications are blocked for this site. Allow them in the browser settings, then try again.';
  const reg = await registration();
  const sub = (await reg.pushManager.getSubscription())
    ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC_KEY) }));
  const j = sub.toJSON();
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const { error } = await sb.schema('study').from(TABLE).upsert(
    { user_id: userId, endpoint: sub.endpoint, p256dh: j.keys?.p256dh, auth: j.keys?.auth, tz, remind_hour: REMIND_HOUR },
    { onConflict: 'user_id,endpoint' },
  );
  if (error) { console.error(error); return 'Could not save the reminder setting. Try again.'; }
  return null;
}

export async function disableReminders(sb: SupabaseClient): Promise<void> {
  const reg = await navigator.serviceWorker.getRegistration('/');
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  await sb.schema('study').from(TABLE).delete().eq('endpoint', sub.endpoint);
  await sub.unsubscribe();
}
