// The faults found in the third review (2.30): part-treated lawns, dormant watering, per-zone figures, saved areas, job order and imports.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { lawnJobs, jobDates, cycleOnCard } from '../js/today.js';
import { waterPlan } from '../js/irrigation.js';
import { rowsToProducts, mergeProducts } from '../js/importer.js';
import { climate, weather } from './helpers/lawns.mjs';

const days = climate('2015-01-01', '2028-12-31');
const today = '2026-12-22';
const day = n => E.addDays(today, n);
const zones = [{ id: 1, name: 'Front', areaM2: 50 }, { id: 2, name: 'Back', areaM2: 80 }, { id: 3, name: 'Side', areaM2: 30 }];
const lawn = o => ({ ...E.emptyData(), settings: { ...E.DEFAULT_SETTINGS, diseaseAlerts: false }, ...o });
const engine = (t = today) => new E.Engine(weather(days, t), E.DEFAULT_SETTINGS, t);
/** Calm, mild and dry from today; pm = the spray weather in the evening, am = in the morning. */
const calm = ({ am = 8, pm = 8 } = {}) => {
  const wx = weather(days, today);
  wx.recent = wx.recent.map(d => (d.date >= today ? { ...d, tMax: 27, tMin: 14, rain: 0, rainProb: 0 } : d));
  wx.hourly = wx.hourly.map(h => (h.time >= today ? { ...h, temp: 22, rh: 60, wind: +h.time.slice(11, 13) < 12 ? am : pm, gust: 12, rain: 0, rainProb: 0 } : h));
  return wx;
};
const jobs = (d, wx = calm(), at = '06:00') => lawnJobs(d, wx, `${today}T${at}`);
const iron = (id, date, zoneId = 0, o = {}) => ({ id, date, product: 'Liquid Iron', category: 'IRON', form: 'Liquid', rate: 1, rateUnit: 'L/100 m²', npk: '', reminderMode: 'MANUAL', intervalDays: 21, zoneId, ...o });
const pgr = (id, date, zoneId = 0) => ({ id, date, rateMlPer100m2: 4, areaM2: 50, zoneId });
const mow = (id, date, zoneId = 0) => ({ id, date, heightMm: 20, zoneId });
const watered = zs => zs.map((z, i) => ({ id: 900 + i, date: today, mm: 30, zoneId: z }));

test('a whole-lawn reminder leaves out a zone that was treated again since', () => {
  const d = lawn({ zones, water: watered([1, 2, 3]), inputs: [iron(1, day(-21)), iron(2, day(-2), 1)] });
  const j = jobs(d).today.find(x => x.kind === 'input');
  assert.deepEqual(j.zones, [2, 3]);
  assert.equal(j.title, 'Liquid Iron on Back and Side is due');
  assert.deepEqual(j.log.zones, [2, 3]);
  const all = jobs({ ...d, inputs: [iron(1, day(-21))] }).today.find(x => x.kind === 'input');
  assert.equal(all.title, 'Liquid Iron is due');
  assert.equal(all.log.zoneId, 0);
  const one = jobs({ ...d, inputs: [iron(1, day(-21)), iron(2, day(-2), 1), iron(3, day(-1), 3)] }).today.find(x => x.kind === 'input');
  assert.equal(one.log.zoneId, 2);
});

test('skipping a part-lawn reminder keeps it to the same zones', () => {
  const d = E.setMarks(lawn({ zones, inputs: [iron(1, day(-21)), iron(2, day(-20), 1)] }), ['input-1'], '', day(-20));
  assert.deepEqual(jobs(d).next.find(x => x.keys[0] === 'input-1').zones, [2, 3]);
});

test('the stock check only counts the zones left to treat', () => {
  const p = { id: 7, name: 'Liquid Iron', packUnit: 'L', stockTracked: true, stockQty: 1.2, stockDate: day(-1), stockAt: 0, rate: 1, rateUnit: 'L/100 m²' };
  const d = lawn({ zones, products: [p], water: watered([1, 2, 3]), inputs: [iron(1, day(-21), 0, { productId: 7 }), iron(2, day(-2), 1, { productId: 7 })] });
  assert.doesNotMatch(jobs(d).today.find(x => x.kind === 'input').detail, /Only/, '110 m² needs 1.1 L');
  assert.match(jobs({ ...d, inputs: d.inputs.slice(0, 1) }).today.find(x => x.kind === 'input').detail, /Only 1.2 L left and this needs 1.6 L/);
});

