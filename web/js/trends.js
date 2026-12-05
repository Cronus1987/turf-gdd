import { html, useState, Card, Icon, Empty } from './ui.js';
import { TimeChart } from './charts.js';
import { COLORS, SourceBadge } from './home.js';
import { Src, num, fmt, addDays, gp } from './engine.js';

export const TREND_RANGES = [[30, '30 d'], [60, '60 d'], [90, '90 d'], [180, '6 mo'], [365, '1 yr']];

function Chips({ value, onChange }) {
  return html`<div class="row wrap">${TREND_RANGES.map(([v, l]) => html`<button class=${'chip' + (v === value ? ' on' : '')} onClick=${() => onChange(v)}>${l}</button>`)}</div>`;
}
function split(values, srcs) {
  const a = values.map((v, i) => (srcs[i] !== Src.NORMAL ? v : null));
  const b = values.map((v, i) => (srcs[i] === Src.NORMAL ? v : null));
  let lastF = -1; srcs.forEach((s, i) => { if (s !== Src.NORMAL) lastF = i; });
  if (lastF >= 0 && lastF + 1 < values.length) b[lastF] = values[lastF];
  return [a, b];
}
const avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);

function Outlook({ data, engine }) {
  const s = data.settings;
  const [h, setH] = useState(s.defaultTrendDays);
  const proj = engine.projection(data, h);
  const dates = proj.map(p => p.date), srcs = proj.map(p => p.src);
  const [fc, nm] = split(proj.map(p => p.cum), srcs);
  const reIdx = proj.map((p, i) => (p.reapply ? i : -1)).filter(i => i >= 0);
  let fEnd = -1; srcs.forEach((x, i) => { if (x !== Src.NORMAL) fEnd = i; });
  const reg = engine.regulationOutlook(data, h);
  const [rf, rn] = split(reg.map(r => r[1]), srcs);
  const days = dates.map(d => engine.day(d));
  const [pf, pn] = split(days.map(gp), srcs);
  const g = days.map(d => d.gdd);
  const [gf, gn] = split(g, srcs);
  const [xf, xn] = split(days.map(d => d.tMax), srcs);
  const [mf, mn] = split(days.map(d => d.tMin), srcs);
  const total = g.reduce((a, b) => a + b, 0);
  return html`<${Chips} value=${h} onChange=${setH} />
  <div class="grid two mt">
    <${Card} title="Growth regulation outlook" icon="flower-2" cls="span2">
      <p class="small muted">GDD since your last Primo Maxx application, assuming you reapply each time you hit ${num(s.reapplyGdd)} GDD.</p>
      <${TimeChart} dates=${dates} height=${240} markers=${reIdx} series=${[
        { name: 'Forecast (16 d)', values: fc, color: COLORS.forecast, fill: true, unit: ' GDD' },
        { name: 'Climate average', values: nm, color: COLORS.normal, dashed: true, fill: true, unit: ' GDD' }]}
        hLines=${[{ y: s.reapplyGdd, color: COLORS.danger, label: `Reapply ${num(s.reapplyGdd)}` }]} />
      <div class="strong mt">${reIdx.length} projected application${reIdx.length === 1 ? '' : 's'} in the next ${h} days</div>
      ${reIdx.slice(0, 12).map(i => html`<div class="row" style="padding:3px 0"><${Icon} name="calendar-clock" style="color:#7b1fa2;width:18px;height:18px" />
        <span class="grow">${fmt.pretty(dates[i])}</span><${SourceBadge} src=${srcs[i] === Src.NORMAL ? Src.NORMAL : Src.FORECAST} /></div>`)}
      ${reIdx.length > 12 && html`<div class="tiny">…and ${reIdx.length - 12} more</div>`}
      <p class="tiny muted">Solid = Open-Meteo forecast (up to ${fEnd + 1} days). Dashed = 10-year climate average for each day of the year. The further ahead, the less certain.</p>
    <//>
    <${Card} title="Growth regulation %" icon="gauge">
      <p class="small muted">${data.primo.length ? `About ${num(reg[0] ? reg[0][1] : 0, 0)}% of peak regulation today. Assumes you reapply at ${num(s.reapplyGdd)} GDD each time.` : 'Log an application to see the regulation estimate.'}</p>
      <${TimeChart} dates=${dates} markers=${reIdx} series=${[
        { name: 'Forecast', values: rf, color: COLORS.forecast, fill: true, unit: '%' },
        { name: 'Climate average', values: rn, color: COLORS.normal, dashed: true, fill: true, unit: '%' }]}
        hLines=${[{ y: 100, color: 'var(--outline)', label: 'Peak' }]} />
      <p class="tiny muted">Estimated from GDD since each application. Regulation peaks at about ${num(s.reapplyGdd / 1.3, 0)} GDD (your interval ÷ 1.3), fades after that, and can turn negative (rebound growth) if you don't reapply. It shows the pattern, not a measured % cut in clippings.</p>
    <//>
    <${Card} title="Growth potential outlook" icon="sprout">
      <${TimeChart} dates=${dates} height=${180} series=${[
        { name: 'Forecast', values: pf, color: COLORS.forecast, fill: true, unit: '%' },
        { name: 'Climate average', values: pn, color: COLORS.normal, dashed: true, fill: true, unit: '%' }]}
        hLines=${[{ y: 100, color: 'var(--outline)', label: 'Optimal' }]} />
      <p class="tiny muted">How close each day is to ideal couch growing temperature (31°C mean). It drops on very hot days, unlike GDD.</p>
    <//>
    <${Card} title="Daily GDD outlook" icon="chart-column">
      <${TimeChart} dates=${dates} height=${180} series=${[
        { name: 'Forecast', values: gf, color: COLORS.forecast, bar: true, unit: ' GDD' },
        { name: 'Climate average', values: gn.map((v, i) => (i === fEnd ? null : v)), color: COLORS.normal + '99', bar: true, unit: ' GDD' }]} />
      <p class="small muted">≈ ${num(total, 0)} GDD expected over the next ${h} days (avg ${num(total / g.length, 1)}/day)</p>
    <//>
    <${Card} title="Temperature outlook" icon="thermometer">
      <${TimeChart} dates=${dates} forceZero=${false} series=${[
        { name: 'Max', values: xf, color: COLORS.hot, unit: '°C' }, { name: 'Max (avg)', values: xn, color: COLORS.hot + '99', dashed: true, unit: '°C' },
        { name: 'Min', values: mf, color: COLORS.cold, unit: '°C' }, { name: 'Min (avg)', values: mn, color: COLORS.cold + '99', dashed: true, unit: '°C' }]}
        hLines=${[{ y: s.baseTempC, color: 'var(--outline)', label: `Base ${num(s.baseTempC)}°C` }]} />
    <//>
  </div>`;
}

