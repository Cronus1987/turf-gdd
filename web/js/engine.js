// Turf Pilot engine: a port of the Android app's gdd/Engine.kt, Extras.kt and Spray.kt.
// Pure functions only (no DOM), so the Supabase reminder function can reuse this file as-is.
// Dates are "YYYY-MM-DD" strings in the lawn's local time.

// ---------------- dates ----------------
const DAY = 86400000;
export function toUtc(s) { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); }
export function fromUtc(t) { return new Date(t).toISOString().slice(0, 10); }
export function addDays(s, n) { return fromUtc(toUtc(s) + n * DAY); }
export function daysBetween(a, b) { return Math.round((toUtc(b) - toUtc(a)) / DAY); }
export function dowIndex(s) { return (new Date(toUtc(s)).getUTCDay() + 6) % 7; } // Mon = 0
export function localToday(tz) {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  return p;
}
export function localNow(tz) {
  // "YYYY-MM-DDTHH:mm" local time in a time zone (or the device's when tz is empty)
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: tz || undefined, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const o = Object.fromEntries(f.formatToParts(new Date()).map(x => [x.type, x.value]));
  return `${o.year}-${o.month}-${o.day}T${o.hour}:${o.minute}`;
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DOW_FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const fmt = {
  dowShort: s => DOW[dowIndex(s)],
  dmy: s => `${+s.slice(8, 10)} ${MONTHS[+s.slice(5, 7) - 1]}`, // 5 Dec
  pretty: s => `${DOW[dowIndex(s)]} ${+s.slice(8, 10)} ${MONTHS[+s.slice(5, 7) - 1]}`, // Sat 5 Dec
  long: s => `${DOW_FULL[dowIndex(s)]} ${+s.slice(8, 10)} ${MONTHS_FULL[+s.slice(5, 7) - 1]}`,
  monthYear: ym => `${MONTHS_FULL[+ym.slice(5, 7) - 1]} ${ym.slice(0, 4)}`,
  month: m => MONTHS_FULL[m - 1],
};
export function relDays(d, today) {
  const n = daysBetween(today, d);
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n === -1) return 'yesterday';
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
}
export function num(v, dp = 2) {
  if (v == null || isNaN(v)) return '–';
  if (dp === 0) return String(Math.round(v));
  const s = Number(v).toFixed(dp);
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
}
export function fmtMin(m) {
  const h = Math.floor(m / 60) % 24, mm = m % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const ap = h < 12 ? 'am' : 'pm';
  return mm === 0 ? `${h12}${ap}` : `${h12}:${String(mm).padStart(2, '0')}${ap}`;
}
export function newId() { return Date.now() * 1000 + Math.floor(Math.random() * 1000); }

// ---------------- model constants ----------------
export const DEFAULT_ZONE_ID = 1;
export const ALL_ZONES = 0;
export const DEFAULT_N_TARGET = 1.4;

export const DEFAULT_SETTINGS = {
  locationName: 'Dubbo, NSW', latitude: -32.25, longitude: 148.60,
  modelPreset: 'couch_220', baseTempC: 10.0, reapplyGdd: 220.0, warnPercent: 90,
  lawnAreaM2: 100.0, primoConcGPerL: 120.0, defaultRateMl: 0.0,
  themeMode: 0, dynamicColor: false, notifyHour: 7,
  primoNotify: true, inputNotify: true, weatherAlerts: true, mowReminderDays: 0, defaultMowHeightMm: 15.0, mowHeightMm: 0.0, mowReminderSmart: false, waterNotify: true, waterHour: 6,
  amStartMin: 420, amEndMin: 600, pmStartMin: 1140, pmEndMin: 1230, maxWindKmh: 20.0, sprayAlerts: true,
  defaultTrendDays: 30, nTargetKgPer100m2: 0.0, nSeasonStartMonth: 0, soilAlerts: true,
  stressAlerts: true, herbHeatC: 30.0, pgrHeatC: 35.0, liquidHeatC: 35.0, granularHeatC: 38.0, frostC: 2.0,
  autoBackup: false, backupTreeUri: '', lastAutoBackup: 0, selectedZoneId: DEFAULT_ZONE_ID, primoPricePerL: 0.0,
  pgrProductId: 0,
  diseaseAlerts: true, diseaseOff: '', dollarSpotPct: 20,
};
/** Settings that belong to one device and are never synced. */
export const DEVICE_SETTINGS = ['themeMode', 'dynamicColor', 'autoBackup', 'backupTreeUri', 'lastAutoBackup', 'selectedZoneId'];

export const MODEL_PRESETS = [
  { id: 'couch_220', label: 'Couch / bermuda, e.g. TifTuf', short: 'Couch', base: 10, threshold: 220, cool: false,
    note: 'Base 10°C, reapply at 220 GDD. Peak suppression on hybrid bermudagrass occurs at about 166–177 GDD (base 10°C) (Reasor et al. 2018). Reapplying at 1.3× the peak (Kreuser & Soldat 2011) gives ~216–230 GDD, used by Parkes & Reasor.' },
  { id: 'couch_180', label: 'Couch – tighter control', short: 'Couch (tight)', base: 10, threshold: 180, cool: false,
    note: 'Base 10°C, reapply at 180 GDD, i.e. right after peak suppression. More applications, more even regulation.' },
  { id: 'couch_260', label: 'Couch – relaxed (home lawn)', short: 'Couch (relaxed)', base: 10, threshold: 260, cool: false,
    note: 'Base 10°C, reapply at 260 GDD. Bermudagrass showed little rebound growth, so longer intervals can work on lawns.' },
  { id: 'buffalo_220', label: 'Buffalo (St Augustine)', short: 'Buffalo', base: 10, threshold: 220, cool: false,
    note: 'Base 10°C, reapply at 220 GDD. No GDD study exists for buffalo, so this uses the couch model. Trinexapac-ethyl suppression on St Augustine lasts about 4 weeks (McCarty et al. 2004), similar to couch. Fine-tune against your clippings.' },
  { id: 'zoysia_220', label: 'Zoysia', short: 'Zoysia', base: 10, threshold: 220, cool: false,
    note: 'Base 10°C, reapply at 220 GDD. No GDD study exists for zoysia, so this uses the couch model. Suppression lasted 4–6 weeks in trials (Qian & Engelke 1999), so you may be able to stretch the interval.' },
  { id: 'kikuyu_220', label: 'Kikuyu', short: 'Kikuyu', base: 10, threshold: 220, cool: false,
    note: 'Base 10°C, reapply at 220 GDD. No PGR timing study exists for kikuyu, so this uses the couch model. Kikuyu grows hard and rebounds quickly, so watch for regrowth near the end of each interval.' },
  { id: 'rye_200', label: 'Perennial ryegrass', short: 'Ryegrass', base: 0, threshold: 200, cool: true,
    note: 'Base 0°C, reapply every 200 GDD. No ryegrass study exists, so this uses the cool-season model for bentgrass and Poa (Kreuser & Soldat 2011).' },
  { id: 'kbg_200', label: 'Kentucky bluegrass', short: 'Kentucky blue', base: 0, threshold: 200, cool: true,
    note: 'Base 0°C, reapply every 200 GDD. PGRs suppress Kentucky bluegrass less than bentgrass, and intervals stretch at high rates (Henke, Soldat & Kreuser 2017). 200 GDD is the safe start at lawn rates.' },
  { id: 'fescue_200', label: 'Tall fescue', short: 'Tall fescue', base: 0, threshold: 200, cool: true,
    note: 'Base 0°C, reapply every 200 GDD. No GDD study exists for tall fescue, so this uses the cool-season model (Kreuser & Soldat 2011). High-rate trials held suppression for 4–6 weeks.' },
  { id: 'bent_200', label: 'Bentgrass (cool-season, Kreuser)', short: 'Bentgrass', base: 0, threshold: 200, cool: true,
    note: 'Base 0°C, reapply every 200 GDD (Kreuser & Soldat 2011). For cool-season grasses only.' },
  { id: 'custom', label: 'Custom', short: 'Custom', base: 10, threshold: 220, cool: false, note: 'Your own base temperature and interval.' },
];
export const presetOf = id => MODEL_PRESETS.find(p => p.id === id) || MODEL_PRESETS[MODEL_PRESETS.length - 1];
/** Cool-season grass (cool-season growth potential curve). Custom models count as cool-season below a 5°C base. */
export const coolSeason = s => { const p = presetOf(s.modelPreset); return p.id === 'custom' ? s.baseTempC < 5 : p.cool; };
export const grassName = s => presetOf(s.modelPreset).short;
/** Lawn settings with a zone's own grass model applied (zone.modelPreset blank = lawn default). */
export function zoneModel(s, z) {
  if (!z || !z.modelPreset) return s;
  const p = presetOf(z.modelPreset);
  return { ...s, modelPreset: p.id, baseTempC: z.baseTempC ?? p.base, reapplyGdd: z.reapplyGdd ?? p.threshold };
}

