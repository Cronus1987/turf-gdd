// Port of the Android EngineTest, plus reminder checks. Run: node web/test/engine.test.mjs
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { toRecords, fromRecords, applyRecord, isDefaultSettings, sharedSettings } from '../js/records.js';
const today = '2026-12-05';
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);
function wx(mean) {
  const archive = []; for (let d = '2024-12-05'; d < E.addDays(today, -6); d = E.addDays(d, 1)) archive.push({ date: d, tMax: mean + 7, tMin: mean - 7, rain: 1, et0: 5 });
  const recent = []; for (let d = E.addDays(today, -92); d <= E.addDays(today, 15); d = E.addDays(d, 1)) recent.push({ date: d, tMax: mean + 7, tMin: mean - 7, soil: 16 });
  return { archive, recent, hourly: [] };
}
const data = (o) => ({ ...E.emptyData(), ...o });
let n = 0; const t = (name, f) => { f(); n++; console.log('ok', name); };
t('gdd', () => { near(E.dailyGdd(30, 10, 10), 10); near(E.dailyGdd(12, 2, 10), 0); });
t('cycle', () => {
  const e = new E.Engine(wx(20), 10, today);
  const d = data({ primo: [{ id: 1, date: E.addDays(today, -9), rateMlPer100m2: 1, areaM2: 100 }] });
  const c = e.cycle(d); near(c.gddSince, 100); assert.equal(c.predicted, E.addDays(E.addDays(today, -9), 21));
  assert.ok(e.projection(d, 60).filter(p => p.reapply).length >= 2);
});
t('auto due', () => {
  const e = new E.Engine(wx(25), 10, today);
  const due = e.due({ id: 1, date: today, product: 'Fert', rate: 1, category: 'FERT_LIQUID', reminderMode: 'AUTO', intervalDays: 0 });
  assert.equal(due.date, E.addDays(today, 13));
});
t('deltaT', () => { near(E.deltaT(25, 50), 7, 0.4); assert.ok(E.deltaT(20, 95) < 1); });
t('spray', () => {
  const day = E.addDays(today, 1);
  const hourly = [...Array(24).keys()].map(h => ({ time: `${day}T${String(h).padStart(2, '0')}:00`, temp: 20, rh: 60, wind: h === 19 ? 30 : 8, gust: h === 19 ? 45 : 12, rainProb: 0, rain: 0 }));
  const ws = E.sprayWindows({ hourly }, E.DEFAULT_SETTINGS, 2, `${today}T12:00`);
  const am = ws.find(w => w.date === day && w.morning), pm = ws.find(w => w.date === day && !w.morning);
  assert.equal(am.light, E.Light.GREEN); assert.equal(pm.light, E.Light.RED); assert.equal(am.hours.length, 3); assert.equal(pm.hours.length, 2);
  assert.ok(ws.find(w => w.date === today && w.morning).passed);
});
t('regulation', () => {
  near(E.regulationAt(220 / 1.3, 220), 1, 1e-9); assert.ok(E.regulationAt(220, 220) > 0.6); assert.ok(E.regulationAt(360, 220) < 0);
  const e = new E.Engine(wx(20), 10, today);
  const reg = e.regulationOutlook(data({ primo: [{ id: 1, date: E.addDays(today, -5), rateMlPer100m2: 1, areaM2: 100 }] }), 60).map(x => x[1]);
  assert.ok(reg.slice(30).every(v => v > 50));
});
t('nitrogen', () => {
  near(E.parseN('32-0-5'), 32);
  near(E.parseN('~30-0.3-10 (approx)'), 30); near(E.parseN('6% Fe + 7.2% N (nitrate)'), 7.2); near(E.parseN('46'), 46); near(E.parseN('N 20%'), 20);
  if (E.parseN('6.3% Fe') !== null || E.parseN('MCPA 150 g/L + dicamba 25 g/L') !== null) throw new Error('parseN should ignore non-N text');
  const en = { id: 1, date: today, product: 'F', rate: 25, rateUnit: 'g/m²', npk: '32-0-5', category: 'FERT_GRANULAR' };
  near(E.nPer100(en, 100), 0.8, 1e-9);
  const nb = new E.Engine(wx(20), 10, today).nBudget(data({ inputs: [en] }));
  near(nb.applied, 0.8, 1e-9); near(nb.target, 1.4); assert.ok(nb.defaultTarget);
});
t('zones', () => {
  const d = data({ zones: [{ id: 1, name: 'Front', areaM2: 50 }, { id: 2, name: 'Back', areaM2: 80 }], primo: [
    { id: 1, date: '2026-11-01', zoneId: 1 }, { id: 2, date: '2026-11-10', zoneId: 2 }, { id: 3, date: '2026-10-01', zoneId: 0 }] });
  assert.deepEqual(E.forZone(d, d.zones[0]).primo.map(p => p.id), [1, 3]);
  near(E.forZone(d, d.zones[1]).settings.lawnAreaM2, 80);
});
t('reminders', () => {
  const d = data({ primo: [{ id: 7, date: E.addDays(today, -25), rateMlPer100m2: 1, areaM2: 100 }],
    inputs: [{ id: 9, date: E.addDays(today, -40), product: 'Iron', rate: 1, rateUnit: 'mL/100 m²', category: 'IRON', reminderMode: 'AUTO', intervalDays: 0, form: 'Liquid' }] });
  const r = E.checkReminders(d, wx(20), `${today}T07:00`);
  const keys = r.map(x => x.key);
  assert.ok(keys.includes('primo-due-7'), keys); assert.ok(keys.includes('input-9'), keys);
});
t('records roundtrip', () => {
  const d = data({ primo: [{ id: 1733380000000123, date: today }], zones: [{ id: 1, name: 'Lawn', areaM2: 100 }] });
  d.settings.themeMode = 2;
  const recs = [...toRecords(d)].map(([k, v]) => ({ kind: k.split('/')[0], id: k.split('/')[1], data: v }));
  const back = fromRecords(recs);
  assert.equal(back.primo[0].id, 1733380000000123); assert.equal(back.settings.themeMode, 0);
  assert.ok(isDefaultSettings(sharedSettings(E.DEFAULT_SETTINGS)));
  assert.ok(!isDefaultSettings({ ...sharedSettings(E.DEFAULT_SETTINGS), reapplyGdd: 200 }));
  const x = applyRecord(d, 'settings', 'main', { reapplyGdd: 180 }, false);
  assert.equal(x.settings.reapplyGdd, 180); assert.equal(x.settings.themeMode, 2);
  assert.equal(applyRecord(d, 'primo', '1733380000000123', null, true).primo.length, 0);
});
t('product needed', () => {
  const zones = [{ name: 'Front', areaM2: 120 }, { name: 'Back', areaM2: 80 }];
  let x = E.productNeeded(25, 'g/m²', zones, { price: 50, packSize: 20, packUnit: 'kg' });
  near(x.rows[0].qty, 3); near(x.rows[1].qty, 2); near(x.total.qty, 5); near(x.total.cost, 12.5); near(x.packs, 0.25); assert.equal(x.measure, 'kg');
  x = E.productNeeded(10, 'kg total', zones); near(x.rows[0].qty, 6); near(x.total.qty, 10);
  x = E.productNeeded(5, 'L/ha', zones, { price: 0, packSize: 10, packUnit: 'kg' }); near(x.total.qty, 0.1); assert.equal(x.packs, null); assert.equal(x.total.cost, null);
  assert.equal(E.fmtAmount(0.1, 'L'), '100 mL'); assert.equal(E.fmtAmount(3, 'kg'), '3 kg'); assert.equal(E.fmtAmount(12.34, 'kg'), '12.3 kg');
  assert.equal(E.productNeeded(0, 'g/m²', zones), null);
});
t('zone grass models', () => {
  const front = { id: 1, name: 'Front', areaM2: 50 };
  const back = { id: 2, name: 'Back', areaM2: 50, modelPreset: 'rye_200', baseTempC: 0, reapplyGdd: 200 };
  const all = data({ zones: [front, back], primo: [{ id: 1, date: E.addDays(today, -9), rateMlPer100m2: 1, areaM2: 100, zoneId: 0 }] });
  const e = new E.Engine(wx(20), all.settings, today);
  const cf = e.cycle(E.forZone(all, front)); near(cf.gddSince, 100); near(cf.threshold, 220);
  const cb = e.cycle(E.forZone(all, back)); near(cb.gddSince, 200); near(cb.threshold, 200);
  assert.ok(E.coolSeason(E.forZone(all, back).settings)); assert.ok(!E.coolSeason(E.forZone(all, front).settings));
  const ce = e.forSettings(E.forZone(all, back).settings); assert.equal(ce, e.forSettings(E.forZone(all, back).settings));
  near(E.gp(ce.day(today)), 100); assert.ok(E.gp(e.day(today)) < 50);
  assert.equal(E.forZone(data({ zones: [back] }), back).settings.baseTempC, 10); // single zone: lawn default
  for (const id of ['buffalo_220', 'zoysia_220', 'kikuyu_220']) { const p = E.presetOf(id); assert.equal(p.base, 10); assert.equal(p.threshold, 220); assert.ok(!p.cool); }
  for (const id of ['rye_200', 'kbg_200', 'fescue_200']) { const p = E.presetOf(id); assert.equal(p.base, 0); assert.equal(p.threshold, 200); assert.ok(p.cool); }
  assert.equal(E.presetOf('nope').id, 'custom');
  // reminders use each zone's own model
  const r = E.checkReminders({ ...all, primo: [{ id: 7, date: E.addDays(today, -10), rateMlPer100m2: 1, areaM2: 100, zoneId: 0 }] }, wx(20), `${today}T07:00`);
  const due = r.filter(x => x.key.startsWith('primo-due-7')); // entry logged to All zones: only Back (ryegrass) is due
  assert.equal(due.length, 1); assert.ok(due[0].title.startsWith('Back:'));
});
t('product stock', () => {
  // 300 m² lawn in two zones; stocktake of 20 kg on 1 Dec at 10:00.
  const at = Date.UTC(2026, 11, 1, 0, 0);
  const prod = { id: 7, name: 'Fert', rate: 2.5, rateUnit: 'kg/100 m²', packSize: 10, packUnit: 'kg', stockTracked: true, stockQty: 20, stockDate: '2026-12-01', stockAt: at };
  const zones = [{ id: 1, name: 'Front', areaM2: 100 }, { id: 2, name: 'Back', areaM2: 200 }];
  const before = { id: (at - 1000) * 1000, date: '2026-12-01', rate: 2.5, rateUnit: 'kg/100 m²', zoneId: 1, productId: 7 }; // same day, logged before the count
  const old = { id: 5, date: '2026-11-20', rate: 2.5, rateUnit: 'kg/100 m²', zoneId: 0, productId: 7 };
  const back = { id: (at + 1000) * 1000, date: '2026-12-02', rate: 2.5, rateUnit: 'kg/100 m²', zoneId: 2, productId: 7 }; // 5 kg
  const ml = { id: (at + 2000) * 1000, date: '2026-12-03', rate: 50, rateUnit: 'mL/100 m²', zoneId: 1, productId: 7 }; // unit mismatch
  let d = data({ zones, products: [prod], inputs: [before, old, back, ml] });
  let s = E.stockOf(prod, d);
  near(s.left, 15); near(s.used, 5); assert.equal(s.unknown, 1);
  near(s.warnAt, 7.5); assert.equal(s.status, E.StockStatus.OK); // one application = 2.5 kg/100 m² over 300 m²
  const all = { id: (at + 3000) * 1000, date: '2026-12-04', rate: 2.5, rateUnit: 'kg/100 m²', zoneId: 0, productId: 7 }; // 7.5 kg
  d = data({ zones, products: [prod], inputs: [back, all] });
  s = E.stockOf(prod, d); near(s.left, 7.5); assert.equal(s.status, E.StockStatus.OK);
  d = data({ zones, products: [prod], inputs: [back, all, { ...all, id: all.id + 1000 }] });
  s = E.stockOf(prod, d); near(s.left, 0); assert.equal(s.status, E.StockStatus.OUT);
  assert.equal(E.shedList(d)[0][1].status, E.StockStatus.OUT);
  // Deleting a log puts it back; bought more keeps the stocktake date.
  const more = E.boughtMore(prod, 10); assert.equal(more.stockQty, 30); assert.equal(more.stockDate, '2026-12-01');
  near(E.stockOf(more, d).left, 10);
  // Own warning level.
  near(E.stockOf({ ...prod, lowStockAt: 16 }, data({ zones, products: [prod], inputs: [back] })).left, 15);
  assert.equal(E.stockOf({ ...prod, lowStockAt: 16 }, data({ zones, products: [prod], inputs: [back] })).status, E.StockStatus.LOW);
  // Not tracked.
  assert.equal(E.stockOf({ ...prod, stockTracked: false }, d), null);
  // Stocktake sets the date and time.
  const st = E.stocktake(prod, 12, new Date(2026, 11, 6, 9, 30)); assert.equal(st.stockDate, '2026-12-06'); assert.equal(st.stockQty, 12);
  // Running low: a due log needing more than is left.
  const low = E.runningLow(data({ zones, products: [prod], inputs: [back, all] }), [all]);
  assert.equal(low.length, 0); // 7.5 left, needs 7.5
  const low2 = E.runningLow(data({ zones, products: [prod], inputs: [back, all, { ...back, id: back.id + 5 }] }), [all]);
  assert.equal(low2.length, 1); near(low2[0].left, 2.5); near(low2[0].need, 7.5);
});
t('PGR stock and alert', () => {
  const pgr = { id: 9, name: 'PGR', packUnit: 'L', packSize: 1, stockTracked: true, stockQty: 1, stockDate: '2026-11-01', stockAt: 0 };
  const apps = [{ id: 1, date: '2026-11-10', rateMlPer100m2: 2, areaM2: 300 }, { id: 2, date: '2026-12-01', rateMlPer100m2: 2, areaM2: 300 }]; // 6 mL each
  const d = data({ settings: { ...E.DEFAULT_SETTINGS, pgrProductId: 9, lawnAreaM2: 300 }, products: [pgr], primo: apps });
  const s = E.stockOf(pgr, d); near(s.left, 0.988); near(s.warnAt, 0.006);
  const empty = data({ settings: { ...E.DEFAULT_SETTINGS, pgrProductId: 9, lawnAreaM2: 300 }, products: [{ ...pgr, stockQty: 0.015 }], primo: apps });
  const st = E.stockOf(empty.products[0], empty); assert.equal(st.status, E.StockStatus.LOW);
  const due = E.checkReminders(empty, wx(20), `${today}T08:00`).filter(r => r.key.startsWith('stock-'));
  assert.equal(due.length, 1); assert.equal(due[0].title, 'Running low: PGR'); assert.equal(due[0].key, 'stock-9-low-2026-11-01-0.015');
  assert.equal(E.runningLow(empty, []).length, 1); // 3 mL left, next application needs 6 mL
});
t('mowing guide', () => {
  const e = new E.Engine(wx(31), 10, today);
  const lawn = data({ mows: [{ id: 1, date: E.addDays(today, -1), heightMm: 25, zoneId: 0 }] });
  const z = E.currentZone(lawn);
  assert.equal(E.targetHeight(lawn, z), 25);
  const p = E.mowPlan(e, lawn, 25);
  near(p.mowAtMm, 37.5); assert.equal(p.next, E.addDays(today, 2)); near(p.intervalDays, 12.5 / 4.5);
  assert.equal(E.mowFrequencyText(p.intervalDays), 'about 3× a week');
  const withPgr = { ...lawn, primo: [{ id: 1, date: E.addDays(today, -8), rateMlPer100m2: 1, areaM2: 100 }] };
  assert.ok(E.mowPlan(e, withPgr, 25).next > p.next);
  const old = data({ mows: [{ id: 2, date: E.addDays(today, -10), heightMm: 25, zoneId: 0 }] });
  assert.ok(E.mowDue(E.mowPlan(e, old, 25), today));
  assert.equal(E.targetHeight({ ...lawn, settings: { ...lawn.settings, mowHeightMm: 15 } }, z), 15);
  const a = { id: 2, name: 'Front', areaM2: 50, mowHeightMm: 30 }, b = { id: 3, name: 'Back', areaM2: 50, modelPreset: 'buffalo_220' };
  const multi = data({ zones: [a, b], settings: { ...E.DEFAULT_SETTINGS, mowHeightMm: 20 } });
  assert.equal(E.targetHeight(multi, a), 30); assert.equal(E.targetHeight(multi, b), 40);
  const cold = E.mowPlan(new E.Engine(wx(8), 10, today), lawn, 25);
  assert.equal(cold.stress, 'COLD'); assert.equal(cold.raiseToMm, 30); assert.equal(cold.intervalDays, null);
  // Smart reminder fires when due, and replaces the fixed-days one
  const r = E.checkReminders({ ...old, settings: { ...old.settings, mowReminderSmart: true, mowReminderDays: 3 } }, wx(31), `${today}T07:00`);
  assert.equal(r.filter(x => x.key.startsWith('mow-smart-2')).length, 1);
  assert.equal(r.filter(x => x.key.startsWith('mow-2')).length, 0);
});
console.log(`${n} tests passed`);
// Settings > Location labels (geo.js)
const { placeLabel } = await import('../js/geo.js');
assert.equal(placeLabel('Dubbo', 'New South Wales', 'Australia', 'AU'), 'Dubbo, NSW');
assert.equal(placeLabel('Auckland', 'Auckland', 'New Zealand', 'NZ'), 'Auckland, New Zealand');
console.log('ok place labels');

