// Made-up Dubbo-like weather and lawns for the tests. The same seed always gives the same data.
import * as E from '../../js/engine.js';

let seed = +process.env.SEED || 1;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];
const gauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += rnd(); return (s - 3) / 0.707; };
const round = (v, d) => +v.toFixed(d);

/** Daily weather: warm wet summers, cold winters. */
export function climate(from, to) {
  const out = []; let ar = 0;
  for (let d = from; d <= to; d = E.addDays(d, 1)) {
    const c = Math.cos(2 * Math.PI * (E.daysBetween(`${d.slice(0, 4)}-01-01`, d) - 18) / 365);
    ar = 0.7 * ar + gauss() * 2.4;
    const wet = rnd() < 0.2;
    out.push({ date: d, tMax: round(24.5 + 9 * c + ar - (wet ? 3 : 0), 1), tMin: round(10.5 + 8 * c + ar * 0.6 + (wet ? 1.5 : 0), 1),
      rain: wet ? Math.round(-Math.log(rnd() + 1e-9) * 70) / 10 : 0, et0: round(Math.max(0.8, 4.8 + 3.2 * c + ar * 0.15 - (wet ? 1.5 : 0)), 2),
      soil: round(17.5 + 9 * c + ar * 0.3, 2), code: wet ? 61 : 0, rainProb: wet ? Math.round(50 + rnd() * 50) : Math.round(rnd() * 30),
      wind: round(10 + rnd() * 20, 1), gust: round(20 + rnd() * 30, 1), windDir: Math.round(rnd() * 360) });
  }
  return out;
}

/** What the apps would have downloaded on `today`: 10 years of history, 92 days back, 15 days ahead and hourly readings. */
export function weather(all, today) {
  const archive = all.filter(d => d.date < E.addDays(today, -5) && d.date >= `${+today.slice(0, 4) - 10}${today.slice(4, 8)}01`)
    .map(({ date, tMax, tMin, rain, et0 }) => ({ date, tMax, tMin, rain, et0 }));
  const recent = all.filter(d => d.date >= E.addDays(today, -92) && d.date <= E.addDays(today, 15));
  const hourly = [];
  for (const d of recent) {
    if (d.date < E.addDays(today, -E.HOURLY_BACK)) continue;
    const k = E.toUtc(d.date) / 864e5;
    for (let h = 0; h < 24; h++) {
      const f = (1 - Math.cos(2 * Math.PI * (h - 3) / 24)) / 2;
      const rh = Math.round(Math.max(15, Math.min(99, (d.rain > 0 ? 98 : 78) - 45 * f * (d.rain > 0 ? 0.5 : 1) + ((k * 7 + h) % 5))));
      hourly.push({ time: `${d.date}T${String(h).padStart(2, '0')}:00`, temp: round(d.tMin + (d.tMax - d.tMin) * f, 1), rh,
        wind: round(d.wind * (0.4 + 0.6 * f), 1), gust: round(d.gust * (0.4 + 0.6 * f), 1), rainProb: d.rainProb, rain: round(d.rain / 24, 2) });
    }
  }
  return { latitude: -32.25, longitude: 148.6, archive, archiveFetched: 1, recent, recentFetched: 1, forecastFrom: today, currentTemp: 20, hourly, archiveVersion: 2 };
}

