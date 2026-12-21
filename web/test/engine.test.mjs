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
