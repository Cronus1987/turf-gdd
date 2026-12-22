// The Today card and the morning summary: which jobs show, when, and what the bin and Reschedule do.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { lawnJobs, moveOptions, morningSummary, jobDates, cycleOnCard, duesOnCard } from '../js/today.js';
import { waterPlan } from '../js/irrigation.js';
import { toRecords, fromRecords } from '../js/records.js';
import { climate, weather } from './helpers/lawns.mjs';

const days = climate('2015-01-01', '2028-12-31');
const today = '2026-12-22';
const day = n => E.addDays(today, n);
const zones = [{ id: 1, name: 'Front', areaM2: 50 }, { id: 2, name: 'Back', areaM2: 80 }, { id: 3, name: 'Side', areaM2: 30 }];
const lawn = o => ({ ...E.emptyData(), settings: { ...E.DEFAULT_SETTINGS, diseaseAlerts: false }, ...o });
const watered = zs => zs.map((z, i) => ({ id: 900 + i, date: today, mm: 30, zoneId: z }));
/** Calm, mild and dry every day from today, unless changed by f. */
const calm = (f = x => x, t = today) => {
  const wx = weather(days, t);
  const fix = d => f({ ...d, tMax: 27, tMin: 14, rain: 0, rainProb: 0 });
  wx.recent = wx.recent.map(d => (d.date >= t ? fix(d) : d));
  wx.hourly = wx.hourly.map(h => (h.time >= t ? { ...h, temp: 22, rh: 60, wind: 8, gust: 12, rain: 0, rainProb: 0 } : h));
  return wx;
};
const jobs = (d, wx = calm(), t = today) => lawnJobs(d, wx, `${t}T06:00`);
const iron = (id, date, zoneId = 0, o = {}) => ({ id, date, product: 'Liquid Iron', category: 'IRON', form: 'Liquid', rate: 1, rateUnit: 'L/100 m²', npk: '', reminderMode: 'MANUAL', intervalDays: 21, zoneId, ...o });
const pgr = (id, date, zoneId = 0) => ({ id, date, rateMlPer100m2: 4, areaM2: 50, zoneId });
const mow = (id, date, zoneId = 0) => ({ id, date, heightMm: 20, zoneId });
const find = (list, kind) => list.find(j => j.kind === kind);

test('a due input is on today, with the spray window', () => {
  const j = find(jobs(lawn({ water: watered([0]), inputs: [iron(1, day(-21))] })).today, 'input');
  assert.equal(j.title, 'Liquid Iron is due');
  assert.equal(j.detail, 'Good spray window 7am–10am');
  assert.deepEqual(j.keys, ['input-1']);
});

test('Reschedule moves a job to the new day and it comes back then', () => {
  let d = lawn({ water: watered([0]), inputs: [iron(1, day(-21))] });
  d = E.setMarks(d, ['input-1'], day(2), today);
  const now = jobs(d);
  assert.equal(find(now.today, 'input'), undefined);
  const n = find(now.next, 'input');
  assert.equal(n.date, day(2)); assert.equal(n.detail, 'Moved from Tue 22');
  assert.ok(find(jobs(d, calm(x => x, day(2)), day(2)).today, 'input'), 'due on the day it was moved to');
  assert.ok(find(jobs(d, calm(x => x, day(4)), day(4)).today, 'input'), 'still due if that day was missed');
});

test('the bin skips a job once and the next one comes after the usual interval', () => {
  let d = lawn({ water: watered([0]), inputs: [iron(1, day(-21))], primo: [pgr(2, day(-45))], mows: [mow(3, day(-20))] });
  const before = jobs(d).today;
  assert.deepEqual(before.map(j => j.kind), ['mow', 'pgr', 'input']);
  for (const j of before) d = E.setMarks(d, j.keys, '', today);
  assert.deepEqual(jobs(d).today, []);
  assert.equal(d.inputs.length + d.primo.length + d.mows.length, 3, 'logs stay');
  assert.equal(find(jobs(d, calm(x => x, day(21)), day(21)).today, 'input').title, 'Liquid Iron is due');
  assert.equal(find(jobs(d, calm(x => x, day(20)), day(20)).today, 'input'), undefined);
  assert.ok(find(jobs(d, calm(x => x, day(40)), day(40)).today, 'pgr'));
});

