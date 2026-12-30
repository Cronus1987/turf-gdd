// Writes made-up lawns and the web engine's answers for them, so ParityTest.kt can check that the Android engine gives
// exactly the same ones. Run: node web/test/helpers/parity.mjs <folder> [how many lawns], then PARITY_DIR=<folder> ./gradlew testDebugUnitTest
import fs from 'node:fs';
import * as E from '../../js/engine.js';
import * as I from '../../js/irrigation.js';
import * as T from '../../js/today.js';
import * as V from '../../js/logview.js';
import * as C from '../../js/clippings.js';
import * as S from '../../js/setupplan.js';
import { clipLogs } from './clipseason.mjs';
import { climate, weather, lawn, planInputs, addWorks, stretch } from './lawns.mjs';

const dir = process.argv[2];
if (!dir) throw new Error('Give a folder to write to');
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const days = climate('2014-01-01', '2028-12-31');
const f = v => (v == null ? 'null' : v.toFixed(3));

/** The guided setup run again on lawn n with a few answers changed, and what the lawn looks like after. */
export function setupLines(data, today, n) {
  const x = S.setupDraft(data), a = x.areas[0], k = n % 5;
  if (k === 1) x.areas[0] = { ...a, g: ['cool', 'kikuyu_220', 'warm'][n % 3], h: 0, m: '77.5' };
  if (k === 2) x.areas.push({ ...S.newArea(x.areas.length, a), m: '33' }, { ...S.newArea(x.areas.length + 1), m: '12', g: 'fescue_200', h: 55 });
  if (k === 3) Object.assign(x, { days: [1], soil: 'clay', rate: '9', pgr: 'no', size: '35', mow: true, hour: 9 });
  if (k === 4) x.areas[x.areas.length - 1] = { ...x.areas[x.areas.length - 1], h: 31, name: ' Renamed ' };
  const r = S.applySetup(data, x), s = r.settings, ids = new Set(data.zones.map(z => z.id));
  return [`setup=${S.needsSetup(data)}|${[2, 3, 4].map(i => S.setupNeeds(i, x, today)).join('/')}`,
    `setupSettings=${[s.locationName, s.modelPreset, f(s.baseTempC), f(s.reapplyGdd), f(s.nTargetKgPer100m2), f(s.mowHeightMm), f(s.lawnAreaM2), s.askCatcher, f(s.catcherL), s.mowReminderSmart, s.notifyHour, s.primoNotify].join('|')}`,
    ...r.zones.map(z => `setupZone=${[ids.has(z.id) || z.id === 1 ? z.id : 'new', z.name, f(z.areaM2), z.modelPreset || '', f(z.baseTempC), f(z.reapplyGdd), z.soil || '', (z.waterDays || []).join('+'), f(z.sprinklerMmHr || 0), f(z.mowHeightMm), f(E.targetHeight(r, z)), !!z.removed].join('|')}`),
    `setupLogs=${[r.primo.length, ...r.inputs.map(e => f(E.entryArea(r, e)))].join('|')}`];
}

