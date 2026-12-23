// Web push on this device (iPad/iPhone need iOS 16.4+ and the app added to the Home Screen).
import { sb } from './sync.js';
import { unb64u } from './webpush.js';

export function pushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}
export const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export async function currentSubscription() {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

/** Must be called from a tap. */
export async function enablePush() {
  if (!pushSupported()) throw new Error(isIos() && !isStandalone()
    ? 'Add Turf Pilot to your Home Screen first (Share, then Add to Home Screen), then open it from there.'
    : 'This browser does not support notifications.');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Notifications are turned off. Allow them in Settings > Notifications > Turf Pilot.');
  const { data: pub, error } = await sb.rpc('get_vapid_public');
  if (error) throw error;
  if (!pub) throw new Error('The reminder service has not started yet. Check the setup steps, or try again in a few minutes.');
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (sub) {
    const cur = sub.options && sub.options.applicationServerKey;
    const same = cur && btoaU(cur) === pub;
    if (!same) { await sub.unsubscribe(); sub = null; }
  }
  const save = async () => {
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: unb64u(pub) });
    const { error: e } = await sb.from('push_subs').upsert(rowFor(sub), { onConflict: 'endpoint' });
    return e;
  };
  let failed = await save();
  // The address may still belong to an account that was signed in here before. A new one doesn't.
  if (failed) { await sub.unsubscribe(); sub = null; failed = await save(); }
  if (failed) throw failed;
  return sub;
}
function rowFor(sub) {
  const j = sub.toJSON();
  return { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    origin: location.origin, device: isIos() ? 'iPad/iPhone' : navigator.userAgent.slice(0, 60) };
}
function btoaU(buf) {
  const b = new Uint8Array(buf); let s = ''; for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Stops notifications on this device. The browser's side always goes, so it works without internet too. */
export async function unsubscribePush() {
  if (!pushSupported()) return;
  const reg = await navigator.serviceWorker.getRegistration(), sub = reg && await reg.pushManager.getSubscription();
  if (!sub) return;
  await Promise.race([Promise.resolve(sb.from('push_subs').delete().eq('endpoint', sub.endpoint)).catch(() => {}), new Promise(r => setTimeout(r, 4000))]);
  await sub.unsubscribe();
}
export const disablePush = unsubscribePush;

export async function requestServer(kind) {
  const { error } = await sb.from('push_requests').insert({ kind });
  if (error) throw error;
}

export async function lastRun() {
  const { data } = await sb.from('daily_runs').select('last_date,last_error,at').maybeSingle();
  return data;
}