export const InputForm = { GRANULAR: 'Granular', LIQUID: 'Liquid', all: ['Granular', 'Liquid'] };
export const ReminderMode = { NONE: 'NONE', MANUAL: 'MANUAL', AUTO: 'AUTO' };
export const CATEGORIES = [
  { name: 'FERT_GRANULAR', label: 'Fertiliser (granular)', autoGdd: 600, autoMaxDays: 70, why: 'Slow-release granular N usually lasts ~6–8 weeks in summer. Due after 600 GDD or 70 days.' },
  { name: 'FERT_LIQUID', label: 'Fertiliser (liquid / foliar)', autoGdd: 200, autoMaxDays: 35, why: 'Foliar feeds are used up quickly by actively growing couch. Due after 200 GDD or 35 days.' },
  { name: 'IRON', label: 'Iron', autoGdd: 150, autoMaxDays: 28, why: 'Iron colour response fades as new leaves grow out. Due after 150 GDD or 28 days.' },
  { name: 'BIOSTIM', label: 'Seaweed / biostimulant', autoGdd: 200, autoMaxDays: 28, why: 'Seaweed and biostimulants are usually applied every 2–4 weeks in the growing season. Due after 200 GDD or 28 days.' },
  { name: 'WETTING', label: 'Wetting agent', autoGdd: 0, autoMaxDays: 30, why: 'Most soil surfactants are labelled for ~monthly use. Due after 30 days.' },
  { name: 'PRE_EM', label: 'Pre-emergent herbicide', autoGdd: 0, autoMaxDays: 90, why: 'Pre-emergent barriers typically last ~3 months. Due after 90 days.' },
  { name: 'POST_EM', label: 'Post-emergent herbicide', autoGdd: 0, autoMaxDays: 42, why: 'Follow-up spot spray check. Due after 42 days.' },
  { name: 'FUNG_INSECT', label: 'Fungicide / insecticide', autoGdd: 0, autoMaxDays: 28, why: 'Typical residual is 2–4 weeks. Due after 28 days.' },
  { name: 'AMENDMENT', label: 'Soil amendment (lime, gypsum, etc.)', autoGdd: 0, autoMaxDays: 180, why: 'Amendments are slow acting. Due after 180 days.' },
  { name: 'TOPDRESS', label: 'Topdressing / sand', autoGdd: 0, autoMaxDays: 120, why: 'Due after 120 days.' },
  { name: 'OTHER', label: 'Other', autoGdd: 0, autoMaxDays: 30, why: 'Due after 30 days.' },
];
export const categoryOf = name => name === 'IRON_BIO' ? CATEGORIES[2] : (CATEGORIES.find(c => c.name === name) || CATEGORIES[CATEGORIES.length - 1]);
/** Products sorted by brand (no brand last), then name. */
export const sortProducts = list => [...list].sort((a, b) => (!(a.brand || '').trim() - !(b.brand || '').trim())
  || (a.brand || '').toLowerCase().localeCompare((b.brand || '').toLowerCase()) || a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
export const productLabel = p => { const b = (p.brand || '').trim(); return b && !p.name.toLowerCase().startsWith(b.toLowerCase()) ? `${b} · ${p.name}` : p.name; };
/** Products matching every word of the query in brand, name, analysis or type. */
export function searchProducts(list, q) {
  const words = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
  const sorted = sortProducts(list);
  if (!words.length) return sorted;
  return sorted.filter(p => { const hay = `${p.brand || ''} ${p.name} ${p.npk || ''} ${categoryOf(p.category).label}`.toLowerCase(); return words.every(w => hay.includes(w)); });
}
export const RATE_UNITS = ['g/m²', 'kg/100 m²', 'kg total', 'mL/100 m²', 'L/100 m²', 'L total', 'kg/ha', 'L/ha'];

// ---------------- AppData helpers ----------------
export function emptyData() {
  return { version: 1, settings: { ...DEFAULT_SETTINGS }, primo: [], mows: [], inputs: [], water: [], notified: [], zones: [], products: [], plan: [] };
}
export function normalise(d) {
  const e = emptyData();
  const out = { ...e, ...(d || {}) };
  out.settings = { ...DEFAULT_SETTINGS, ...(d && d.settings || {}) };
  for (const k of ['primo', 'mows', 'inputs', 'water', 'zones', 'products', 'notified', 'plan']) if (!Array.isArray(out[k])) out[k] = [];
  return out;
}
/** Zones in use. A zone deleted in Settings stays in d.zones with removed = true, so its old logs keep their name and area. */
export function zoneList(d) { const z = d.zones.filter(x => !x.removed); return z.length ? z : [{ id: DEFAULT_ZONE_ID, name: 'Lawn', areaM2: d.settings.lawnAreaM2 }]; }
/** Logs need a zone name next to them: 2+ zones, or logs left over from a deleted one. */
export const showZoneNames = d => d.zones.length > 1;
export const isRemovedZone = (d, id) => d.zones.some(z => z.id === id && !!z.removed);
/** Deletes a zone: its logs stay in the history without counting for the other zones, and its planned items go. */
export function removeZone(d, id) {
  const all = d.zones.map(z => (z.id === id ? { ...z, removed: true } : z));
  const left = all.filter(z => !z.removed);
  if (!left.length || left.length === zoneList(d).length) return d;
  return { ...d, zones: all, plan: (d.plan || []).filter(p => p.zoneId !== id),
    settings: { ...d.settings, selectedZoneId: d.settings.selectedZoneId === id ? left[0].id : d.settings.selectedZoneId } };
}
export function currentZone(d) { const z = zoneList(d); return z.find(x => x.id === d.settings.selectedZoneId) || z[0]; }
export function multiZone(d) { return d.zones.filter(z => !z.removed).length > 1; }
export function zoneName(d, id) { return id === ALL_ZONES ? 'All zones' : (zoneList(d).find(z => z.id === id)?.name ?? (isRemovedZone(d, id) ? `${d.zones.find(z => z.id === id).name} (removed)` : '?')); }
export function totalArea(d) { return zoneList(d).reduce((a, z) => a + z.areaM2, 0); }
export function areaFor(d, zoneId) { return zoneId === ALL_ZONES ? totalArea(d) : (([...zoneList(d), ...d.zones].find(z => z.id === zoneId) || {}).areaM2 ?? totalArea(d)); }
export function forZone(d, z) {
  const multi = multiZone(d);
  const ok = id => id === ALL_ZONES || id === z.id || (!multi && !isRemovedZone(d, id));
  // A zone's own grass only counts with 2+ zones; a single lawn uses the GDD model in Settings.
  return { ...d, settings: { ...(multi ? zoneModel(d.settings, z) : d.settings), lawnAreaM2: z.areaM2 },
    primo: d.primo.filter(x => ok(x.zoneId ?? 0)), mows: d.mows.filter(x => ok(x.zoneId ?? 0)),
    inputs: d.inputs.filter(x => ok(x.zoneId ?? 0)), water: d.water.filter(x => ok(x.zoneId ?? 0)),
    plan: (d.plan || []).filter(x => ok(x.zoneId ?? 0)) };
}
// Trends/Logs view: ALL_ZONES = every entry across the whole lawn, otherwise one zone.
export function forView(d, id) {
  if (id !== ALL_ZONES || !showZoneNames(d)) return forZone(d, zoneList(d).find(z => z.id === id) || currentZone(d));
  return { ...d, allAreas: true, settings: { ...d.settings, lawnAreaM2: totalArea(d) } };
}
const maxBy = (arr, f) => arr.reduce((b, x) => (b == null || f(x) > f(b) ? x : b), null);
export const latest = arr => maxBy(arr, x => x.date);

// ---------------- GDD engine ----------------
export const Src = { ACTUAL: 'ACTUAL', FORECAST: 'FORECAST', NORMAL: 'NORMAL' };
export const ZONES = {
  NONE: { label: 'No application logged', detail: 'Log your first PGR application to start tracking.', color: '#9E9E9E' },
  BUILDING: { label: 'Taking effect', detail: 'Regulation is building after the application.', color: '#66BB6A' },
  PEAK: { label: 'Peak suppression', detail: 'Growth regulation is at or near its strongest.', color: '#2E7D32' },
  SOON: { label: 'Reapply soon', detail: 'Suppression is starting to wane. Plan your next application.', color: '#F9A825' },
  PAUSED: { label: 'Paused: not growing', detail: 'The grass is barely growing, so PGR can wait. Reminders start again when growth returns.', color: '#5C7A99' },
  DUE: { label: 'Reapply now', detail: "You've reached the reapplication interval.", color: '#EF6C00' },
  OVERDUE: { label: 'Overdue: rebound risk', detail: 'Past the interval. Growth can rebound above untreated levels.', color: '#D32F2F' },
};
/** PGR is paused while the 14-day average growth potential is below this (%), the app's "Dormant" level. */
export const PGR_MIN_GP = 10;
export const dailyGdd = (tMax, tMin, base) => Math.max(0, (tMax + tMin) / 2 - base);
const leapIdx = s => { const t = Date.UTC(2000, +s.slice(5, 7) - 1, +s.slice(8, 10)); return Math.round((t - Date.UTC(2000, 0, 1)) / DAY) + 1; };

/**
 * GDD maths for one base temperature. cool = cool-season grass (growth potential curve). Zones can use different grass
 * models: forSettings() returns a sibling engine for another base, sharing the same weather, and cycle / projection /
 * history / regulationOutlook switch to the right sibling automatically from the data's settings.
 */
export class Engine {
  constructor(wx, base, today, cool, siblings) {
    if (base && typeof base === 'object') { cool = coolSeason(base); base = base.baseTempC; } // new Engine(wx, settings, today)
    this.base = base; this.today = today; this.cool = cool ?? base < 5; this.wx = wx;
    this.siblings = siblings || new Map();
    this.siblings.set(`${this.base}|${this.cool}`, this);
    this.byDate = new Map();
    for (const d of (wx && wx.archive) || []) this.byDate.set(d.date, d);
    for (const d of (wx && wx.recent) || []) if (d.tMax != null && d.tMin != null) this.byDate.set(d.date, d);
    const rec = ((wx && wx.recent) || []).filter(d => d.tMax != null);
    this.forecastEnd = rec.length ? rec[rec.length - 1].date : null;
    this.hasWeather = this.byDate.size > 0;
    const sG = new Float64Array(367), sX = new Float64Array(367), sN = new Float64Array(367), sR = new Float64Array(367), cnt = new Int32Array(367);
    for (const d of (wx && wx.archive) || []) {
      if (d.tMax == null || d.tMin == null) continue;
      const i = leapIdx(d.date);
      sG[i] += dailyGdd(d.tMax, d.tMin, base); sX[i] += d.tMax; sN[i] += d.tMin; sR[i] += d.rain || 0; cnt[i]++;
    }
    let filled = 0; for (let i = 1; i <= 366; i++) if (cnt[i] > 0) filled++;
    this.hasNormals = filled > 300;
    this.nGdd = new Float64Array(367); this.nMax = new Float64Array(367); this.nMin = new Float64Array(367); this.nRain = new Float64Array(367);
    if (this.hasNormals) {
      for (let i = 1; i <= 366; i++) {
        let g = 0, x = 0, n = 0, r = 0, c = 0;
        for (let k = -7; k <= 7; k++) {
          let j = i + k; if (j < 1) j += 366; if (j > 366) j -= 366;
          if (cnt[j] > 0) { g += sG[j] / cnt[j]; x += sX[j] / cnt[j]; n += sN[j] / cnt[j]; r += sR[j] / cnt[j]; c++; }
        }
        if (c > 0) { this.nGdd[i] = g / c; this.nMax[i] = x / c; this.nMin[i] = n / c; this.nRain[i] = r / c; }
      }
    }
    this._cache = new Map(); this._slow = new Map();
  }
  /** Engine for another grass model (same weather). */
  forModel(base, cool) {
    if (base === this.base && cool === this.cool) return this;
    const k = `${base}|${cool}`;
    let e = this.siblings.get(k);
    if (!e) e = new Engine(this.wx, base, this.today, cool, this.siblings);
    return e;
  }
  forSettings(s) { return this.forModel(s.baseTempC, coolSeason(s)); }
  day(d) {
    let v = this._cache.get(d);
    if (v) return v;
    const w = this.byDate.get(d);
    if (w && w.tMax != null && w.tMin != null) {
      v = { date: d, tMax: w.tMax, tMin: w.tMin, gdd: dailyGdd(w.tMax, w.tMin, this.base), src: d < this.today ? Src.ACTUAL : Src.FORECAST, rain: w.rain ?? null, et0: w.et0 ?? null, soil: w.soil ?? null, cool: this.cool,
        code: w.code ?? null, rainProb: w.rainProb ?? null, wind: w.wind ?? null, gust: w.gust ?? null, windDir: w.windDir ?? null };
    } else {
      const i = leapIdx(d);
      v = this.hasNormals ? { date: d, tMax: this.nMax[i], tMin: this.nMin[i], gdd: this.nGdd[i], src: Src.NORMAL, rain: this.nRain[i], et0: null, soil: null, cool: this.cool }
        : { date: d, tMax: null, tMin: null, gdd: 0, src: Src.NORMAL, rain: null, et0: null, soil: null, cool: this.cool };
    }
    this._cache.set(d, v);
    return v;
  }
  /** 10-year average for a calendar day, or null without normals. */
  normalDay(d) {
    if (!this.hasNormals) return null;
    const i = leapIdx(d);
    return { date: d, tMax: this.nMax[i], tMin: this.nMin[i], gdd: this.nGdd[i], rain: this.nRain[i] };
  }
  range(from, toIncl) { const out = []; for (let d = from; d <= toIncl; d = addDays(d, 1)) out.push(this.day(d)); return out; }
  gddBetween(from, toIncl) { if (toIncl < from) return 0; let s = 0; for (const v of this.range(from, toIncl)) s += v.gdd; return s; }
  dateReaching(start, target, limit = 730) {
    if (!this.hasWeather) return null;
    let cum = 0, d = start;
    for (let i = 0; i < limit; i++) { const v = this.day(d); cum += v.gdd; if (cum >= target) return { date: d, src: v.src }; d = addDays(d, 1); }
    return null;
  }
  /** True when the grass is barely growing on a day (average growth potential of that day and the 13 before it). */
  slowGrowth(d) {
    let v = this._slow.get(d);
    if (v === undefined) {
      const g = this.range(addDays(d, -13), d).map(gp).filter(x => x != null);
      v = g.length > 0 && g.reduce((a, b) => a + b, 0) / g.length < PGR_MIN_GP;
      this._slow.set(d, v);
    }
    return v;
  }
  cycle(data) {
    { const e = this.forSettings(data.settings); if (e !== this) return e.cycle(data); }
    const s = data.settings;
    const last = latest(data.primo);
    if (!last) return { last: null, gddSince: 0, threshold: s.reapplyGdd, predicted: null, predictedSrc: null, zone: 'NONE', fraction: 0, paused: false };
    const since = this.gddBetween(last.date, this.today);
    let pred = this.dateReaching(last.date, s.reapplyGdd);
    const f = s.reapplyGdd > 0 ? since / s.reapplyGdd : 0;
    const warn = s.warnPercent / 100;
    // Near or past the interval while the grass is barely growing: wait until growth returns.
    const paused = f >= warn && this.slowGrowth(this.today);
    if (pred && (paused || pred.date > this.today)) {
      if (this.hasNormals) {
        let d = pred.date > this.today ? pred.date : this.today;
        for (let i = 0; i < 300 && this.slowGrowth(d); i++) d = addDays(d, 1);
        pred = { date: d, src: this.day(d).src };
      } else if (paused) pred = null;
    }
    const zone = paused ? 'PAUSED' : f >= 1.15 ? 'OVERDUE' : f >= 1 ? 'DUE' : f >= warn ? 'SOON' : f >= 0.45 ? 'PEAK' : 'BUILDING';
    return { last, gddSince: since, threshold: s.reapplyGdd, predicted: pred && pred.date, predictedSrc: pred && pred.src, zone, fraction: f, paused };
  }
  projection(data, days) {
    { const e = this.forSettings(data.settings); if (e !== this) return e.projection(data, days); }
    const s = data.settings;
    const last = latest(data.primo);
    let cum = last ? this.gddBetween(last.date, addDays(this.today, -1)) : 0;
    const out = [];
    for (const v of this.range(this.today, addDays(this.today, days))) {
      if (cum >= s.reapplyGdd && out.length === 0 && !this.slowGrowth(v.date)) cum = 0;
      cum += v.gdd;
      const re = s.reapplyGdd > 0 && cum >= s.reapplyGdd && !this.slowGrowth(v.date);
      out.push({ date: v.date, cum, src: v.src, reapply: re });
      if (re) cum = 0;
    }
    return out;
  }
  history(data, from, toIncl) {
    { const e = this.forSettings(data.settings); if (e !== this) return e.history(data, from, toIncl); }
    const apps = data.primo.map(p => p.date).sort();
    let firstNeeded = null; for (const a of apps) if (a <= from) firstNeeded = a;
    let cum = firstNeeded ? this.gddBetween(firstNeeded, addDays(from, -1)) : null;
    const set = new Set(apps);
    return this.range(from, toIncl).map(v => { if (set.has(v.date)) cum = 0; if (cum != null) cum += v.gdd; return [v, cum]; });
  }
  due(e) {
    const start = e.date;
    const elapsed = daysBetween(start, this.today);
    if (e.reminderMode === ReminderMode.MANUAL) {
      if (!(e.intervalDays > 0)) return null;
      return { entry: e, date: addDays(start, e.intervalDays), progress: elapsed / e.intervalDays, basis: `Every ${e.intervalDays} days` };
    }
    if (e.reminderMode === ReminderMode.AUTO) {
      const cat = categoryOf(e.category);
      const cap = e.intervalDays > 0 ? e.intervalDays : cat.autoMaxDays;
      const capDate = addDays(start, cap);
      if (cat.autoGdd > 0 && this.hasWeather) {
        const since = this.gddBetween(start, this.today);
        const g = this.dateReaching(start, cat.autoGdd);
        const date = !g || g.date > capDate ? capDate : g.date;
        return { entry: e, date, progress: Math.max(since / cat.autoGdd, elapsed / cap), basis: `Auto: ${Math.trunc(since)} of ${cat.autoGdd} GDD (max ${cap} days)` };
      }
      return { entry: e, date: capDate, progress: elapsed / cap, basis: `Auto: every ${cap} days` };
    }
    return null;
  }
  activeDues(data) {
    if (data.allAreas) { // every zone's own next due date
      const byId = new Map();
      for (const z of zoneList(data)) for (const d of this.activeDues(forZone({ ...data, allAreas: false }, z))) byId.set(d.entry.id, d);
      return [...byId.values()].sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
    }
    const groups = new Map();
    for (const e of data.inputs) { const k = (e.product || '').trim().toLowerCase(); const g = groups.get(k); if (!g || e.date > g.date) groups.set(k, e); }
    return [...groups.values()].filter(e => e.reminderMode !== ReminderMode.NONE && !e.reminderDone)
      .map(e => this.due(e)).filter(Boolean).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
  }
  regulationOutlook(data, days) {
    { const e = this.forSettings(data.settings); if (e !== this) return e.regulationOutlook(data, days); }
    const s = data.settings;
    const proj = this.projection(data, days);
    const last = latest(data.primo);
    const dayVals = this.range(this.today, addDays(this.today, days));
    const starts = [];
    if (last) {
      const before = this.gddBetween(last.date, addDays(this.today, -1));
      starts.push(-before);
      if (before >= s.reapplyGdd && !this.slowGrowth(this.today)) starts.push(0);
    }
    let cum = 0;
    return dayVals.map((v, i) => {
      cum += v.gdd;
      const reg = starts.length ? Math.max(...starts.map(st => regulationAt(cum - st, s.reapplyGdd))) : 0;
      if (proj[i] && proj[i].reapply) starts.push(cum);
      return [v, reg * 100];
    });
  }
  avgDailyGdd(lastDays) {
    const r = this.range(addDays(this.today, -lastDays), addDays(this.today, -1));
    return r.length ? r.reduce((a, v) => a + v.gdd, 0) / r.length : 0;
  }
  avgGp(lastDays) {
    const g = this.range(addDays(this.today, -lastDays), addDays(this.today, -1)).map(gp).filter(x => x != null);
    return g.length ? g.reduce((a, b) => a + b, 0) / g.length : 0;
  }
  nBudget(data) {
    const s = data.settings;
    const y = +this.today.slice(0, 4);
    const m = nSeasonMonth(s);
    let start = `${y}-${String(m).padStart(2, '0')}-01`;
    if (start > this.today) start = `${y - 1}-${String(m).padStart(2, '0')}-01`;
    const end = addDays(`${+start.slice(0, 4) + 1}${start.slice(4)}`, -1);
    const season = data.inputs.filter(e => e.date >= start && e.date <= this.today && !isRemovedZone(data, e.zoneId ?? 0));
    // All areas: weight each entry by the share of the lawn it covered, so the figure is per 100 m² of the whole lawn.
    const share = e => (data.allAreas ? areaFor(data, e.zoneId ?? 0) / totalArea(data) : 1);
    const applied = season.reduce((a, e) => { const area = areaFor(data, e.zoneId ?? 0); return a + (nPer100(e, area) || 0) * share(e); }, 0);
    const missing = season.filter(e => isFertiliser(e) && parseN(e.npk) == null).length;
    const target = s.nTargetKgPer100m2 > 0 ? s.nTargetKgPer100m2 : DEFAULT_N_TARGET;
    const gpSum = arr => arr.reduce((a, v) => a + (gp(v) || 0), 0);
    const soFar = gpSum(this.range(start, this.today)), rest = gpSum(this.range(addDays(this.today, 1), end));
    const frac = soFar + rest > 0 ? soFar / (soFar + rest) : 0;
    const expected = target * frac;
    const status = applied > target ? 'Over the yearly target' : applied < expected - 0.15 * target ? 'Behind pace'
      : applied > expected + 0.15 * target ? 'Ahead of pace' : 'On track';
    return { seasonStart: start, applied, target, defaultTarget: !(s.nTargetKgPer100m2 > 0), expectedByNow: expected, missingNpk: missing, fraction: target > 0 ? applied / target : 0, status };
  }
  soilTiming(latitude) {
    const south = latitude < 0;
    const m = +this.today.slice(5, 7);
    const inR = (a, b) => m >= a && m <= b;
    const spring = south ? inR(7, 11) : inR(1, 5);
    const autumn = south ? inR(2, 5) : inR(8, 11);
    const days = this.range(addDays(this.today, -60), addDays(this.today, 14)).filter(d => d.soil != null);
    if (days.length < 5) return null;
    const mean5 = i => { const sl = days.slice(Math.max(0, i - 4), i + 1); return sl.reduce((a, d) => a + d.soil, 0) / sl.length; };
    let now = -1; days.forEach((d, i) => { if (d.date <= this.today) now = i; });
    if (now < 0) return null;
    const cur = mean5(now);
    const yr = this.today.slice(0, 4);
    if (spring) {
      let cross = null; for (let i = 4; i < days.length; i++) if (mean5(i) >= 13) { cross = i; break; }
      if (cross == null) return { title: 'Spring pre-emergent', body: `Soil is ${num(cur, 0)}°C (5-day avg). Summer grass starts germinating once soil holds above 13°C, so get pre-emergent down before then.`, alertKey: null, active: false };
      if (days[cross].date > this.today) return { title: 'Spring pre-emergent: apply soon', body: `Soil is forecast to reach a 13°C average around ${fmt.pretty(days[cross].date)}. Apply summer grass pre-emergent in the next few days.`, alertKey: `preem-spring-${yr}`, active: true };
      if (cur < 18) return { title: 'Spring pre-emergent window open', body: `Soil has averaged above 13°C since ${fmt.dmy(days[cross].date)}. Summer grass is germinating: apply pre-emergent now if you haven't.`, alertKey: `preem-spring-${yr}`, active: true };
      return { title: 'Spring pre-emergent window closing', body: `Soil is ${num(cur, 0)}°C. Pre-emergent applied now will miss early germination; consider post-emergent control instead.`, alertKey: null, active: false };
    }
    if (autumn) {
      if (cur > 21) return { title: 'Autumn window approaching', body: `Soil is ${num(cur, 0)}°C. When it drops below 21°C it's time for spring dead spot preventative fungicide and winter grass (Poa) pre-emergent.`, alertKey: null, active: false };
      if (cur >= 15) return { title: 'Autumn window open', body: `Soil is ${num(cur, 0)}°C (21→15°C window). Apply spring dead spot preventative and winter grass pre-emergent now.`, alertKey: `autumn-${yr}`, active: true };
      return { title: 'Autumn window closing', body: `Soil is ${num(cur, 0)}°C. Couch is heading into dormancy.`, alertKey: null, active: false };
    }
    return null;
  }
}

/** Trinexapac-ethyl regulation shape vs GDD since application (1 = peak, negative = rebound). */
export function regulationAt(gdd, interval) {
  if (gdd < 0 || interval <= 0) return 0;
  const p = interval / 1.3, e = 1.8 * p, r = 2.5 * p;
  if (gdd <= p) return Math.sin(Math.PI / 2 * Math.sqrt(gdd / p));
  if (gdd <= e) return Math.cos(Math.PI / 2 * (gdd - p) / (e - p));
  if (gdd <= r) return -0.2 * Math.sin(Math.PI * (gdd - e) / (r - e));
  return 0;
}
export function growthLabel(avg) { return avg < 1 ? 'Dormant / no growth' : avg < 4 ? 'Slow growth' : avg < 10 ? 'Active growth' : 'Rapid growth'; }
export const clamp01 = v => Math.min(1, Math.max(0, v));

// ---------------- growth potential, N, cost ----------------
/** Gelernter & Stowell 2005. Warm-season: best at 31°C mean (var 7). Cool-season: best at 20°C (var 5.5). */
export const GP_WARM_OPT = 31, GP_COOL_OPT = 20;
export const growthPotential = (tMean, cool = false) => (cool
  ? Math.exp(-0.5 * ((tMean - GP_COOL_OPT) / 5.5) ** 2) : Math.exp(-0.5 * ((tMean - GP_WARM_OPT) / 7) ** 2)) * 100;
export const gp = v => (v.tMax != null && v.tMin != null ? growthPotential((v.tMax + v.tMin) / 2, !!v.cool) : null);
export function gpLabel(g) { return g < 10 ? 'Dormant' : g < 30 ? 'Slow growth' : g < 60 ? 'Moderate growth' : g < 85 ? 'Strong growth' : 'Optimal growth'; }
/** Nitrogen % from an analysis: "32-0-5" -> 32, "6% Fe + 7.2% N" -> 7.2, "46" -> 46. Other text (e.g. "6.3% Fe", "MCPA 150 g/L") -> null. */
export function parseN(npk) {
  const t = String(npk || '').trim();
  let m = /^~?\s*(\d+(?:\.\d+)?)\s*-\s*\d/.exec(t); if (m) return parseFloat(m[1]);
  m = /(\d+(?:\.\d+)?)\s*%\s*N\b/.exec(t); if (m) return parseFloat(m[1]);
  m = /\bN\s*:?\s*(\d+(?:\.\d+)?)\s*%/.exec(t); if (m) return parseFloat(m[1]);
  m = /^(\d+(?:\.\d+)?)\s*%?$/.exec(t); return m ? parseFloat(m[1]) : null;
}
export function productKgPer100(rate, unit, area) {
  switch (unit) {
    case 'g/m²': return rate * 0.1;
    case 'kg/100 m²': return rate;
    case 'kg total': return area > 0 ? rate / area * 100 : null;
    case 'mL/100 m²': return rate / 1000;
    case 'L/100 m²': return rate;
    case 'L total': return area > 0 ? rate / area * 100 : null;
    case 'kg/ha': case 'L/ha': return rate / 100;
    default: return null;
  }
}
/** "kg" or "L": what a rate unit measures. */
export function rateMeasure(unit) { return /^m?L/.test(unit) ? 'L' : 'kg'; }
/** An amount in kg or L, shown in g or mL under 1. */
export function fmtAmount(qty, measure) {
  if (qty < 1) return `${num(qty * 1000, qty < 0.01 ? 1 : 0)} ${measure === 'L' ? 'mL' : 'g'}`;
  return `${num(qty, qty < 10 ? 2 : 1)} ${measure}`;
}
/**
 * Product needed for each zone at a rate, plus the total. "kg total" / "L total" is split across the zones by area.
 * zones: [{ name, areaM2 }]. product (optional) adds cost and packs from its price and pack size.
 */
export function productNeeded(rate, unit, zones, product) {
  const area = zones.reduce((a, z) => a + (z.areaM2 || 0), 0);
  if (!(rate > 0) || !(area > 0)) return null;
  const per = productKgPer100(rate, unit, area);
  if (per == null) return null;
  const measure = rateMeasure(unit);
  const unitCost = product && product.price > 0 && product.packSize > 0 ? product.price / product.packSize : null;
  const rows = zones.map(z => { const qty = per * (z.areaM2 || 0) / 100; return { name: z.name, areaM2: z.areaM2 || 0, qty, cost: unitCost != null ? qty * unitCost : null }; });
  const qty = per * area / 100;
  const packs = product && product.packSize > 0 && (product.packUnit || 'kg') === measure ? qty / product.packSize : null;
  return { measure, rows, total: { areaM2: area, qty, cost: unitCost != null ? qty * unitCost : null }, packs, packSize: packs != null ? product.packSize : null };
}
export function nPer100(e, area) { const n = parseN(e.npk); if (n == null) return null; const p = productKgPer100(e.rate, e.rateUnit, area); return p == null ? null : p * n / 100; }
export function isFertiliser(e) { const c = categoryOf(e.category).name; return c === 'FERT_GRANULAR' || c === 'FERT_LIQUID'; }
export function inputCost(e, p, area) {
  if (!p || !(p.price > 0) || !(p.packSize > 0)) return null;
  const per = productKgPer100(e.rate, e.rateUnit, area);
  if (per == null) return null;
  return per * area / 100 * p.price / p.packSize;
}

// ---------------- product stock ----------------
// Same rules as the Android app (gdd/Stock.kt). A product's stock is the amount counted at its last stocktake
// (stockQty on stockDate, stockAt = epoch ms) less what every later log used. "Bought more" adds to stockQty without
// moving the date, so editing or deleting a log puts the product back by itself.
export const StockStatus = { OK: 'OK', LOW: 'LOW', OUT: 'OUT' };
const STATUS_ORDER = { OUT: 0, LOW: 1, OK: 2 };
/** True when a log made on date with id came after the product's last stocktake. */
export function countsLog(p, date, id) {
  const sd = p.stockDate || '';
  return date > sd || (date === sd && Math.floor(Number(id) / 1000) > (p.stockAt || 0));
}
const packUnitOf = p => p.packUnit || 'kg';
/** Product an input log used, in the product's pack unit (kg or L), or null if the units don't match. */
export function inputUse(e, p, d) {
  const area = areaFor(d, e.zoneId ?? ALL_ZONES);
  const per = productKgPer100(e.rate, e.rateUnit, area);
  if (per == null || rateMeasure(e.rateUnit) !== packUnitOf(p)) return null;
  return per * area / 100;
}
/** PGR a PGR log used, in L (null if the PGR product isn't counted in L). */
export function pgrUse(a, p) { return packUnitOf(p) !== 'L' ? null : a.rateMlPer100m2 * a.areaM2 / 100 / 1000; }
export const isPgrProduct = (d, p) => !!d.settings.pgrProductId && String(d.settings.pgrProductId) === String(p.id);
const newest = arr => arr.reduce((b, x) => (!b || x.date > b.date || (x.date === b.date && x.id > b.id) ? x : b), null);
/** Amount one application normally takes: the usual rate over the whole lawn, else the last log's amount. */
export function oneApplication(p, d) {
  if (isPgrProduct(d, p)) {
    const last = newest(d.primo); const q = last ? pgrUse(last, p) : null;
    if (q > 0) return q;
    const rate = d.settings.defaultRateMl;
    return rate > 0 && packUnitOf(p) === 'L' ? rate * totalArea(d) / 100 / 1000 : null;
  }
  if (p.rate > 0 && rateMeasure(p.rateUnit) === packUnitOf(p)) {
    const per = productKgPer100(p.rate, p.rateUnit, totalArea(d));
    if (per != null) return per * totalArea(d) / 100;
  }
  const last = newest(d.inputs.filter(e => String(e.productId) === String(p.id)));
  const q = last ? inputUse(last, p, d) : null;
  return q > 0 ? q : null;
}
/** Stock on hand for a tracked product (null when not tracked). d = all logs, not one zone's view. */
export function stockOf(p, d) {
  if (!p || !p.stockTracked) return null;
  let used = 0, unknown = 0;
  for (const e of d.inputs) if (String(e.productId) === String(p.id) && countsLog(p, e.date, e.id)) {
    const q = inputUse(e, p, d); if (q == null) unknown++; else used += q;
  }
  if (isPgrProduct(d, p)) for (const a of d.primo) if (countsLog(p, a.date, a.id)) {
    const q = pgrUse(a, p); if (q == null) unknown++; else used += q;
  }
  const left = (p.stockQty || 0) - used;
  const auto = !(p.lowStockAt > 0);
  const warnAt = auto ? (oneApplication(p, d) || 0) : p.lowStockAt;
  const status = left <= 1e-9 ? StockStatus.OUT : left < warnAt ? StockStatus.LOW : StockStatus.OK;
  return { left, used, unknown, warnAt, autoWarn: auto, status };
}
/** Tracked products with low ones first (out, then low, then the rest by name). */
export function shedList(d) {
  return d.products.map(p => [p, stockOf(p, d)]).filter(x => x[1])
    .sort((a, b) => STATUS_ORDER[a[1].status] - STATUS_ORDER[b[1].status] || a[0].name.toLowerCase().localeCompare(b[0].name.toLowerCase()));
}
/** Notification key: once per product per stock level reached (changes when stock is bought or counted again). */
export function stockAlertKey(p, s) { return `stock-${p.id}-${s.status.toLowerCase()}-${p.stockDate || ''}-${(p.stockQty || 0).toFixed(3)}`; }
/** Sets the stock to what was counted in the shed just now (local date + time). */
export function stocktake(p, qty, now = new Date()) {
  const pad = n => String(n).padStart(2, '0');
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return { ...p, stockTracked: true, stockQty: Math.max(0, qty), stockDate: date, stockAt: now.getTime() };
}
/** Adds stock just bought (the stocktake date stays, so earlier logs still count). */
export function boughtMore(p, qty) { return !p.stockTracked || !p.stockDate ? stocktake(p, qty) : { ...p, stockQty: (p.stockQty || 0) + qty }; }
/** Products coming due (dueEntries = input logs with a reminder coming up) or the PGR that can't cover their next application. */
export function runningLow(d, dueEntries) {
  const out = [];
  for (const e of dueEntries) {
    const p = d.products.find(x => String(x.id) === String(e.productId));
    if (!p || out.some(o => o.product.id === p.id)) continue;
    const s = stockOf(p, d); if (!s) continue;
    const need = inputUse(e, p, d); if (need == null) continue;
    if (s.left < need - 1e-9) out.push({ product: p, left: Math.max(0, s.left), need });
  }
  const pg = d.products.find(p => isPgrProduct(d, p));
  if (pg && !out.some(o => o.product.id === pg.id)) {
    const s = stockOf(pg, d); const need = oneApplication(pg, d);
    if (s && need != null && s.left < need - 1e-9) out.push({ product: pg, left: Math.max(0, s.left), need });
  }
  return out;
}

// ---------------- spray conditions ----------------
export const Light = {
  GREEN: { id: 'GREEN', label: 'Good', rank: 0, color: '#2E7D32' },
  AMBER: { id: 'AMBER', label: 'Marginal', rank: 1, color: '#F9A825' },
  RED: { id: 'RED', label: 'Poor', rank: 2, color: '#D32F2F' },
  NONE: { id: 'NONE', label: 'No data', rank: -1, color: '#9E9E9E' },
};
export function deltaT(t, rh) {
  const tw = t * Math.atan(0.151977 * Math.sqrt(rh + 8.313659)) + Math.atan(t + rh) - Math.atan(rh - 1.676331) +
    0.00391838 * rh ** 1.5 * Math.atan(0.023101 * rh) - 4.686035;
  return t - tw;
}
export function rateHour(h, next, s) {
  const reasons = []; let level = Light.GREEN;
  const bump = (l, why) => { reasons.push(why); if (l.rank > level.rank) level = l; };
  const dt = h.temp != null && h.rh != null ? deltaT(h.temp, h.rh) : null;
  const maxW = s.maxWindKmh;
  if (h.wind != null) {
    const w = h.wind;
    if (w > maxW) bump(Light.RED, `Wind ${Math.trunc(w)} km/h: drift risk`);
    else if (w > maxW * 0.75) bump(Light.AMBER, `Breezy (${Math.trunc(w)} km/h)`);
    else if (w < 3) bump(Light.AMBER, 'Near calm: possible inversion, spray can hang and drift');
  }
  if (h.gust != null) {
    if (h.gust > maxW * 1.6) bump(Light.RED, `Gusts to ${Math.trunc(h.gust)} km/h`);
    else if (h.gust > maxW * 1.3) bump(Light.AMBER, `Gusty (to ${Math.trunc(h.gust)} km/h)`);
  }
  if (dt != null) {
    if (dt > 10) bump(Light.RED, `Delta T ${dt.toFixed(1)}: droplets evaporate fast`);
    else if (dt > 8) bump(Light.AMBER, `Delta T ${dt.toFixed(1)}: getting dry, use coarser droplets`);
    else if (dt < 2 && (h.wind ?? 99) < 6) bump(Light.AMBER, `Delta T ${dt.toFixed(1)} and still air: inversion likely`);
  }
  const rain = h.rain || 0, prob = h.rainProb || 0;
  if (rain >= 0.5 || prob >= 60) bump(Light.RED, `Rain likely (${Math.trunc(prob)}%)`);
  else if (prob >= 30) bump(Light.AMBER, `Chance of rain ${Math.trunc(prob)}%`);
  if (next.some(n => (n.rain || 0) >= 1 || (n.rainProb || 0) >= 50)) bump(Light.AMBER, 'Rain possible within 3 h after: may wash off');
  if (h.temp != null) {
    if (h.temp >= 35) bump(Light.RED, `${Math.trunc(h.temp)}°C: too hot for liquids`);
    else if (h.temp >= 30) bump(Light.AMBER, `${Math.trunc(h.temp)}°C: burn risk with liquid fertiliser`);
  }
  if (h.wind == null && dt == null && h.rainProb == null) level = Light.NONE;
  return { hour: h, time: h.time, deltaT: dt, light: level, reasons };
}
/** nowLocal = "YYYY-MM-DDTHH:mm" at the lawn. */
export function sprayWindows(wx, s, days = 7, nowLocal) {
  const hours = (wx && wx.hourly) || [];
  if (!hours.length) return [];
  const sorted = [...hours].sort((a, b) => a.time.localeCompare(b.time));
  const idx = new Map(sorted.map((h, i) => [h.time, i]));
  const out = [];
  const today = nowLocal.slice(0, 10);
  for (let d = 0; d < days; d++) {
    const date = addDays(today, d);
    for (const am of [true, false]) {
      const st = am ? s.amStartMin : s.pmStartMin, en = am ? s.amEndMin : s.pmEndMin;
      if (en <= st) continue;
      const rated = [];
      for (let hr = Math.floor(st / 60); hr <= Math.floor((en - 1) / 60); hr++) {
        const key = `${date}T${String(hr).padStart(2, '0')}:00`;
        const i = idx.get(key); if (i == null) continue;
        rated.push(rateHour(sorted[i], sorted.slice(Math.min(i + 1, sorted.length), Math.min(i + 4, sorted.length)), s));
      }
      const valid = rated.filter(r => r.light !== Light.NONE);
      const light = valid.length ? valid.reduce((a, r) => (r.light.rank > a.rank ? r.light : a), Light.GREEN) : Light.NONE;
      const endT = `${addDays(date, Math.floor(en / 1440))}T${String(Math.floor(en / 60) % 24).padStart(2, '0')}:${String(en % 60).padStart(2, '0')}`;
      const reasons = [...new Set(valid.flatMap(r => r.reasons))];
      const ws = rated.map(r => r.hour.wind).filter(x => x != null), gs = rated.map(r => r.hour.gust).filter(x => x != null);
      out.push({ date, morning: am, startMin: st, endMin: en, light, hours: rated, reasons, passed: endT < nowLocal,
        maxWind: ws.length ? Math.max(...ws) : null, maxGust: gs.length ? Math.max(...gs) : null, label: `${fmtMin(st)}–${fmtMin(en)}` });
    }
  }
  return out;
}
export const nextGood = ws => ws.find(w => !w.passed && w.light === Light.GREEN) || null;

// ---------------- heat and frost stress (port of gdd/Stress.kt) ----------------
/** Kinds of application to hold off on before hot or frosty days. */
export const Hold = {
  PGR: { id: 'PGR', label: 'PGR', frost: true, key: 'pgrHeatC' },
  HERBICIDE: { id: 'HERBICIDE', label: 'herbicide', frost: true, key: 'herbHeatC' },
  LIQUID: { id: 'LIQUID', label: 'liquid fertiliser', frost: true, key: 'liquidHeatC' },
  GRANULAR: { id: 'GRANULAR', label: 'granular fertiliser', frost: false, key: 'granularHeatC' },
};
const HOLDS = [Hold.PGR, Hold.HERBICIDE, Hold.LIQUID, Hold.GRANULAR];
/**
 * Herbicide labels warn against spraying stressed turf in hot weather, the PGR label against stressed or dormant turf,
 * and foliar N and iron burn in the heat. Stress on the day of application or the 2 days after counts.
 * Cool-season grasses get heat limits 4°C lower.
 */
export const Stress = {
  AFTER_DAYS: 2, COOL_OFFSET: 4,
  heatLimit: (h, s, cool) => (s[h.key] ?? DEFAULT_SETTINGS[h.key]) - (cool ? 4 : 0),
  rate(date, tMax, tMin, s, cool) {
    const hot = HOLDS.filter(h => tMax != null && tMax >= Stress.heatLimit(h, s, cool));
    const frosty = tMin != null && tMin <= (s.frostC ?? DEFAULT_SETTINGS.frostC);
    const holds = HOLDS.filter(h => hot.includes(h) || (frosty && h.frost));
    return holds.length ? { date, tMax, tMin, heat: hot.length > 0, frost: frosty, holds } : null;
  },
  /** Stress days from today to the end of the forecast (at most `days` days). */
  forecast(engine, s, days = 14) {
    if (!engine.hasWeather) return [];
    const e = engine.forSettings(s);
    if (!e.forecastEnd) return [];
    const last = e.forecastEnd < addDays(e.today, days - 1) ? e.forecastEnd : addDays(e.today, days - 1);
    if (last < e.today) return [];
    return e.range(e.today, last).filter(d => d.src !== Src.NORMAL).map(d => Stress.rate(d.date, d.tMax, d.tMin, s, e.cool)).filter(Boolean);
  },
  /** The first stress day that holds h on date or the days after. */
  clash: (h, date, days) => days.find(d => d.holds.includes(h) && d.date >= date && d.date <= addDays(date, Stress.AFTER_DAYS)) || null,
  /** First day from `from` whose application window is clear, up to `end`. */
  nextClear(h, from, days, end) {
    if (!end) return null;
    for (let d = from; d <= end; d = addDays(d, 1)) if (!Stress.clash(h, d, days)) return d;
    return null;
  },
  /** clashes() for every zone, with zones that share one merged: [{ ...clash, zones: [names] }] (empty names = whole lawn). */
  clashesAll(engine, all) {
    const zs = zoneList(all), by = new Map();
    for (const z of zs) {
      const data = forZone(all, z);
      for (const c of Stress.clashes(engine, data, Stress.forecast(engine, data.settings))) {
        const k = [c.hold.id, c.what, c.due, c.day.date, c.nextClear].join('|');
        if (!by.has(k)) by.set(k, { ...c, zones: [] });
        const o = by.get(k); if (!o.zones.includes(z.name)) o.zones.push(z.name);
      }
    }
    return [...by.values()].map(c => (c.zones.length === zs.length ? { ...c, zones: [] } : c)).sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
  },
  /** Which hold applies to an input log, or null when it isn't affected. */
  holdOf(category, form) {
    const c = categoryOf(category).name;
    if (c === 'POST_EM') return Hold.HERBICIDE;
    if (c === 'IRON' || c === 'FERT_LIQUID') return Hold.LIQUID;
    if (c === 'FERT_GRANULAR') return form === InputForm.LIQUID ? Hold.LIQUID : Hold.GRANULAR;
    return null;
  },
  list(holds) { const l = holds.map(h => h.label); return l.length <= 1 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]; },
  why(d) { const w = []; if (d.heat && d.tMax != null) w.push(`${Math.round(d.tMax)}°C high`); if (d.frost && d.tMin != null) w.push(`${Math.round(d.tMin)}°C low (frost)`); return w.join(', '); },
  /** PGR and input due dates (in the next 14 days) that clash with a stress day. */
  clashes(engine, data, days) {
    if (!days.length) return [];
    const e = engine.forSettings(data.settings);
    const today = e.today, horizon = addDays(today, 13);
    const end = e.forecastEnd ? addDays(e.forecastEnd, -Stress.AFTER_DAYS) : null;
    const out = [];
    const check = (h, what, date) => {
      if (!date || date > horizon) return;
      const due = date < today ? today : date;
      const c = Stress.clash(h, due, days);
      if (c) out.push({ hold: h, what, due, day: c, nextClear: Stress.nextClear(h, due, days, end) });
    };
    const cycle = e.cycle(data);
    if (cycle.last) check(Hold.PGR, 'PGR', cycle.predicted);
    for (const d of e.activeDues(data)) { const h = Stress.holdOf(d.entry.category, d.entry.form); if (h) check(h, d.entry.product, d.date); }
    return out.sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
  },
};
// ---------------- disease risk ----------------
export const Risk = {
  LOW: { id: 'LOW', label: 'Low', rank: 0, color: '#2E7D32' },
  MODERATE: { id: 'MODERATE', label: 'Moderate', rank: 1, color: '#F9A825' },
  HIGH: { id: 'HIGH', label: 'High', rank: 2, color: '#D32F2F' },
  NONE: { id: 'NONE', label: 'No data', rank: -1, color: '#9E9E9E' },
};
export const DEFAULT_DOLLAR_SPOT_PCT = 20;
/** grass: 'all', 'warm' (shown when a zone has warm-season grass) or 'cool'. */
export const DISEASES = [
  { id: 'dollar', name: 'Dollar spot', grass: 'all',
    about: 'Small straw-coloured spots the size of a coin that can join into larger patches, with cobweb-like growth on dewy mornings.',
    source: 'Smith-Kerns model (Smith et al. 2018, PLoS ONE): the chance of dollar spot from the 5-day average humidity and air temperature, used when that temperature is 10–35°C. High at your alert level (20% is the published action threshold), moderate from half of it. It was built on bentgrass, so on couch and other warm-season grass treat it as a guide.',
    todo: ['Consider a preventive fungicide labelled for dollar spot before the risk peaks (check the label).',
      'Keep the lawn fed: dollar spot is worse on nitrogen-hungry turf.',
      'Water early in the morning, not at night, and knock the dew off (mow or drag a hose).'] },
  { id: 'pythium', name: 'Pythium blight', grass: 'all',
    about: 'Greasy, dark patches that spread fast in hot, humid weather, often along drainage lines or mower tracks.',
    source: 'Nutter, Cole & Schein (1983) weather rule: a high of 30°C or more, a low of 20°C or more and 14+ hours above 90% humidity is high risk. Moderate is close to it (28°C, 18°C and 10 hours). Most common on ryegrass, bentgrass and greens, less so on couch.',
    todo: ['Water early in the morning only, and only as much as needed.',
      'Hold off nitrogen during the hot, humid spell.',
      'Mow when the grass is dry so the mower doesn\'t spread it.',
      'On valuable areas, consider a preventive Pythium fungicide (check the label).'] },
  { id: 'largepatch', name: 'Large patch', grass: 'warm',
    about: 'Rhizoctonia on couch, buffalo, zoysia and kikuyu: orange-edged rings that can be metres wide, mostly in autumn and spring.',
    source: 'Large patch (Rhizoctonia solani AG2-2 LP) is active when the soil at 6 cm is 10–21°C and the turf stays wet. High when the 3-day soil average is in that range and the last two days were wet (10+ hours above 90% humidity or 5+ mm rain), moderate with one wet day or 6+ humid hours.',
    todo: ['Water only when needed and early in the morning, so the turf doesn\'t stay wet for long.',
      'Avoid nitrogen in autumn as the soil cools through 20°C.',
      'Consider a preventive fungicide labelled for large patch in autumn, before the soil drops below 21°C (check the label).',
      'Improve drainage and reduce thatch in problem spots.'] },
  { id: 'brownpatch', name: 'Brown patch', grass: 'cool',
    about: 'Rhizoctonia on ryegrass, fescue, bluegrass and bentgrass: brown circular patches with a smoky ring on humid summer mornings.',
    source: 'Brown patch (Rhizoctonia solani) needs warm, humid nights. High when the low is 20°C or more with 10+ hours above 90% humidity, moderate from a 16°C low with 8+ hours.',
    todo: ['Water early in the morning, not in the evening.',
      'Go easy on nitrogen in hot, humid weather.',
      'Consider a preventive fungicide labelled for brown patch (check the label).'] },
];
/** Daily mean temp, mean humidity, high, low and hours at 90%+ humidity from the hourly weather (full days only). */
export function hourlyDays(wx) {
  const by = new Map();
  for (const h of (wx && wx.hourly) || []) {
    if (h.temp == null || h.rh == null) continue;
    const d = h.time.slice(0, 10);
    let o = by.get(d); if (!o) by.set(d, o = { n: 0, t: 0, rh: 0, wet: 0, hi: -99, lo: 99 });
    o.n++; o.t += h.temp; o.rh += h.rh; if (h.rh >= 90) o.wet++; o.hi = Math.max(o.hi, h.temp); o.lo = Math.min(o.lo, h.temp);
  }
  const out = new Map();
  for (const [d, o] of by) if (o.n >= 20) out.set(d, { meanT: o.t / o.n, meanRh: o.rh / o.n, wetHrs: Math.round(o.wet * 24 / o.n), tMax: o.hi, tMin: o.lo });
  return out;
}
/** Smith-Kerns dollar spot probability (0–1) from 5-day mean humidity (%) and air temperature (°C). */
export function smithKerns(rh, t) { const x = -11.4041 + 0.0894 * rh + 0.1932 * t; return 1 / (1 + Math.exp(-x)); }
const r0 = v => Math.round(v);
function rateDisease(id, date, hd, daily, s) {
  const h = hd.get(date), w = daily.get(date) || {};
  const NO = { level: Risk.NONE, why: 'No hourly weather for this day' };
  if (id === 'dollar') {
    const win = [0, 1, 2, 3, 4].map(k => hd.get(addDays(date, -k))).filter(Boolean);
    if (!h || win.length < 4) return NO;
    const t = win.reduce((a, x) => a + x.meanT, 0) / win.length, rh = win.reduce((a, x) => a + x.meanRh, 0) / win.length;
    const avg = `5-day average ${t.toFixed(1)}°C and ${r0(rh)}% humidity`;
    if (t < 10) return { level: Risk.LOW, why: `${avg}: too cold for dollar spot` };
    if (t > 35) return { level: Risk.LOW, why: `${avg}: too hot for dollar spot` };
    const p = smithKerns(rh, t) * 100, thr = s.dollarSpotPct > 0 ? s.dollarSpotPct : DEFAULT_DOLLAR_SPOT_PCT;
    return { level: p >= thr ? Risk.HIGH : p >= thr / 2 ? Risk.MODERATE : Risk.LOW, pct: p, why: `${r0(p)}% chance (${avg})` };
  }
  if (!h) return NO;
  const tMax = w.tMax ?? h.tMax, tMin = w.tMin ?? h.tMin, wet = h.wetHrs;
  if (id === 'pythium') {
    const why = `High ${r0(tMax)}°C, low ${r0(tMin)}°C, ${wet} h above 90% humidity`;
    if (tMax >= 30 && tMin >= 20 && wet >= 14) return { level: Risk.HIGH, why };
    if (tMax >= 28 && tMin >= 18 && wet >= 10) return { level: Risk.MODERATE, why };
    return { level: Risk.LOW, why };
  }
  if (id === 'brownpatch') {
    const why = `Low ${r0(tMin)}°C, ${wet} h above 90% humidity`;
    if (tMin >= 20 && wet >= 10) return { level: Risk.HIGH, why };
    if (tMin >= 16 && wet >= 8) return { level: Risk.MODERATE, why };
    return { level: Risk.LOW, why };
  }
  if (id === 'largepatch') {
    const soils = [0, 1, 2].map(k => (daily.get(addDays(date, -k)) || {}).soil).filter(v => v != null);
    if (!soils.length) return NO;
    const soil = soils.reduce((a, b) => a + b, 0) / soils.length;
    const isWet = d => { const x = hd.get(d), y = daily.get(d) || {}; return (x && x.wetHrs >= 10) || (y.rain || 0) >= 5; };
    const rain = w.rain || 0;
    const why = `Soil ${soil.toFixed(1)}°C, ${wet} h above 90% humidity${rain >= 1 ? `, ${r0(rain)} mm rain` : ''}`;
    if (soil < 10 || soil > 21) return { level: Risk.LOW, why: `${why}: soil ${soil < 10 ? 'too cold' : 'too warm'} for large patch` };
    const today = isWet(date), prev = isWet(addDays(date, -1));
    if (today && prev) return { level: Risk.HIGH, why };
    if (today || prev || wet >= 6) return { level: Risk.MODERATE, why };
    return { level: Risk.LOW, why };
  }
  return NO;
}
/** Diseases that suit the lawn's grass (each zone's own grass when there are zones) and aren't turned off. */
export function diseasesFor(all) {
  const s = all.settings, multi = multiZone(all);
  const models = multi ? zoneList(all).map(z => zoneModel(s, z)) : [s];
  const cool = models.some(m => coolSeason(m)), warm = models.some(m => !coolSeason(m));
  const off = String(s.diseaseOff || '').split(',');
  return DISEASES.filter(d => !off.includes(d.id) && (d.grass === 'all' || (d.grass === 'cool' ? cool : warm)));
}
/** Risk for each disease from `back` days ago to `ahead` days ahead. Returns [{ disease, days: [{ date, level, why, pct }] }]. */
export function diseaseRisk(all, wx, today, ahead = 5, back = 3) {
  const hd = hourlyDays(wx);
  const daily = new Map(((wx && wx.recent) || []).map(d => [d.date, d]));
  return diseasesFor(all).map(disease => {
    const days = [];
    for (let k = -back; k <= ahead; k++) { const date = addDays(today, k); days.push({ date, ...rateDisease(disease.id, date, hd, daily, all.settings) }); }
    return { disease, days };
  });
}
/** Disease alerts: once per run of high-risk days, when one starts within the next 3 days. */
export function diseaseAlerts(all, wx, today) {
  const out = [];
  for (const { disease, days } of diseaseRisk(all, wx, today, 3, 7)) {
    const i = days.findIndex(d => d.date >= today && d.level === Risk.HIGH);
    if (i < 0) continue;
    let st = i; while (st > 0 && days[st - 1].level === Risk.HIGH) st--;
    const d = days[i];
    const when = d.date === today ? 'today' : d.date === addDays(today, 1) ? 'tomorrow' : `from ${fmt.pretty(d.date)}`;
    out.push({ key: `disease-${disease.id}-${days[st].date}`, title: `${disease.name} risk high ${when}`, body: `${d.why}. ${disease.todo[0]}` });
  }
  return out;
}
// ---------------- mowing guide (port of gdd/Mowing.kt) ----------------
/**
 * Home-lawn cut height guide per grass and an estimate of its top vertical growth rate (mm/day at 100% growth
 * potential, no PGR). Heights are from Australian turf supplier guides; growth rates are estimates.
 */
