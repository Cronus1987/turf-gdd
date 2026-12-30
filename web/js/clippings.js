// Clipping tracking: how much each mow caught against what the zone would usually grow (port of gdd/Clippings.kt).
import { addDays, daysBetween, regulationAt, gp, num, zoneList, forZone, multiZone, scalps } from './engine.js';

/** Interval lengths tried when looking for the one that fits a zone's clippings (GDD). */
const TRY = Array.from({ length: 43 }, (_, i) => 80 + i * 10);
export const CLIP = {
  CYCLES: 3, // finished cycles needed before a suggestion
  MOWS: 2, // mows with a catcher fill for a cycle to count
  STEP: 20, // the most a suggestion moves the interval (GDD)
  MAX_GAP: 21, // days since the last mow; longer gaps say little about the PGR
  HEIGHT: 2, // mm the cut height may change; a lower cut catches old growth too
  LOOKBACK: 6, // cycles used
  CUT: 0.5, // growth cut at peak regulation until there is enough to measure it (same as the mowing guide)
  FIT: 0.6, // a new interval must leave at most this share of the error the current one leaves
  MANY: 3, MANY_FIT: 0.75, // the same when enough cycles have this many mows, which show the curve more clearly
};
export const FILLS = [[0, '0', 'Nothing caught'], [0.25, '¼', 'Quarter full'], [0.5, '½', 'Half full'], [0.75, '¾', 'Three quarters full'], [1, 'Full', 'Full']];
/** "½ full", "2.5 catchers". */
export const fillText = c => (c === 0 ? 'nothing caught' : c === 1 ? 'full catcher' : c > 1 ? `${num(c)} catchers` : `catcher ${(FILLS.find(f => f[0] === c) || [0, num(c)])[1]} full`);

const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);

/**
 * Least squares for rate = usual × (1 − cut × regulation), where regulation follows the app's PGR curve for `interval`.
 * With `cut` given, only the usual rate is measured.
 */
function fit(mows, interval, cut) {
  const n = mows.length;
  const reg = mows.map(m => sum(m.days, d => d.w * Math.max(0, ...d.g.map(g => regulationAt(g, interval)))) / sum(m.days, d => d.w));
  const y = mows.map(m => m.rate);
  let usual, c = cut;
  if (cut != null) usual = sum(y, x => x) / sum(reg, r => 1 - cut * r);
  else {
    const mr = sum(reg, r => r) / n, my = sum(y, v => v) / n;
    const srr = sum(reg, r => (r - mr) ** 2);
    if (srr < 1e-9) return null;
    const slope = reg.reduce((t, r, i) => t + (r - mr) * (y[i] - my), 0) / srr;
    usual = my - slope * mr; c = -slope / usual;
  }
  if (!(usual > 0)) return null;
  return { interval, usual, cut: c, err: reg.reduce((t, r, i) => t + (y[i] - usual * (1 - c * r)) ** 2, 0) };
}

/**
 * Clippings of one zone's data (from forZone). Each mow with a catcher fill becomes litres per 100 m² for each day of ideal
 * growth since the mow before it. null = no weather. since = the day a suggestion was last answered.
 */
