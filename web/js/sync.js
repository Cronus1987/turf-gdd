// Login and two-way sync with Supabase. Same record format as the Android app (Cloud.kt).
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { state, set, kvGet, kvSet, kvDel, replaceData, photoGet, photoKeys, photoDel, setPhotoDownloader, onLocalChange } from './store.js';
import { emptyData, DEFAULT_SETTINGS, DEVICE_SETTINGS } from './engine.js';
import { LIST_KINDS, toRecords, stable, isDefaultSettings, sharedSettings } from './records.js';
import { refreshLibrary } from './library.js';
import { unsubscribePush } from './push.js';

export const configured = !!SUPABASE_URL && !SUPABASE_URL.includes('__');
// Read before the Supabase client consumes the link: a password reset link opens the app with type=recovery,
// and an expired link comes back with an error in the address.
const linkParams = new URLSearchParams(location.hash.slice(1));
export const recoveryLink = linkParams.get('type') === 'recovery';
export const linkError = linkParams.get('error_description');
const appUrl = () => location.origin + location.pathname;
export const sb = configured ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } }) : null;

const blankMeta = uid => ({ uid, cursor: null, snap: {}, uploaded: [], gone: {} });
let meta = null;
async function loadMeta(uid) {
  if (meta && meta.uid === uid) return meta;
  const m = await kvGet('syncmeta');
  meta = m && m.uid && m.uid !== uid ? await switchAccount(m, uid) : m && m.uid ? m : blankMeta(uid);
  return meta;
}
/**
 * Another account signs in on this device. The first account's logs are put aside, with its sync notes, for when it signs
 * in again, so they never upload to the new one. Settings that belong to the device stay.
 */
async function switchAccount(old, uid) {
  const kept = await kvGet(`account-${uid}`), look = Object.fromEntries(DEVICE_SETTINGS.filter(k => k !== 'selectedZoneId' && k in state.data.settings).map(k => [k, state.data.settings[k]]));
  await kvSet(`account-${old.uid}`, { data: state.data, meta: old });
  // If the app is closed half way, the first account must not take the empty lawn for deletions.
  await kvSet('syncmeta', { ...blankMeta(old.uid), uploaded: old.uploaded });
  const next = kept ? kept.data : emptyData();
  await replaceData({ ...next, settings: { ...next.settings, ...look } });
  const m = kept ? kept.meta : blankMeta(uid);
  await kvSet('syncmeta', m);
  await kvDel(`account-${uid}`);
  return m;
}
const saveMeta = () => kvSet('syncmeta', meta);

/** The login kept on this device, read straight from storage. The library only answers after trying the internet for 25 seconds. */
function keptSession() {
  try { const s = JSON.parse(localStorage.getItem(`sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`)); return s && s.user && s.user.id ? s : null; } catch (_) { return null; }
}

export async function initAuth() {
  if (!sb) return;
  set({ session: keptSession() });
  // A link from an email signs in by itself, so wait for that before showing a screen.
  if (recoveryLink) { const { data } = await sb.auth.getSession(); set({ session: data.session }); }
  if (recoveryLink) set({ recovery: true });
  if (linkError) set({ authMessage: `${linkError.replace(/\+/g, ' ')}. Please try again.` });
  if (recoveryLink || linkError) history.replaceState(null, '', appUrl());
  sb.auth.onAuthStateChange((e, session) => {
    const was = state.session && state.session.user.id;
    if (e === 'PASSWORD_RECOVERY') set({ recovery: true });
    // Without internet an old login can't be renewed. That isn't signing out: SIGNED_OUT is.
    if (!session && e !== 'SIGNED_OUT' && keptSession()) return;
    set({ session });
    if (session && session.user.id !== was) { set({ libraryAt: 0 }); syncSoon(0); }
  });
  setPhotoDownloader(async name => {
    if (!state.session) return null;
    const { data: b, error } = await sb.storage.from('photos').download(`${state.session.user.id}/${name}`);
    if (error) return null;
    if (meta && meta.uid === state.session.user.id && !meta.uploaded.includes(name)) { meta.uploaded.push(name); saveMeta(); }
    return b;
  });
  onLocalChange(() => syncSoon(2000));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncSoon(0); });
  setInterval(() => { if (document.visibilityState === 'visible') syncSoon(0); }, 60000);
}