// Heat and frost stress (port of StressTest.kt)
{
  const td = '2026-12-21', s = E.DEFAULT_SETTINGS, H = E.Hold;
  const recent = [];
  for (let d = E.addDays(td, -30); d <= E.addDays(td, 13); d = E.addDays(d, 1))
    recent.push(d === E.addDays(td, 3) ? { date: d, tMax: 37, tMin: 20 } : d === E.addDays(td, 6) ? { date: d, tMax: 15, tMin: 1 } : { date: d, tMax: 27, tMin: 13 });
  const w = { archive: [], recent, hourly: [] };
  assert.deepEqual(E.Stress.rate(td, 36, 20, s, false).holds, [H.PGR, H.HERBICIDE, H.LIQUID]);
  assert.deepEqual(E.Stress.rate(td, 31, 18, s, false).holds, [H.HERBICIDE]);
  assert.equal(E.Stress.rate(td, 29, 10, s, false), null);
  assert.ok(!E.Stress.rate(td, 14, 2, s, false).holds.includes(H.GRANULAR));
  assert.ok(E.Stress.rate(td, 31, 15, s, true).holds.includes(H.PGR));
  const e = new E.Engine(w, s, td);
  const days = E.Stress.forecast(e, s);
  assert.deepEqual(days.map(d => d.date), [E.addDays(td, 3), E.addDays(td, 6)]);
  assert.equal(E.Stress.clash(H.PGR, E.addDays(td, 1), days).date, E.addDays(td, 3));
  assert.equal(E.Stress.clash(H.PGR, td, days), null);
  assert.equal(E.Stress.nextClear(H.PGR, E.addDays(td, 1), days, E.addDays(td, 11)), E.addDays(td, 7));
  const herb = { id: 1, date: E.addDays(td, -40), product: 'Spearhead', rate: 1, category: 'POST_EM', reminderMode: 'AUTO', intervalDays: 0 };
  const c = E.Stress.clashes(e, data({ inputs: [herb] }), days);
  assert.equal(c.length, 1); assert.equal(c[0].nextClear, E.addDays(td, 7));
  assert.equal(E.Stress.holdOf('FERT_GRANULAR', 'Liquid'), H.LIQUID);
  assert.equal(E.Stress.list([H.PGR, H.HERBICIDE, H.LIQUID]), 'PGR, herbicide and liquid fertiliser');
  // Notification: PGR due tomorrow, heat the day after, and the alert says when to wait until.
  const w2 = { archive: [], recent: recent.map(d => d.date === E.addDays(td, 1) ? { ...d, tMax: 36 } : d), hourly: [] };
  const pgr = data({ primo: [{ id: 9, date: E.addDays(td, -20), rateMlPer100m2: 1, areaM2: 100 }] });
  const out = E.checkReminders(pgr, w2, `${td}T07:00`);
  const heat = out.find(r => r.key.startsWith('heat-'));
  assert.ok(heat && /PGR is due/.test(heat.body), JSON.stringify(out));
  console.log('ok stress');
}
// Disease risk
{
  const hours = (from, n, f) => { const out = []; for (let k = 0; k < n; k++) { const d = E.addDays(from, k); for (let h = 0; h < 24; h++) out.push({ time: `${d}T${String(h).padStart(2, '0')}:00`, ...f(d, h) }); } return out; };
  // Smith-Kerns: 20°C and 70% humidity is about a 22% chance
  near(E.smithKerns(70, 20) * 100, 21.72, 0.01);
  const base = { ...E.emptyData() };
  // Hot, humid nights: pythium high, dollar spot high
  const humid = { hourly: hours(E.addDays(today, -6), 12, (d, h) => ({ temp: h >= 10 && h <= 17 ? 32 : 22, rh: h >= 10 && h <= 17 ? 70 : 95 })), recent: [] };
  const r = E.diseaseRisk(base, humid, today);
  const lvl = id => r.find(x => x.disease.id === id).days.find(d => d.date === today).level;
  assert.equal(lvl('pythium'), E.Risk.HIGH);
  assert.equal(lvl('dollar'), E.Risk.HIGH);
  assert.ok(!r.some(x => x.disease.id === 'brownpatch'), 'couch lawn shows large patch, not brown patch');
  // Dry and mild: low
  const dry = { hourly: hours(E.addDays(today, -6), 12, () => ({ temp: 18, rh: 45 })), recent: [] };
  assert.ok(E.diseaseRisk(base, dry, today).every(x => x.days.find(d => d.date === today).level.rank <= 0));
  // Large patch: cool soil and wet two days running
  const recent = []; for (let k = -6; k <= 5; k++) recent.push({ date: E.addDays(today, k), tMax: 22, tMin: 10, rain: 8, soil: 16 });
  const lp = E.diseaseRisk(base, { hourly: hours(E.addDays(today, -6), 12, () => ({ temp: 15, rh: 80 })), recent }, today);
  assert.equal(lp.find(x => x.disease.id === 'largepatch').days.find(d => d.date === today).level, E.Risk.HIGH);
  // Turned off, and alerts once per run of high days
  assert.ok(!E.diseaseRisk({ ...base, settings: { ...base.settings, diseaseOff: 'pythium' } }, humid, today).some(x => x.disease.id === 'pythium'));
  const a1 = E.diseaseAlerts(base, humid, today), a2 = E.diseaseAlerts(base, humid, E.addDays(today, 1));
  assert.ok(a1.some(a => a.key.startsWith('disease-pythium-')));
  assert.equal(a1.find(a => a.key.startsWith('disease-pythium')).key, a2.find(a => a.key.startsWith('disease-pythium')).key);
  console.log('ok disease risk');
}
// CSV export (csv.js)
{
  const C = await import('../js/csv.js');
  assert.equal(C.toCsv(['A', 'B'], [['x, y', 'say "hi"'], [1.5, '']]), '\uFEFFA,B\r\n"x, y","say ""hi"""\r\n1.5,\r\n');
  assert.equal(C.n(2.50), '2.5'); assert.equal(C.n(1234.567, 1), '1234.6'); assert.equal(C.n(null), ''); assert.equal(C.n(3, 0), '3');
  const all = data({
    settings: { ...E.DEFAULT_SETTINGS, lawnAreaM2: 200, primoPricePerL: 300 },
    primo: [{ id: 1, date: E.addDays(today, -30), rateMlPer100m2: 1.6, areaM2: 200 }, { id: 2, date: E.addDays(today, -10), rateMlPer100m2: 1.6, areaM2: 200, notes: 'calm, cool' }],
    mows: [{ id: 3, date: E.addDays(today, -10), heightMm: 18, clippingsCollected: true }],
    inputs: [{ id: 4, date: E.addDays(today, -12), product: 'Urea', rate: 10, rateUnit: 'g/m²', npk: '46-0-0', category: 'FERT_GRANULAR', productId: 9 }],
    water: [{ id: 5, date: E.addDays(today, -11), mm: 12 }],
    products: [{ id: 9, name: 'Urea', brand: 'Generic', category: 'FERT_GRANULAR', form: 'Granular', npk: '46-0-0', rate: 10, rateUnit: 'g/m²', price: 40, packSize: 20, packUnit: 'kg' }],
  });
  const opts = { from: E.addDays(today, -20), to: today, zone: E.ALL_ZONES, sections: {}, compare: false, breakdown: true };
  const files = C.buildCsv(all, wx(20), opts, { logs: true, weather: true, products: true }, today);
  assert.equal(files.length, 3);
  const lines = f => f.text.slice(1).trim().split('\r\n');
  const logs = lines(files[0]);
  assert.equal(logs.length, 5); // header + PGR, input, irrigation, mow (PGR 30 days ago is outside the dates)
  assert.deepEqual(logs.slice(1).map(l => l.split(',')[1]), ['Input', 'Irrigation', 'PGR', 'Mowing']);
  const input = logs[1].split(','); assert.equal(input[9], '2'); assert.equal(input[10], 'kg'); assert.equal(input[11], '0.46'); assert.equal(input[17], '4');
  const pgr = logs[3]; assert.ok(pgr.includes(',Lawn,200,') && pgr.includes(',3.2,mL,') && pgr.includes(',20,200,0.96,"calm, cool"'), pgr);
  const w = lines(files[1]); assert.equal(w.length, 21); assert.equal(w[20].split(',')[6], '200'); // 20 whole days of 10 GDD
  assert.equal(lines(files[2])[1].split(',').slice(-2).join(','), '2,'); // price per kg, no notes
  console.log('ok csv export');
}