const MOW = {
  couch: { grass: 'Couch', minMm: 20, maxMm: 30, defaultMm: 25, maxRate: 4.5 },
  buffalo: { grass: 'Buffalo', minMm: 35, maxMm: 50, defaultMm: 40, maxRate: 4.0 },
  zoysia: { grass: 'Zoysia', minMm: 25, maxMm: 40, defaultMm: 30, maxRate: 3.0 },
  kikuyu: { grass: 'Kikuyu', minMm: 30, maxMm: 40, defaultMm: 35, maxRate: 6.0 },
  rye: { grass: 'Ryegrass', minMm: 40, maxMm: 50, defaultMm: 45, maxRate: 4.0 },
  kbg: { grass: 'Kentucky blue', minMm: 45, maxMm: 65, defaultMm: 50, maxRate: 3.5 },
  fescue: { grass: 'Tall fescue', minMm: 50, maxMm: 75, defaultMm: 60, maxRate: 4.5 },
  bent: { grass: 'Bentgrass', minMm: 10, maxMm: 20, defaultMm: 15, maxRate: 3.0 },
};
export const mowRangeText = p => `${p.minMm}–${p.maxMm} mm`;
export function mowProfile(s) {
  const id = presetOf(s.modelPreset).id;
  if (id.startsWith('couch_')) return MOW.couch;
  const m = { buffalo_220: 'buffalo', zoysia_220: 'zoysia', kikuyu_220: 'kikuyu', rye_200: 'rye', kbg_200: 'kbg', fescue_200: 'fescue', bent_200: 'bent' }[id];
  if (m) return MOW[m];
  return coolSeason(s) ? MOW.rye : MOW.couch;
}
/** Target cut height: the zone's own (2+ zones), else the lawn's (zones on the lawn's grass), else the grass guide. */
export function targetHeight(all, z) {
  const multi = multiZone(all);
  const s = multi ? zoneModel(all.settings, z) : all.settings;
  if (multi && z.mowHeightMm > 0) return z.mowHeightMm;
  if ((!multi || !z.modelPreset) && all.settings.mowHeightMm > 0) return all.settings.mowHeightMm;
  return mowProfile(s).defaultMm;
}
export function mowFrequencyText(d) {
  if (d == null) return 'rarely, growth is slow';
  if (d <= 1.5) return 'every day or two';
  if (d <= 4.6) return `about ${Math.round(7 / d)}× a week`;
  if (d <= 10.5) return `every ${Math.round(d)} days`;
  if (d <= 21) return `every ${Math.max(2, Math.round(d / 7))} weeks`;
  return 'rarely, growth is slow';
}
export const STRESS_TEXT = {
  HEAT: 'Hot days ahead: a taller cut shades the soil and saves water',
  FROST: 'Frost ahead: leave more leaf and keep off frosted grass',
  COLD: 'Slow growth: leave more leaf through the cool months',
  NONE: '',
};
/**
 * Mowing guide for one zone's data (from forZone). Daily growth = top rate × growth potential × (1 − 0.5 ×
 * PGR regulation). Mow before the grass reaches 1.5× the last cut (one-third rule). No PGR assumed after today.
 */