test('taking the mark off again is Undo', () => {
  const d = lawn({ water: watered([0]), inputs: [iron(1, day(-21))] });
  const gone = E.setMarks(d, ['input-1'], '', today);
  assert.deepEqual(jobs(E.clearMarks(gone, ['input-1'])).today, jobs(d).today);
});

test('logging the job again starts a fresh one', () => {
  let d = E.setMarks(lawn({ water: watered([0]), inputs: [iron(1, day(-21))] }), ['input-1'], '', today);
  d = { ...d, inputs: [...d.inputs, iron(2, day(1))] };
  assert.ok(find(jobs(d, calm(x => x, day(22)), day(22)).today, 'input'));
});

test('watering can be moved or skipped, and the plan waters on the new day', () => {
  const dry = calm(x => ({ ...x, et0: 8 }));
  const wx = { ...dry, recent: dry.recent.map(x => (x.date < today ? { ...x, rain: 0, et0: 8 } : x)) };
  const d = lawn({});
  const w = find(jobs(d, wx).today, 'water');
  assert.match(w.title, /^Water \d+ mm$/);
  const plan = x => waterPlan(new E.Engine(wx, x.settings, today), E.forZone(x, E.currentZone(x)), E.currentZone(x)).days.find(r => r.mm > 0).date;
  assert.equal(plan(d), today);
  assert.equal(plan(E.setMarks(d, w.keys, day(2), today)), day(2));
  assert.equal(plan(E.setMarks(d, w.keys, '', today)), day(1), 'skipped for today only');
  const m = jobs(E.setMarks(d, w.keys, day(2), today), wx);
  assert.equal(find(m.today, 'water'), undefined); assert.equal(find(m.next, 'water').date, day(2));
});

test('zones with the same job share a line', () => {
  const d = lawn({ zones, water: watered([1, 2, 3]), mows: [mow(1, day(-20), 1), mow(2, day(-20), 2), mow(3, day(0), 3)] });
  const m = jobs(d).today.filter(j => j.kind === 'mow');
  assert.deepEqual(m.map(j => j.title), ['Mow Front and Back']);
  assert.match(m[0].detail, /^Cut at \d+ mm/);
  assert.deepEqual(m[0].log.zones, [1, 2]); assert.equal(m[0].keys.length, 2);
});

test('a job that clashes with heat waits for the first clear day', () => {
  const wx = calm(x => (x.date >= day(1) && x.date <= day(3) ? { ...x, tMax: 37 } : x));
  const r = jobs(lawn({ water: watered([0]), inputs: [iron(1, day(-21))] }), wx);
  assert.equal(find(r.today, 'input'), undefined);
  const n = find(r.next, 'input');
  assert.equal(n.date, day(4)); assert.equal(n.detail, 'Due now, but 37°C is forecast, so wait');
  const all = jobs(lawn({ water: watered([0]), inputs: [iron(1, day(-21))] }), calm(x => ({ ...x, tMax: 37 })));
  assert.equal(find(all.today, 'input').detail, "Hold off: 37°C is forecast and there's no clear day yet");
});

test('PGR held back on several zones is one line from the earliest due date', () => {
  const wx = calm(x => (x.date >= day(1) && x.date <= day(3) ? { ...x, tMax: 37 } : x));
  const next = jobs(lawn({ zones, water: watered([1, 2, 3]), primo: [pgr(1, day(-11), 1), pgr(2, day(-12), 2), pgr(3, day(-13), 3)] }), wx).next.filter(j => j.kind === 'pgr');
  assert.deepEqual(next.map(j => [j.title, j.date]), [['PGR on Front, Back and Side', day(4)]]);
  assert.match(next[0].detail, /^Due from \w+ \d+, but 37°C is forecast, so wait$/);
});

test('a planned item for the same job is not listed twice, and binning it hides both', () => {
  const plan = [{ id: 5, kind: 'WETTING', date: day(1), zoneId: 0 }];
  const wet = iron(1, day(-21), 0, { product: 'Wetter', category: 'WETTING' });
  let d = lawn({ water: watered([0]), inputs: [wet], plan });
  const r = jobs(d); const list = x => [...x.today, ...x.next].filter(j => j.kind !== 'water'); const all = list(r);
  assert.deepEqual(all.map(j => j.keys), [['input-1', 'plan-5']]);
  d = E.setMarks(d, all[0].keys, '', today);
  assert.deepEqual(list(jobs(d)), []);
});