// Season planner (port of PlanTest.kt)
{
  assert.equal(E.seasonStartOf('2026-12-21', -32), '2026-09-01');
  assert.equal(E.seasonStartOf('2026-08-31', -32), '2025-09-01');
  assert.equal(E.seasonStartOf('2026-12-21', 40), '2026-03-01');
  assert.equal(E.seasonLabel('2026-09-01'), '2026–27');
  const p = E.starterPlan('2026-09-01', false, 1.4, 0);
  const ferts = p.filter(x => x.kind === 'FERT');
  assert.equal(ferts.length, 4); near(ferts.reduce((a, x) => a + x.nKg, 0), 1.4);
  const pgr = p.find(x => x.kind === 'PGR'); assert.equal(pgr.date, '2026-10-01'); assert.equal(pgr.endDate, '2027-04-30');
  assert.equal(p.filter(x => x.kind === 'WETTING').length, 6);
  assert.equal(new Set(p.map(x => x.id)).size, p.length);
  near(E.planTotals(data({}), p).plannedN, 1.4);
  near(E.rateForN(0.35, '32-0-5'), 10.938, 1e-3);
  near(E.plannedN({ kind: 'FERT', rate: 10, rateUnit: 'g/m²', npk: '32-0-5' }, 100), 0.32);
  // Spring pre-emergent follows soil: 5-day mean reaches 13°C on Sep 25.
  const td = '2026-09-20', cross = '2026-09-25';
  const recent = []; for (let d = E.addDays(td, -92); d <= E.addDays(td, 15); d = E.addDays(d, 1)) recent.push({ date: d, tMax: 25, tMin: 10, soil: 13.4 + 0.2 * E.daysBetween(cross, d) });
  const e = new E.Engine({ archive: [], recent, hourly: [] }, 10, td);
  const pe = { id: 1, kind: 'PRE_EM', date: '2026-09-01', soil: 'spring', zoneId: 0 };
  const pd = E.planDate(e, pe); assert.ok(Math.abs(E.daysBetween(cross, pd.date)) <= 1, pd.date); assert.ok(pd.basis);
  assert.equal(E.planDate(e, { ...pe, soil: '' }).date, '2026-09-01');
  const fert = { id: 2, kind: 'FERT', date: '2026-09-22', category: 'FERT_GRANULAR', nKg: 0.35, zoneId: 0 };
  const d0 = data({ plan: [fert] });
  assert.equal(E.planDues(e, d0).length, 1);
  assert.equal(E.planReminders(e, d0).length, 1);
  const d1 = data({ plan: [fert], inputs: [{ id: 9, date: '2026-09-18', product: 'Fert', rate: 10, category: 'FERT_GRANULAR', zoneId: 0 }] });
  assert.ok(E.matchEntry(fert, d1.inputs)); assert.equal(E.planDues(e, d1).length, 0);
  const en = E.planToEntry(fert, td); assert.equal(en.reminderMode, 'NONE'); assert.equal(en.category, 'FERT_GRANULAR');
  // Reminder job picks plan items up from cloud records.
  const recs = [...toRecords(d0).entries()].map(([k, v]) => ({ kind: k.split('/')[0], id: k.split('/')[1], data: v }));
  assert.equal(fromRecords(recs).plan.length, 1);
  const rem = E.checkReminders({ ...d0, settings: { ...E.DEFAULT_SETTINGS } }, { archive: [], recent, hourly: [] }, `${td}T07:00`);
  assert.ok(rem.some(r => r.key.startsWith('plan-2-')));
  console.log('ok season planner');
}
