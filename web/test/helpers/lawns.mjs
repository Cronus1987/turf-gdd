// Made-up Dubbo-like weather and lawns for the tests. The same seed always gives the same data.
import * as E from '../../js/engine.js';

let seed = 1;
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
  return { version: 1, settings, zones, products, notified: [], marks: [],
    primo: some(6, () => ({ ...log(), date: ago(240), rateMlPer100m2: pick([4, 8]), areaM2: 100 })),
    mows: some(20, () => ({ ...log(), date: ago(40), heightMm: pick([15, 20, 25]), clippingsCollected: false })),
    inputs: some(14, () => { const p = pick(products); return { ...log(), date: ago(150), form: p.form, category: p.category, product: p.name, rate: p.rate, rateUnit: p.rateUnit, npk: p.npk,
      reminderMode: pick(['AUTO', 'MANUAL', 'NONE']), intervalDays: pick([0, 21]), reminderDone: rnd() < 0.1, productId: p.id }; }),
    water: some(12, () => ({ ...log(), date: ago(30), mm: pick([5, 10, 15]) })),
    plan: E.starterPlan(E.seasonStartOf(today, -32), rnd() < 0.3, 1.4, 0) };
}