export async function signIn(email, password) {
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
}
export async function signUp(email, password) {
  const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: appUrl() } });
  if (error) throw error;
  return !!data.session; // false = confirmation email sent
}
const stopPush = () => unsubscribePush().catch(() => {});
/** Signs out this device only. Reminders stop here too, or they would go on for an account that isn't signed in. */
export async function signOut() { await stopPush(); await sb.auth.signOut({ scope: 'local' }); set({ session: null, recovery: false, libraryOwner: false, libraryAt: 0, sync: { status: 'idle', at: 0, error: null } }); }

const usedPhotos = d => new Set(['primo', 'mows', 'inputs', 'water', 'works'].flatMap(k => (d[k] || []).flatMap(e => e.photos || [])));
/** Removes photos of a deleted account. Other accounts' photos wait here with their logs. */
async function photosDrop(names) { for (const n of names) await photoDel(n); }

/** Emails a password reset link. The link opens this web app, which asks for a new password. */
export async function sendPasswordReset(email) {
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: appUrl() });
  if (error) throw error;
}

export async function setNewPassword(password) {
  const { error } = await sb.auth.updateUser({ password });
  if (error) throw error;
  set({ recovery: false });
}

/** Sends a confirmation link to the new address (and a notice to the old one). The change applies once confirmed. */
export async function changeEmail(email) {
  const { error } = await sb.auth.updateUser({ email }, { emailRedirectTo: appUrl() });
  if (error) throw error;
}

/** Checks the password by signing in again, so a borrowed, unlocked iPad can't delete the account. */
export async function confirmPassword(password) {
  const { error } = await sb.auth.signInWithPassword({ email: state.session.user.email, password });
  if (error) throw new Error(error.message === 'Invalid login credentials' ? 'That password is not right.' : error.message);
}

/**
 * Deletes the account and everything stored with it: photos first (Supabase won't delete a user who still
 * owns files), then the user, which removes their synced records and reminder settings.
 */
export async function deleteAccount() {
  const uid = state.session.user.id;
  for (;;) {
    const { data: files, error } = await sb.storage.from('photos').list(uid, { limit: 1000 });
    if (error) throw error;
    if (!files.length) break;
    const { error: e2 } = await sb.storage.from('photos').remove(files.map(f => `${uid}/${f.name}`));
    if (e2) throw e2;
    if (files.length < 1000) break;
  }
  const { error } = await sb.rpc('delete_my_account');
  if (error) throw error;
  clearTimeout(timer);
  meta = null;
  await stopPush();
  const mine = usedPhotos(state.data);
  // The account is gone, so this device forgets its logs too (otherwise they would upload to the next account).
  await kvSet('syncmeta', null);
  await replaceData(emptyData());
  await photosDrop(mine).catch(() => {});
  await sb.auth.signOut({ scope: 'local' }).catch(() => {});
  set({ session: null, recovery: false, libraryOwner: false, libraryAt: 0, sync: { status: 'idle', at: 0, error: null } });
}

let timer = null, running = null, again = false;
export function syncSoon(ms = 1500) {
  if (!sb || !state.session) return;
  clearTimeout(timer);
  timer = setTimeout(() => { syncNow().catch(() => {}); }, ms);
}

/** Downloads the shared product library now (Settings > Sync now does this too). */
export const reloadLibrary = () => refreshLibrary(sb, true);

export async function syncNow() {
  if (!sb || !state.session) return;
  if (running) { again = true; return running; }
  running = (async () => {
    set({ sync: { ...state.sync, status: 'syncing', error: null } });
    try {
      do { again = false; await syncOnce(); } while (again);
      set({ sync: { status: 'ok', at: Date.now(), error: null } });
      await refreshLibrary(sb);
    } catch (e) {
      set({ sync: { ...state.sync, status: 'error', error: String(e.message || e) } });
    } finally { running = null; }
  })();
  return running;
}