test('logging for some zones saves one log each and splits a total by area', () => {
  const d = lawn({ zones });
  const out = E.inputsFrom(d, iron(100, today, 0, { rate: 11, rateUnit: 'L total', photos: ['a'] }), [2, 3]);
  assert.deepEqual(out.map(e => [e.id, e.zoneId, e.rate, e.areaM2]), [[100, 2, 8, 80], [101, 3, 3, 30]]);
  assert.deepEqual(E.inputsFrom(d, iron(100, today), [1, 2]).map(e => e.rate), [1, 1]);
  const again = E.reapply(d, iron(1, day(-21), 0, { rate: 16, rateUnit: 'L total' }), [2, 3]);
  assert.equal(again.rate, 11, 'the same amount per m²');
});

test('a dormant lawn is watered far less, a heat-stressed cool lawn is not cut', () => {
  const t = '2026-07-20', d = lawn({ settings: { ...E.DEFAULT_SETTINGS, lawnAreaM2: 100 } }), z = E.zoneList(d)[0];
  const dry = f => { const wx = weather(days, t); wx.archive = wx.archive.map(x => (x.date >= '2026-05-01' ? f(x) : x)); wx.recent = wx.recent.map(f); return new E.Engine(wx, d.settings, t); };
  const total = e => waterPlan(e, d, z).days.reduce((a, x) => a + x.mm, 0);
  const cold = dry(x => ({ ...x, tMax: 14, tMin: 2, rain: 0, et0: 2.5 })), mild = dry(x => ({ ...x, tMax: 27, tMin: 15, rain: 0, et0: 2.5 }));
  assert.ok(cold.dormant(t) && !mild.dormant(t));
  assert.ok(total(cold) < total(mild), `${total(cold)} and ${total(mild)}`);
  const hot = dry(x => ({ ...x, tMax: 42, tMin: 26, rain: 0, et0: 9 })).forSettings({ ...d.settings, modelPreset: 'rye_200', baseTempC: 0, reapplyGdd: 200 });
  assert.ok(hot.slowGrowth(t) && !hot.dormant(t));
});

test('PGR intervals are measured zone by zone', () => {
  const d = lawn({ zones: zones.slice(0, 2), primo: [pgr(1, '2026-11-20', 1), pgr(2, '2026-11-22', 2), pgr(3, '2026-12-14', 1), pgr(4, '2026-12-16', 0)] });
  const e = engine(), g = E.pgrIntervals(e, E.forView(d, 0)), between = (a, b) => e.gddBetween(a, E.addDays(b, -1));
  assert.equal(g.by.get(1), undefined);
  assert.deepEqual(g.by.get(3), [{ zone: 'Front', gdd: between('2026-11-20', '2026-12-14') }]);
  assert.deepEqual(g.by.get(4), [{ zone: 'Front', gdd: between('2026-12-14', '2026-12-16') }, { zone: 'Back', gdd: between('2026-11-22', '2026-12-16') }]);
  assert.equal(g.all.length, 3);
  assert.match(E.intervalNote(g.by.get(4)), /^Front \d+, Back \d+ GDD after previous application$/);
  assert.match(E.intervalNote(g.by.get(3)), /^\d+ GDD after previous application$/);
});

test('mowing every zone on one day is one mowing day, with gaps per zone', () => {
  const mows = [1, 2, 3].flatMap(z => [mow(10 + z, day(-1), z), mow(20 + z, day(-8), z), mow(30 + z, day(-15), z)]);
  const s = E.mowDays(E.forView(lawn({ zones, mows }), 0), today);
  assert.equal(s.days, 3);
  assert.equal(s.gap, 7);
  const mixed = E.mowDays(E.forView(lawn({ zones, mows: [mow(1, day(-10), 0), mow(2, day(-6), 1)] }), 0), today);
  assert.equal(mixed.days, 2);
  assert.equal(mixed.gap, 4, 'Front only');
});

test('the projection starts from the date on the Today card', () => {
  const wx = calm(), e = new E.Engine(wx, E.DEFAULT_SETTINGS, today);
  let d = lawn({ zones: zones.slice(0, 1), primo: [pgr(1, day(-30), 1)] });
  d = E.setMarks(d, ['pgr-1-z1'], day(4), today);
  const z = E.forZone(d, zones[0]), first = cycleOnCard(e.cycle(z), jobDates(d, wx, `${today}T06:00`), 1).predicted;
  assert.equal(first, day(4));
  const p = e.projection(z, 90, first), re = p.filter(x => x.reapply).map(x => x.date);
  assert.equal(re[0], day(4));
  assert.ok(re[1] > day(14), 're-counted from the new day');
  const reg = e.regulationOutlook(z, 90, first).map(x => x[1]);
  assert.ok(reg[10] > reg[3]);
});