export function answers(data, wx, today, n) {
  const out = []; const p = (k, v) => out.push(`${k}=${v}`);
  const e = new E.Engine(wx, data.settings, today);
  const now = `${today}T${n % 3 ? '06:30' : '15:00'}`, on = T.jobDates(data, wx, now);
  for (const zn of E.zoneList(data)) {
    const d = E.forZone(data, zn), c = e.cycle(d);
    p('cycle', [f(c.gddSince), c.predicted, c.zone, c.paused]);
    p('proj', e.projection(d, 365).filter(x => x.reapply).map(x => x.date));
    p('reg', f(e.regulationOutlook(d, 90).reduce((a, x) => a + x[1], 0)));
    p('dues', e.activeDues(d).map(x => `${x.entry.id}:${x.date}:${f(x.progress)}`).sort());
    const nb = e.nBudget(d); p('n', [nb.seasonStart, f(nb.applied), f(nb.expectedByNow), nb.status]);
    const m = E.mowPlan(e, d, E.targetHeight(data, zn)); p('mow', [f(m.heightNowMm), m.next, f(m.intervalDays), m.stress, f(m.raiseToMm)]);
    const w = I.waterPlan(e.forSettings(d.settings), d, zn); p('water', !w ? 'none' : [f(w.depletion), ...w.days.map(x => f(x.mm) + (x.held ? 'h' : '') + (x.minutes ?? ''))]);
    const cl = C.zoneClippings(e, data, zn);
    p('clip', cl ? [cl.cycles, f(cl.interval), f(cl.cut), f(cl.usual), cl.measured, ...cl.mows.map(x => `${x.id}:${f(x.gdd)}:${f(x.pct)}:${x.current}`)] : 'none');
    p('clipSuggest', cl && cl.suggest ? `${f(cl.suggest.to)}|${C.suggestText(cl.interval0, cl.suggest)}` : 'none');
    const next = T.nextSpray(e, data, zn, on);
    p('next', [next, ...e.projection(d, 200, next).filter(x => x.reapply).map(x => x.date), f(e.regulationOutlook(d, 90, next).reduce((a, x) => a + x[1], 0))]);
    const sd = E.Stress.forecast(e, d.settings); p('stress', sd.map(x => x.date + x.holds.map(h => h.id).join('+')));
  }
  const view = E.forView(data, E.ALL_ZONES), dues = e.activeDues(view);
  p('allDues', dues.map(x => `${x.entry.id}:${x.date}:${(x.zones || []).join('+')}`).sort());
  const allN = e.nBudget(view); p('allN', [f(allN.applied), f(allN.expectedByNow)]);
  const up = E.mergeUpcoming(dues, E.planDues(e, data));
  p('upcoming', [...up.dues.map(x => `${x.entry.id}>${x.plan ? x.plan.item.id : ''}`).sort(), ...up.planned.map(x => `p${x.item.id}:${x.zones.join('+')}`).sort()]);
  const st = e.soilTiming(-32.25); p('soil', st && `${st.title}|${st.body}`);
  p('disease', E.diseaseRisk(data, wx, today).map(r => r.disease.id + r.days.map(x => x.level.id).join(',')));
  p('diseaseAlerts', E.diseaseAlerts(data, wx, today).map(x => x.key));
  p('shed', E.shedList(data).map(([q, s]) => q.id + s.status + f(s.left) + f(s.warnAt)));
  p('low', E.runningLow(data, dues.map(x => x.entry)).map(x => x.product.id + f(x.need)).sort());
  const pv = E.planView(data, view, E.ALL_ZONES);
  p('plan', [...E.planDues(e, data).map(x => `${x.item.id}${x.date}:${x.zones.join('+')}`), ...(data.plan || []).map(x => { const m = E.matchEntry(x, pv.inputs, E.planDate(e, x).date, pv.ids, pv.plan); return `${x.id}>${m ? m.id : ''}`; })]);
  for (const v of [view, E.forZone(data, E.zoneList(data)[0])]) { const t = E.planTotals(v, v.plan || []); p('planN', [f(t.plannedN), t.fertItems, t.withoutN, ...(v.plan || []).map(x => x.id)]); }
  p('need', (data.plan || []).filter(x => x.kind === 'INPUT').map(x => `${x.id}:${f(E.planArea(data, x))}:${E.planNeedText(data, x, E.planZoneIds(x))}`));
  p('zoneGone', data.zones.length ? E.removeZone(data, data.zones[0].id).plan.map(x => `${x.id}:${E.planZoneIds(x).join('+')}`) : []);
  const works = data.works || [];
  p('works', E.groupWorks(data, works).map(g => `${g.key}:${g.group}:${g.from}:${g.to}:${g.open}:${g.items.map(x => x.id).join('+')}`));
  p('workText', works.map(w => `${w.id}:${E.workText(data, w)}`));
  p('workMm', E.WORK_JOBS.map(j => f(E.workMm(data, j.id, E.targetHeight(data, E.zoneList(data)[0])))));
  for (const z of E.zoneList(data)) p('holds', E.workHolds(data, today, z.id).map(h => `${h.from}:${h.until}:${h.days}`));
  if (data.zones.length) p('worksLeft', E.removeZone(data, data.zones[0].id).works.map(w => `${w.id}:${E.planZoneIds(w).join('+')}:${f(w.areaM2)}`));
  const jobs = T.lawnJobs(data, wx, now);
  const line = j => [j.kind, j.keys.join('+'), j.date, j.title, j.detail, (j.zones || []).join('+'), !!j.moved, !!j.held, j.why || '', j.log ? `${j.log.zoneId}:${j.log.zones.join('+')}:${j.log.entry ? j.log.entry.id : ''}:${j.log.item ? j.log.item.id : ''}` : '', j.group || '', j.lead || ''].join('|');
  for (const j of jobs.today) p('today', line(j));
  for (const j of jobs.next) p('next', line(j));
  p('paused', jobs.paused);
  for (const id of [null, E.zoneList(data)[0].id]) for (const j of V.calendarJobs(jobs, id)) p('calendar', [j.kind, j.date, j.text, V.dueZones(data, j.zones)]);
  p('byDay', V.groupLogs(data.inputs, x => x.product).map(g => `${g.date}:${g.items.map(x => x.id).join('+')}`));
  for (const j of jobs.today.filter(x => x.kind !== 'warn').slice(0, 3)) p('move', T.moveOptions(data, wx, now, j).map(o => `${o.date}/${o.note}/${o.best}`).join(';'));
  for (const seen of [[], [`heat-${E.addDays(today, 1)}`]]) { const m = T.morningSummary(data, wx, now, new Set(seen)); p('summary', m ? `${m.title}|${m.body}|${m.keys.join('+')}` : 'none'); }
  p('dates', [...on].map(([k, x]) => `${k}:${x.date}:${x.moved}:${x.skipped}:${x.due ? x.due.date : ''}:${!!x.planned}`).sort());
  const gaps = E.pgrIntervals(e, view); p('gaps', [f(gaps.target), ...view.primo.map(x => `${x.id}:${E.intervalNote(gaps.by.get(x.id))}`)]);
  const md = E.mowDays(view, today); p('mowDays', [md.days, f(md.height), f(md.gap)]);
  const zs = E.zoneList(data);
  for (const x of data.inputs.slice(0, 4)) p('split', [f(E.reapply(data, x, [zs[0].id]).rate), ...E.inputsFrom(data, x, zs.map(z => z.id)).map(y => `${y.id}:${y.zoneId}:${f(y.rate)}:${f(y.areaM2)}`)]);
  for (const past of [false, true]) { const x = E.setZoneArea(data, zs[0].id, zs[0].areaM2 + 40, past);
    p('resized', [f(E.totalArea(x)), ...x.inputs.map(y => f(E.entryArea(x, y))), ...x.water.map(y => f(E.entryArea(x, y))), ...(x.works || []).map(y => f(E.workArea(x, y))), ...E.shedList(x).map(([q, s]) => q.id + f(s.left))]); }
  p('spray', E.sprayWindows(wx, data.settings, 7, `${today}T12:00`).map(x => x.date + x.morning + x.light.id + x.passed));
  out.push(...setupLines(data, today, n));
  if (n < 5) out.push(...setupLines({ ...E.emptyData(), mows: data.mows, settings: { ...E.DEFAULT_SETTINGS, mowHeightMm: 18 } }, today, n));
  return out;
}

