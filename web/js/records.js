// Maps app data to cloud records and back. Shared by the web app and the reminder function.
// Each record is { kind, id, data }. Kinds: settings, zone, product, primo, mow, input, water, plan, mark, work.
// The Android app uses the same kinds and field names (see Cloud.kt).
import { DEFAULT_SETTINGS, DEVICE_SETTINGS, emptyData } from './engine.js';

export const LIST_KINDS = { zone: 'zones', product: 'products', primo: 'primo', mow: 'mows', input: 'inputs', water: 'water', plan: 'plan', mark: 'marks', work: 'works' };

export function sharedSettings(s) {
  const o = {};
  for (const k of Object.keys(DEFAULT_SETTINGS)) if (!DEVICE_SETTINGS.includes(k) && s[k] !== undefined) o[k] = s[k];
  return o;
}
export function isDefaultSettings(shared) {
  return Object.keys(shared).every(k => DEVICE_SETTINGS.includes(k) || DEFAULT_SETTINGS[k] === undefined || shared[k] === DEFAULT_SETTINGS[k]);
}

/** Stable JSON (sorted keys) for change detection. */
export function stable(v) {
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
  return JSON.stringify(v);
}

/** Map of "kind/id" -> data for everything that syncs. */
export function toRecords(d) {
  const m = new Map();
  m.set('settings/main', sharedSettings(d.settings));
  for (const [kind, key] of Object.entries(LIST_KINDS)) for (const x of d[key] || []) m.set(`${kind}/${x.id}`, x);
  return m;
}

/** Rebuilds app data from cloud records (used by the reminder function). */
export function fromRecords(records) {
  const d = emptyData();
  for (const r of records) {
    if (r.deleted) continue;
    if (r.kind === 'settings') d.settings = { ...DEFAULT_SETTINGS, ...r.data };
    else if (LIST_KINDS[r.kind]) d[LIST_KINDS[r.kind]].push(r.data);
  }
  return d;
}

/** Applies one remote record to app data (returns new data). */
export function applyRecord(d, kind, id, data, deleted) {
  if (kind === 'settings') {
    if (deleted) return d;
    const dev = {}; for (const k of DEVICE_SETTINGS) dev[k] = d.settings[k];
    return { ...d, settings: { ...DEFAULT_SETTINGS, ...data, ...dev } };
  }
  const key = LIST_KINDS[kind];
  if (!key) return d;
  const list = (d[key] || []).filter(x => String(x.id) !== String(id));
  if (!deleted) list.push(data);
  return { ...d, [key]: list };
}