test('resizing or deleting a zone leaves the amounts in old logs alone', () => {
  const p = { id: 7, name: 'Urea', packUnit: 'kg', stockTracked: true, stockQty: 10, stockDate: '2026-01-01', stockAt: 0 };
  const feed = { ...iron(1, '2026-10-01', 0, { productId: 7, rate: 20, rateUnit: 'g/m²', form: 'Granular', category: 'FERT_GRANULAR', npk: '46-0-0' }) };
  const d = lawn({ zones, products: [p], inputs: [feed], water: [{ id: 5, date: '2026-10-02', mm: 10, zoneId: 0 }] });
  const used = x => +E.stockOf(p, x).used.toFixed(3);
  assert.equal(used(d), 3.2);
  const gone = E.removeZone(d, 2);
  assert.equal(used(gone), 3.2);
  assert.equal(E.entryArea(gone, gone.water[0]), 160);
  assert.equal(engine().nBudget(E.forView(gone, 0)).applied, engine().nBudget(E.forView(d, 0)).applied, 'the rate per 100 m² is the same');
  const bigger = E.setZoneArea(d, 2, 100);
  assert.equal(E.totalArea(bigger), 180);
  assert.equal(used(bigger), 3.2);
  assert.equal(used(E.setZoneArea(d, 2, 100, true)), 3.6, 'a corrected area also corrects old logs');
  assert.equal(used({ ...bigger, inputs: [...bigger.inputs, { ...feed, id: 2 }] }), 6.8, 'new logs use the new area');
});

const lines = d => jobs(d).today;
test('jobs on the same day say what to do first', () => {
  const d = lawn({ settings: { ...E.DEFAULT_SETTINGS, diseaseAlerts: false, mowReminderDays: 7 }, primo: [pgr(1, '2026-11-20')], mows: [mow(2, day(-7))], water: watered([0]) });
  const note = (wx, at) => jobs(d, wx, at).today.find(j => j.kind === 'pgr').detail;
  assert.match(note(calm()), /Spray first, then wait 6 hours before you mow/);
  assert.match(note(calm({ am: 40 })), /Mow first, at least 6 hours before you spray/);
  assert.match(note(calm({ am: 40 }), '15:00'), /Spray first and leave the mow until tomorrow/);
  assert.doesNotMatch(jobs({ ...d, mows: [] }).today.find(j => j.kind === 'pgr').detail, /mow/);
  const feed = o => iron(3, day(-21), 0, { product: 'Feed', ...o });
  const dry = lawn({ settings: { ...E.DEFAULT_SETTINGS, diseaseAlerts: false }, inputs: [feed({ form: 'Granular', category: 'FERT_GRANULAR', rateUnit: 'g/m²' })] });
  assert.ok(lines(dry).some(j => j.kind === 'water'), 'watering is due too');
  assert.match(lines(dry).find(j => j.kind === 'input').detail, /Put it out before you water, so it washes in/);
  assert.match(lines({ ...dry, inputs: [feed({})] }).find(j => j.kind === 'input').detail, /Water before you spray/);
  assert.doesNotMatch(lines({ ...dry, inputs: [feed({})], water: watered([0]) }).find(j => j.kind === 'input').detail, /Water/);
});

test('blank cells in an import keep what the product already has', () => {
  const old = { id: 5, name: 'Feed', brand: 'Acme', form: 'Liquid', category: 'IRON', npk: '6% Fe', rate: 30, rateUnit: 'mL/100 m²', price: 45, packSize: 5, packUnit: 'L', reminderMode: 'MANUAL', intervalDays: 21, notes: 'mine', stockQty: 3 };
  const head = ['Product name', 'Brand', 'Form', 'Type', 'NPK', 'Usual rate', 'Rate unit', 'Price', 'Pack size', 'Pack unit', 'Reminder', 'Reminder days', 'Notes'];
  const run = row => mergeProducts([old], rowsToProducts([head, row]).products).list;
  assert.deepEqual(run(['feed', null, null, null, null, null, null, 50])[0], { ...old, name: 'feed', price: 50 });
  assert.deepEqual(run(['Feed', ' ', '', '', '', '', '', '', '', '', '', '', ''])[0], old);
  const none = run(['Feed', null, null, null, null, null, null, null, null, null, 'None'])[0];
  assert.deepEqual([none.reminderMode, none.intervalDays], ['NONE', 0]);
  const fresh = run(['New one', null, 'Liquid'])[1];
  assert.equal(fresh.rateUnit, 'mL/100 m²');
  assert.ok(!('given' in fresh) && !('given' in run(['Feed'])[0]));
});