export function mowPlan(engine, data, targetMm) {
  const e = engine.forSettings(data.settings);
  const s = data.settings;
  const profile = mowProfile(s);
  const apps = data.primo.map(p => p.date).sort();
  const today = e.today;
  const growth = (from, days) => {
    let lastApp = null; for (const a of apps) if (a <= from) lastApp = a;
    let cum = lastApp ? e.gddBetween(lastApp, addDays(from, -1)) : null;
    const set = new Set(apps); const out = [];
    for (let i = 0, d = from; i < days; i++, d = addDays(d, 1)) {
      if (set.has(d)) cum = 0;
      const v = e.day(d);
      if (cum != null) cum += v.gdd;
      const f = cum == null ? 1 : 1 - 0.5 * regulationAt(cum, s.reapplyGdd);
      out.push([v, profile.maxRate * ((gp(v) ?? 0) / 100) * f]);
    }
    return out;
  };
  const week = growth(today, 7);
  const avgRate = week.reduce((a, x) => a + x[1], 0) / week.length;
  const intervalDays = avgRate < 0.4 ? null : targetMm * 0.5 / avgRate;
  const heatAt = e.cool ? 30 : 35;
  const gps = week.map(x => gp(x[0])).filter(x => x != null);
  const stress = week.filter(([v]) => v.src !== Src.NORMAL && (v.tMax ?? 0) >= heatAt).length >= 2 ? 'HEAT'
    : week.some(([v]) => v.src !== Src.NORMAL && (v.tMin ?? 99) <= 0) ? 'FROST'
      : gps.length && gps.reduce((a, b) => a + b, 0) / gps.length < 20 ? 'COLD' : 'NONE';
  const raiseToMm = stress === 'NONE' ? null : Math.round(targetMm * 1.2);
  const last = latest(data.mows);
  const base = { profile, targetMm, last, heightNowMm: null, mowAtMm: null, next: null, nextSrc: null, intervalDays, stress, raiseToMm };
  if (!last || !e.hasWeather) return base;
  const cut = last.heightMm, mowAt = cut * 1.5;
  const start = addDays(last.date, 1);
  const span = Math.max(0, daysBetween(start, today) + 1) + 60;
  let grown = 0, nowH = cut, next = null, nextSrc = null;
  for (const [v, mm] of growth(start, span)) {
    grown += mm;
    if (v.date <= today) nowH = cut + grown;
    if (next == null && cut + grown >= mowAt) { next = v.date; nextSrc = v.src; }
    if (next != null && v.date > today) break;
  }
  return { ...base, heightNowMm: nowH, mowAtMm: mowAt, next, nextSrc };
}
export const mowDue = (p, today) => p.next != null && p.next <= today;
export const mowPlans = (engine, all) => zoneList(all).map(z => [z, mowPlan(engine, forZone(all, z), targetHeight(all, z))]);

