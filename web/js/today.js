// The Today card and the morning summary: every job on the lawn in one list, with the ones that were moved or removed
// taken into account. Same rules as the Android app's gdd/Today.kt. Pure functions, so the reminder function uses it too.
import { addDays, fmt, num, Engine, Stress, Hold, Light, InputForm, StockStatus, DEFAULT_SETTINGS, ALL_ZONES, Src, forZone, forView, zoneList, multiZone, zoneName,
  markFor, planDues, planKind, planLog, planNeedText, mergeUpcoming, mowPlan, targetHeight, reapply, categoryOf, sprayWindows, nextGood, runningLow, fmtAmount, shedList, stockAlertKey, diseaseAlerts,
  planZoneIds, workJob, workText, workDay, sortWorks, openWorks, workHolds, afterWork } from './engine.js';
import { waterPlan, minLabel } from './irrigation.js';

const AHEAD = 7;
const RANK = { water: 0, mow: 1, work: 1.5, pgr: 2, input: 3, plan: 4, warn: 5 };
const RAISED = { HEAT: 'the heat', FROST: 'frost', COLD: 'slow growth' };
const shortDay = d => `${fmt.dowShort(d)} ${+d.slice(8)}`; // Thu 24
const listOf = l => (l.length <= 1 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);
const sentences = parts => { const p = parts.filter(Boolean); return p.length > 1 ? `${p.join('. ')}.` : p[0] || ''; };
const lower = s => s.charAt(0).toLowerCase() + s.slice(1);

/** Everything the job rules need to know about the lawn, worked out once. */
function context(all, wx, nowLocal, notified = []) {
  const s = all.settings, today = nowLocal.slice(0, 10), e = new Engine(wx, s, today);
  const zones = zoneList(all), ids = zones.map(z => z.id);
  const stress = new Map(zones.map(z => [z.id, s.stressAlerts ? Stress.forecast(e, forZone(all, z).settings) : []]));
  const nowMin = +nowLocal.slice(11, 13) * 60 + +nowLocal.slice(14, 16);
  const windows = sprayWindows(wx, s, 14, nowLocal).filter(w => w.light !== Light.NONE);
  const covered = id => (id === ALL_ZONES || !ids.includes(id) ? ids : [id]);
  const clash = (h, zs, d) => { for (const z of zs) { const c = h && Stress.clash(h, d, stress.get(z)); if (c) return c; } return null; };
  const end = e.forecastEnd ? addDays(e.forecastEnd, -Stress.AFTER_DAYS) : null;
  /** Whether every spray window left on a day is poor (or today's have passed). Days without hourly weather count as fine. */
  const noSpray = d => { const w = windows.filter(x => x.date === d); return w.length > 0 && !w.some(x => !x.passed && x.light !== Light.RED); };
  /** Why a job due on `from` has to wait (a stress day or the spraying weather), and the first day that suits (null = none in the forecast). */
  const wait = (h, spray, zs, from) => {
    const c = clash(h, zs, from), wet = spray && noSpray(from);
    if (!c && !wet) return null;
    const why = c ? whyText(c) : windows.some(x => x.date === from && !x.passed) ? "it's not spraying weather" : "today's spray windows have passed";
    for (let d = from; end && d <= end; d = addDays(d, 1)) if (!clash(h, zs, d) && !(spray && noSpray(d))) return { why, date: d };
    return { why, date: null };
  };
  return { all, wx, s, today, e, zones, ids, windows, covered, clash, wait, nowMin, notified, multi: multiZone(all) };
}
const whyText = d => (d.heat ? `${Math.round(d.tMax)}°C is forecast` : 'frost is forecast');
const capital = s => s.charAt(0).toUpperCase() + s.slice(1);