test('no PGR job while the grass is dormant', () => {
  const t = '2026-07-10';
  const r = lawnJobs(lawn({ primo: [pgr(1, '2026-03-20')] }), weather(days, t), `${t}T07:00`);
  assert.equal(find([...r.today, ...r.next], 'pgr'), undefined); assert.equal(r.paused, true);
});

test('Reschedule suggests three later days and marks the good one', () => {
  const wx = calm(x => (x.date === day(3) ? { ...x, tMax: 37 } : x));
  const d = lawn({ water: watered([0]), inputs: [iron(1, day(-21))] });
  const o = moveOptions(d, wx, `${today}T06:00`, find(jobs(d).today, 'input'));
  assert.deepEqual(o.map(x => x.date), [day(1), day(2), day(4)]);
  assert.equal(o[0].note, '37°C is forecast, so not ideal');
  assert.equal(o[2].note, 'Good spray window 7am–10am'); assert.deepEqual(o.map(x => x.best), [false, false, true]);
});

test('the morning summary is one notification with everything for the day', () => {
  const d = lawn({ water: watered([0]), inputs: [iron(1, day(-21)), iron(2, day(-20), 0, { product: 'Seaweed', category: 'BIOSTIM' })] });
  const s = morningSummary(d, calm(), `${today}T07:00`, new Set());
  assert.equal(s.title, 'Today: Liquid Iron is due');
  assert.equal(s.body, 'Good spray window 7am–10am. Tomorrow: Seaweed.');
  assert.equal(s.keys[0], `today-${today}`);
});

test('no summary on a day with nothing to do, or for reminders that are switched off', () => {
  const none = lawn({ water: watered([0]), inputs: [iron(1, day(-20))] });
  assert.equal(morningSummary(none, calm(), `${today}T07:00`, new Set()), null, 'a job tomorrow is not enough');
  const off = lawn({ water: watered([0]), inputs: [iron(1, day(-21))] }); off.settings.inputNotify = false;
  assert.equal(morningSummary(off, calm(), `${today}T07:00`, new Set()), null);
  const moved = E.setMarks(lawn({ water: watered([0]), inputs: [iron(1, day(-21))] }), ['input-1'], day(3), today);
  assert.equal(morningSummary(moved, calm(), `${today}T07:00`, new Set()), null, 'moved jobs wait for their day');
});

test('a frost warning is sent once, not every morning', () => {
  const wx = calm(x => (x.date === day(1) ? { ...x, tMin: 0 } : x));
  const d = lawn({ water: watered([0]) });
  const s = morningSummary(d, wx, `${today}T07:00`, new Set());
  assert.equal(s.title, 'Frost likely tomorrow');
  assert.equal(morningSummary(d, wx, `${today}T07:00`, new Set(s.keys)), null);
});

test('moved and removed jobs sync to the other device', () => {
  const d = E.setMarks(lawn({ inputs: [iron(1, day(-21))] }), ['input-1'], day(2), today);
  const back = fromRecords([...toRecords(d)].map(([k, data]) => { const i = k.indexOf('/'); return { kind: k.slice(0, i), id: k.slice(i + 1), data, deleted: false }; }));
  assert.deepEqual(back.marks, d.marks);
});

/** Calm weather except for strong wind all day on the given days. */
const windy = (...ds) => { const wx = calm(); wx.hourly = wx.hourly.map(h => (ds.includes(h.time.slice(0, 10)) ? { ...h, wind: 40, gust: 60 } : h)); return wx; };

test('a spray job waits for the next good spray window, and says why', () => {
  const d = lawn({ water: watered([0]), inputs: [iron(1, day(-21))] });
  const now = jobs(d, windy(today, day(1)));
  assert.equal(find(now.today, 'input'), undefined);
  const j = find(now.next, 'input');
  assert.equal(j.date, day(2)); assert.equal(j.detail, "Due now, but it's not spraying weather, so wait");
  assert.equal(morningSummary(d, windy(today, day(1)), `${today}T07:00`, new Set()), null, 'no summary for a job that has to wait');
  const none = find(jobs(d, windy(...Array.from({ length: 16 }, (_, i) => day(i)))).today, 'input');
  assert.ok(none.held); assert.match(none.detail, /^Hold off: it's not spraying weather and there's no clear day yet/);
});

