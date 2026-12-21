// Irrigation scheduler: a daily soil-water "bucket" for each zone (the FAO-56 checkbook method).
// Each day the root zone loses the lawn's water use (ET0 x crop coefficient) and gains rain and logged irrigation.
// When it has dried to the refill point, water enough to fill it again. Same maths as the Android app's
// gdd/Irrigation.kt. Pure functions only, so the Supabase reminder function can reuse it.
import { addDays, dowIndex, coolSeason, Src, num, fmt, forZone, zoneList, multiZone } from './engine.js';

/** Plant-available water per mm of soil depth (FAO-56 typical values). */
export const SOILS = [
  { id: 'sandy', label: 'Sandy', awc: 0.08, note: 'Drains fast and holds little, so it needs smaller, more frequent waterings.' },
  { id: 'loam', label: 'Loam', awc: 0.15, note: 'Holds a medium amount of water. The usual garden soil.' },
  { id: 'clay', label: 'Clay', awc: 0.18, note: 'Holds the most water. Water slowly or in two goes so it soaks in rather than running off.' },
];
export const soilOf = id => SOILS.find(x => x.id === id) || SOILS[1];
export const WATER_DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Rain under this (mm) wets the leaves but doesn't reach the roots. */
export const MIN_RAIN = 2;
/** Forecast rain only counts when its chance is at least this (%). */
export const RAIN_PROB = 60;

/** Bucket size for a zone: crop coefficient, root depth, total and readily available water (mm). */
export function bucketFor(settings, zone) {
  const cool = coolSeason(settings);
  const soil = soilOf(zone && zone.soil);
  const kc = cool ? 0.8 : 0.6;
  const rootMm = cool ? 100 : 150;
  const taw = soil.awc * rootMm;
  return { cool, soil, kc, rootMm, taw, raw: taw * 0.5 };
}

const counts = d => d.rain != null && d.rain >= MIN_RAIN && (d.src !== Src.FORECAST || d.rainProb == null || d.rainProb >= RAIN_PROB);

/**
 * Watering plan for one zone. data = the zone's view (forZone), zone = the zone (soil, sprinklerMmHr, waterDays).
 * Returns null without weather. days: today to the end of the forecast (max 14), each
 * { date, mm (to apply, 0 = none), minutes, logged (mm already logged), held (rain due instead), rain, depletion }.
 */
export function waterPlan(engine, data, zone, horizon = 14) {
  if (!engine.hasWeather) return null;
  const b = bucketFor(data.settings, zone);
  const today = engine.today;
  const allowed = (zone && zone.waterDays) || [];
  const rate = zone && zone.sprinklerMmHr > 0 ? zone.sprinklerMmHr : 0;
  const logs = new Map();
  for (const w of data.water) logs.set(w.date, (logs.get(w.date) || 0) + (w.mm || 0));
  const clamp = v => Math.max(0, Math.min(b.taw, v));
  // Spin up over the last four weeks from half full.
  let D = b.raw * 0.5;
  for (let d = addDays(today, -28); d < today; d = addDays(d, 1)) {
    const v = engine.day(d);
    D = clamp(D - (logs.get(d) || 0) + (v.et0 || 0) * b.kc - (counts(v) ? v.rain : 0));
  }
  const now = D;
  const out = [];
  const end = engine.forecastEnd && engine.forecastEnd < addDays(today, horizon - 1) ? engine.forecastEnd : addDays(today, horizon - 1);
  for (let d = today; d <= end; d = addDays(d, 1)) {
    const v = engine.day(d);
    if (v.src === Src.NORMAL) break;
    const logged = logs.get(d) || 0;
    const row = { date: d, mm: 0, minutes: null, logged, held: null, rain: counts(v) ? v.rain : 0, rainProb: v.rainProb ?? null, depletion: D };
    if (logged > 0) D = clamp(D - logged);
    else if (D >= b.raw && (!allowed.length || allowed.includes(dowIndex(d)))) {
      // Rain likely today or in the next two days: hold off if it brings the soil back above the refill point,
      // otherwise water only what the rain won't cover.
      let due = 0, rainDate = null;
      for (let k = 0; k <= 2; k++) { const r = engine.day(addDays(d, k)); if (r.src !== Src.NORMAL && counts(r)) { due += r.rain; rainDate = rainDate || r.date; } }
      if (due > 0 && D - due < b.raw) row.held = { rain: due, date: rainDate };
      else {
        row.mm = Math.max(1, Math.ceil(D - due));
        row.minutes = rate ? Math.round(row.mm / rate * 60) : null;
        D = 0;
      }
    }
    D = clamp(D + (v.et0 || 0) * b.kc - row.rain);
    out.push(row);
  }
  return { ...b, depletion: now, fullPct: b.taw > 0 ? Math.round((1 - now / b.taw) * 100) : 100, days: out, rate, allowed };
}

const when = (d, today) => d === today ? 'today' : d === addDays(today, 1) ? 'tomorrow' : `on ${fmt.dowShort(d)}`;
export const minLabel = m => m >= 90 ? `${Math.floor(m / 60)} h ${m % 60 ? `${m % 60} min` : ''}`.trim() : `${m} min`;

/** One-line summary for the next 7 days: { title, sub, next, today (watering due today), loggedToday }. */
export function planSummary(plan, today) {
  if (!plan) return null;
  const week = plan.days.filter(x => x.date <= addDays(today, 6));
  const next = week.find(x => x.mm > 0);
  const loggedToday = (plan.days[0] && plan.days[0].date === today && plan.days[0].logged) || 0;
  const held = week.find(x => x.held && (!next || x.date < next.date));
  const rainDay = week.filter(x => x.rain >= MIN_RAIN).sort((a, b) => b.rain - a.rain)[0];
  let title, sub = null;
  if (next) {
    title = `Water ${num(next.mm, 0)} mm ${when(next.date, today)}`;
    if (next.minutes) sub = `About ${minLabel(next.minutes)} at ${num(plan.rate, 1)} mm/h`;
  } else title = 'No watering needed this week';
  if (held) sub = [sub, `${num(held.held.rain, 0)} mm rain due ${when(held.held.date, today).replace(/^on /, '')}`].filter(Boolean).join(' · ');
  else if (!next && rainDay) sub = `${num(rainDay.rain, 0)} mm rain due ${when(rainDay.date, today).replace(/^on /, '')}`;
  if (loggedToday && !(next && next.date === today)) sub = [`Watered ${num(loggedToday, 0)} mm today`, sub].filter(Boolean).join(' · ');
  const count = week.filter(x => x.mm > 0);
  return { title, sub, next, today: !!(next && next.date === today), loggedToday, week, totalMm: count.reduce((a, x) => a + x.mm, 0), waterings: count.length };
}

/** Watering reminders for the morning of a watering day, one per zone: [{ key, title, body }]. */
export function waterReminders(all, engine, today) {
  const out = [];
  const multi = multiZone(all);
  for (const z of zoneList(all)) {
    const data = forZone(all, z);
    const p = waterPlan(engine.forSettings(data.settings), data, z, 3);
    const d = p && p.days[0];
    if (!d || d.date !== today || !(d.mm > 0)) continue;
    out.push({ key: `water-${today}${multi ? `-z${z.id}` : ''}`, title: `${multi ? `${z.name}: w` : 'W'}ater ${num(d.mm, 0)} mm today`,
      body: `The soil has dried to the refill point and no useful rain is due.${d.minutes ? ` That's about ${minLabel(d.minutes)} at ${num(p.rate, 1)} mm/h.` : ''} Tap Done on Home once you've watered.` });
  }
  return out;
}