function History({ data, engine }) {
  const s = data.settings;
  const [range, setRange] = useState(s.defaultTrendDays);
  const today = engine.today;
  const from = addDays(today, -range), to = addDays(today, -1);
  const hist = engine.history(data, from, to);
  const dates = hist.map(x => x[0].date), days = hist.map(x => x[0]);
  const appIdx = data.primo.map(p => dates.indexOf(p.date)).filter(i => i >= 0);
  const inRange = data.primo.filter(p => p.date >= from && p.date <= to).sort((a, b) => a.date.localeCompare(b.date));
  const ints = inRange.slice(1).map((p, i) => engine.gddBetween(inRange[i].date, addDays(p.date, -1)));
  const mx = days.map(d => d.tMax).filter(v => v != null), mn = days.map(d => d.tMin).filter(v => v != null);
  const irr = dates.map(d => { const v = data.water.filter(w => w.date === d).reduce((a, w) => a + w.mm, 0); return v > 0 ? v : null; });
  const gps = days.map(gp);
  const gpv = gps.filter(v => v != null);
  return html`<${Chips} value=${range} onChange=${setRange} />
  <div class="grid two mt">
    <${Card} title="Actual growth regulation" icon="flower-2" cls="span2">
      ${!data.primo.length ? html`<p class="small muted">Log a Primo Maxx application to see your actual regulation cycles here.</p>` : html`
        <p class="small muted">Measured GDD since each application. Peaks above the red line mean the interval was exceeded.</p>
        <${TimeChart} dates=${dates} height=${220} markers=${appIdx} series=${[{ name: 'GDD since application', values: hist.map(x => x[1]), color: COLORS.actual, fill: true, unit: ' GDD' }]}
          hLines=${[{ y: s.reapplyGdd, color: COLORS.danger, label: `Reapply ${num(s.reapplyGdd)}` }]} />
        ${ints.length > 0 && html`<p class="small">Average interval between your applications: ${num(avg(ints), 0)} GDD</p>`}`}
    <//>
    <${Card} title="Temperatures" icon="thermometer">
      <${TimeChart} dates=${dates} forceZero=${false} markers=${appIdx} series=${[
        { name: 'Max', values: days.map(d => d.tMax), color: COLORS.hot, unit: '°C' }, { name: 'Min', values: days.map(d => d.tMin), color: COLORS.cold, unit: '°C' },
        { name: 'Soil 6 cm', values: days.map(d => d.soil), color: COLORS.soil, dashed: true, unit: '°C' }]}
        hLines=${[{ y: s.baseTempC, color: 'var(--outline)', label: `Base ${num(s.baseTempC)}°C` }]} />
      ${mx.length > 0 && html`<p class="small muted">Avg max ${num(avg(mx), 1)}°C · avg min ${num(avg(mn), 1)}°C · hottest ${num(Math.max(...mx), 1)}°C · coldest ${num(Math.min(...mn), 1)}°C</p>`}
      ${(range > 92 || !days.some(d => d.soil != null)) && html`<p class="tiny muted">Soil temperature is available for the last ~3 months only.</p>`}
    <//>
    <${Card} title="Daily GDD" icon="chart-column">
      <${TimeChart} dates=${dates} height=${160} markers=${appIdx} series=${[{ name: 'Daily GDD', values: days.map(d => d.gdd), color: COLORS.forecast + 'B3', bar: true }]} />
      <p class="small muted">${num(days.reduce((a, d) => a + d.gdd, 0), 0)} GDD in the last ${range} days (base ${num(s.baseTempC)}°C)</p>
    <//>
    <${Card} title="Growth potential" icon="sprout">
      <${TimeChart} dates=${dates} height=${160} markers=${appIdx} series=${[{ name: 'Growth potential', values: gps, color: COLORS.forecast, fill: true, unit: '%' }]}
        hLines=${[{ y: 100, color: 'var(--outline)', label: 'Optimal' }]} />
      ${gpv.length > 0 && html`<p class="small muted">Average ${num(avg(gpv), 0)}% over the last ${range} days</p>`}
    <//>
    <${Card} title="Rain & irrigation" icon="droplets">
      <${TimeChart} dates=${dates} height=${160} series=${[
        { name: 'Rain', values: days.map(d => d.rain), color: COLORS.rain, bar: true, unit: ' mm' },
        { name: 'Irrigation', values: irr, color: COLORS.irrigation + 'CC', bar: true, unit: ' mm' }]} />
      <p class="small muted">Rain ${num(days.reduce((a, d) => a + (d.rain || 0), 0), 0)} mm · irrigation ${num(irr.reduce((a, v) => a + (v || 0), 0), 0)} mm · evapotranspiration (ET₀) ${num(days.reduce((a, d) => a + (d.et0 || 0), 0), 0)} mm</p>
    <//>
  </div>`;
}

export function TrendsScreen({ data, engine }) {
  const [mode, setMode] = useState(0);
  return html`<div class="col">
    <div class="seg">${['Outlook', 'History'].map((l, i) => html`<button class=${mode === i ? 'on' : ''} onClick=${() => setMode(i)}>${l}</button>`)}</div>
    ${!engine.hasWeather ? html`<${Empty} icon="cloud-off" title="No weather data yet" text="Connect to the internet and refresh to load forecasts and history." />`
      : mode === 0 ? html`<${Outlook} data=${data} engine=${engine} />` : html`<${History} data=${data} engine=${engine} />`}
  </div>`;
}
