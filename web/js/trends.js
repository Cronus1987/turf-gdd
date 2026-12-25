import { html, useState, Card, Icon, Empty } from './ui.js';
import { TimeChart } from './charts.js';
import { COLORS, SourceBadge, ZONE_COLORS } from './home.js';
import { Src, num, fmt, addDays, localNow, gp, zoneList, forZone, coolSeason, GP_WARM_OPT, GP_COOL_OPT } from './engine.js';
import { jobDates, nextSpray } from './today.js';
import { state } from './store.js';
import { ClippingsCard, ClipSuggestions } from './clipui.js';
import { waterPlan, planSummary } from './irrigation.js';

// All areas: one PGR cycle per zone, in the same colours as the Home gauge.
const zoneSets = data => (data.allAreas ? zoneList(data).map((z, i) => ({ name: z.name, color: ZONE_COLORS[i % ZONE_COLORS.length], z, d: forZone(data, z) })) : null);
// Forecast part solid, climate-average part dashed, one legend entry per zone.
const zoneLines = (zs, valuesOf, srcs, unit) => zs.flatMap(z => { const [f, n] = split(valuesOf(z), srcs);
  return [{ name: z.name, values: f, color: z.color, unit }, { name: `${z.name} (avg)`, values: n, color: z.color, dashed: true, unit, legend: false }]; });

const sameInterval = zs => new Set(zs.map(z => z.d.settings.reapplyGdd)).size <= 1;
// Reapply lines: one red line when every zone shares an interval, otherwise one per zone in its colour.
const reapplyLines = zs => (sameInterval(zs)
  ? [{ y: zs[0].d.settings.reapplyGdd, color: COLORS.danger, label: `Reapply ${num(zs[0].d.settings.reapplyGdd)}` }]
  : zs.filter((z, i) => zs.findIndex(x => x.d.settings.reapplyGdd === z.d.settings.reapplyGdd) === i)
    .map(z => ({ y: z.d.settings.reapplyGdd, color: z.color, label: `${z.name} ${num(z.d.settings.reapplyGdd)}` })));
// "each time you hit 220 GDD" or, when zones differ, "at each zone's interval (Front 220, Back 200 GDD)".
const intervalText = zs => (sameInterval(zs) ? `each time you hit ${num(zs[0].d.settings.reapplyGdd)} GDD`
  : `at each zone's interval (${zs.map(z => `${z.name} ${num(z.d.settings.reapplyGdd)}`).join(', ')} GDD)`);
const gpNote = s => (coolSeason(s)
  ? `How close each day is to ideal cool-season growing temperature (${GP_COOL_OPT}°C mean). It drops on hot days, unlike GDD.`
  : `How close each day is to ideal warm-season growing temperature (${GP_WARM_OPT}°C mean). It drops on very hot days, unlike GDD.`);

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

