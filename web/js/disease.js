// Home "Disease risk" card: one line per disease with today's level and dots for the next 5 days.
import { html, useState, Card, Modal } from './ui.js';
import { diseaseRisk, Risk, addDays, fmt, localNow } from './engine.js';

const dayName = (d, today) => d === today ? 'Today' : d === addDays(today, 1) ? 'Tomorrow' : `${fmt.dowShort(d)} ${+d.slice(8)}`;
const dot = (r, size = 12) => html`<span class="dot" title=${r.level.label} style=${{ background: r.level.color, width: size + 'px', height: size + 'px' }}></span>`;

/** The folded card's line: what is high now, else what turns high next, else today's highest level. */
export function diseaseLine(rows, today) {
  const names = l => l.map((r, i) => (i ? r.disease.name.charAt(0).toLowerCase() + r.disease.name.slice(1) : r.disease.name)).join(' and ');
  const now = rows.filter(r => r.days[0].level === Risk.HIGH);
  if (now.length) return `${names(now)} high today`;
  const next = rows.map(r => ({ r, d: r.days.find(d => d.level === Risk.HIGH) })).filter(x => x.d).sort((a, b) => a.d.date.localeCompare(b.d.date))[0];
  if (next) return `${next.r.disease.name} high ${next.d.date === addDays(today, 1) ? 'tomorrow' : `from ${dayName(next.d.date, today)}`}`;
  const mid = rows.filter(r => r.days[0].level === Risk.MODERATE);
  return mid.length ? `${names(mid)} moderate today` : 'Low today';
}

export function DiseaseCard({ all, wx, open: start }) {
  const [open, setOpen] = useState(null);
  const today = localNow('').slice(0, 10);
  const rows = all ? diseaseRisk(all, wx, today, 5, 0) : [];
  if (!rows.length) return null;
  const noData = rows.every(r => r.days[0].level === Risk.NONE);
  const worst = rows.reduce((a, r) => (r.days[0].level.rank > a.rank ? r.days[0].level : a), Risk.NONE);
  const ahead = rows[0].days.slice(1);
  return html`<${Card} title="Disease risk" icon="triangle-alert" fold="disease" folded=${!start} summary=${noData ? 'Refresh the weather to load the humidity forecast' : diseaseLine(rows, today)}
    summaryColor=${worst === Risk.HIGH ? worst.color : null}>
    ${noData ? html`<p class="small">Refresh the weather to load the humidity forecast.</p>` : html`
    <div class="disease">
      <div></div><div class="tiny muted">Today</div>
      ${ahead.map(d => html`<div class="tiny muted center">${fmt.dowShort(d.date).slice(0, 2)}</div>`)}
      ${rows.map(r => { const t = r.days[0]; return html`
        <button class="dz-name" onClick=${() => setOpen(r)}>${r.disease.name}</button>
        <button class="dz-today strong nowrap" style=${{ color: t.level.color }} onClick=${() => setOpen(r)}>${dot(t, 10)} ${t.level.label}</button>
        ${r.days.slice(1).map(d => html`<button class="dz-dot" onClick=${() => setOpen(r)}>${dot(d, 10)}</button>`)}`; })}
    </div>
    <p class="tiny muted mt">${worst === Risk.HIGH ? 'High risk: tap a disease for what to do.' : 'From humidity and temperature. Tap a disease for the detail.'}</p>`}
    ${open && html`<${Modal} title=${open.disease.name} onClose=${() => setOpen(null)}>
      <div class="row"><span class="dot" style=${{ background: open.days[0].level.color }}></span><span class="title" style=${{ color: open.days[0].level.color }}>${open.days[0].level.label} risk today</span></div>
      <p class="small">${open.disease.about}</p>
      <table class="hours"><tr><th>Day</th><th>Risk</th><th class="left">Why</th></tr>
        ${open.days.map(d => html`<tr><td class="nowrap">${dayName(d.date, today)}</td><td class="nowrap">${dot(d, 8)} ${d.level.label}</td><td class="left small">${d.why}</td></tr>`)}</table>
      <div class="title mt">What to do when it's high</div>
      ${open.disease.todo.map(x => html`<div class="small">• ${x}</div>`)}
      <p class="tiny muted mt">${open.disease.source} A guide only: check the turf and confirm a disease before treating.</p>
    <//>`}
  <//>`;
}
