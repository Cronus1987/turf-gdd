import { html, useState, Card, Icon, Modal, DateField, toast } from './ui.js';
import { moveOptions } from './today.js';
import { addDays, fmt, localNow, setMarks, clearMarks } from './engine.js';
import { update, today as localToday } from './store.js';
import { WorkStep, renoSteps } from './work.js';

const ICON = { water: 'droplets', mow: 'scissors', work: 'layers', pgr: 'sprout', plan: 'calendar-days', warn: 'triangle-alert', frost: 'snowflake', heat: 'sun', rain: 'cloud-rain' };
const COLOR = { warn: 'var(--danger)', disease: 'var(--danger)', frost: '#1E88E5', heat: '#E53935', rain: '#1E88E5' };
const iconOf = j => ICON[j.icon] || (j.kind === 'input' ? (j.spray ? 'flask-conical' : 'wheat') : ICON[j.kind]);
const dayName = (d, today) => (d === addDays(today, 1) ? 'Tomorrow' : `${fmt.dowShort(d)} ${+d.slice(8)}`);
/** The job without its day, for messages: "Liquid Iron", "Mow Front and Back". */
const plain = j => j.title.replace(/ is (due|open)$/, '').replace(/ risk high.*$/, ' warning').replace(/: \d+ of \d+ steps? done$/, '');

function Reschedule({ job, all, wx, onClose }) {
  const today = localToday();
  const [options] = useState(() => moveOptions(all, wx, localNow(''), job));
  const [date, setDate] = useState((options.find(o => o.best) || {}).date || addDays(today, 1));
  const [other, setOther] = useState(false);
  const ok = date > today;
  const save = () => {
    update(d => setMarks(d, job.keys, date, today));
    toast(`${plain(job)} moved to ${date === addDays(today, 1) ? 'tomorrow' : fmt.pretty(date)}`, { label: 'Undo', run: () => update(d => clearMarks(d, job.keys)) });
    onClose();
  };
  return html`<${Modal} title=${`Reschedule ${plain(job)}`} onClose=${onClose} actions=${html`<button class="btn text" onClick=${onClose}>Cancel</button>
      <button class="btn" disabled=${!ok} onClick=${save}>Move it</button>`}>
    <div class="col" role="radiogroup" aria-label="New day">
      ${options.map(o => html`<button class=${'pick' + (!other && o.date === date ? ' on' : '')} role="radio" aria-checked=${!other && o.date === date} onClick=${() => { setOther(false); setDate(o.date); }}>
        <b>${o.date === addDays(today, 1) ? `Tomorrow, ${fmt.pretty(o.date)}` : fmt.pretty(o.date)}</b>${o.note && html`<span>${o.note}</span>`}</button>`)}
      <button class=${'pick' + (other ? ' on' : '')} role="radio" aria-checked=${other} onClick=${() => setOther(true)}><b>Pick a date</b></button>
      ${other && html`<${DateField} label="New date" value=${date} onInput=${setDate} />`}
      ${other && !ok && html`<p class="small" style="color:var(--danger)">Pick a day after today.</p>`}
    </div>
  <//>`;
}

function Job({ job, all, onLog, onMove }) {
  const [why, setWhy] = useState(false);
  const warn = job.kind === 'warn', disease = job.icon === 'disease';
  const remove = () => {
    update(d => setMarks(d, job.keys, '', localToday()));
    toast(job.kind === 'water' ? 'Watering removed for today' : `${plain(job)} removed for this time`, { label: 'Undo', run: () => update(d => clearMarks(d, job.keys)) });
  };
  return html`<div class="job"><${Icon} name=${iconOf(job)} style=${{ color: COLOR[job.icon] || 'var(--primary)' }} />
    <div class="grow"><div class="strong">${job.title}</div>
      ${job.group ? html`${job.lead && html`<div class="small muted">${job.lead}</div>`}
          ${renoSteps(all, job.group).map(w => html`<${WorkStep} key=${w.id} all=${all} w=${w} today=${localToday()} onLog=${job.keys.includes(`work-${w.id}`) ? () => onLog(job, w) : null} />`)}`
        : job.detail && html`<div class="small muted">${job.detail}</div>`}
      ${why && html`<div class="small muted">${job.why}. See the Disease risk card for more.</div>`}
      ${(!warn || disease) && html`<div class="job-act">
        ${warn ? html`<button class="btn tonal" aria-expanded=${why} onClick=${() => setWhy(!why)}>Why?</button>`
          : html`${!job.group && html`<button class="btn" onClick=${() => onLog(job)}>${job.kind === 'water' ? 'Done' : 'Log it'}</button>`}
            <button class="btn tonal" onClick=${() => onMove(job)}>Reschedule</button>`}
        <button class="iconbtn bin" aria-label=${`Remove ${plain(job)}`} onClick=${remove}><${Icon} name="trash-2" /></button></div>`}
    </div></div>`;
}

/** Top of Home: what to do today, then the next 7 days. jobs = lawnJobs(...). */
export function TodayCard({ jobs, all, wx, onLog, onPlan, onAll }) {
  const [move, setMove] = useState(null);
  const today = localToday(), { next } = jobs;
  const blank = !jobs.today.length && !next.length && !all.primo.length && !all.mows.length && !all.inputs.length && !(all.works || []).length;
  const later = next.some(j => j.date > addDays(today, 7));
  const todo = jobs.today.some(j => j.kind !== 'warn');
  // Folded, the card still names today's jobs, or the next one.
  const line = jobs.today.length ? jobs.today.map(j => j.title).join(', ')
    : 'Nothing to do today' + (next.length ? `. Next: ${next[0].title}, ${dayName(next[0].date, today).replace('Tomorrow', 'tomorrow')}` : '');
  return html`<${Card} cls="today" title="Today" icon="list" fold="today" summary=${blank ? null : line}
    summaryColor=${jobs.today.some(j => j.kind === 'warn') ? 'var(--danger)' : null} action=${html`<span class="small muted">${fmt.pretty(today)}</span>`}>
    ${jobs.today.length > 0 && html`${todo && html`<div class="label muted">Do today</div>`}
      ${jobs.today.map(j => html`<${Job} key=${j.keys[0]} job=${j} all=${all} onLog=${onLog} onMove=${setMove} />`)}`}
    ${!jobs.today.length && !blank && html`<div class="row none"><${Icon} name="check" style="color:var(--primary)" /><span class="strong">Nothing to do today</span></div>`}
    ${blank && html`<p class="small muted">Log a mow, a PGR application or a product with a reminder, and your jobs will show here.</p>`}
    ${next.length > 0 && html`<div class="label muted mt">${later ? 'Coming up' : 'Next 7 days'}</div>
      ${next.map(j => html`<div class="next" key=${j.keys[0] + j.date}><span class="label">${dayName(j.date, today)}</span>
        <div><div>${j.title}</div>${j.detail && html`<div class="small muted">${j.detail}</div>`}</div></div>`)}`}
    ${jobs.paused && html`<p class="small muted mt">PGR is paused because the grass isn't growing.</p>`}
    <div class="row wrap foot"><button class="btn tonal" onClick=${onPlan}><${Icon} name="plus" />Plan input</button>
      ${!blank && html`<button class="btn text" onClick=${onAll}>All reminders</button>`}</div>
    ${move && html`<${Reschedule} job=${move} all=${all} wx=${wx} onClose=${() => setMove(null)} />`}
  <//>`;
}