/** Lawn number n: 0, 2 or 3 zones (sometimes one of them deleted) with random logs, products and plan. */
export function lawn(n, today) {
  let id = 1.7e15 + n * 1e6;
  const ago = m => E.addDays(today, -Math.floor(rnd() * m));
  const nz = pick([0, 2, 3]);
  const zones = [];
  for (let i = 1; i <= nz; i++) zones.push({ id: i, name: `Z${i}`, areaM2: 20 + Math.floor(rnd() * 200), modelPreset: pick(['', 'couch_180', 'buffalo_220', 'rye_200', 'kikuyu_220']),
    soil: pick(['', 'sandy', 'clay']), sprinklerMmHr: pick([0, 12.5]), waterDays: pick([[], [0, 3], [5, 6]]), mowHeightMm: pick([null, 28]), ...(i === nz && n % 4 === 0 ? { removed: true } : {}) });
  const zone = () => (nz ? Math.floor(rnd() * (nz + 1)) : 0);
  const cats = E.CATEGORIES.map(c => c.name);
  const products = [1, 2, 3].map(i => ({ id: id++, name: `P${i}`, form: pick(['Granular', 'Liquid']), category: pick(cats), npk: pick(['32-0-5', '', '7.2% N', '6% Fe']),
    rate: pick([25, 10, 300]), rateUnit: pick(E.RATE_UNITS), price: 50, packSize: pick([0, 10]), packUnit: pick(['kg', 'L']), stockTracked: rnd() < 0.7,
    stockQty: Math.round(rnd() * 200) / 10, stockDate: ago(60), stockAt: 1.6e12, lowStockAt: pick([0, 2]) }));
  const some = (max, f) => Array.from({ length: Math.floor(rnd() * max) }, f);
  const log = () => ({ id: id++, notes: '', zoneId: zone(), photos: [] });
  const settings = { ...E.DEFAULT_SETTINGS, modelPreset: 'couch_220', nSeasonStartMonth: pick([0, 1, 9]), pgrProductId: pick([0, products[0].id]), nTargetKgPer100m2: pick([0, 2]), mowHeightMm: pick([0, 18]),
    mowReminderSmart: rnd() < 0.4, mowReminderDays: pick([0, 0, 7]) };
  return { version: 1, settings, zones, products, notified: [], marks: [], works: [],
    primo: some(6, () => ({ ...log(), date: ago(240), rateMlPer100m2: pick([4, 8]), areaM2: 100 })),
    mows: some(20, () => ({ ...log(), date: ago(40), heightMm: pick([15, 20, 25]), clippingsCollected: false })),
    inputs: some(14, () => { const p = pick(products); return { ...log(), date: ago(150), form: p.form, category: p.category, product: p.name, rate: p.rate, rateUnit: p.rateUnit, npk: p.npk,
      reminderMode: pick(['AUTO', 'MANUAL', 'NONE']), intervalDays: pick([0, 21]), reminderDone: rnd() < 0.1, productId: p.id }; }),
    water: some(12, () => ({ ...log(), date: ago(30), mm: pick([5, 10, 15]) })),
    plan: E.starterPlan(E.seasonStartOf(today, -32), rnd() < 0.3, 1.4, 0) };
}

/** Plans some inputs, the way Plan input does, and logs a few of them. */
export function planInputs(data, today) {
  for (let i = 0, n = Math.floor(rnd() * 6); i < n; i++) {
    const a = pick(data.products), id = 1.79e15 + i * 10, date = E.addDays(today, Math.floor(rnd() * 30) - 12);
    const p = E.withPlanZones({ id, kind: 'INPUT', date, endDate: '', productId: a.id, product: a.name, form: a.form, category: a.category, rate: a.rate, rateUnit: a.rateUnit,
      npk: a.npk || '', nKg: 0, soil: '', notes: '', loggedId: 0 }, E.zoneList(data).map(z => z.id).filter((_, k) => k === i % 2 || rnd() < 0.6), data);
    const x = rnd();
    if (x < 0.4) {
      const ids = E.planZoneIds(p), on = E.addDays(date, Math.floor(rnd() * 8) - 3), logs = E.inputsFrom(data, { ...E.planLog(data, p, on), id: id + 1 }, x < 0.1 ? ids.slice(0, 1) : ids);
      data.inputs.push(...logs); if (x < 0.25) p.loggedId = logs[0].id;
    }
    data.plan.push(p);
  }
}

/** Lawn work: one-off jobs and renovations, some done, some planned and some late. */
export function addWorks(data, today) {
  data.works = [];
  const zones = E.zoneList(data).map(z => z.id);
  const put = (i, k, job, date, o) => { const done = date < today ? rnd() < 0.7 : date === today && rnd() < 0.4;
    const w = E.withPlanZones({ id: 1.78e15 + i * 10 + k, job, date, done, mm: pick([0, 3, 5, 12.5, 75]), notes: '', photos: [], group: 0, holdDays: 0 }, o.zones, data);
    data.works.push({ ...w, group: o.group || 0, holdDays: o.hold || 0, ...(done && rnd() < 0.7 ? { areaM2: E.planArea(data, w) } : {}) }); };
  for (let i = 0, n = Math.floor(rnd() * 5); i < n; i++) {
    const on = E.addDays(today, Math.floor(rnd() * 34) - 22), o = { zones: zones.filter((_, k) => k === i % zones.length || rnd() < 0.5) };
    if (rnd() < 0.5) put(i, 0, pick(E.WORK_JOBS).id, on, o);
    else { Object.assign(o, { group: 1.78e15 + i * 10, hold: pick([0, 7, 14, 14]) }); E.WORK_JOBS.forEach((j, k) => { if (rnd() < 0.8) put(i, k, j.id, E.addDays(on, Math.floor(rnd() * 3)), o); }); }
  }
}