/** Whether today suits spraying a liquid, or when to try instead. */
function sprayNote(c) {
  const t = c.windows.filter(w => w.date === c.today);
  if (!t.length) return null;
  const left = t.filter(w => !w.passed);
  const good = left.find(w => w.light === Light.GREEN), ok = left.find(w => w.light === Light.AMBER);
  if (good) return `Good spray window ${good.label}`;
  if (ok) return `Spray with care ${ok.label}`;
  const next = nextGood(c.windows);
  return (left.length ? 'Not spraying weather today' : "Today's spray windows have passed")
    + (next ? `, so try ${next.date === addDays(c.today, 1) ? 'tomorrow' : `${shortDay(next.date)} in the`} ${next.morning ? 'morning' : 'evening'}` : '');
}
function stockNote(low) {
  if (!low) return null;
  const unit = low.product.packUnit || 'kg';
  return low.left <= 1e-9 ? 'None left in the shed' : `Only ${fmtAmount(low.left, unit)} left and this needs ${fmtAmount(low.need, unit)}`;
}

/** Works out the day a job belongs on from when it is due, a move, the heat and frost forecast and the spraying weather. */
function place(c, job) {
  const { today } = c, mark = markFor(c.all, job.keys[0]);
  const moved = !!(mark && mark.date) && job.kind !== 'water';
  const due = moved ? mark.date : job.due;
  const from = due < today ? today : due;
  const stay = moved || job.picked; // a day that was picked by hand
  const clash = job.hold && stay ? c.clash(job.hold, job.zones, from) : null;
  const w = (job.hold || job.spray) && !stay ? c.wait(job.hold, job.spray, job.zones, from) : null;
  const date = w && w.date ? w.date : from;
  const notes = [];
  if (moved) notes.push(`Moved from ${shortDay(mark.on)}`);
  if (clash) notes.push(capital(whyText(clash)));
  if (w) notes.push(w.date ? `Due ${due <= today ? 'now' : shortDay(due)}, but ${w.why}, so wait` : `Hold off: ${w.why} and there's no clear day yet`);
  else if (!moved && due < today && job.showLate) notes.push(`Due since ${fmt.pretty(due)}`);
  const isToday = date === today;
  if (isToday && !w && job.spray) notes.push(sprayNote(c));
  const lead = sentences(notes);
  if (job.pause && !moved && !isToday) notes.push(`Held for ${job.pause} days after the renovation`);
  notes.push(isToday ? job.todayNote : job.nextNote, job.stock);
  const { stock, todayNote, nextNote, showLate, reminder, picked, pause, due: _, late, ...rest } = job;
  return { ...rest, date, detail: sentences(notes), ...(job.group != null ? { lead } : {}), moved, waitDue: w && w.date ? due : null, hold: job.hold || null, held: !!(w && !w.date), late: !!late || (!!(w && w.date) && due <= addDays(today, AHEAD)) };
}

function pgrJobs(c) {
  const out = []; let paused = false;
  const low = runningLow(c.all, [])[0]; // the PGR product
  for (const z of c.zones) {
    const data = forZone(c.all, z);
    let cy = c.e.cycle(data);
    if (!cy.last) continue;
    const key = `pgr-${cy.last.id}-z${z.id}`, mark = markFor(c.all, key);
    if (mark && !mark.date) cy = c.e.cycle({ ...data, primo: [{ ...cy.last, date: mark.on }] });
    if (cy.paused) { paused = true; continue; }
    if (!cy.predicted) continue;
    const h = afterWork(workHolds(c.all, c.today, z.id), cy.predicted, c.today);
    out.push({ kind: 'pgr', keys: [key], due: h ? h.day : cy.predicted, pause: h ? h.days : 0, late: !!h && cy.predicted <= addDays(c.today, AHEAD), zones: [z.id], hold: Hold.PGR, water: 'before', spray: true, showLate: true, stock: stockNote(low), name: 'PGR' });
  }
  return { out, paused };
}