test('granular products and jobs moved by hand stay put in poor spraying weather', () => {
  const feed = { ...iron(1, day(-21)), form: 'Granular', category: 'FERT_GRANULAR' };
  assert.ok(find(jobs(lawn({ water: watered([0]), inputs: [feed] }), windy(today)).today, 'input'));
  const d = E.setMarks(lawn({ water: watered([0]), inputs: [iron(1, day(-22))] }), ['input-1'], today, day(-1));
  assert.match(find(jobs(d, windy(today)).today, 'input').detail, /Not spraying weather today/);
});

test('after the last spray window of the day the job moves to tomorrow', () => {
  const d = lawn({ water: watered([0]), inputs: [iron(1, day(-21))] });
  const j = find(lawnJobs(d, calm(), `${today}T22:00`).next, 'input');
  assert.equal(j.date, day(1)); assert.equal(j.detail, "Due now, but today's spray windows have passed, so wait");
});

test('one disease warning per humid spell, however long, and the bin lasts until it ends', () => {
  let d = { ...lawn({ water: watered([0]) }), settings: { ...E.DEFAULT_SETTINGS, weatherAlerts: false, diseaseOff: 'pythium,largepatch' } };
  const humid = (t, from, to) => { const wx = weather(days, t); wx.hourly = wx.hourly.map(h => { const k = h.time.slice(0, 10); return { ...h, temp: 24, rh: k >= from && k <= to ? 92 : 30 }; }); return wx; };
  const warn = t => lawnJobs(d, humid(t, day(0), day(50)), `${t}T07:00`).today.filter(j => j.icon === 'disease');
  const seen = new Set(); let sent = 0;
  for (let i = 0; i < 45; i++) {
    const t = day(i), m = morningSummary({ ...d, water: watered([0]).map(w => ({ ...w, date: t })) }, humid(t, day(0), day(50)), `${t}T07:00`, seen);
    if (m && /risk/.test(m.title)) sent++;
    if (m) m.keys.forEach(k => seen.add(k));
  }
  assert.ok(sent >= 1 && sent <= 2, `sent ${sent}`);
  const start = [...Array(10).keys()].map(day).find(t => warn(t).length);
  d = E.setMarks(d, warn(start)[0].keys, '', start);
  for (let i = 1; i <= 20; i++) assert.deepEqual(warn(E.addDays(start, i)), [], `day ${i}`);
  // A dry fortnight ends the spell, so the next one warns again.
  const later = day(40), wx = humid(later, day(36), day(60));
  assert.equal(lawnJobs(d, wx, `${later}T07:00`).today.filter(j => j.icon === 'disease').length, 1);
});

test('the calendar, logs and gauge use the dates on the Today card', () => {
  const wx = calm(), e = new E.Engine(wx, E.DEFAULT_SETTINGS, today);
  let d = lawn({ water: watered([0]), inputs: [iron(1, day(-21))], primo: [pgr(2, day(-45))], plan: [{ id: 5, kind: 'WETTING', date: today, zoneId: 0, form: 'Liquid', category: 'WETTING' }] });
  const zone = E.zoneList(d)[0], dates = () => jobDates(d, wx, `${today}T06:00`);
  const due = () => duesOnCard(e.activeDues(E.forView(d, 0)), dates())[0], cyc = () => cycleOnCard(e.cycle(E.forZone(d, zone)), dates(), zone.id);
  assert.equal(due().date, today); assert.equal(cyc().predicted, today); assert.equal(dates().get('plan-5').date, today);
  d = E.setMarks(d, ['input-1', `pgr-2-z${zone.id}`, 'plan-5'], day(3), today);
  assert.equal(due().date, day(3)); assert.ok(due().moved); assert.equal(cyc().predicted, day(3)); assert.equal(dates().get('plan-5').date, day(3));
  d = E.setMarks(d, ['input-1', `pgr-2-z${zone.id}`, 'plan-5'], '', today);
  assert.equal(due().date, day(21)); assert.ok(due().skipped); assert.ok(cyc().predicted > day(5)); assert.equal(dates().get('plan-5').date, null);
});
