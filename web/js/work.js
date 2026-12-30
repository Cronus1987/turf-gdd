// Lawn work: a one-off scalp, dethatch, scarify, core or top dress, or a renovation made of several of them (port of ui/WorkUi.kt).
// The rules are in engine.js ("lawn work").
import { html, useState, EntryDialog, NumberField, TextArea, DateField, Segments, Switch, Icon, Card, PhotoEditor, PhotoStrip, Empty, parseNum } from './ui.js';
import { num, fmt, newId, addDays, daysBetween, zoneList, multiZone, currentZone, targetHeight, planZoneIds, withPlanZones, ALL_ZONES, WORK_JOBS, HOLD_DAYS, MAX_SAND_MM,
  workJob, workMm, workText, workDay, workDone, workArea, sandM3, m3Text, sortWorks, groupWorks } from './engine.js';
import { dueZones } from './logview.js';
import { today as localToday } from './store.js';

const ONE = 'One-off job', RENO = 'Renovation';
const dayText = d => `${fmt.dowShort(d)} ${+d.slice(8)}`;
const mmOf = s => { const v = parseNum(s); return v != null && v > 0 ? v : 0; };

/** Which zones the job covers. */
function Areas({ all, ticked, onChange }) {
  if (!multiZone(all)) return null;
  const zones = zoneList(all), ids = zones.map(z => z.id), whole = ids.every(z => ticked.includes(z));
  return html`<div role="group" aria-label="Areas"><div class="label muted">Areas</div>
    <div class="chips"><button class=${'chip' + (whole ? ' on' : '')} aria-pressed=${whole} onClick=${() => onChange(whole ? [] : ids)}>All areas</button>
      ${zones.map(z => html`<button class=${'chip' + (ticked.includes(z.id) ? ' on' : '')} key=${z.id} aria-pressed=${ticked.includes(z.id)} onClick=${() => onChange(ticked.includes(z.id) ? ticked.filter(x => x !== z.id) : [...ticked, z.id])}>${z.name} (${num(z.areaM2, 0)} m²)</button>`)}</div></div>`;
}
/** How much sand a depth takes, and a warning when it is too deep. */
function SandBox({ rows, mm }) {
  if (!(mm > 0) || !rows.length) return null;
  const total = rows.reduce((a, r) => a + r.areaM2, 0);
  return html`<div class="card ter"><div class="strong">${rows.length === 1 ? `${rows[0].name} needs` : 'You need'} ${m3Text(sandM3(mm, total))} of sand</div>
    <div class="small">${rows.length > 1 ? `${rows.map(r => `${r.name} ${m3Text(sandM3(mm, r.areaM2))}`).join(', ')}. ` : ''}${num(total, 0)} m² at ${num(mm)} mm.</div>
    <div class="small">${mm > MAX_SAND_MM ? html`<b>More than ${MAX_SAND_MM} mm at once can smother the grass. Do it in two goes.</b>` : `Keep it to ${MAX_SAND_MM} mm or less, so the leaf tips still show.`}</div></div>`;
}

/**
 * item = the job being changed or logged, group = the steps of the renovation being changed, neither = a new one.
 * log = "Log it" on a planned job. onSave(works, removedIds).
 */