function inputJobs(c, pgr) {
  const { all, e, today } = c; const out = [];
  const stockFor = (entry, zs) => stockNote(runningLow(all, [reapply(all, entry, zs)]).find(l => String(l.product.id) === String(entry.productId)));
  const dues = e.activeDues(forView(all, ALL_ZONES)).map(d => ({ zones: c.ids, ...d })).map(d => {
    const m = markFor(all, `input-${d.entry.id}`);
    return m && !m.date ? { ...e.due({ ...d.entry, date: m.on }, d.entry), zones: d.zones } : d;
  });
  const planned = planDues(e, all, 14, 400).filter(p => {
    const m = markFor(all, `plan-${p.item.id}`);
    return !(m && !m.date) && (p.date >= addDays(today, -14) || (m && m.date >= addDays(today, -14)));
  });
  const up = mergeUpcoming(dues, planned);
  for (const d of up.dues) {
    if (!d.date) continue;
    const zone = d.entry.zoneId ?? 0, liquid = d.entry.form === InputForm.LIQUID;
    out.push({ kind: 'input', keys: [`input-${d.entry.id}`, ...(d.plan ? [`plan-${d.plan.item.id}`] : [])], due: d.date, zones: d.zones, zoneId: d.zones.length === c.ids.length ? zone : d.zones[0], water: waterOrder(d.entry),
      hold: Stress.holdOf(d.entry.category, d.entry.form), spray: liquid, showLate: true, reminder: d, stock: stockFor(d.entry, d.zones), name: d.entry.product,
      log: { entry: d.entry, item: d.plan ? d.plan.item : null } });
  }
  for (const p of up.planned) {
    const it = p.item, isPgr = it.kind === 'PGR';
    // Once the GDD model is running, it says when to spray inside the window.
    const zs = isPgr ? p.zones.filter(z => !pgr.some(j => j.zones.includes(z))) : p.zones;
    if (!zs.length) continue;
    const h = isPgr ? afterWork(zs.flatMap(z => workHolds(all, today, z)), p.date, today) : null;
    const own = it.kind === 'INPUT', note = own ? planNeedText(all, it, zs) : null;
    const entry = planLog(all, it, today), zone = zs.length === c.covered(it.zoneId ?? 0).length ? it.zoneId ?? 0 : zs[0];
    const m = markFor(all, `plan-${it.id}`);
    out.push({ kind: 'plan', keys: [`plan-${it.id}`, ...(p.reminders || []).map(id => `input-${id}`)], picked: own, todayNote: note, nextNote: note, pause: h ? h.days : 0, due: m && m.date ? m.date : h ? h.day : p.date, zones: zs, zoneId: zone, hold: isPgr ? Hold.PGR : Stress.holdOf(entry.category, entry.form),
      spray: isPgr || entry.form === InputForm.LIQUID, showLate: !isPgr, stock: isPgr ? null : stockFor(entry, zs), name: isPgr ? 'PGR window' : it.product || planKind(it).label,
      window: isPgr, water: isPgr ? 'before' : waterOrder(entry), log: { entry: null, item: it } });
  }
  return out;
}

function mowJobs(c) {
  const { all, e, s, today } = c; const out = [];
  const scalping = openWorks(all, today).filter(x => x.w.job === 'SCALP');
  for (const z of c.zones) {
    const p = mowPlan(e, forZone(all, z), targetHeight(all, z));
    if (!p.last) continue;
    const key = `mow-${p.last.id}-z${z.id}`, mark = markFor(all, key);
    const fixed = !s.mowReminderSmart && s.mowReminderDays > 0; // the fixed interval from Settings wins over the guide
    let due = fixed ? addDays(p.last.date, s.mowReminderDays) : p.next;
    if (mark && !mark.date) due = addDays(mark.on, fixed ? s.mowReminderDays : Math.max(1, Math.round(p.intervalDays ?? 7)));
    if (!due) continue;
    // Scalping that day is the mow.
    if (scalping.some(x => x.on === (due < today ? today : due) && workZones(c, x.w).includes(z.id))) continue;
    const height = p.raiseToMm ?? p.targetMm;
    out.push({ kind: 'mow', keys: [key], due, zones: [z.id], height, name: 'Mow',
      todayNote: `Cut at ${num(height, 0)} mm${p.raiseToMm != null ? `, higher than usual for ${RAISED[p.stress]}` : ''}` });
  }
  return out;
}