// ---------------- reminders (port of DailyCheckWorker.check) ----------------
/**
 * Returns the reminders that apply today, each with a stable key so it is only sent once.
 * nowLocal = "YYYY-MM-DDTHH:mm" at the lawn.
 */
export function checkReminders(all, wx, nowLocal) {
  const s = all.settings;
  const today = nowLocal.slice(0, 10);
  const engine = new Engine(wx, s, today);
  const out = []; const seen = new Set();
  const once = (key, title, body) => { if (!seen.has(key)) { seen.add(key); out.push({ key, title, body }); } };
  let primoSoonAny = false, liquidSoonAny = false;
  const heatHolds = [], frostHolds = []; // due applications that clash with tomorrow's heat or frost
  const multi = multiZone(all);
  for (const z of zoneList(all)) {
    const data = forZone(all, z);
    const pre = multi ? `${z.name}: ` : '';
    const sfx = entryZone => (multi && entryZone === ALL_ZONES ? '' : multi ? `-z${z.id}` : '');
    if (s.primoNotify) {
      const c = engine.cycle(data);
      if (c.last && !c.paused) {
        const pct = Math.trunc(c.fraction * 100);
        const predicted = c.predicted ? fmt.pretty(c.predicted) : 'soon';
        if (c.fraction >= 1) once(`primo-due-${c.last.id}${sfx(c.last.zoneId ?? 0)}`, `${pre}Time to reapply PGR`,
          `${Math.trunc(c.gddSince)} of ${Math.trunc(c.threshold)} GDD since ${fmt.pretty(c.last.date)}. Reapply now to avoid rebound growth.`);
        else if (pct >= s.warnPercent) once(`primo-warn-${c.last.id}${sfx(c.last.zoneId ?? 0)}`, `${pre}PGR reapply coming up`,
          `${pct}% of the interval used (${Math.trunc(c.gddSince)}/${Math.trunc(c.threshold)} GDD). Predicted reapply: ${predicted}.`);
        if (c.predicted && c.predicted <= addDays(today, 3)) primoSoonAny = true;
      }
    }
    const dues = engine.activeDues(data);
    if (dues.some(d => d.entry.form === InputForm.LIQUID && d.date && d.date <= addDays(today, 3))) liquidSoonAny = true;
    if (s.inputNotify) for (const d of dues) {
      if (d.date && d.date <= today) once(`input-${d.entry.id}${sfx(d.entry.zoneId ?? 0)}`, `${pre}${d.entry.product} is due again`,
        `Last applied ${fmt.pretty(d.entry.date)} at ${num(d.entry.rate)} ${d.entry.rateUnit}. ${d.basis}.`);
    }
    if (s.stressAlerts && engine.hasWeather) {
      const tmr = addDays(today, 1);
      for (const c of Stress.clashes(engine, data, Stress.forecast(engine, data.settings))) {
        if (c.day.date !== tmr || c.due > addDays(today, 3)) continue;
        const due = c.due === today ? 'due today' : c.due === tmr ? 'due tomorrow' : `due ${fmt.pretty(c.due)}`;
        const wait = c.nextClear ? `wait until ${fmt.pretty(c.nextClear)}` : 'hold off until the forecast clears';
        (c.day.heat ? heatHolds : frostHolds).push(`${pre}${c.what} is ${due}, so ${wait}.`);
      }
    }
    if (s.mowReminderSmart) {
      const p = mowPlan(engine, data, targetHeight(all, z));
      if (p.last && mowDue(p, today)) once(`mow-smart-${p.last.id}${sfx(p.last.zoneId ?? 0)}`, `${pre}Time to mow`,
        `The grass is about ${Math.round(p.heightNowMm)} mm. Mow back to ${num(p.raiseToMm ?? p.targetMm)} mm, taking off no more than a third.`);
    } else if (s.mowReminderDays > 0) {
      const m = latest(data.mows);
      if (m) { const days = daysBetween(m.date, today); if (days >= s.mowReminderDays) once(`mow-${m.id}${sfx(m.zoneId ?? 0)}`, `${pre}Time to mow`, `It's been ${days} days since you mowed at ${num(m.heightMm)} mm.`); }
    }
  }
  if (s.inputNotify) for (const [p, st] of shedList(all)) {
    if (st.status === StockStatus.OUT) once(stockAlertKey(p, st), `Out of ${p.name}`,
      `Your logs have used up the ${p.name} in the shed. Tap Bought more on the product once you've restocked.`);
    else if (st.status === StockStatus.LOW) once(stockAlertKey(p, st), `Running low: ${p.name}`,
      `${fmtAmount(Math.max(0, st.left), p.packUnit || 'kg')} left in the shed, below your warning level of ${fmtAmount(st.warnAt, p.packUnit || 'kg')}.`);
  }
  // Season planner: 3 days before each planned item (and on the day).
  if (s.inputNotify) for (const r of planReminders(engine, all)) once(r.key, r.title, r.body);
  if ((s.weatherAlerts || heatHolds.length || frostHolds.length) && engine.hasWeather) {
    const t = engine.day(addDays(today, 1));
    if (t.src !== Src.NORMAL) {
      const frostAt = s.stressAlerts ? (s.frostC ?? DEFAULT_SETTINGS.frostC) : 1;
      const extra = l => l.map(x => ' ' + x).join('');
      if (t.tMin != null && ((s.weatherAlerts && t.tMin <= frostAt) || frostHolds.length)) once(`frost-${t.date}`, 'Frost likely tomorrow', `Forecast low of ${Math.trunc(t.tMin)}°C. Keep foot and mower traffic off frosted turf until it thaws.${extra(frostHolds)}`);
      if (t.tMax != null && ((s.weatherAlerts && t.tMax >= 38) || heatHolds.length)) once(`heat-${t.date}`, 'Heat stress day tomorrow', `Forecast high of ${Math.trunc(t.tMax)}°C. Check irrigation and avoid spraying in the heat of the day.${extra(heatHolds)}`);
      if (s.weatherAlerts && t.rain != null && t.rain >= 10 && primoSoonAny) once(`rain-${t.date}`, 'Heavy rain forecast tomorrow', `${Math.trunc(t.rain)} mm forecast. Your PGR reapplication is due within 3 days, so consider timing it around the rain.`);
    }
  }
  if (s.soilAlerts && engine.hasWeather) {
    const t = engine.soilTiming(s.latitude);
    if (t && t.active && t.alertKey) once(t.alertKey, t.title, t.body);
  }
  if (s.diseaseAlerts !== false && engine.hasWeather) for (const a of diseaseAlerts(all, wx, today)) once(a.key, a.title, a.body);
  if (s.sprayAlerts && (primoSoonAny || liquidSoonAny)) {
    const good = nextGood(sprayWindows(wx, s, 2, nowLocal));
    if (good) {
      const what = primoSoonAny ? 'PGR' : 'your liquid application';
      const day = good.date === today ? 'Today' : 'Tomorrow';
      once(`spray-${good.date}-${good.morning}`, `Good spray window: ${day} ${good.label}`,
        `Light wind (${good.maxWind != null ? Math.trunc(good.maxWind) : '?'} km/h) and no rain expected. A good time for ${what}.`);
    }
  }
  return out;
}