/** What this version syncs. A change here makes the next sync read everything once. */
const SCHEMA = [...Object.keys(LIST_KINDS), ...Object.keys(sharedSettings(DEFAULT_SETTINGS))].sort().join(',');
/** Settings changed on two devices: each keeps what it changed since `base`, the settings as last synced. Both changed one = ours. */
function mergeSettings(base, local, remote) {
  const out = { ...local, ...remote };
  for (const k of Object.keys(base)) if (stable(base[k]) !== stable(local[k])) out[k] = local[k];
  return out;
}

/** Stops a sync that was still running when another account signed in. */
function sameAccount(uid) { if (!state.session || state.session.user.id !== uid) throw new Error('Signed out during the sync'); }

const WEEK = 7 * 86400000;
/**
 * Photos this device knows are in the cloud that no log uses any more. They go after a week, so a deleted log can come
 * back and other devices have time to sync. Returns the names to delete now and keeps the dates in m.gone.
 */
function photosToDrop(m, used, now) {
  const was = m.gone || {}; m.gone = {};
  for (const n of m.uploaded) if (!used.has(n)) m.gone[n] = was[n] ?? now;
  return Object.keys(m.gone).filter(n => now - m.gone[n] >= WEEK);
}

/** `d` with the lists of the kinds in `changed` rebuilt from the records. One pass, however many came down. */
function withRecords(d, recs, changed) {
  const out = { ...d };
  for (const kind of changed) if (kind !== 'settings') out[LIST_KINDS[kind]] = [];
  for (const [key, v] of recs) { const kind = key.slice(0, key.indexOf('/')); if (changed.has(kind)) { if (kind === 'settings') out.settings = { ...d.settings, ...v }; else out[LIST_KINDS[kind]].push(v); } }
  return out;
}

