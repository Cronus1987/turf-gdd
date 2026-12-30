// Lawn work: one-off scalping, coring and so on, and renovations made of several steps.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import * as T from '../js/today.js';
import { toRecords, fromRecords } from '../js/records.js';
import { climate, weather } from './helpers/lawns.mjs';

const today = '2027-01-10', now = `${today}T06:30`, on = n => E.addDays(today, n);
const zones = [{ id: 1, name: 'Front', areaM2: 120 }, { id: 2, name: 'Back', areaM2: 210 }];
const lawn = o => ({ ...E.emptyData(), zones, ...o });
const work = (id, job, date, o) => ({ id, job, date, done: false, mm: 0, zoneId: 1, notes: '', photos: [], group: 0, holdDays: 0, ...o });
const wx = weather(climate('2014-01-01', '2028-12-31'), today);
const jobs = (d, w = null) => { const j = T.lawnJobs(d, w, now); return [...j.today, ...j.next]; };
const works = d => jobs(d).filter(j => j.kind === 'work');
const reno = [work(1, 'SCALP', on(-1), { group: 9, holdDays: 14, done: true, mm: 10 }), work(2, 'SCARIFY', on(-1), { group: 9, holdDays: 14, done: true, mm: 3 }),
  work(3, 'CORE', today, { group: 9, holdDays: 14, mm: 75 }), work(4, 'TOPDRESS', today, { group: 9, holdDays: 14, mm: 5 })];

test('a renovation is one job with its open steps for the day', () => {
  const [j, ...rest] = works(lawn({ works: reno }));
  assert.equal(rest.length, 0);
  assert.equal(j.title, 'Front renovation: 2 of 4 steps done');
  assert.deepEqual(j.keys, ['work-3', 'work-4']);
  assert.equal(j.detail, 'Coring (75 mm deep) and top dressing (5 mm, 0.6 m³ of sand)');
});

test('steps on other days are their own line, and late ones are due today', () => {
  const d = lawn({ works: [work(1, 'SCALP', on(-2), { group: 9 }), work(2, 'CORE', on(3), { group: 9, mm: 75 })] });
  const l = works(d);
  assert.deepEqual(l.map(j => [j.date, j.title]), [[today, 'Front renovation: 0 of 2 steps done'], [on(3), 'Front renovation']]);
  assert.match(l[0].detail, /^Due since Fri 8 Jan/);
  assert.equal(works(lawn({ works: [work(1, 'CORE', on(-15))] })).length, 0, 'gone after two weeks');
});

test('one-off jobs: title, Reschedule and the bin', () => {
  let d = lawn({ works: [work(5, 'TOPDRESS', today, { mm: 5, zoneId: 0 })] });
  assert.equal(works(d)[0].title, 'Top dressing is due'); assert.equal(works(d)[0].detail, '5 mm, 1.7 m³ of sand');
  const moved = E.setMarks(d, ['work-5'], on(2), today);
  assert.equal(works(moved)[0].date, on(2)); assert.equal(E.workDay(moved, moved.works[0]), on(2));
  assert.equal(works(E.setMarks(d, ['work-5'], '', today)).length, 0);
});

test('PGR waits until 14 days after the last step, on that zone only', () => {
  const primo = [1, 2].map(z => ({ id: 100 + z, date: on(-25), rateMlPer100m2: 4, areaM2: 100, zoneId: z, notes: '', photos: [] }));
  const free = T.jobDates(lawn({ primo }), wx, now), held = T.jobDates(lawn({ primo, works: reno }), wx, now);
  assert.ok(free.get('pgr-101-z1').date < on(14));
  assert.ok(held.get('pgr-101-z1').date >= on(14)); assert.equal(held.get('pgr-102-z2').date, free.get('pgr-102-z2').date);
  assert.match(jobs(lawn({ primo, works: reno }), wx).find(j => j.kind === 'pgr' && j.zones.includes(1)).detail, /Held for 14 days after the renovation/);
  const none = lawn({ primo, works: reno.map(w => ({ ...w, holdDays: 0 })) });
  assert.equal(T.jobDates(none, wx, now).get('pgr-101-z1').date, free.get('pgr-101-z1').date);
  const byHand = E.setMarks(lawn({ primo, works: reno }), ['pgr-101-z1'], on(3), today);
  assert.equal(T.jobDates(byHand, wx, now).get('pgr-101-z1').date, on(3), 'a day picked by hand wins');
});

test('a done scalp counts as the last mow, and the next one is back at the usual height', () => {
  const mows = [{ id: 1, date: on(-9), heightMm: 25, zoneId: 1, notes: '', photos: [] }];
  const plan = w => { const d = lawn({ mows, works: w }); return E.mowPlan(new E.Engine(wx, d.settings, today), E.forZone(d, zones[0]), 25); };
  const p = plan([work(7, 'SCALP', on(-1), { done: true, mm: 10 })]);
  assert.equal(p.last.id, 7); assert.equal(p.mowAtMm, 37.5); assert.ok(p.next > plan([]).next);
  assert.equal(plan([work(7, 'SCALP', on(-1), { mm: 10 })]).last.id, 1, 'not while it is only planned');
});

test('scalping day takes the place of the mow', () => {
  const mows = [{ id: 1, date: on(-30), heightMm: 25, zoneId: 1, notes: '', photos: [] }];
  assert.ok(jobs(lawn({ mows }), wx).some(j => j.kind === 'mow' && j.date === today));
  assert.ok(!jobs(lawn({ mows, works: [work(7, 'SCALP', today, { mm: 10 })] }), wx).some(j => j.kind === 'mow'));
});

test('when a saved job counts as done', () => {
  assert.equal(E.workDone(null, on(1), today, true), false);
  assert.equal(E.workDone(null, on(-1), today, false), true);
  assert.equal(E.workDone(null, today, today, false), false);
  assert.equal(E.workDone(work(1, 'CORE', on(-1)), on(-1), today, false), false, 'editing a late plan leaves it open');
});

test('zones: deleting one drops its plans and keeps its logs, and old logs keep their area', () => {
  const d = lawn({ works: [work(1, 'CORE', on(2)), work(2, 'TOPDRESS', on(-3), { done: true, mm: 5 }), work(3, 'CORE', on(2), { zoneId: 0, zones: [1, 2] })] });
  const x = E.removeZone(d, 1);
  assert.deepEqual(x.works.map(w => [w.id, w.zoneId]), [[2, 1], [3, 2]]);
  assert.equal(x.works[0].areaM2, 120);
  assert.equal(E.workArea(E.setZoneArea(d, 1, 60), E.setZoneArea(d, 1, 60).works[1]), 120);
  assert.equal(E.forZone(d, zones[1]).works.length, 1);
});

test('it syncs and shows in Logs as one renovation', () => {
  const d = lawn({ works: [...reno, work(8, 'DETHATCH', '2026-10-14', { done: true, mm: 2, zoneId: 2 })] });
  assert.deepEqual(fromRecords([...toRecords(d)].map(([k, data]) => ({ kind: k.split('/')[0], data }))).works, d.works);
  assert.deepEqual(E.groupWorks(d, d.works).map(g => [g.group, g.items.map(w => w.job).join(), g.open]), [[9, 'SCALP,SCARIFY,CORE,TOPDRESS', true], [0, 'DETHATCH', false]]);
});

test('the morning summary names it', () => {
  assert.match(T.morningSummary(lawn({ works: reno }), null, now, new Set()).title, /^Today: Front renovation: 2 of 4 steps done$/);
});
