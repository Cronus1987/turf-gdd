// App state: data and weather kept in IndexedDB on the device, plus a tiny subscribe/notify store.
import { normalise, emptyData, fetchRecent, fetchArchive, addDays, localNow, ARCHIVE_VERSION } from './engine.js';

// ---------- IndexedDB ----------
let dbp = null;
function db() {
  if (!dbp) {
    const p = new Promise((res, rej) => {
      const r = indexedDB.open('turfpilot', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('photos'); };
      r.onsuccess = () => { r.result.onclose = r.result.onversionchange = () => { if (dbp === p) dbp = null; }; res(r.result); };
      r.onerror = () => { dbp = null; rej(r.error); };
    });
    dbp = p;
  }
  return dbp;
}
async function tx(store, mode, fn, again = true) {
  const d = await db();
  let t;
  // Safari closes the database of an app that was in the background for a while: open it again.
  try { t = d.transaction(store, mode); } catch (e) { if (!again) throw e; dbp = null; return tx(store, mode, fn, false); }
  return new Promise((res, rej) => {
    const req = fn(t.objectStore(store));
    t.oncomplete = () => res(req && req.result);
    t.onerror = t.onabort = () => rej(t.error || (req && req.error) || new Error('The database stopped'));
  });
}
export const kvGet = k => tx('kv', 'readonly', s => s.get(k));
export const kvSet = (k, v) => tx('kv', 'readwrite', s => s.put(v, k));
export const kvDel = k => tx('kv', 'readwrite', s => s.delete(k));
export const photoGet = k => tx('photos', 'readonly', s => s.get(k));
export const photoSet = (k, v) => tx('photos', 'readwrite', s => s.put(v, k));
export const photoKeys = () => tx('photos', 'readonly', s => s.getAllKeys());
export const photoDel = k => tx('photos', 'readwrite', s => s.delete(k));
export const photoClear = () => tx('photos', 'readwrite', s => s.clear());

// ---------- store ----------
export const state = { data: emptyData(), wx: null, loading: false, error: null, ready: false, session: null, sync: { status: 'idle', at: 0, error: null },
  library: [], libraryOwner: false, libraryAt: 0, libraryError: null };
const listeners = new Set();
export function subscribe(f) { listeners.add(f); return () => listeners.delete(f); }
export function set(patch) { Object.assign(state, patch); listeners.forEach(f => f()); }
let onChange = () => {};
export function onLocalChange(f) { onChange = f; }

export async function init() {
  const [d, wx] = await Promise.all([kvGet('data'), kvGet('wx')]);
  set({ data: normalise(d), wx: wx || null, ready: true });
  // Ask the browser not to clear the logs when the device runs low on space.
  if (globalThis.navigator && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
/** Local edit: saves and schedules a sync. */
export function update(fn) {
  const next = normalise(fn(state.data));
  set({ data: next });
  kvSet('data', next).catch(e => set({ error: `That change couldn't be saved on this device: ${e.message || e}` }));
  onChange();
}
/** Replaces data without scheduling a sync (used when applying cloud changes). */
export function replaceData(next) {
  set({ data: normalise(next) });
  return kvSet('data', state.data);
}

export const today = () => localNow('').slice(0, 10);

let wxBusy = null, wxPlace = '';
const place = s => `${s.latitude},${s.longitude}`;
/** Downloads the weather when it is old. One download runs at a time; if the lawn moved during it, the new place is next. */
export function refreshWeather(force = false, maxAgeMin = 60) {
  if (wxBusy) return place(state.data.settings) === wxPlace ? wxBusy : wxBusy.then(() => refreshWeather(force, maxAgeMin));
  wxPlace = place(state.data.settings);
  wxBusy = download(force, maxAgeMin).finally(() => { wxBusy = null; });
  return wxBusy;
}
async function download(force, maxAgeMin) {
  const s = state.data.settings;
  const now = Date.now();
  let c = state.wx;
  const same = c && Math.abs(c.latitude - s.latitude) < 0.01 && Math.abs(c.longitude - s.longitude) < 0.01;
  if (!same) c = { latitude: s.latitude, longitude: s.longitude, archive: [], archiveFetched: 0, recent: [], recentFetched: 0, forecastFrom: '', currentTemp: null, hourly: [] };
  const t = today();
  const needRecent = force || !c.recent.length || now - c.recentFetched > maxAgeMin * 60000 || c.forecastFrom !== t;
  const needArchive = !c.archive.length || now - c.archiveFetched > 5 * 86400000 || c.archiveVersion !== ARCHIVE_VERSION;
  if (!needRecent && !needArchive) return;
  set({ loading: true });
  try {
    let next = { ...c };
    if (needRecent) {
      const r = await fetchRecent(s.latitude, s.longitude);
      next = { ...next, recent: r.days, recentFetched: now, forecastFrom: t, currentTemp: r.currentTemp, hourly: r.hours, timezone: r.timezone };
    }
    if (needArchive) {
      try {
        const a = await fetchArchive(s.latitude, s.longitude, `${+t.slice(0, 4) - 10}${t.slice(4, 8)}01`, addDays(t, -6));
        if (a.length) next = { ...next, archive: a, archiveFetched: now, archiveVersion: ARCHIVE_VERSION };
      } catch (_) { /* normals optional */ }
    }
    set({ wx: next, error: null });
    await kvSet('wx', next);
  } catch (e) {
    set({ error: `Couldn't update weather: ${e.message || e}` });
  } finally {
    set({ loading: false });
  }
}

// ---------- photos ----------
const urlCache = new Map();
export async function addPhoto(file) {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
  const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * scale); c.height = Math.round(img.naturalHeight * scale);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(img.src);
  const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.85));
  const name = `p_${crypto.randomUUID()}.jpg`;
  await photoSet(name, blob);
  return name;
}
let downloader = null;
export function setPhotoDownloader(f) { downloader = f; }
export async function photoUrl(name) {
  if (urlCache.has(name)) return urlCache.get(name);
  let b = await photoGet(name);
  if (!b && downloader) { b = await downloader(name); if (b) await photoSet(name, b); }
  if (!b) return null;
  const u = URL.createObjectURL(b); urlCache.set(name, u); return u;
}