async function syncOnce() {
  const uid = state.session.user.id;
  const { data: auth } = await sb.auth.getSession();
  if (!auth.session) throw new Error('No internet connection. Your logs are saved here and sync when you are back online.');
  const m = await loadMeta(uid);
  const first = !m.cursor;
  const h = v => stable(v);

  // 1. pull. An update that syncs new things (planner items, new settings) reads everything again, because the old
  // version skipped those records and moved its cursor past them.
  const upgraded = !first && m.schema !== SCHEMA;
  const since = first || upgraded ? null : new Date(Date.parse(m.cursor) - 5000).toISOString();
  const pulled = [];
  // Each page starts at the time the last one ended (a row on the join comes twice, which is harmless). Counting rows
  // instead would skip one whenever a record is saved while this runs, because it moves to the end.
  for (let at = since, skip = 0; ;) {
    let q = sb.from('records').select('kind,id,data,deleted,updated_at').order('updated_at').order('kind').order('id').range(skip, skip + 999);
    if (at) q = q.gte('updated_at', at);
    const { data: rows, error } = await q;
    if (error) throw error;
    pulled.push(...rows);
    if (rows.length < 1000) break;
    const end = rows[rows.length - 1].updated_at;
    skip = end === at ? skip + 1000 : 0; // a whole page saved at the same moment
    at = end;
  }
  sameAccount(uid);
  // Everything is downloaded, so apply it in one go to the data as it is now. Nothing may be awaited between reading
  // state.data and replaceData, or a log saved in between would be lost.
  let maxTs = m.cursor;
  const recsNow = toRecords(state.data), changed = new Set();
  for (const r of pulled) {
    if (!maxTs || r.updated_at > maxTs) maxTs = r.updated_at;
    const key = `${r.kind}/${r.id}`;
    const local = recsNow.get(key);
    const lh = local === undefined ? undefined : h(local);
    if (first) {
      if (r.kind === 'settings' && !r.deleted && isDefaultSettings(r.data) && !isDefaultSettings(local)) continue;
    } else if (lh !== m.snap[key] || (r.kind === 'settings' && m.sent)) { // edited here since the last sync: ours wins and is pushed below
      if (r.kind === 'settings' && !r.deleted) { // never synced yet = they were still the standard ones, which don't upload
        const base = m.snap[key] ? JSON.parse(m.snap[key]) : sharedSettings(DEFAULT_SETTINGS);
        // Ours that got there although no answer came back count as synced, so changing them back works.
        for (const [k, v] of Object.entries(m.sent || {})) if (stable(v) === stable(r.data[k])) base[k] = v;
        m.sent = null;
        recsNow.set(key, mergeSettings(base, local, r.data)); changed.add(r.kind);
        m.snap[key] = h(r.data);
      }
      continue;
    }
    if (r.kind !== 'settings' && !LIST_KINDS[r.kind]) continue; // from a newer version
    if (r.kind === 'settings' && r.deleted) continue;
    if (lh !== (r.deleted ? undefined : h(r.data))) { changed.add(r.kind); if (r.deleted) recsNow.delete(key); else recsNow.set(key, r.kind === 'settings' ? { ...local, ...r.data } : r.data); }
    if (r.deleted) delete m.snap[key]; else m.snap[key] = h(recsNow.get(key));
  }
  if (changed.size) await replaceData(withRecords(state.data, recsNow, changed));
  // Keep the notes now. If the upload below fails and the app is closed, what just came down must not look edited here.
  m.cursor = maxTs || m.cursor;
  if (m.cursor) { m.schema = SCHEMA; await saveMeta(); }

  // 2. push local changes
  const recs = toRecords(state.data);
  const rows = [];
  for (const [key, v] of recs) {
    if (key === 'settings/main' && first && m.snap[key] === undefined && isDefaultSettings(v)) continue;
    if (h(v) !== m.snap[key]) { const i = key.indexOf('/'); rows.push({ user_id: uid, kind: key.slice(0, i), id: key.slice(i + 1), data: v, deleted: false }); }
  }
  for (const key of Object.keys(m.snap)) if (!recs.has(key)) {
    const i = key.indexOf('/'); rows.push({ user_id: uid, kind: key.slice(0, i), id: key.slice(i + 1), data: {}, deleted: true });
  }
  // Until the answer comes, nobody knows whether these got there. '' keeps them marked as edited here, deleted ones too.
  if (rows.length) {
    for (const r of rows) if (r.kind === 'settings') m.sent = r.data; else m.snap[`${r.kind}/${r.id}`] = '';
    await saveMeta();
  }
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await sb.from('records').upsert(rows.slice(i, i + 500), { onConflict: 'user_id,kind,id' });
    if (error) throw error;
  }
  m.sent = null;
  for (const r of rows) { const key = `${r.kind}/${r.id}`; if (r.deleted) delete m.snap[key]; else m.snap[key] = h(r.data); }
  m.cursor = m.cursor || new Date(0).toISOString();
  m.schema = SCHEMA;
  await saveMeta();

  // 3. photos taken on this device
  const referenced = usedPhotos(state.data);
  const have = new Set(await photoKeys());
  const done = new Set(m.uploaded);
  for (const name of referenced) {
    if (done.has(name) || !have.has(name)) continue;
    const blob = await photoGet(name);
    const { error } = await sb.storage.from('photos').upload(`${uid}/${name}`, blob, { upsert: true, contentType: 'image/jpeg' });
    if (!error) { m.uploaded.push(name); await saveMeta(); }
  }
  const drop = photosToDrop(m, referenced, Date.now());
  if (drop.length) {
    const { error } = await sb.storage.from('photos').remove(drop.map(n => `${uid}/${n}`));
    if (!error) {
      m.uploaded = m.uploaded.filter(n => !drop.includes(n));
      for (const n of drop) { delete m.gone[n]; await photoDel(n); }
    }
  }
  await saveMeta();
}