export function clippings(engine, data, since = '') {
  const e = engine.forSettings(data.settings), s = data.settings, area = s.lawnAreaM2;
  if (!e.hasWeather || !(area > 0)) return null;
  const apps = [...new Set(data.primo.map(p => p.date))].sort();
  const all = [...data.mows, ...scalps(data)].filter(m => m.date <= e.today).sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  const from = apps[Math.max(0, apps.length - CLIP.LOOKBACK - 1)] || '';
  const mows = [];
  all.forEach((m, i) => {
    const prev = all[i - 1];
    if (m.catcher == null || !prev || m.date < from) return;
    const gap = daysBetween(prev.date, m.date);
    if (gap < 1 || gap > CLIP.MAX_GAP || Math.abs(prev.heightMm - m.heightMm) > CLIP.HEIGHT) return;
    const days = e.range(addDays(prev.date, 1), m.date).map(v => ({ w: (gp(v) ?? 0) / 100,
      g: apps.filter(a => a <= v.date).slice(-2).map(a => e.gddBetween(a, v.date)) }));
    const grow = sum(days, d => d.w);
    if (grow < 0.5) return; // barely growing
    const before = apps.filter(a => a < m.date), app = before[before.length - 1] || null;
    // Where the dot sits: the middle of the growth it caught since that application.
    const own = app ? e.range(addDays(prev.date, 1) > app ? addDays(prev.date, 1) : app, m.date).map(v => [(gp(v) ?? 0) / 100, e.gddBetween(app, v.date)]) : [];
    const ow = sum(own, x => x[0]);
    mows.push({ id: m.id, date: m.date, app, days, gdd: ow > 0 ? sum(own, x => x[0] * x[1]) / ow : null,
      rate: m.catcher * (m.catcherL || s.catcherL) / area * 100 / grow });
  });
  const lastApp = apps[apps.length - 1] || null;
  const cyclesWith = n => apps.filter((a, i) => (i < apps.length - 1 || e.gddBetween(a, addDays(e.today, -1)) >= s.reapplyGdd)
    && mows.filter(m => m.app === a).length >= n);
  const counted = cyclesWith(CLIP.MOWS), share = cyclesWith(CLIP.MANY).length >= CLIP.CYCLES ? CLIP.MANY_FIT : CLIP.FIT;
  const base = mows.length ? fit(mows, s.reapplyGdd, CLIP.CUT) : null;
  if (!base) return { mows: [], cycles: counted.length, interval0: s.reapplyGdd, interval: s.reapplyGdd, cut: CLIP.CUT, usual: null, measured: false, suggest: null };
  let best = null;
  if (counted.length >= CLIP.CYCLES) {
    for (const t of TRY) { if (t < s.reapplyGdd / 2 || t > s.reapplyGdd * 2) continue; // too far off to believe
      const f = fit(mows, t, null); if (f && f.cut >= 0.15 && f.cut <= 0.95 && (!best || f.err < best.err)) best = f; }
  }
  const off = best ? best.interval - s.reapplyGdd : 0;
  const now = best && fit(mows, s.reapplyGdd, null);
  const better = !!best && Math.abs(off) >= 15 && (!now || best.err <= share * now.err);
  // The drawn line: the zone's own interval once it clearly fits better, else the current one.
  const curve = better ? best : now && now.cut >= 0.15 && now.cut <= 0.95 ? now : base;
  const out = mows.map(m => ({ id: m.id, date: m.date, gdd: m.gdd, pct: m.rate / curve.usual * 100, current: m.app === lastApp }));
  const fresh = counted.filter(a => a > since).length;
  let suggest = null;
  if (better && fresh >= CLIP.CYCLES) {
    suggest = { to: s.reapplyGdd + Math.max(-CLIP.STEP, Math.min(CLIP.STEP, off)), peak: best.interval / 1.3, back: best.interval / 1.3 * 1.8, mows: mows.length };
  }
  return { mows: out, cycles: counted.length, interval0: s.reapplyGdd, interval: curve.interval, cut: curve.cut, usual: curve.usual, measured: curve !== base, suggest };
}

/** The day a zone's last suggestion was answered. A lawn without zones keeps it in the settings. */
export const clipSince = (all, z) => (all.zones.some(x => x.id === z.id) ? z.clipDate : all.settings.clipDate) || '';
export const zoneClippings = (engine, all, z) => clippings(engine, forZone(all, z), clipSince(all, z));
/** Zones with a suggestion to answer: [{ zone, from, suggest }]. */
export function clipSuggestions(engine, all) {
  if (!all.settings.askCatcher || !all.mows.some(m => m.catcher != null)) return [];
  return zoneList(all).map(zone => { const c = zoneClippings(engine, all, zone); return c && c.suggest ? { zone, from: c.interval0, suggest: c.suggest } : null; }).filter(Boolean);
}
/** Answers a suggestion: `to` = the new interval for this zone only, null = keep the current one. */
export function answerSuggestion(all, z, to, today) {
  if (!all.zones.some(x => x.id === z.id)) return { ...all, settings: { ...all.settings, clipDate: today, ...(to ? { reapplyGdd: to } : {}) } };
  const mark = f => ({ ...all, zones: all.zones.map(x => (x.id === z.id ? { ...x, clipDate: today, ...f } : x)) });
  if (!to) return mark({});
  if (!multiZone(all)) { const d = mark({}); return { ...d, settings: { ...d.settings, reapplyGdd: to } }; } // one lawn uses the model in Settings
  if (z.modelPreset) return mark({ reapplyGdd: to });
  const s = all.settings; // was on the lawn's model: give it its own copy, and keep its cut height
  return mark({ modelPreset: s.modelPreset, baseTempC: s.baseTempC, reapplyGdd: to, ...(!(z.mowHeightMm > 0) && s.mowHeightMm > 0 ? { mowHeightMm: s.mowHeightMm } : {}) });
}
/** Why a suggestion is made, in words. */
export function suggestText(from, x) {
  return (x.to > from ? `The PGR was still at its strongest about ${num(x.peak, 0)} GDD after spraying, later than expected, so you can wait a bit longer than ${num(from)}.`
    : x.back < from ? `Growth was back to usual about ${num(x.back, 0)} GDD after spraying. Your reminder is at ${num(from)}, a little late.`
      : `The PGR was strongest about ${num(x.peak, 0)} GDD after spraying and growth picked up after that, sooner than expected.`)
    + ` Based on ${x.mows} mows.`;
}
/**
 * Splits a mow into one log per zone when each zone has its own catcher fill. fills = { zoneId: catchers or null }. The first
 * keeps the id; the others count up from `more`, because the ids after an edited log can belong to its neighbours.
 */
export function mowsFrom(m, ids, fills, catcherL, more = m.id + 1) {
  return ids.map((zoneId, i) => { const { catcher, catcherL: old, ...r } = m; const c = fills[zoneId];
    return { ...r, id: i ? more + i - 1 : m.id, zoneId, ...(c == null ? {} : { catcher: c, catcherL, clippingsCollected: c > 0 }) }; });
}