/** Makes a lawn and its weather odder: other climates and settings, old or patchy weather, more zones, half-filled logs and a changed plan. */
export function stretch(data, wx, today) {
  const s = data.settings, grasses = E.MODEL_PRESETS.map(m => m.id);
  const r = (a, b, d = 0) => round(a + rnd() * (b - a), d);
  Object.assign(s, { modelPreset: pick(grasses), latitude: pick([-32.25, -12, -43, 0, 35, 60]), notifyHour: r(0, 23), nTargetKgPer100m2: pick([0, 0.5, 3]), nSeasonStartMonth: r(0, 12),
    warnPercent: r(50, 100), maxWindKmh: r(5, 40), amStartMin: pick([300, 420]), amEndMin: pick([480, 720]), pmStartMin: pick([900, 1140]), pmEndMin: pick([1200, 1410]),
    stressAlerts: rnd() < 0.8, herbHeatC: r(20, 40), pgrHeatC: r(20, 40), liquidHeatC: r(20, 40), granularHeatC: r(20, 45), frostC: r(-5, 5), diseaseAlerts: rnd() < 0.8, dollarSpotPct: r(5, 60),
    primoNotify: rnd() < 0.8, inputNotify: rnd() < 0.8, weatherAlerts: rnd() < 0.8, soilAlerts: rnd() < 0.8, waterNotify: rnd() < 0.8, mowReminderDays: pick([0, 1, 7, 30]), mowReminderSmart: rnd() < 0.6,
    mowHeightMm: pick([0, 6, 40, 90]), lawnAreaM2: pick([0.5, 87.3, 12000]), catcherL: pick([10, 55]), primoPricePerL: pick([0, 80]) });
  const m = E.presetOf(s.modelPreset); s.baseTempC = m.id === 'custom' ? r(-5, 15, 1) : m.base; s.reapplyGdd = m.id === 'custom' ? r(20, 900) : m.threshold;
  if (data.zones.length && rnd() < 0.4) for (let i = 0, n = r(1, 5); i < n; i++) data.zones.push({ id: 50 + i, name: `Extra ${i}`, areaM2: r(1, 900, 2), modelPreset: pick(['', ...grasses.slice(0, -1)]), soil: pick(['', 'loam', 'sandy', 'clay', 'sandyloam']), sprinklerMmHr: pick([0, 7.3]), waterDays: pick([[], [1], [0, 1, 2, 3, 4, 5, 6]]), mowHeightMm: pick([null, 12, 60]) });
  const ids = [0, ...data.zones.map(z => z.id), ...(rnd() < 0.1 ? [999] : [])];
  for (const k of ['primo', 'mows', 'inputs', 'water']) for (const e of data[k]) {
    if (rnd() < 0.5) e.zoneId = pick(ids);
    if (rnd() < 0.1) e.date = pick([today, E.addDays(today, -1), E.addDays(today, -14), E.addDays(today, -400), E.addDays(today, 3)]);
  }
  for (const e of data.inputs) { if (rnd() < 0.3) e.areaM2 = r(1, 500, 1); if (rnd() < 0.1) e.rate = 0; if (rnd() < 0.2) e.productId = 0; if (rnd() < 0.2) e.intervalDays = r(1, 400); }
  for (const e of data.water) { if (rnd() < 0.3) e.areaM2 = r(1, 500, 1); if (rnd() < 0.3) e.mm = r(0.5, 60, 1); }
  data.plan = data.plan.flatMap(p => {
    const q = { ...p, zoneId: pick(ids) }, x = rnd();
    if (x < 0.1) return [];
    if (x < 0.4) { const a = pick(data.products); Object.assign(q, { productId: a.id, product: a.name, category: a.category, form: a.form, rate: a.rate, rateUnit: a.rateUnit, npk: a.npk }); }
    if (x > 0.7) q.date = E.addDays(today, r(-30, 30));
    if (q.kind === 'PGR' && x > 0.7) q.endDate = E.addDays(q.date, r(0, 200));
    if (x > 0.9 && data.inputs.length) q.loggedId = pick(data.inputs).id;
    return x > 0.95 ? [q, { ...q, id: q.id + 5e5 }] : [q];
  });
  if (rnd() < 0.15) data.settings.pgrProductId = 12345;
  // Weather: another climate, a gap, an old download or hardly any of it.
  const by = pick([0, 0, -8, 9, -20]);
  if (by) { for (const d of [...wx.archive, ...wx.recent]) { d.tMax = round(d.tMax + by, 1); d.tMin = round(d.tMin + by, 1); if (d.soil != null) d.soil = round(d.soil + by, 2); } for (const h of wx.hourly) h.temp = round(h.temp + by, 1); }
  const w = rnd();
  if (w < 0.1) wx.hourly = [];
  else if (w < 0.2) for (const d of wx.recent) { delete d.soil; delete d.et0; delete d.rainProb; }
  else if (w < 0.3) wx.recent = wx.recent.filter(() => rnd() < 0.8);
  else if (w < 0.4) { const n = r(1, 20); wx.recent = wx.recent.filter(d => d.date <= E.addDays(today, 15 - n)); wx.hourly = wx.hourly.filter(h => h.time.slice(0, 10) <= E.addDays(today, 15 - n)); }
  else if (w < 0.5) wx.archive = wx.archive.slice(0, pick([0, 30, 400]));
  else if (w < 0.55) { wx.archive = []; wx.recent = []; wx.hourly = []; }
}