const workZones = (c, w) => { const l = planZoneIds(w).filter(z => c.ids.includes(z)); return l.length ? c.ids.filter(z => l.includes(z)) : c.ids; };
/** Lawn work that is planned: one job for each day of a renovation, and one for each one-off job. */
function workJobs(c) {
  const by = new Map();
  for (const x of openWorks(c.all, c.today)) { const k = `${x.w.group || x.w.id}|${x.on}`; by.set(k, [...(by.get(k) || []), x]); }
  return [...by.values()].map(l => {
    const steps = sortWorks(l.map(x => x.w)), days = new Map(l.map(x => [x.w.id, x.day]));
    steps.sort((a, b) => (days.get(a.id) < days.get(b.id) ? -1 : days.get(a.id) > days.get(b.id) ? 1 : 0));
    const w = steps[0], group = w.group || 0;
    const words = steps.map((x, i) => { const t = workText(c.all, x), n = workJob(x.job).label; return `${i ? lower(n) : n}${t ? ` (${lower(t)})` : ''}`; });
    const note = group ? listOf(words) : workText(c.all, w);
    const every = group ? c.all.works.filter(x => x.group === group && (x.done || workDay(c.all, x))) : [];
    return { kind: 'work', keys: steps.map(x => `work-${x.id}`), due: days.get(w.id), zones: workZones(c, w), picked: true, showLate: true, name: workJob(w.job).label, group,
      progress: `${every.filter(x => x.done).length} of ${every.length} step${every.length === 1 ? '' : 's'} done`, todayNote: note, nextNote: note };
  });
}

function waterJobs(c) {
  const out = [];
  for (const z of c.zones) {
    const data = forZone(c.all, z);
    const p = waterPlan(c.e.forSettings(data.settings), data, z);
    const d = p && p.days.find(x => x.mm > 0);
    if (!d) continue;
    const key = `water-z${z.id}`, mark = markFor(c.all, key);
    const from = mark && mark.date === d.date && mark.on < d.date ? `Moved from ${shortDay(mark.on)}` : null;
    const about = d.minutes ? `About ${minLabel(d.minutes)}` : null;
    out.push({ kind: 'water', keys: [key], due: d.date, zones: [z.id], mm: d.mm, name: 'Water',
      todayNote: sentences([from, about && `${about} at ${num(p.rate, 1)} mm/h`]), nextNote: sentences([from, about]) });
  }
  return out;
}

/** Joins the same job on several zones into one line. PGR held back to the same clear day joins up under the earliest due date. PGR due today stays one line per zone unless it is the whole lawn. */
function group(c, list) {
  const by = new Map(), out = [];
  for (const j of list) {
    if (!['pgr', 'mow', 'water'].includes(j.kind)) { out.push(j); continue; }
    const k = [j.kind, j.date, j.waitDue ? 'wait' : j.detail, j.height ?? '', j.mm ?? ''].join('|');
    const g = by.get(k);
    if (g) {
      if (j.waitDue !== g.waitDue) {
        const first = j.waitDue < g.waitDue ? j : g;
        g.waitDue = first.waitDue; g.detail = first.detail.replace(/^Due (?!now|from)/, 'Due from ');
      }
      g.keys.push(...j.keys); g.zones.push(...j.zones); g.late = g.late || j.late;
    } else { const n = { ...j, keys: [...j.keys], zones: [...j.zones] }; by.set(k, n); out.push(n); }
  }
  return out.flatMap(j => (j.kind === 'pgr' && j.date === c.today && j.zones.length > 1 && j.zones.length < c.ids.length
    ? j.zones.map((z, i) => ({ ...j, zones: [z], keys: [j.keys[i]] })) : [j]));
}