// ---------------- weather (Open-Meteo, no key) ----------------
const DAILY = 'temperature_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspiration';
const f4 = v => Number(v).toFixed(4);
function parseDaily(j) {
  const d = j.daily; if (!d) return [];
  const at = (k, i) => (d[k] ? d[k][i] ?? null : undefined);
  return d.time.map((t, i) => {
    const r = { date: t, tMax: d.temperature_2m_max[i], tMin: d.temperature_2m_min[i], rain: d.precipitation_sum[i], et0: d.et0_fao_evapotranspiration[i] };
    if (d.weather_code) Object.assign(r, { code: at('weather_code', i), rainProb: at('precipitation_probability_max', i),
      wind: at('wind_speed_10m_max', i), gust: at('wind_gusts_10m_max', i), windDir: at('wind_direction_10m_dominant', i) });
    else if (d.wind_speed_10m_max) Object.assign(r, { wind: at('wind_speed_10m_max', i), windDir: at('wind_direction_10m_dominant', i) });
    return r;
  });
}
/** Extra daily fields for the forecast table (forecast API only; the archive API has no rain probability). */
const FC_DAILY = 'weather_code,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant';
async function getJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Weather service error ${r.status}`);
  return r.json();
}
/** Past 92 days + 16-day forecast, hourly spray data, daily mean soil temp at 6 cm. */
export async function fetchRecent(lat, lon) {
  const j = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${f4(lat)}&longitude=${f4(lon)}` +
    `&daily=${DAILY},${FC_DAILY}&hourly=soil_temperature_6cm,temperature_2m,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,precipitation_probability,precipitation&wind_speed_unit=kmh&current=temperature_2m` +
    '&past_days=92&forecast_days=16&timezone=auto');
  const days = parseDaily(j);
  const soil = new Map(); const hours = [];
  const h = j.hourly || { time: [] };
  const nowLocal = j.current && j.current.time ? j.current.time : localNow(j.timezone);
  const today = nowLocal.slice(0, 10);
  const lo = addDays(today, -7), hi = addDays(today, 15);
  h.time.forEach((t, i) => {
    const v = h.soil_temperature_6cm[i];
    if (v != null) { const k = t.slice(0, 10); if (!soil.has(k)) soil.set(k, []); soil.get(k).push(v); }
    const dd = t.slice(0, 10);
    if (dd >= lo && dd <= hi) hours.push({ time: t, temp: h.temperature_2m[i], rh: h.relative_humidity_2m[i], wind: h.wind_speed_10m[i], gust: h.wind_gusts_10m[i], rainProb: h.precipitation_probability[i], rain: h.precipitation[i] });
  });
  for (const d of days) { const s = soil.get(d.date); if (s && s.length >= 12) d.soil = s.reduce((a, b) => a + b, 0) / s.length; }
  return { days, currentTemp: j.current ? j.current.temperature_2m : null, hours, timezone: j.timezone, today };
}
/** Daily wind in the archive, for the report's spray record. */
const ARCHIVE_EXTRA = 'wind_speed_10m_max,wind_direction_10m_dominant';
export const ARCHIVE_VERSION = 2;
export async function fetchArchive(lat, lon, start, end) {
  const j = await getJson(`https://archive-api.open-meteo.com/v1/archive?latitude=${f4(lat)}&longitude=${f4(lon)}&start_date=${start}&end_date=${end}&daily=${DAILY},${ARCHIVE_EXTRA}&wind_speed_unit=kmh&timezone=auto`);
  return parseDaily(j).filter(d => d.tMax != null && d.tMin != null);
}