/** Clippings on every third lawn: a whole season for its first zone, with the PGR lasting shorter or longer than set. */
function addClippings(data, wx, today, n) {
  if (n % 3 !== 0) return;
  const z = E.zoneList(data)[0], d = E.forZone(data, z), e = new E.Engine(wx, d.settings, today), t = d.settings.reapplyGdd;
  const logs = clipLogs(e, z.areaM2, { fits: t + [-70, 0, 80, -40][n / 3 % 4], reapply: t + 10, start: E.addDays(today, -88), today, zoneId: data.zones.length ? z.id : 0, id: 1.75e15, every: n % 2 ? 6 : 4 });
  for (const k of ['mows', 'primo']) data[k] = [...data[k].filter(x => x.zoneId !== 0 && x.zoneId !== z.id), ...logs[k]];
}

/** Moves or removes some of the jobs, today or a few days ago, the way the bin and Reschedule do. */
function addMarks(data, wx, today, n) {
  if (n % 4 === 0) return;
  const on = E.addDays(today, -(n % 3)), jobs = T.lawnJobs(data, wx, `${on}T06:30`);
  const all = [...jobs.today, ...jobs.next].filter(j => j.kind !== 'warn' || j.why);
  all.forEach((j, i) => { if ((i + n) % 3 !== 0) Object.assign(data, E.setMarks(data, j.keys, (i + n) % 3 === 1 ? '' : E.addDays(on, 1 + (n + i) % 5), on)); });
  data.marks = data.marks.map((m, i) => ({ ...m, id: 1.8e15 + i })); // the same every run
}

const N = +process.argv[3] || 52;
for (let n = 0; n < N; n++) {
  const today = E.addDays('2026-01-04', (n * 7 + (n * 3) % 5) % 720), wx = weather(days, today), data = lawn(n, today);
  addClippings(data, wx, today, n);
  if (n % 3 === 1 && data.zones.length) Object.assign(data, E.setZoneArea(data, E.zoneList(data)[0].id, 90, n % 2 === 0)); // logs made before the zone changed size
  if (n >= 52) stretch(data, wx, today); // more lawns than usual: odd ones too
  if (n % 2) planInputs(data, today);
  if (n % 5 !== 4) addWorks(data, today);
  addMarks(data, wx, today, n);
  const name = String(n).padStart(String(N - 1).length, '0');
  fs.writeFileSync(`${dir}/${name}.json`, JSON.stringify({ today, data, wx }));
  fs.writeFileSync(`${dir}/${name}.txt`, `${answers(data, wx, today, n).join('\n')}\n`);
}
console.log(`wrote ${N} lawns to ${dir}`);