function withTitle(c, j) {
  const isToday = j.date === c.today, whole = j.zones.length === c.ids.length;
  const names = listOf(j.zones.map(z => zoneName(c.all, z)));
  let title;
  if (j.kind === 'water') title = `Water ${c.multi && !whole ? `${names} ` : ''}${num(j.mm, 0)} mm`;
  else if (j.kind === 'mow') title = `Mow ${c.multi ? names : 'the lawn'}${isToday ? '' : ` at ${num(j.height, 0)} mm`}`;
  else if (j.group) title = `${c.multi && !whole ? names : 'Lawn'} renovation${isToday ? `: ${j.progress}` : ''}`;
  else if (j.kind === 'pgr') title = isToday ? (c.multi && !whole ? `PGR on ${names}` : 'PGR is due') : `PGR${c.multi ? ` on ${names}` : ''}`;
  else {
    const on = c.multi && !whole ? ` on ${names}` : '';
    title = isToday ? `${j.name}${on} is ${j.window ? 'open' : 'due'}` : `${j.name}${on}${j.window ? ' opens' : c.multi && whole ? ', all zones' : ''}`;
  }
  const zoneId = c.multi && !whole ? j.zones[0] : ALL_ZONES;
  const { name, zoneId: z, window: _, waitDue, progress, ...rest } = j;
  return { ...rest, title, log: { entry: null, item: null, ...(j.log || {}), zoneId: z ?? zoneId, zones: c.multi && !whole ? j.zones : [ALL_ZONES] } };
}

const WASH_IN = ['FERT_GRANULAR', 'FERT_LIQUID', 'IRON', 'BIOSTIM', 'WETTING', 'PRE_EM', 'AMENDMENT', 'TOPDRESS'], ON_LEAF = ['FERT_LIQUID', 'IRON', 'BIOSTIM', 'POST_EM'];
/** Whether a product goes on after watering, because it works through the leaf ('before'), or needs watering in ('after'). */
function waterOrder(entry) {
  const cat = categoryOf(entry.category).name, liquid = entry.form === InputForm.LIQUID;
  if (cat === 'WETTING' || cat === 'PRE_EM' || (!liquid && WASH_IN.includes(cat))) return 'after';
  return liquid && ON_LEAF.includes(cat) ? 'before' : null;
}
/** Which way round to mow and spray PGR on one day: the label asks for 6 hours between them. */
function mowOrder(c) {
  const left = c.windows.filter(w => w.date === c.today && !w.passed);
  const w = left.find(x => x.light === Light.GREEN) || left.find(x => x.light === Light.AMBER);
  if (!w) return 'Leave 6 hours between mowing and spraying';
  if (w.morning) return 'Spray first, then wait 6 hours before you mow';
  return w.startMin - c.nowMin >= 360 ? 'Mow first, at least 6 hours before you spray' : 'Spray first and leave the mow until tomorrow';
}
/** Adds what to do first when today's jobs share a zone. */
function ordered(c, list) {
  const now = list.filter(j => j.date === c.today && !j.held);
  const also = (j, kind) => now.some(o => o.kind === kind && o.zones.some(z => j.zones.includes(z)));
  return list.map(j => {
    if (!now.includes(j)) return j;
    const notes = [];
    if (j.hold === Hold.PGR && also(j, 'mow')) notes.push(mowOrder(c));
    if (j.water && also(j, 'water')) notes.push(j.water === 'before' ? 'Water before you spray' : 'Put it out before you water, so it washes in');
    return notes.length ? { ...j, detail: sentences([j.detail.replace(/\.$/, ''), ...notes]) } : j;
  });
}

/** Weather and disease warnings for the Today card: [{ kind: 'warn', keys, title, detail, why }]. */
function warnings(c, jobs) {
  const { s, e, today } = c, out = [];
  if (!e.hasWeather) return out;
  const add = (key, title, detail, icon, why = '') => out.push({ kind: 'warn', keys: [key], date: today, title, detail, why, icon });
  const t = e.day(addDays(today, 1));
  if (s.weatherAlerts && t.src !== Src.NORMAL) {
    if (t.tMin != null && t.tMin <= (s.stressAlerts ? s.frostC ?? DEFAULT_SETTINGS.frostC : 1)) add(`frost-${t.date}`, 'Frost likely tomorrow', `Low of ${Math.round(t.tMin)}°C. Keep off the lawn until it thaws.`, 'frost');
    if (t.tMax != null && t.tMax >= 38) add(`heat-${t.date}`, 'Very hot tomorrow', `High of ${Math.round(t.tMax)}°C. Water early and don't spray in the heat.`, 'heat');
    if (t.rain != null && t.rain >= 10 && jobs.some(j => j.kind === 'pgr' && j.date <= addDays(today, 3)))
      add(`rain-${t.date}`, 'Heavy rain tomorrow', `${Math.round(t.rain)} mm is forecast. PGR is due, so time it around the rain.`, 'rain');
  }
  if (s.diseaseAlerts !== false) for (const a of diseaseAlerts(c.all, c.wx, today, c.notified)) {
    if (!markFor(c.all, a.key)) add(a.key, a.title, a.todo, 'disease', a.why);
  }
  return out;
}