// ---------------- season planner ----------------
// Port of the Android app's gdd/Plan.kt. Plan items: { id, kind: PGR|FERT|PRE_EM|WETTING, date, endDate (PGR window),
// zoneId, productId, product, form, category, rate, rateUnit, npk, nKg (planned kg N/100 m²), soil: ''|spring|autumn,
// notes, loggedId }.
export const PLAN_KINDS = {
  PGR: { name: 'PGR', label: 'PGR window', short: 'PGR', categories: [], icon: 'flower-2' },
  FERT: { name: 'FERT', label: 'Fertiliser', short: 'Fertiliser', categories: ['FERT_GRANULAR', 'FERT_LIQUID'], icon: 'wheat' },
  PRE_EM: { name: 'PRE_EM', label: 'Pre-emergent', short: 'Pre-em', categories: ['PRE_EM'], icon: 'shield' },
  WETTING: { name: 'WETTING', label: 'Wetting agent', short: 'Wetting', categories: ['WETTING'], icon: 'droplet' },
};
export const planKind = p => PLAN_KINDS[p.kind] || PLAN_KINDS.FERT;
export const planEnd = p => p.endDate || p.date;
const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(); // m 1-12
/** "YYYY-MM-01" plus n months (n may be negative). */
export function addMonths(first, n) { const [y, m] = first.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1 + n, 1)); return t.toISOString().slice(0, 10); }
export const plannerMonth = latitude => (latitude < 0 ? 9 : 3);
/** Month the nitrogen year starts. 0 (the default) follows the season planner. */
export const nSeasonMonth = s => (s.nSeasonStartMonth >= 1 && s.nSeasonStartMonth <= 12 ? s.nSeasonStartMonth : plannerMonth(s.latitude));
/** Season runs September to August in the south (March to February in the north). */
export function seasonStartOf(d, latitude) {
  const m = plannerMonth(latitude);
  const y = +d.slice(0, 4);
  const s = `${y}-${String(m).padStart(2, '0')}-01`;
  return s > d ? `${y - 1}-${String(m).padStart(2, '0')}-01` : s;
}
export function seasonLabel(start) { const y = +start.slice(0, 4); return start.slice(5, 7) === '01' ? String(y) : `${y}–${String((y + 1) % 100).padStart(2, '0')}`; }
function planAt(seasonStart, monthOffset, day) {
  const f = addMonths(seasonStart, monthOffset); const [y, m] = f.split('-').map(Number);
  return `${f.slice(0, 8)}${String(Math.min(day, lastDay(y, m))).padStart(2, '0')}`;
}
const r3 = v => Math.round(v * 1000) / 1000;
/** A starter program for one season (see starterPlan in Plan.kt). */
export function starterPlan(seasonStart, cool, nTarget, zoneId) {
  const out = []; const base = newId(); let seq = 0;
  const it = o => out.push({ id: base + seq++, zoneId, productId: 0, product: '', form: InputForm.GRANULAR, category: '', rate: 0, rateUnit: 'g/m²',
    npk: '', nKg: 0, soil: '', notes: '', loggedId: 0, endDate: '', ...o });
  const pgr = (a, b) => it({ kind: 'PGR', date: planAt(seasonStart, a, 1), endDate: planAt(seasonStart, b, 31) });
  const fert = (m, d, share) => it({ kind: 'FERT', date: planAt(seasonStart, m, d), category: 'FERT_GRANULAR', nKg: r3(nTarget * share) });
  const preEm = (m, d, soil) => it({ kind: 'PRE_EM', date: planAt(seasonStart, m, d), category: 'PRE_EM', soil });
  const wet = m => it({ kind: 'WETTING', date: planAt(seasonStart, m, 10), category: 'WETTING', form: InputForm.LIQUID, rateUnit: 'mL/100 m²' });
  if (!cool) {
    pgr(1, 7); fert(0, 15, 0.25); fert(2, 15, 0.25); fert(4, 15, 0.25); fert(6, 15, 0.25);
    preEm(0, 1, 'spring'); preEm(6, 15, 'autumn'); for (let m = 1; m <= 6; m++) wet(m);
  } else {
    pgr(0, 2); pgr(6, 8); fert(0, 15, 0.2); fert(2, 1, 0.2); fert(6, 1, 0.3); fert(7, 15, 0.3);
    preEm(0, 1, 'spring'); preEm(6, 1, 'autumn'); for (let m = 2; m <= 5; m++) wet(m);
  }
  return out;
}
/** Planned kg N/100 m²: from the product analysis and rate, otherwise the planned N. */
export function plannedN(p, area) {
  if (p.kind !== 'FERT') return null;
  const n = parseN(p.npk || '');
  if (n != null && p.rate > 0) { const k = productKgPer100(p.rate, p.rateUnit, area); if (k != null) return k * n / 100; }
  return p.nKg > 0 ? p.nKg : null;
}
/** g/m² that delivers nKg kg N/100 m² from a product with this analysis. */
export function rateForN(nKg, npk) { const n = parseN(npk || ''); if (!(n > 0) || !(nKg > 0)) return null; return r3(nKg / (n / 100) * 10); }
export function planTotals(data, items) {
  const ferts = items.filter(p => p.kind === 'FERT');
  let sum = 0, missing = 0; const tot = totalArea(data);
  for (const p of ferts) { const a = areaFor(data, p.zoneId ?? 0); const n = plannedN(p, a); if (n == null) missing++; else sum += n * (data.allAreas ? a / tot : 1); }
  const s = data.settings;
  return { plannedN: sum, target: s.nTargetKgPer100m2 > 0 ? s.nTargetKgPer100m2 : DEFAULT_N_TARGET, fertItems: ferts.length, withoutN: missing };
}
export function itemsInSeason(items, seasonStart) {
  const end = addDays(addMonths(seasonStart, 12), -1);
  return (items || []).filter(p => planEnd(p) >= seasonStart && p.date <= end).sort((a, b) => a.date.localeCompare(b.date));
}
const zonesMatch = (a, b) => a === b || a === ALL_ZONES || b === ALL_ZONES;
/** The input that carried out a planned item: logged from it, or the same type within two weeks on the same zone. */
export function matchEntry(p, inputs, date = p.date) {
  if (p.kind === 'PGR') return null;
  if (p.loggedId) { const e = inputs.find(x => x.id === p.loggedId); if (e) return e; }
  const cats = planKind(p).categories;
  let best = null, bd = 99;
  for (const e of inputs) {
    if (!cats.includes(categoryOf(e.category).name) || !zonesMatch(e.zoneId ?? 0, p.zoneId ?? 0)) continue;
    const dd = Math.abs(daysBetween(date, e.date)); if (dd <= 14 && dd < bd) { best = e; bd = dd; }
  }
  return best;
}
/** When a planned item is due. A pre-emergent that follows soil temperature moves to when the 5-day soil mean crosses 13°C (spring) or 21°C (autumn). */
export function planDate(engine, p) {
  if (!p.soil || p.kind !== 'PRE_EM') return { date: p.date, basis: null };
  const spring = p.soil === 'spring';
  const days = engine.range(addDays(p.date, -60), addDays(p.date, 75)).filter(d => d.soil != null && d.src !== Src.NORMAL);
  if (days.length < 5) return { date: p.date, basis: spring ? 'Follows soil temperature (13°C)' : 'Follows soil temperature (21°C)' };
  const mean5 = i => { const a = days.slice(Math.max(0, i - 4), i + 1); return a.reduce((s, d) => s + d.soil, 0) / a.length; };
  for (let i = 4; i < days.length; i++) {
    if (spring ? mean5(i) >= 13 : mean5(i) <= 21) {
      const d = days[i].date; const fc = d > engine.today;
      const txt = spring ? (fc ? 'Soil forecast to reach 13°C' : 'Soil reached 13°C') : (fc ? 'Soil forecast to drop below 21°C' : 'Soil dropped below 21°C');
      return { date: d, basis: `${txt} ${fmt.pretty(d)}` };
    }
  }
  const last = days[days.length - 1]; const cur = Math.round(mean5(days.length - 1));
  return { date: last.date >= p.date ? addDays(last.date, 1) : p.date,
    basis: spring ? `Waiting for soil to reach 13°C (now ${cur}°C)` : `Waiting for soil to drop below 21°C (now ${cur}°C)` };
}
/** Planned items still to do from backDays ago to aheadDays ahead. A PGR window shows until a PGR application is logged in it. */
export function planDues(engine, data, aheadDays = 14, backDays = 14) {
  const t = engine.today; const out = [];
  const live = e => !isRemovedZone(data, e.zoneId ?? 0); // a deleted zone's logs don't tick off the lawn's plan
  const inputs = data.inputs.filter(live), primo = data.primo.filter(live);
  for (const p of data.plan || []) {
    const pd = planDate(engine, p);
    if (pd.date < addDays(t, -backDays) || pd.date > addDays(t, aheadDays)) continue;
    if (p.kind === 'PGR') { if (primo.some(a => zonesMatch(a.zoneId ?? 0, p.zoneId ?? 0) && a.date >= p.date && a.date <= planEnd(p))) continue; }
    else if (matchEntry(p, inputs, pd.date)) continue;
    out.push({ item: p, date: pd.date, basis: pd.basis });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
/**
 * Upcoming list: a planned item for the same kind of product, zone and fortnight as a reminder is one job, so it joins
 * the reminder. Returns { dues: [{ ...due, plan }], planned: the rest }.
 */
export function mergeUpcoming(dues, planned) {
  const out = dues.map(d => ({ ...d, plan: null })); const rest = [];
  for (const p of planned) {
    const cats = planKind(p.item).categories;
    const hit = out.find(d => !d.plan && d.date && cats.includes(categoryOf(d.entry.category).name)
      && zonesMatch(d.entry.zoneId ?? 0, p.item.zoneId ?? 0) && Math.abs(daysBetween(d.date, p.date)) <= 14);
    if (hit) hit.plan = p; else rest.push(p);
  }
  return { dues: out, planned: rest };
}
export function planTitle(p) { return p.kind === 'PGR' ? 'PGR window opens' : planKind(p).label + (p.product ? `: ${p.product}` : ''); }
export function planReminders(engine, all) {
  const out = []; const multi = multiZone(all);
  for (const d of planDues(engine, all, 3, 0)) {
    const p = d.item; const k = planKind(p);
    const pre = multi ? `${zoneName(all, p.zoneId ?? 0)}: ` : '';
    const n = daysBetween(engine.today, d.date);
    const when = n === 0 ? 'today' : n === 1 ? 'tomorrow' : `on ${fmt.pretty(d.date)}`;
    let body;
    if (p.kind === 'PGR') body = `Your PGR window opens ${when}. Log your first application when you spray and the GDD model takes it from there.`;
    else {
      const what = p.rate > 0 ? `${p.product || k.label} at ${num(p.rate, 3)} ${p.rateUnit}` : p.nKg > 0 ? `${k.label.toLowerCase()} (${num(p.nKg, 3)} kg N/100 m²)` : k.label.toLowerCase();
      body = `Planned ${when}: ${what}.${d.basis ? ` ${d.basis}.` : ''} Tap Log it in Logs > Planner when it's done.`;
    }
    out.push({ key: `plan-${p.id}-${d.date}`, title: `${pre}${k.label} ${p.kind === 'PGR' ? 'opens' : 'planned'} ${when}`, body });
  }
  return out;
}
/** A new input entry for logging a planned item today (no reminder of its own: the plan has the next one). */
export function planToEntry(p, today) {
  const cat = p.category || (planKind(p).categories[0] || 'OTHER');
  const r = p.rate > 0 ? p.rate : p.nKg > 0 ? (rateForN(p.nKg, p.npk) || 0) : 0;
  return { id: newId(), date: today, form: p.form || InputForm.GRANULAR, category: cat, product: p.product || '', rate: r,
    rateUnit: p.rate > 0 ? p.rateUnit : r > 0 ? 'g/m²' : p.rateUnit, npk: p.npk || '', notes: p.notes || '', reminderMode: ReminderMode.NONE,
    intervalDays: 0, reminderDone: false, zoneId: p.zoneId ?? ALL_ZONES, photos: [], productId: p.productId || 0 };
}
/** Cool-season grass for a plan zone. */
export function coolFor(all, zoneId) {
  const z = zoneList(all).find(x => x.id === zoneId);
  return coolSeason(z && multiZone(all) ? zoneModel(all.settings, z) : all.settings);
}