function Outlook({ data, all, engine, zone }) {
  const s = data.settings;
  const [h, setH] = useState(s.defaultTrendDays);
  // The first spray is on the day the Today card gives it. Zones that never had PGR are left out.
  const cards = jobDates(all, state.wx, localNow('')), first = data.allAreas ? null : nextSpray(engine, all, zone, cards);
  const proj = engine.projection(data, h, first);
  const dates = proj.map(p => p.date), srcs = proj.map(p => p.src);
  const [fc, nm] = split(proj.map(p => p.cum), srcs);
  const reIdx = proj.map((p, i) => (p.reapply ? i : -1)).filter(i => i >= 0);
  let fEnd = -1; srcs.forEach((x, i) => { if (x !== Src.NORMAL) fEnd = i; });
  const reg = engine.regulationOutlook(data, h, first);
  const [rf, rn] = split(reg.map(r => r[1]), srcs);
  const days = dates.map(d => engine.day(d));
  const [pf, pn] = split(days.map(gp), srcs);
  const g = days.map(d => d.gdd);
  const [gf, gn] = split(g, srcs);
  const [xf, xn] = split(days.map(d => d.tMax), srcs);
  const [mf, mn] = split(days.map(d => d.tMin), srcs);
  const total = g.reduce((a, b) => a + b, 0);
  const zs = data.allAreas ? zoneSets(data).filter(z => z.d.primo.length) : null;
  const none = zs ? !zs.length : !data.primo.length;
  if (zs) for (const z of zs) {
    const on = nextSpray(engine, all, z.z, cards);
    z.proj = engine.projection(z.d, h, on); z.reg = engine.regulationOutlook(z.d, h, on);
    z.re = z.proj.map((p, i) => (p.reapply ? i : -1)).filter(i => i >= 0);
  }
  const zApps = zs ? zs.flatMap(z => z.re.map(i => ({ i, z }))).sort((a, b) => a.i - b.i) : [];
  const regCard = none ? html`<p class="small muted">Log a PGR application to see when it wears off and when to spray next.</p>` : zs ? html`
      <p class="small muted">GDD since each zone's last PGR application, assuming you reapply ${intervalText(zs)}. One line per zone.</p>
      <${TimeChart} dates=${dates} height=${240} markers=${zApps.map(a => ({ i: a.i, color: a.z.color }))} series=${zoneLines(zs, z => z.proj.map(p => p.cum), srcs, ' GDD')}
        hLines=${reapplyLines(zs)} />
      <div class="strong mt">${zApps.length} projected application${zApps.length === 1 ? '' : 's'} in the next ${h} days</div>
      <div class="app-list">${zApps.slice(0, 12).map(({ i, z }) => html`<div class="row" style="padding:3px 0"><span class="dot" style=${{ background: z.color, width: '10px', height: '10px' }}></span>
        <span class="grow">${z.name} · ${fmt.pretty(dates[i])}</span><${SourceBadge} src=${srcs[i] === Src.NORMAL ? Src.NORMAL : Src.FORECAST} /></div>`)}</div>
      ${zApps.length > 12 && html`<div class="tiny">…and ${zApps.length - 12} more</div>`}
      <p class="tiny muted">Solid = Open-Meteo forecast (up to ${fEnd + 1} days). Dashed = 10-year climate average for each day of the year. The further ahead, the less certain.</p>` : null;
  const pctCard = none ? html`<p class="small muted">Log an application to see the regulation estimate.</p>` : zs ? html`
      <p class="small muted">${`About ${zs.map(z => `${z.name} ${num(z.reg[0] ? z.reg[0][1] : 0, 0)}%`).join(', ')} of peak regulation today. Assumes you reapply ${intervalText(zs)}.`}</p>
      <${TimeChart} dates=${dates} markers=${zApps.map(a => ({ i: a.i, color: a.z.color }))} series=${zoneLines(zs, z => z.reg.map(r => r[1]), srcs, '%')}
        hLines=${[{ y: 100, color: 'var(--outline)', label: 'Peak' }]} />` : null;
  return html`<${Chips} value=${h} onChange=${setH} />
  <div class="grid two mt trend-grid">
    <${Card} title="Growth regulation outlook" icon="flower-2" cls="span2">${regCard || html`
      <p class="small muted">GDD since your last PGR application, assuming you reapply each time you hit ${num(s.reapplyGdd)} GDD.</p>
      <${TimeChart} dates=${dates} height=${240} markers=${reIdx} series=${[
        { name: 'Forecast (16 d)', values: fc, color: COLORS.forecast, fill: true, unit: ' GDD' },
        { name: 'Climate average', values: nm, color: COLORS.normal, dashed: true, fill: true, unit: ' GDD' }]}
        hLines=${[{ y: s.reapplyGdd, color: COLORS.danger, label: `Reapply ${num(s.reapplyGdd)}` }]} />
      <div class="strong mt">${reIdx.length} projected application${reIdx.length === 1 ? '' : 's'} in the next ${h} days</div>
      <div class="app-list">${reIdx.slice(0, 12).map(i => html`<div class="row" style="padding:3px 0"><${Icon} name="calendar-clock" style="color:#7b1fa2;width:18px;height:18px" />
        <span class="grow">${fmt.pretty(dates[i])}</span><${SourceBadge} src=${srcs[i] === Src.NORMAL ? Src.NORMAL : Src.FORECAST} /></div>`)}</div>
      ${reIdx.length > 12 && html`<div class="tiny">…and ${reIdx.length - 12} more</div>`}
      <p class="tiny muted">Solid = Open-Meteo forecast (up to ${fEnd + 1} days). Dashed = 10-year climate average for each day of the year. The further ahead, the less certain.</p>`}
    <//>
    <${Card} title="Growth regulation %" icon="gauge">${pctCard || html`
      <p class="small muted">${`About ${num(reg[0] ? reg[0][1] : 0, 0)}% of peak regulation today. Assumes you reapply at ${num(s.reapplyGdd)} GDD each time.`}</p>
      <${TimeChart} dates=${dates} markers=${reIdx} series=${[
        { name: 'Forecast', values: rf, color: COLORS.forecast, fill: true, unit: '%' },
        { name: 'Climate average', values: rn, color: COLORS.normal, dashed: true, fill: true, unit: '%' }]}
        hLines=${[{ y: 100, color: 'var(--outline)', label: 'Peak' }]} />`}
      ${!none && html`<p class="tiny muted">Estimated from GDD since each application. Regulation peaks at about ${zs && !sameInterval(zs) ? 'your interval ÷ 1.3' : `${num((zs ? zs[0].d.settings : s).reapplyGdd / 1.3, 0)} GDD (your interval ÷ 1.3)`}, fades after that, and can turn negative (rebound growth) if you don't reapply. It shows the pattern, not a measured % cut in clippings.</p>`}
    <//>
    <${Card} title="Growth potential outlook" icon="sprout">
      <${TimeChart} dates=${dates} height=${180} series=${[
        { name: 'Forecast', values: pf, color: COLORS.forecast, fill: true, unit: '%' },
        { name: 'Climate average', values: pn, color: COLORS.normal, dashed: true, fill: true, unit: '%' }]}
        hLines=${[{ y: 100, color: 'var(--outline)', label: 'Optimal' }]} />
      <p class="tiny muted">${gpNote(s)}</p>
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

function History({ data, all, engine, zone }) {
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
  const zs = zoneSets(data);
  if (zs) for (const z of zs) {
    z.hist = engine.history(z.d, from, to).map(x => x[1]);
    const own = z.d.primo.filter(p => p.date >= from && p.date <= to).sort((a, b) => a.date.localeCompare(b.date));
    const ze = engine.forSettings(z.d.settings);
    z.ints = own.slice(1).map((p, i) => ze.gddBetween(own[i].date, addDays(p.date, -1)));
    z.marks = z.d.primo.map(p => dates.indexOf(p.date)).filter(i => i >= 0).map(i => ({ i, color: z.color }));
  }
  const zoneHist = zs && html`
        <p class="small muted">Measured GDD since each zone's last application, one line per zone. Peaks above the red line mean the interval was exceeded.</p>
        <${TimeChart} dates=${dates} height=${220} markers=${zs.flatMap(z => z.marks)} series=${zs.map(z => ({ name: z.name, values: z.hist, color: z.color, unit: ' GDD' }))}
          hLines=${reapplyLines(zs)} />
        ${zs.some(z => z.ints.length) && html`<p class="small">Average interval between applications: ${zs.filter(z => z.ints.length).map(z => `${z.name} ${num(avg(z.ints), 0)} GDD`).join(' · ')}</p>`}`;
  return html`<${Chips} value=${range} onChange=${setRange} />
  <div class="grid two mt trend-grid">
    <${Card} title="Actual growth regulation" icon="flower-2" cls="span2">
      ${!data.primo.length ? html`<p class="small muted">Log a PGR application to see your actual regulation cycles here.</p>` : zoneHist || html`
        <p class="small muted">Measured GDD since each application. Peaks above the red line mean the interval was exceeded.</p>
        <${TimeChart} dates=${dates} height=${220} markers=${appIdx} series=${[{ name: 'GDD since application', values: hist.map(x => x[1]), color: COLORS.actual, fill: true, unit: ' GDD' }]}
          hLines=${[{ y: s.reapplyGdd, color: COLORS.danger, label: `Reapply ${num(s.reapplyGdd)}` }]} />
        ${ints.length > 0 && html`<p class="small">Average interval between your applications: ${num(avg(ints), 0)} GDD</p>`}`}
    <//>
    <${ClipSuggestions} all=${all} engine=${engine} zoneId=${data.allAreas ? null : zone.id} />
    <${ClippingsCard} all=${all} engine=${engine} zone=${zone} allAreas=${!!data.allAreas} />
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
      <${PlanLine} data=${data} engine=${engine} zone=${zone} />
    <//>
  </div>`;
}

// Watering plan for the next 7 days, one line per zone in All areas.
function PlanLine({ data, engine, zone }) {
  const one = (d, z) => { const sm = planSummary(waterPlan(engine, d, z), engine.today);
    return !sm ? null : sm.waterings ? `${sm.waterings} watering${sm.waterings > 1 ? 's' : ''}, ${num(sm.totalMm, 0)} mm (next ${num(sm.next.mm, 0)} mm ${sm.next.date === engine.today ? 'today' : fmt.pretty(sm.next.date)})` : 'none needed'; };
  const parts = data.allAreas ? zoneList(data).map(z => { const t = one(forZone(data, z), z); return t && `${z.name}: ${t}`; }).filter(Boolean)
    : [one(data, zone)].filter(Boolean);
  if (!parts.length) return null;
  return html`<p class="small"><span class="strong">Watering plan, next 7 days:</span> ${parts.join(' · ')}</p>`;
}

export function TrendsScreen({ data, all, engine: homeEngine, zone }) {
  // GDD and growth potential for the grass of the zone being viewed (All areas: the lawn default).
  const engine = homeEngine.forSettings(data.settings);
  const [mode, setMode] = useState(0);
  return html`<div class="col">
    <div class="seg">${['Outlook', 'History'].map((l, i) => html`<button class=${mode === i ? 'on' : ''} onClick=${() => setMode(i)}>${l}</button>`)}</div>
    ${!engine.hasWeather ? html`<${Empty} icon="cloud-off" title="No weather data yet" text="Connect to the internet and refresh to load forecasts and history." />`
      : mode === 0 ? html`<${Outlook} data=${data} all=${all} engine=${engine} zone=${zone} />` : html`<${History} data=${data} all=${all} engine=${engine} zone=${zone} />`}
  </div>`;
}