/**
 * All jobs for the lawn. nowLocal = "YYYY-MM-DDTHH:mm" at the lawn. Returns { today, next, paused }: jobs to do today with
 * the warnings last, jobs for the next 7 days (and ones moved or held back past that), and whether PGR is paused for
 * the season. Each job: { kind, keys (for setMarks), date, title, detail, zones, hold, held, log: { zoneId, zones, entry, item } }.
 */
export function lawnJobs(all, wx, nowLocal) { return jobsFor(context(all, wx, nowLocal)); }

/**
 * The day each PGR, product and planner job is on, for the other screens: Map of the job's key to { date, moved, skipped,
 * due, planned }. date is null for a planner item that was removed; due = the product's reminder after a removal; planned =
 * the reminder is covered by a planned input.
 */
export function jobDates(all, wx, nowLocal) {
  const c = context(all, wx, nowLocal), pgr = pgrJobs(c).out, out = new Map();
  for (const m of all.marks || []) if (!m.date && m.key.startsWith('plan-')) out.set(m.key, { date: null, moved: false, skipped: true, due: null });
  for (const raw of [...pgr, ...inputJobs(c, pgr), ...workJobs(c)]) {
    const j = place(c, raw), mark = markFor(all, raw.keys[0]);
    for (const k of raw.keys) out.set(k, { date: j.date, moved: j.moved, skipped: !!mark && !mark.date, due: raw.reminder || null, planned: raw.kind === 'plan' && k.startsWith('input-') });
  }
  return out;
}
/** A zone's PGR cycle with the next date the Today card gives it. */
export function cycleOnCard(cycle, dates, zoneId) {
  const j = cycle.last && dates.get(`pgr-${cycle.last.id}-z${zoneId}`);
  return j ? { ...cycle, predicted: j.date, moved: j.moved, skipped: j.skipped } : cycle;
}
/** The next PGR date of a zone on the Today card, which projections start from. */
export const nextSpray = (engine, all, z, dates) => cycleOnCard(engine.cycle(forZone(all, z)), dates, z.id).predicted;
/** The open reminders with the dates the Today card gives them. `was` = the date before that. */
export function duesOnCard(dues, dates) {
  return dues.map(d => { const j = dates.get(`input-${d.entry.id}`); return j ? { ...(j.due || d), was: (j.due || d).date, date: j.date, moved: j.moved, skipped: j.skipped } : d; });
}
function jobsFor(c) {
  const pgr = pgrJobs(c);
  const raw = [...waterJobs(c), ...mowJobs(c), ...workJobs(c), ...pgr.out, ...inputJobs(c, pgr.out)].map(j => place(c, j));
  const list = ordered(c, group(c, raw).map(j => withTitle(c, j)))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : RANK[a.kind] - RANK[b.kind]));
  const next = list.filter(j => j.date > c.today && (j.date <= addDays(c.today, AHEAD) || j.moved || j.late));
  return { today: [...list.filter(j => j.date === c.today), ...warnings(c, list)], next, paused: pgr.paused };
}