export function WorkDialog({ item, group, log, date: day, zone, all, onSave, onDelete, onClose }) {
  const today = localToday(), multi = multiZone(all), zones = zoneList(all), ids = zones.map(z => z.id);
  const was = item || (group && group[0]);
  const target = targetHeight(all, zones.find(z => z.id === zone) || currentZone(all));
  const usual = job => { const v = workMm(all, job, target); return v > 0 ? num(v) : ''; };
  const at = w => ({ ...w, date: workDay(all, w) || w.date });
  const [mode, setMode] = useState(group ? RENO : ONE);
  const [ticked, setTicked] = useState(() => { if (!multi) return ids; if (!was) return zone ? [zone] : []; const l = planZoneIds(was); return l.includes(ALL_ZONES) ? ids : l; });
  // One-off job
  const [job, setJob] = useState(item ? item.job : '');
  const [date, setDate] = useState(log ? today : item ? at(item).date : day || today);
  const [mm, setMm] = useState(item && item.mm > 0 ? num(item.mm) : '');
  const [notes, setNotes] = useState(item ? item.notes || '' : '');
  const [photos, setPhotos] = useState(item ? item.photos || [] : []);
  // Renovation
  const [steps, setSteps] = useState(() => WORK_JOBS.map(j => { const s = group && group.find(w => w.job === j.id);
    return { job: j.id, was: s || null, on: group ? !!s : j.id !== 'DETHATCH', mm: s ? (s.mm > 0 ? num(s.mm) : '') : usual(j.id), date: s ? at(s).date : day || today }; }));
  const [open, setOpen] = useState('');
  const [hold, setHold] = useState(String(group ? group[0].holdDays ?? 0 : HOLD_DAYS));
  const [tick, setTick] = useState(null); // "already done", for work dated today. null = not touched
  const [id] = useState(newId);

  const reno = mode === RENO, step = !!(item && item.group), on = steps.filter(s => s.on);
  const start = on.reduce((b, s) => (!b || s.date < b ? s.date : b), '') || day || today;
  const picked = zones.filter(z => ticked.includes(z.id)), rows = multi ? picked : [{ name: 'The lawn', areaM2: zones[0].areaM2 }];
  // An old log keeps the area it was saved with.
  const sandRows = item && item.done && item.areaM2 > 0 && picked.length < 2 ? rows.map(r => ({ ...r, areaM2: item.areaM2 })) : rows;
  const isToday = reno ? on.some(s => s.date === today && !(s.was && s.was.done)) : date === today && !log;
  const done = tick ?? (reno ? false : item ? item.done : true);
  const wasAt = w => w && at(w);
  const make = (w, k, o) => {
    const n = { id: w ? w.id : id + k, notes: '', photos: [], ...(w || {}), ...o };
    const { areaM2, ...rest } = withPlanZones(n, ticked, all);
    const same = w && w.done && areaM2 > 0 && String(planZoneIds(w)) === String(planZoneIds(rest));
    return !rest.done ? rest : { ...rest, areaM2: same ? areaM2 : workArea(all, rest) };
  };
  const holdDays = parseNum(hold) ?? 0;
  const save = () => {
    if (!reno) return onSave([make(item, 0, { job, date, mm: mmOf(mm), notes: notes.trim(), photos, group: item ? item.group || 0 : 0, holdDays: item ? item.holdDays || 0 : 0,
      done: log ? true : workDone(wasAt(item), date, today, done) })], []);
    const g = group ? group[0].group : id;
    onSave(on.map(s => make(s.was, WORK_JOBS.findIndex(j => j.id === s.job), { job: s.job, date: s.date, mm: mmOf(s.mm), group: g, holdDays: Math.round(holdDays),
      done: s.was && s.was.done && s.date <= today ? true : workDone(wasAt(s.was), s.date, today, done) })), steps.filter(s => !s.on && s.was).map(s => s.was.id));
  };
  const ok = ticked.length > 0 && (reno ? on.length > 0 && holdDays >= 0 && holdDays <= 90 : !!job && !(log && date > today));
  const setStep = (j, o) => setSteps(l => l.map(s => (s.job === j ? { ...s, ...o } : s)));
  /** Moves every step that isn't done by the same number of days. */
  const moveStart = d => setSteps(l => l.map(s => (s.was && s.was.done ? s : { ...s, date: s.on ? addDays(s.date, daysBetween(start, d)) : d })));
  const pickJob = j => { setJob(j); setMm(usual(j)); };
  const later = reno ? on.some(s => s.date > today) : date > today;
  const doneSwitch = isToday && html`<${Switch} title=${reno ? "Today's steps are already done" : 'Already done'} checked=${done} onChange=${setTick} />`;
  const title = log ? `Log ${workJob(job).label.toLowerCase()}` : step ? `Edit ${workJob(job).label.toLowerCase()}` : was ? (reno ? 'Edit renovation' : 'Edit lawn work') : 'Lawn work';

  return html`<${EntryDialog} title=${title} canSave=${ok} onSave=${save} onClose=${onClose}>
    ${!was && html`<${Segments} options=${[ONE, RENO]} value=${mode} onChange=${setMode} />`}
    ${!reno ? html`
      ${!log && !step && html`<div role="group" aria-label="Job"><div class="label muted">Job</div><div class="chips">
        ${WORK_JOBS.map(j => html`<button class=${'chip' + (job === j.id ? ' on' : '')} key=${j.id} aria-pressed=${job === j.id} onClick=${() => pickJob(j.id)}>${j.label}</button>`)}</div></div>`}
      <${DateField} label="Date" value=${date} onInput=${setDate} />
      ${log && date > today && html`<p class="small" style="color:var(--danger)">Pick today or an earlier day.</p>`}
      ${doneSwitch}
      ${step ? multi && html`<p class="small muted">Part of the renovation on ${dueZones(all, planZoneIds(item))}.</p>` : html`<${Areas} all=${all} ticked=${ticked} onChange=${setTicked} />`}
      ${job && html`<${NumberField} label=${workJob(job).field} value=${mm} onInput=${setMm} suffix="mm" />`}
      ${job === 'TOPDRESS' && html`<${SandBox} rows=${sandRows} mm=${mmOf(mm)} />`}
      ${job === 'SCALP' && html`<p class="tiny muted">Once it's done it counts as a mow at this height, so your next mow date follows from it.</p>`}
      <${TextArea} label="Notes" value=${notes} onInput=${setNotes} />
      <${PhotoEditor} photos=${photos} onChange=${setPhotos} />`
    : html`
      <${Areas} all=${all} ticked=${ticked} onChange=${setTicked} />
      <${DateField} label="Start date" value=${start} onInput=${moveStart} />
      <div role="group" aria-label="Steps"><div class="label muted">Steps, in the order to do them</div>
        ${steps.map(s => { const j = workJob(s.job), shown = s.on && open === s.job, done1 = !!(s.was && s.was.done);
          const text = workText(all, withPlanZones({ job: s.job, mm: mmOf(s.mm) }, ticked, all));
          return html`<div class="wstep" key=${s.job}><div class="row">
            <input type="checkbox" checked=${s.on} disabled=${done1} aria-label=${j.label} onChange=${e => setStep(s.job, { on: e.target.checked, ...(s.on || s.was ? {} : { date: start }) })} />
            ${s.on ? html`<button class="wmain" aria-expanded=${shown} onClick=${() => setOpen(shown ? '' : s.job)}><span class="grow"><b>${j.label}</b><span class="small muted">${[done1 && 'Done', text || 'Tap to add a depth'].filter(Boolean).join(' · ')}</span></span>
              <span class="chip">${dayText(s.date)}</span></button>` : html`<span class="strong grow">${j.label}</span>`}</div>
            ${shown && html`<div class="row top"><${NumberField} label=${j.field} value=${s.mm} onInput=${v => setStep(s.job, { mm: v })} suffix="mm" /><${DateField} label="Day" value=${s.date} onInput=${v => setStep(s.job, { date: v })} /></div>
              ${s.job === 'TOPDRESS' && html`<${SandBox} rows=${rows} mm=${mmOf(s.mm)} />`}`}</div>`; })}</div>
      ${doneSwitch}
      <${NumberField} label="Hold PGR after the last step" value=${hold} onInput=${setHold} suffix="days" decimal=${false} supporting="Gives the grass time to grow back. 0 = don't hold it." />`}
    ${later && html`<p class="tiny muted">A day to come goes on the calendar now, and on the Today card from 7 days before.</p>`}
    ${onDelete && html`<button class="btn text" style="align-self:flex-start;color:var(--danger)" onClick=${onDelete}>Delete ${step ? 'this step' : reno ? 'this renovation' : 'this job'}</button>`}
  <//>`;
}

