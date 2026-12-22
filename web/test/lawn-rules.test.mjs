// Rules that span zones, seasons and the planner. Run: node --test web/test/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { lawnJobs } from '../js/today.js';
import { climate, weather } from './helpers/lawns.mjs';

const days = climate('2015-01-01', '2028-12-31');
const today = '2026-12-22';
const zones = [{ id: 1, name: 'Front', areaM2: 50 }, { id: 2, name: 'Back', areaM2: 80 }, { id: 3, name: 'Side', areaM2: 30 }];
const lawn = o => ({ ...E.emptyData(), settings: { ...E.DEFAULT_SETTINGS }, ...o });
const engine = (t = today) => new E.Engine(weather(days, t), E.DEFAULT_SETTINGS, t);
const iron = (id, date, zoneId) => ({ id, date, product: 'Iron', category: 'IRON', form: 'Liquid', rate: 1, rateUnit: 'L/100 m²', reminderMode: 'MANUAL', intervalDays: 21, zoneId });
const pgr = (id, date, zoneId) => ({ id, date, rateMlPer100m2: 4, areaM2: 50, zoneId });

test("All areas shows each zone's own due date", () => {
  const d = lawn({ zones: zones.slice(0, 2), inputs: [iron(1, '2026-12-02', 1), iron(2, '2026-12-16', 2)] });
  assert.deepEqual(engine().activeDues(E.forView(d, E.ALL_ZONES)).map(x => [x.entry.zoneId, x.date]), [[1, '2026-12-23'], [2, '2027-01-06']]);
});

test("deleting a zone leaves the other zones' PGR and stock alone", () => {
  const d = lawn({ zones, primo: [pgr(1, '2026-12-01', 1), pgr(2, '2026-12-20', 3)], inputs: [iron(3, '2026-12-02', 3)],
    plan: [{ id: 9, kind: 'WETTING', date: '2027-01-10', zoneId: 3 }, { id: 10, kind: 'WETTING', date: '2027-01-10', zoneId: 0 }] });
  const front = x => engine().cycle(E.forZone(x, E.zoneList(x)[0])).gddSince;
  const after = E.removeZone(d, 3);
  assert.equal(front(after), front(d));
  assert.deepEqual(E.zoneList(after).map(z => z.id), [1, 2]);
  assert.equal(E.areaFor(after, 3), 30);
  assert.equal(E.zoneName(after, 3), 'Side (removed)');
  assert.equal(E.forView(after, E.ALL_ZONES).primo.length, 2);
  assert.deepEqual(after.plan.map(p => p.id), [10]);
});

test('with one zone left, a deleted zone still shows in the history but not in the cycle', () => {
  const d = E.removeZone(lawn({ zones: zones.slice(0, 2), primo: [pgr(1, '2026-12-01', 1), pgr(2, '2026-12-20', 2)] }), 2);
  assert.equal(engine().cycle(E.forZone(d, E.currentZone(d))).last.id, 1);
  assert.equal(E.forView(d, E.ALL_ZONES).primo.length, 2);
  assert.equal(E.removeZone(d, 1), d, 'the last zone stays');
});

test('no PGR jobs while the grass is dormant, and they come back in spring', () => {
  const d = lawn({ primo: [pgr(1, '2026-03-20', 0)] });
  const keys = t => lawnJobs(d, weather(days, t), `${t}T07:00`).today.flatMap(r => r.keys).filter(k => k.startsWith('pgr'));
  const winter = engine('2026-07-10').cycle(d);
  assert.equal(winter.zone, 'PAUSED');
  assert.ok(winter.predicted > '2026-08-15', winter.predicted);
  assert.deepEqual(keys('2026-07-10'), []);
  assert.deepEqual(keys('2026-11-10'), ['pgr-1-z1']);
  assert.ok(!engine('2026-06-01').projection(d, 60).some(p => p.reapply && p.date < '2026-08-01'));
});

test('PGR due in the growing season is not paused', () => {
  const c = engine().cycle(lawn({ primo: [pgr(1, '2026-11-20', 0)] }));
  assert.equal(c.paused, false); assert.ok(['DUE', 'OVERDUE'].includes(c.zone), c.zone);
});

test('the nitrogen year follows the planner unless a month was chosen', () => {
  const inputs = ['2026-09-15', '2026-11-15'].map((date, i) => ({ id: i + 1, date, product: 'F', category: 'FERT_GRANULAR', rate: 12, rateUnit: 'g/m²', npk: '30-0-0', zoneId: 0, reminderMode: 'NONE' }));
  const nb = engine('2027-01-01').nBudget(lawn({ inputs }));
  assert.equal(nb.seasonStart, '2026-09-01'); assert.ok(Math.abs(nb.applied - 0.72) < 1e-9);
  const jan = lawn({ inputs }); jan.settings.nSeasonStartMonth = 1;
  assert.equal(engine('2027-01-01').nBudget(jan).seasonStart, '2027-01-01');
});

test('Upcoming lists a reminder and its planned item once', () => {
  const e = engine();
  const wet = { ...iron(1, '2026-12-01', 0), product: 'Wetter', category: 'WETTING', intervalDays: 30 };
  const plan = [{ id: 5, kind: 'WETTING', date: '2027-01-03', zoneId: 0 }, { id: 6, kind: 'FERT', date: '2027-01-03', zoneId: 0, nKg: 0.3 }];
  const d = lawn({ inputs: [wet], plan });
  // 32 days after the last application, so the plan item isn't already ticked off by it.
  const up = E.mergeUpcoming(e.activeDues(d), E.planDues(e, d));
  assert.deepEqual(up.dues.map(x => x.plan && x.plan.item.id), [5]);
  assert.deepEqual(up.planned.map(x => x.item.id), [6]);
});

test('a heat clash shows for zones that are not selected', () => {
  const wx = weather(days, today); wx.recent = wx.recent.map(x => (x.date >= today ? { ...x, tMax: 40, tMin: 22 } : x));
  const d = lawn({ zones: zones.slice(0, 2), primo: [pgr(2, '2026-11-15', 2)] });
  const j = lawnJobs(d, wx, `${today}T07:00`).today.find(x => x.kind === 'pgr');
  assert.equal(j.title, 'PGR on Back'); assert.match(j.detail, /^Hold off: 40°C is forecast/);
});