/** Up to three later days for a job, with the weather that matters for it: [{ date, note, best }]. */
export function moveOptions(all, wx, nowLocal, job) {
  const c = context(all, wx, nowLocal), out = [];
  const look = date => {
    const clash = c.clash(job.hold, job.zones, date);
    if (clash) return { date, note: `${capital(whyText(clash))}, so not ideal`, good: false };
    if (job.spray) {
      const w = c.windows.filter(x => x.date === date);
      const g = w.find(x => x.light === Light.GREEN), a = w.find(x => x.light === Light.AMBER);
      if (g) return { date, note: `Good spray window ${g.label}`, good: true };
      if (a) return { date, note: `Spray with care ${a.label}`, good: false };
      if (w.length) return { date, note: 'Poor spraying weather', good: false };
    }
    const d = c.e.day(date);
    if (!c.e.hasWeather || d.src === Src.NORMAL || d.tMax == null) return { date, note: '', good: true };
    const wet = (d.rain ?? 0) >= 2;
    return { date, note: `${Math.round(d.tMax)}°C, ${wet ? `${Math.round(d.rain)} mm of rain` : 'dry'}`, good: !wet };
  };
  for (let i = 1; i <= 10 && out.length < 3; i++) {
    const o = look(addDays(c.today, i));
    if (out.length < 2 || o.good || out.some(x => x.good)) out.push(o);
  }
  const best = out.find(o => o.good) || out[0];
  return out.map(o => ({ date: o.date, note: o.note, best: o === best }));
}

/** One-off news that only goes in the summary: stock running out and pre-emergent timing. */
function news(c) {
  const { all, s, e } = c, out = [];
  if (s.inputNotify) for (const [p, st] of shedList(all)) {
    const unit = p.packUnit || 'kg';
    if (st.status === StockStatus.OUT) out.push({ key: stockAlertKey(p, st), title: `Out of ${p.name}`, detail: 'Tap Bought more on the product once you have restocked' });
    else if (st.status === StockStatus.LOW) out.push({ key: stockAlertKey(p, st), title: `Running low: ${p.name}`, detail: `${fmtAmount(Math.max(0, st.left), unit)} left in the shed` });
  }
  if (s.soilAlerts && e.hasWeather) { const t = e.soilTiming(s.latitude); if (t && t.active && t.alertKey) out.push({ key: t.alertKey, title: t.title, detail: t.body }); }
  return out;
}

/**
 * The one notification of the day, or null when there is nothing to do. `notified` = keys already sent, so a warning or
 * stock alert that lasts several days doesn't send a summary by itself every morning. Returns { title, body, keys }.
 */
export function morningSummary(all, wx, nowLocal, notified) {
  const c = context(all, wx, nowLocal, [...notified]), { s } = c;
  const { today, next } = jobsFor(c);
  const wanted = j => (j.kind === 'pgr' ? s.primoNotify : j.kind === 'water' ? s.waterNotify !== false : j.kind === 'mow' ? s.mowReminderSmart || s.mowReminderDays > 0
    : j.kind === 'warn' ? true : s.inputNotify);
  const jobs = today.filter(wanted), todo = jobs.filter(j => j.kind !== 'warn' && !j.held), held = jobs.filter(j => j.held);
  const warns = jobs.filter(j => j.kind === 'warn');
  const extra = news(c).filter(n => !notified.has(n.key));
  const fresh = [...warns.filter(w => !notified.has(w.keys[0])), ...extra];
  if (!todo.length && !fresh.length) return null;
  const short = j => j.title.replace(/ is due$|, all zones$|: \d+ of \d+ steps? done$/, '');
  const line = j => (j.detail ? `${short(j)}: ${lower(j.detail)}` : j.title);
  let title, body = [], lead = null;
  if (todo.length) {
    title = todo.length > 2 ? `${todo.length} lawn jobs today` : `Today: ${todo.length === 1 ? todo[0].title : todo.map(short).join(', ')}`;
    body = todo.length === 1 ? [todo[0].detail] : todo.map(line);
  } else { lead = fresh[0]; title = lead.title; body = [lead.detail]; }
  body.push(...held.map(line), ...[...warns, ...extra].filter(w => w !== lead).map(w => w.title));
  const tomorrow = next.filter(j => j.date === addDays(c.today, 1) && wanted(j));
  if (tomorrow.length) body.push(`Tomorrow: ${tomorrow.map(short).join(', ')}`);
  return { title, body: body.filter(Boolean).map(b => `${b.replace(/\.$/, '')}.`).join(' '),
    keys: [`today-${c.today}`, ...warns.map(w => w.keys[0]), ...extra.map(n => n.key)] };
}