/** One step of a renovation: a tick when it is done, otherwise its day and Log it. */
export function WorkStep({ all, w, today, onLog, onOpen }) {
  const day = workDay(all, w), text = workText(all, w), late = !w.done && (!day || day < today);
  const line = [w.done ? `Done ${dayText(w.date)}` : !day ? 'Taken off the plan' : day === today ? 'Today' : late ? `Was planned for ${dayText(day)}` : dayText(day), text].filter(Boolean).join(' · ');
  const words = html`<div class="strong">${workJob(w.job).label}</div><div class="small muted">${line}</div>`;
  return html`<div class="wline"><span class="tick">${w.done && html`<${Icon} name="check" />`}</span>
    ${onOpen ? html`<button class="wopen grow" onClick=${onOpen}>${words}</button>` : html`<div class="grow">${words}</div>`}
    ${!w.done && onLog && html`<button class="btn tonal" aria-label=${`Log ${workJob(w.job).label.toLowerCase()}`} onClick=${onLog}>Log it</button>`}</div>`;
}

const range = g => (g.from === g.to ? fmt.pretty(g.from) : `${fmt.pretty(g.from)} to ${fmt.pretty(g.to)}`);
/** Logs > Lawn work. onOpen({ item | group | log }), onDelete(works, what). */
export function WorkList({ data, all, today, onOpen, onDelete }) {
  const list = groupWorks(all, data.works || []);
  if (!list.length) return html`<${Empty} icon="layers" title="No lawn work yet" text="Tap + to log or plan scalping, dethatching, scarifying, coring or top dressing, on its own or as a renovation." />`;
  return list.map(g => { const w = g.items[0], where = dueZones(all, planZoneIds(w)), done = g.items.filter(x => x.done).length;
    const name = g.group ? 'Renovation' : workJob(w.job).label, title = [name, where].filter(Boolean).join(' · ');
    const planned = !g.group && !w.done;
    return html`<${Card} key=${g.key}><div class="log"><div class="ic"><${Icon} name="layers" /></div>
        <button class="wopen grow" onClick=${() => onOpen(g.group ? { group: g.items } : { item: w })}><div class="strong">${title}</div>
          <div>${[planned && 'Planned', range(g), g.group ? `${done} of ${g.items.length} done` : workText(all, w)].filter(Boolean).join(' · ')}</div>
          ${!g.group && w.notes && html`<div class="small muted" style="white-space:pre-line">${w.notes}</div>`}</button>
        ${planned && html`<button class="btn tonal" onClick=${() => onOpen({ item: w, log: true })}>Log it</button>`}
        <button class="iconbtn" aria-label=${`Delete ${title}`} onClick=${() => onDelete(g.items, name)}><${Icon} name="trash-2" /></button></div>
      ${g.group ? g.items.map(x => html`<${WorkStep} key=${x.id} all=${all} w=${x} today=${today} onOpen=${() => onOpen({ item: x })} onLog=${() => onOpen({ item: x, log: true })} />
          ${x.notes && html`<div class="small muted wnote">${x.notes}</div>`}`) : null}
      <${PhotoStrip} photos=${g.items.flatMap(x => x.photos || [])} /><//>`; });
}
/** The steps of the renovation a Today job belongs to, without the ones taken off it. */
export const renoSteps = (all, group) => sortWorks((all.works || []).filter(w => w.group === group && (w.done || workDay(all, w))));
