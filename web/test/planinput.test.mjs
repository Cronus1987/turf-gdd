// Plan input: one product on a picked day for some of the zones.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import * as T from '../js/today.js';
import { toRecords, fromRecords } from '../js/records.js';

const today = '2026-12-26', now = `${today}T06:30`, on = n => E.addDays(today, n);
const zones = [{ id: 1, name: 'Front', areaM2: 160 }, { id: 2, name: 'Back', areaM2: 110 }, { id: 3, name: 'Side', areaM2: 45 }];
const PLAN = 1e15; // made after the logs with small ids
const base = { id: PLAN, kind: 'INPUT', date: today, endDate: '', productId: 11, product: 'Boost', form: 'Granular', category: 'FERT_GRANULAR', rate: 20, rateUnit: 'g/m²', npk: '20-0-8', nKg: 0, soil: '', notes: '', loggedId: 0 };
const lawn = o => ({ ...E.emptyData(), zones, ...o });
const plan = (ticked, o) => E.withPlanZones({ ...base, ...o }, ticked, lawn());
const log = (id, zoneId, date, o) => ({ id, date, zoneId, product: 'Boost', productId: 11, form: 'Granular', category: 'FERT_GRANULAR', rate: 20, rateUnit: 'g/m²', npk: '', notes: '', reminderMode: 'NONE', intervalDays: 0, photos: [], ...o });
const jobs = d => { const j = T.lawnJobs(d, null, now); return [...j.today, ...j.next].filter(x => x.kind === 'plan' || x.kind === 'input'); };

test('the ticked zones are kept, and the whole lawn or one zone needs no list', () => {
  assert.deepEqual(plan([2, 1]).zones, [1, 2]);
  assert.equal(plan([1, 2, 3]).zones, undefined); assert.equal(plan([1, 2, 3]).zoneId, 0);
  assert.equal(plan([2]).zoneId, 2); assert.equal(plan([2]).zones, undefined);
  assert.deepEqual(fromRecords([...toRecords(lawn({ plan: [plan([1, 2])] }))].map(([k, data]) => ({ kind: k.split('/')[0], data }))).plan[0].zones, [1, 2]);
});

test('Today shows the job with the product needed for each zone', () => {
  const [j] = jobs(lawn({ plan: [plan([1, 2])] }));
  assert.equal(j.title, 'Boost on Front and Back is due');
  assert.match(j.detail, /You need 5\.4 kg \(Front 3\.2 kg, Back 2\.2 kg\)/);
  assert.deepEqual(j.log.zones, [1, 2]);
  const total = E.planNeedText(lawn(), plan([1, 2], { rate: 27, rateUnit: 'kg total' }), [1, 2]);
  assert.equal(total, 'You need 27 kg (Front 16 kg, Back 11 kg)');
  assert.equal(E.planNeedText(lawn(), plan([1, 2], { rate: 27, rateUnit: 'kg total' }), [1]), 'You need 16 kg', 'the share of the zone still to do');
});

test('it shows 7 days ahead and stays on the day that was picked', () => {
  assert.equal(jobs(lawn({ plan: [plan([1], { date: on(8) })] })).length, 0);
  assert.equal(jobs(lawn({ plan: [plan([1], { date: on(7) })] }))[0].date, on(7));
});

test('it is ticked off zone by zone', () => {
  const p = plan([1, 2]), half = lawn({ plan: [p], inputs: [log(PLAN + 1, 1, today)] });
  assert.deepEqual(jobs(half)[0].zones, [2]);
  const v = E.planView(half, E.forView(half, 0), 0);
  assert.equal(E.matchEntry(p, v.inputs, p.date, v.ids, v.plan), null);
  assert.equal(jobs(lawn({ plan: [p], inputs: [log(PLAN + 1, 1, today), log(PLAN + 2, 2, today)] })).length, 0);
  assert.equal(jobs(lawn({ plan: [{ ...p, loggedId: PLAN + 1 }], inputs: [log(PLAN + 1, 1, on(20)), log(PLAN + 2, 2, on(20))] })).length, 0, 'logged late with Log it');
});

test('an earlier log or another product does not tick it off', () => {
  assert.equal(jobs(lawn({ plan: [plan([1])], inputs: [log(5, 1, on(-2))] })).length, 1, 'logged before it was planned');
  assert.equal(jobs(lawn({ plan: [plan([1])], inputs: [log(PLAN + 1, 1, today, { product: 'Other', productId: 12 })] })).length, 1);
});

test('with weekly sprays planned, one log ticks off one of them', () => {
  const p = [plan([1]), plan([1], { id: PLAN + 1, date: on(7) })];
  assert.deepEqual(jobs(lawn({ plan: p, inputs: [log(PLAN + 9, 1, today)] })).map(j => j.date), [on(7)]);
  assert.deepEqual(jobs(lawn({ plan: [{ ...p[0], loggedId: PLAN + 9 }, p[1]], inputs: [log(PLAN + 9, 1, on(5))] })).map(j => j.date), [on(7)]);
});

test('it takes the place of a reminder and of the season planner item for the same job', () => {
  const inputs = [log(5, 0, on(-30), { reminderMode: 'MANUAL', intervalDays: 31 })];
  const d = lawn({ plan: [plan([1, 2, 3], { date: on(3) }), { ...base, id: 7, kind: 'FERT', product: '', productId: 0, zoneId: 0, date: on(5) }], inputs });
  assert.deepEqual(jobs(d).map(j => [j.date, j.keys]), [[on(3), [`plan-${PLAN}`, 'input-5']]]);
  assert.equal(T.jobDates(d, null, now).get('input-5').planned, true);
  const part = jobs({ ...d, plan: [plan([1], { date: on(3) })] });
  assert.deepEqual(part.map(j => [j.kind, j.zones]), [['input', [2, 3]], ['plan', [1]]]);
});

test('planned nitrogen counts it once', () => {
  const generic = { ...base, id: 7, kind: 'FERT', product: '', productId: 0, rate: 0, npk: '', nKg: 0.35, zoneId: 0 };
  const all = E.forView(lawn(), 0), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ${b}`);
  near(E.planTotals(all, [plan([1, 2, 3])]).plannedN, 0.4);
  near(E.planTotals(all, [plan([1, 2, 3]), generic]).plannedN, 0.4);
  near(E.planTotals(all, [plan([1, 2]), generic]).plannedN, (0.4 * 270 + 0.35 * 45) / 315);
});

test('deleting a zone takes it off the planned input', () => {
  assert.deepEqual(E.removeZone(lawn({ plan: [plan([1, 2]), plan([1], { id: PLAN + 1 })] }), 1).plan.map(E.planZoneIds), [[2]]);
});
