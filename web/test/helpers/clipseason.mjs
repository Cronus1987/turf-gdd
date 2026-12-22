// A made-up summer: PGR about every 220 GDD, a mow every 4 to 6 days, and clippings that follow the PGR curve for `fits` GDD.
import * as E from '../../js/engine.js';

/** Logs from `start` to `today` for one zone, on an engine for its grass. */
export function clipLogs(engine, area, { fits, start, today, reapply = 230, catcherL = 50, zoneId = 0, id = 1, every = 4 }) {
  const apps = [start], mows = []; let grown = 0, last = null, gap = every;
  for (let d = start; d <= today; d = E.addDays(d, 1)) {
    if (engine.gddBetween(apps[apps.length - 1], E.addDays(d, -1)) >= reapply) apps.push(d);
    const reg = Math.max(...apps.slice(-2).map(a => E.regulationAt(engine.gddBetween(a, d), fits)));
    grown += E.gp(engine.day(d)) / 100 * (1 - 0.5 * reg);
    if (!last || E.daysBetween(last, d) >= gap) {
      const full = Math.round(grown * 0.25 * area / 100 * 8) / 8; // eighths, so finer than the quick picks
      mows.push({ id: id + mows.length, date: d, heightMm: 20, notes: '', photos: [], zoneId, ...(last ? { catcher: full, catcherL } : {}) });
      last = d; grown = 0; gap = every + mows.length % 3;
    }
  }
  return { mows, primo: apps.map((date, i) => ({ id: id + 500 + i, date, zoneId, areaM2: area, rateMlPer100m2: 4, notes: '', photos: [] })) };
}

export function season({ fits, days, every, start = '2026-11-01' }) {
  const today = E.addDays(start, days), wx = { archive: [], recent: [] };
  for (let i = -30; i < days + 16; i++) wx.recent.push({ date: E.addDays(start, i), tMax: 31 + 3 * Math.sin(i / 3), tMin: 16 + 2 * Math.cos(i / 4), rain: 0 });
  const settings = { ...E.DEFAULT_SETTINGS, lawnAreaM2: 100 }, engine = new E.Engine(wx, settings, today);
  return { engine, today, wx, data: { ...E.emptyData(), settings, ...clipLogs(engine, 100, { fits, start, today, every }) } };
}
