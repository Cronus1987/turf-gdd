import { html, Card, Icon } from './ui.js';
import { Engine, Stress, Hold, forZone, zoneList, ALL_ZONES, currentZone, fmt, addDays } from './engine.js';
import { today as localToday } from './store.js';

/** How serious an alert is. Colours match the spray traffic light. */
export const AlertLevel = { INFO: '#1E88E5', CAUTION: '#F9A825', WARNING: '#D84315' };

/** Tinted alert box with an icon, a bold title and an optional body. Shared by Home cards and log dialogs. */
export function AlertBanner({ level = AlertLevel.CAUTION, title, body, icon = 'triangle-alert', iconColor }) {
  return html`<div class="alert-banner" role="alert" style=${{ '--al': level }}>
    <${Icon} name=${icon} style=${{ color: iconColor || level }} />
    <div><b>${title}</b>${body && html`<div class="small">${body}</div>`}</div></div>`;
}

const HOT = '#E53935', COLD = '#1E88E5';
export const stressIcon = d => (d.heat ? ['sun', HOT] : ['snowflake', COLD]);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/** Home card: heat and frost stress days in the forecast and what to hold off on. */
export function StressCard({ engine, data, open }) {
  const s = data.settings, today = engine.today;
  const days = Stress.forecast(engine, s);
  if (!days.length) return html`<${Card} title="Stress watch" icon="thermometer" fold="stress" folded summary="No heat or frost stress in the forecast">
    <div class="row"><${Icon} name="check" style="color:var(--primary)" /><span>No heat or frost stress in the forecast</span></div><//>`;
  const e = engine.forSettings(s);
  const dn = d => (d === today ? 'Today' : fmt.pretty(d));
  // Herbicide-only hot days are common in summer, so they share one line.
  const herbOnly = days.filter(d => d.holds.length === 1 && d.holds[0] === Hold.HERBICIDE);
  const major = days.filter(d => !herbOnly.includes(d));
  const summary = major.length ? `${dn(major[0].date)}: ${Stress.why(major[0])}${major.length > 1 ? `, and ${major.length - 1} more ${major.length === 2 ? 'day' : 'days'}` : ''}`
    : `Too hot for herbicide on ${herbOnly.length} ${herbOnly.length === 1 ? 'day' : 'days'}`;
  return html`<${Card} title="Stress watch" icon="thermometer" fold="stress" folded=${!open} summary=${summary}>
    ${major.slice(0, 5).map(d => { const [ic, col] = stressIcon(d); return html`<div class="list-item stress-day">
      <${Icon} name=${ic} style=${{ color: col }} />
      <div class="grow"><div class="strong">${dn(d.date)}</div><div class="tiny muted">Hold ${Stress.list(d.holds)}</div></div>
      <span class="label nowrap" style=${{ color: col }}>${Stress.why(d)}</span></div>`; })}
    ${major.length > 5 && html`<p class="tiny muted">+${major.length - 5} more stress days</p>`}
    ${herbOnly.length > 0 && html`<div class="list-item stress-day"><${Icon} name="sun" style=${{ color: HOT }} />
      <div class="grow"><div class="strong">Herbicide only: ${herbOnly.length} ${herbOnly.length === 1 ? 'day' : 'days'} at ${Math.round(Stress.heatLimit(Hold.HERBICIDE, s, e.cool))}°C+</div>
      <div class="tiny muted">${herbOnly.slice(0, 6).map(d => dn(d.date)).join(', ')}${herbOnly.length > 6 ? '…' : ''}</div></div></div>`}
    <p class="tiny muted mt">Applies to the day you apply and the 2 days after. Change limits in Settings.</p>
  <//>`;
}

/** Warning in a log dialog when the date picked (or the 2 days after) is a stress day for `hold`. */
export function StressLogWarning({ all, wx, zoneId, date, hold }) {
  if (!hold || !wx || !all.settings.stressAlerts) return null;
  if (date < localToday()) return null;
  // "All zones" goes by the grass that can take the least: cool-season areas hold sooner.
  const one = zoneList(all).find(x => x.id === zoneId), zs = one ? [one] : zoneId === ALL_ZONES ? zoneList(all) : [currentZone(all)];
  const engine = new Engine(wx, all.settings, localToday());
  const forecasts = zs.map(z => Stress.forecast(engine, forZone(all, z).settings));
  const on = d => forecasts.map(days => Stress.clash(hold, d, days)).filter(Boolean).sort((a, b) => a.date.localeCompare(b.date))[0];
  const c = on(date);
  if (!c) return null;
  const end = engine.forecastEnd ? addDays(engine.forecastEnd, -Stress.AFTER_DAYS) : null;
  let next = null;
  for (let d = addDays(date, 1); end && d <= end && !next; d = addDays(d, 1)) if (!on(d)) next = d;
  const [ic, col] = stressIcon(c);
  return html`<${AlertBanner} icon=${ic} iconColor=${col}
    title=${`Stress day ${c.date === date ? 'on this date' : fmt.pretty(c.date)}: hold ${hold.label}`}
    body=${`${cap(Stress.why(c))}. ${next ? `The next clear day is ${fmt.pretty(next)}. ` : ''}You can still save.`} />`;
}
