import { html, useState, useEffect, useRef, Card, Icon, Badge, Bar, Modal } from './ui.js';
import { StressCard } from './alerts.js';
import { DiseaseCard } from './disease.js';
import { isRemovedZone, mergeUpcoming, forView, ALL_ZONES, Stress, ZONES, forZone, zoneList, multiZone, currentZone, Src, num, fmt, relDays, addDays, daysBetween, latest, gpLabel, Light, sprayWindows, nextGood, fmtMin, localNow, clamp01, grassName, planDues, planTitle, planKind, zoneName, mowPlans, mowDue, mowFrequencyText, mowRangeText, STRESS_TEXT, runningLow, fmtAmount } from './engine.js';
import { waterPlan, planSummary, minLabel, WATER_DOW, MIN_RAIN } from './irrigation.js';

export const COLORS = { warn: '#F9A825', danger: '#D32F2F', rain: '#1E88E5', irrigation: '#00897B', hot: '#E53935', cold: '#1E88E5', soil: '#8D6E63', forecast: '#2E7D32', normal: '#9E9E9E', actual: '#6A1B9A' };

export function SourceBadge({ src }) {
  if (src === Src.ACTUAL) return html`<${Badge} text="measured" color=${COLORS.actual} />`;
  if (src === Src.FORECAST) return html`<${Badge} text="forecast" color=${COLORS.forecast} />`;
  if (src === Src.NORMAL) return html`<${Badge} text="climate avg" color=${COLORS.normal} />`;
  return null;
}

// Fixed colour per lawn zone, in zone order (validated categorical palette). Colour follows the zone, not its rank.
export const ZONE_COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];

function Gauge({ rings, children }) {
  const n = rings.length, sw = n <= 1 ? 12 : n <= 2 ? 11 : n <= 4 ? 8 : 6, gap = n <= 1 ? 0 : 3;
  return html`<div class="gauge"><svg viewBox="0 0 150 150" width="150" height="150">
    ${rings.map((g, i) => { const r = 69 - i * (sw + gap) - (12 - sw) / 2, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, g.fraction));
      return html`<circle cx="75" cy="75" r=${r} fill="none" stroke="var(--surface-high)" stroke-width=${sw} />
        ${f > 0 && html`<circle cx="75" cy="75" r=${r} fill="none" stroke=${g.color} stroke-width=${sw} stroke-linecap="round"
          stroke-dasharray=${`${c * f} ${c}`} transform="rotate(-90 75 75)"><title>${g.title || ''}</title></circle>`}`; })}
    </svg><div class="in">${children}</div></div>`;
}

const dayName = (d, today) => d === today ? 'Today' : d === addDays(today, 1) ? 'Tomorrow' : `${fmt.dowShort(d)} ${+d.slice(8)}`;

export function SprayCard({ wx, s }) {
  const [open, setOpen] = useState(null);
  const now = localNow('');
  const today = now.slice(0, 10);
  const ws = sprayWindows(wx, s, 7, now);
  if (!ws.length) return html`<${Card} title="Spray conditions for liquids" icon="wind"><p class="small">Refresh the weather to load hourly wind forecasts.</p><//>`;
  const next = nextGood(ws);
  const byDate = [...new Set(ws.map(w => w.date))];
  const pill = w => {
    if (!w) return html`<div></div>`;
    const a = w.passed ? 0.35 : 1;
    return html`<button class="pill" style=${{ background: w.light.color + Math.round(0x24 * a).toString(16).padStart(2, '0'), opacity: w.passed ? 0.6 : 1 }} onClick=${() => setOpen(w)}>
      <span class="dot" style=${{ background: w.light.color }}></span>
      <span class="label strong nowrap" style=${{ color: w.light.color }}>${w.passed ? 'Passed' : w.light.label}</span>
      ${w.maxWind != null && html`<span class="wind small muted nowrap">${Math.trunc(w.maxWind)}${w.maxGust != null ? '–' + Math.trunc(w.maxGust) : ''} km/h</span>`}</button>`;
  };
  return html`<${Card} title="Spray conditions for liquids" icon="wind">
    <div class="strong" style=${{ color: next ? Light.GREEN.color : Light.AMBER.color }}>
      ${next ? `Next good window: ${dayName(next.date, today)} ${next.label}` : 'No good window in the next 7 days'}</div>
    <div class="spray mt">
      <div></div><div class="tiny muted">Morning ${fmtMin(s.amStartMin)}–${fmtMin(s.amEndMin)}</div><div class="tiny muted">Evening ${fmtMin(s.pmStartMin)}–${fmtMin(s.pmEndMin)}</div>
      ${byDate.map(d => html`<div class="small">${dayName(d, today)}</div>${pill(ws.find(w => w.date === d && w.morning))}${pill(ws.find(w => w.date === d && !w.morning))}`)}
    </div>
    <p class="tiny muted mt">Green: go. Amber: OK with care (coarse nozzles, low pressure). Red: hold off. Tap a window for the hourly detail.</p>
    ${open && html`<${Modal} title=${`${dayName(open.date, today)} ${open.label}`} onClose=${() => setOpen(null)}>
      <div class="row"><span class="dot" style=${{ background: open.light.color }}></span><span class="title" style=${{ color: open.light.color }}>${open.light.label}</span></div>
      ${!open.reasons.length && open.light === Light.GREEN && html`<p class="small">Light, steady wind, no rain expected and good humidity.</p>`}
      ${open.reasons.slice(0, 6).map(r => html`<div class="small">• ${r}</div>`)}
      <table class="hours"><tr><th>Time</th><th>Wind</th><th>Gust</th><th>ΔT</th><th>Rain</th><th>Temp</th></tr>
        ${open.hours.map(r => html`<tr><td><span class="dot" style=${{ background: r.light.color, width: '8px', height: '8px' }}></span> ${fmtMin(+r.time.slice(11, 13) * 60)}</td>
          <td>${r.hour.wind != null ? Math.trunc(r.hour.wind) : '–'}</td><td>${r.hour.gust != null ? Math.trunc(r.hour.gust) : '–'}</td>
          <td>${r.deltaT != null ? r.deltaT.toFixed(1) : '–'}</td><td>${r.hour.rainProb != null ? Math.trunc(r.hour.rainProb) + '%' : '–'}</td>
          <td>${r.hour.temp != null ? Math.trunc(r.hour.temp) + '°' : '–'}</td></tr>`)}</table>
      <p class="tiny muted">Wind and gusts in km/h at 10 m. Delta T (dry minus wet bulb temperature) is best between 2 and 8.</p>
    <//>`}
  <//>`;
}

const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
const compass = deg => COMPASS[Math.round(((deg % 360) + 360) % 360 / 22.5) % 16];
/** WMO weather code to icon name and words. */
export function wxIcon(code) {
  if (code == null) return null;
  if (code === 0) return ['sun', 'Clear'];
  if (code <= 2) return ['cloud-sun', 'Partly cloudy'];
  if (code === 3) return ['cloud', 'Cloudy'];
  if (code === 45 || code === 48) return ['cloud-fog', 'Fog'];
  if (code >= 51 && code <= 57) return ['cloud-drizzle', 'Drizzle'];
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return ['cloud-rain', 'Rain'];
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return ['snowflake', 'Snow'];
  if (code >= 95) return ['cloud-lightning', 'Storm'];
  return ['cloud', ''];
}
/** Arrow pointing the way the wind blows (so a southerly points up). */
const WindArrow = ({ deg }) => html`<svg class="warrow" viewBox="0 0 24 24" style=${{ transform: `rotate(${deg + 180}deg)` }}><path d="M12 2 19 21 12 17 5 21Z" /></svg>`;

function ForecastCard({ engine, wx, s }) {
  const today = engine.today;
  const end = engine.forecastEnd ? (addDays(today, 13) < engine.forecastEnd ? addDays(today, 13) : engine.forecastEnd) : addDays(today, 6);
  const days = engine.range(today, end).filter(d => d.src !== Src.NORMAL);
  const ws = sprayWindows(wx, s, days.length, localNow(''));
  const stress = new Map(s.stressAlerts ? Stress.forecast(engine, s).map(d => [d.date, d]) : []);
  const spray = date => [ws.find(w => w.date === date && w.morning), ws.find(w => w.date === date && !w.morning)];
  const dot = w => html`<span class="dot" title=${w ? `${w.morning ? 'Morning' : 'Evening'}: ${w.passed ? 'passed' : w.light.label}` : ''}
    style=${{ background: w && w.light !== Light.NONE ? w.light.color : 'var(--outline)', opacity: !w || w.passed ? 0.3 : 1 }}></span>`;
  const rows = [
    ['', d => html`<div class="strong">${d.date === today ? 'Today' : fmt.dowShort(d.date)}</div><div class="tiny muted">${+d.date.slice(8)} ${fmt.pretty(d.date).split(' ').pop()}</div>`, 'hd'],
    ['', d => { const w = wxIcon(d.code); return w ? html`<span title=${w[1]}><${Icon} name=${w[0]} style=${{ color: w[0] === 'sun' || w[0] === 'cloud-sun' ? COLORS.warn : 'var(--muted)' }} /></span>` : '–'; }, 'ic'],
    ['High °C', d => html`<span class="strong" style=${{ color: COLORS.hot }}>${d.tMax != null ? num(d.tMax, 0) + '°' : '–'}</span>`],
    ['Low °C', d => html`<span class="strong" style=${{ color: COLORS.cold }}>${d.tMin != null ? num(d.tMin, 0) + '°' : '–'}</span>`],
    ['Rain', d => html`<div>${d.rain != null ? num(d.rain, d.rain > 0 && d.rain < 1 ? 1 : 0) : '–'}<span class="tiny"> mm</span></div><div class="tiny muted">${d.rainProb != null ? Math.round(d.rainProb) + '%' : ''}</div>`, 'two'],
    ['Wind km/h', d => d.wind == null ? '–' : html`<div class="nowrap">${d.windDir != null && html`<${WindArrow} deg=${d.windDir} />`}${Math.round(d.wind)}</div><div class="tiny muted">${d.windDir != null ? compass(d.windDir) : ''}</div>`, 'two'],
    ['GDD', d => html`<span style="color:var(--primary)">${num(d.gdd, 1)}</span>`],
    ['Spray', d => { const [a, p] = spray(d.date); return a || p ? html`<span class="row" style="gap:3px;justify-content:center">${dot(a)}${dot(p)}</span>` : html`<span class="muted">–</span>`; }],
  ];
  if (s.stressAlerts) rows.push(['Stress', d => { const x = stress.get(d.date); return !x ? html`<span class="muted">–</span>` : html`<span class="row stress-mk" title=${`Hold ${Stress.list(x.holds)}`}>
    ${x.heat && html`<${Icon} name="sun" style=${{ color: COLORS.hot }} />`}${x.frost && html`<${Icon} name="snowflake" style=${{ color: COLORS.cold }} />`}</span>`; }]);
  return html`<${Card} title=${`${days.length}-day forecast`} icon="calendar-days">
    <div class="fc-wrap"><div class="fc" style=${{ gridTemplateColumns: `auto repeat(${days.length}, minmax(50px, 1fr))` }}>
      ${rows.map(([label, cell, cls], ri) => html`<div class=${'fl ' + (cls || '')}>${label}</div>${days.map(d => html`<div class=${'fv ' + (cls || '') + (d.date === today ? ' now' : '') + (ri === rows.length - 1 ? ' end' : '')}>${cell(d)}</div>`)}`)}
    </div></div>
    <p class="tiny muted mt">Rain: mm and chance. Wind: max km/h, arrow shows where it blows. Spray: ${fmtMin(s.amStartMin)} and ${fmtMin(s.pmStartMin)} windows.${s.stressAlerts ? ' Stress: hot or frosty day, see Stress watch.' : ''}</p>
  <//>`;
}

// Live rain radar from Windy (free embed). Shows about 250 km each way from the location.
const RADAR_KM = 250;
function radarZoom(lat, minPx) {
  const z = Math.log2(156543.03 * Math.cos(lat * Math.PI / 180) * minPx / (RADAR_KM * 2000));
  return Math.max(3, Math.min(11, Math.floor(z)));
}
const windyUrl = (lat, lon, zoom) => 'https://embed.windy.com/embed.html?type=map&location=coordinates&metricRain=mm&metricTemp=%C2%B0C' +
  `&metricWind=km%2Fh&zoom=${zoom}&overlay=radar&product=radar&level=surface&lat=${lat}&lon=${lon}&detailLat=${lat}&detailLon=${lon}&marker=true&message=true`;

function WindyFrame({ lat, lon }) {
  const ref = useRef(null);
  const [zoom, setZoom] = useState(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const fit = () => { const r = el.getBoundingClientRect(); if (r.width && r.height) setZoom(radarZoom(lat, Math.min(r.width, r.height))); };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el);
    return () => ro.disconnect();
  }, [lat]);
  return html`<div class="radar-map" ref=${ref}>${zoom != null && html`<iframe title="Windy rain radar" src=${windyUrl(lat, lon, zoom)} allowfullscreen></iframe>`}</div>`;
}

function RadarCard({ s }) {
  const [full, setFull] = useState(false);
  useEffect(() => {
    if (!full) return;
    document.body.style.overflow = 'hidden';
    const esc = e => { if (e.key === 'Escape') setFull(false); };
    addEventListener('keydown', esc);
    return () => { document.body.style.overflow = ''; removeEventListener('keydown', esc); };
  }, [full]);
  return html`<${Card} title="Rain radar" icon="radar" action=${html`<button class="btn text" aria-label="Full screen" onClick=${() => setFull(true)}><${Icon} name="maximize" /></button>`}>
    <${WindyFrame} lat=${s.latitude} lon=${s.longitude} />
    <p class="tiny muted mt">Live radar from Windy, centred on ${s.locationName} (about ${RADAR_KM} km each way). Press play to see the last few hours.</p>
    ${full && html`<div class="radar-full" role="dialog" aria-label="Rain radar">
      <div class="radar-full-hd"><strong>Rain radar</strong><button class="btn text" aria-label="Close" onClick=${() => setFull(false)}><${Icon} name="x" /></button></div>
      <${WindyFrame} lat=${s.latitude} lon=${s.longitude} />
    </div>`}
  <//>`;
}

// Irrigation scheduler tile: next watering for the zone shown on Home, 7 day dots and a one-tap Done.
function WaterTile({ plan, today, onDone }) {
  const [open, setOpen] = useState(false);
  const sm = planSummary(plan, today);
  const dot = d => {
    const water = d.mm > 0 || d.logged > 0, rain = d.rain >= MIN_RAIN;
    return html`<div class="wd" title=${water ? `${fmt.pretty(d.date)}: water ${num(d.mm || d.logged, 0)} mm` : rain ? `${fmt.pretty(d.date)}: ${num(d.rain, 0)} mm rain` : fmt.pretty(d.date)}>
      <span class="tiny muted">${d.date === today ? 'T' : WATER_DOW[(new Date(d.date + 'T00:00Z').getUTCDay() + 6) % 7][0]}</span>
      <span class=${'dot' + (water ? '' : ' o')} style=${{ background: water ? COLORS.irrigation : rain ? COLORS.rain + '55' : 'none', borderColor: rain ? COLORS.rain : 'var(--outline)', opacity: d.logged > 0 ? 0.55 : 1 }}></span></div>`;
  };
  return html`<${Card} cls="stat water"><div class="row" onClick=${() => setOpen(true)} style="cursor:pointer">
      <${Icon} name="droplets" style=${{ color: COLORS.irrigation }} /><span class="label muted grow">Watering</span>
      ${sm.today && html`<button class="btn sm" onClick=${e => { e.stopPropagation(); onDone(sm.next.mm); }}><${Icon} name="check" />Done</button>`}</div>
    <div onClick=${() => setOpen(true)} style="cursor:pointer">
      <div class="v">${sm.next ? html`${num(sm.next.mm, 0)} mm <span class="wwhen">${sm.next.date === today ? 'today' : sm.next.date === addDays(today, 1) ? 'tomorrow' : fmt.dowShort(sm.next.date)}</span>` : 'Not needed'}</div>
      ${sm.sub && html`<div class="small muted">${sm.sub}</div>`}
      <div class="wdots">${sm.week.map(dot)}</div></div>
    ${open && html`<${WaterPlanModal} plan=${plan} sm=${sm} today=${today} onClose=${() => setOpen(false)} />`}
  <//>`;
}

function WaterPlanModal({ plan, sm, today, onClose }) {
  return html`<${Modal} title="Watering plan" onClose=${onClose}>
    <div class="title" style=${{ color: COLORS.irrigation }}>${sm.title}</div>
    ${sm.sub && html`<div class="small muted">${sm.sub}</div>`}
    <table class="hours mt"><tr><th>Day</th><th>Water</th><th>Rain</th><th>Soil</th></tr>
      ${plan.days.map(d => html`<tr><td>${d.date === today ? 'Today' : fmt.pretty(d.date)}</td>
        <td>${d.mm > 0 ? html`<span class="strong" style=${{ color: COLORS.irrigation }}>${num(d.mm, 0)} mm</span>${d.minutes ? html` <span class="tiny muted">${minLabel(d.minutes)}</span>` : ''}`
          : d.logged > 0 ? html`<span class="muted">${num(d.logged, 0)} mm done</span>` : d.held ? html`<span class="tiny muted">Wait for rain</span>` : '–'}</td>
        <td>${d.rain > 0 ? `${num(d.rain, 0)} mm` : '–'}</td>
        <td>${Math.round((1 - d.depletion / plan.taw) * 100)}%</td></tr>`)}</table>
    <p class="tiny muted">Soil is how full the root zone is each morning. ${plan.soil.label} soil and ${plan.cool ? 'cool' : 'warm'}-season grass hold about ${num(plan.taw, 0)} mm in the top ${num(plan.rootMm / 10, 0)} cm; it says water when half is used (${num(plan.raw, 0)} mm) and tops it back up.
      Water use is evaporation (ET0) × ${plan.kc}. Rain under ${MIN_RAIN} mm, or forecast with under 60% chance, isn't counted.
      ${plan.allowed.length ? ` Watering days: ${plan.allowed.map(i => WATER_DOW[i]).join(', ')}.` : ''} Set soil, sprinkler rate and watering days for each zone in Settings › Lawn zones.</p>
  <//>`;
}

export const mowHeadline = (p, today) => !p.last ? 'Log a mow to start the guide' : !p.next ? 'No mow needed for a while'
  : p.next <= today ? `Mow now${p.heightNowMm != null ? `, about ${num(p.heightNowMm, 0)} mm tall` : ''}`
    : `Mow ${fmt.dowShort(p.next)} (${relDays(p.next, today)})${p.nextSrc === Src.NORMAL ? ' (climate avg)' : ''}`;
export function mowDetail(p) {
  const f = mowFrequencyText(p.intervalDays);
  const lastCut = p.last && Math.abs(p.last.heightMm - p.targetMm) >= 3 ? ` · last cut ${num(p.last.heightMm, 0)} mm` : '';
  return `${f[0].toUpperCase()}${f.slice(1)} right now · ${p.profile.grass} ${mowRangeText(p.profile)}${lastCut}`;
}

/** Home "Mowing" card: next mow day, cut height and how often to mow, per zone. */
function MowCard({ all, engine }) {
  const today = engine.today;
  const multi = multiZone(all);
  const plans = mowPlans(engine, all);
  const st = plans.find(([, p]) => p.stress !== 'NONE');
  return html`<${Card} title="Mowing" icon="scissors">
    ${plans.map(([zn, p], i) => { const due = mowDue(p, today); return html`<div class="list-item">
      ${multi && html`<span class="dot" style=${{ background: ZONE_COLORS[i % ZONE_COLORS.length] }}></span>`}
      <div class="grow"><div class=${due ? 'strong' : ''} style=${{ color: due ? COLORS.warn : null }}>${multi ? `${zn.name}: ` : ''}${mowHeadline(p, today)}</div>
        <div class="tiny muted">${mowDetail(p)}</div></div>
      <div class="right nowrap"><div class="strong">${num(p.raiseToMm ?? p.targetMm, 0)} mm</div><div class="tiny muted">${p.raiseToMm != null ? 'raised' : 'cut height'}</div></div></div>`; })}
    ${st && html`<p class="tiny" style=${{ color: COLORS.warn }}>${STRESS_TEXT[st[1].stress]}. Raise the cut by about 20% this week.</p>`}
  <//>`;
}

function Stat({ title, value, sub, icon, color }) {
  return html`<${Card} cls="stat"><div class="row"><${Icon} name=${icon} style=${{ color }} /><span class="label muted">${title}</span></div>
    <div class="v">${value}</div>${sub && html`<div class="small muted">${sub}</div>`}<//>`;
}

export function HomeScreen({ data, all, wx, engine, go, edit, onSelectZone, onLogPlan, onWatered }) {
  const s = data.settings;
  const today = engine.today;
  const cycle = engine.cycle(data);
  const z = ZONES[cycle.zone];
  const multi = all && multiZone(all);
  const zones = multi ? zoneList(all).map((zn, i) => ({ zn, color: ZONE_COLORS[i % ZONE_COLORS.length], c: engine.cycle(forZone(all, zn)) })) : [];
  const selId = data.settings.selectedZoneId;
  const rings = multi ? zones.map(x => ({ fraction: x.c.fraction, color: x.color, title: `${x.zn.name}: ${x.c.last ? Math.trunc(x.c.gddSince) : 0} of ${Math.trunc(x.c.threshold)} GDD` }))
    : [{ fraction: cycle.fraction, color: z.color }];
  const key = multi && html`<div class="zone-key mt">${zones.map(x => html`<button class=${'zk' + (x.zn.id === selId ? ' on' : '')} title="Show this zone"
      onClick=${() => onSelectZone && onSelectZone(x.zn.id)}>
      <span class="dot" style=${{ background: x.color }}></span>
      <span class="grow nm">${x.zn.name}</span>
      <span class="small nowrap">${x.c.last ? `${Math.trunc(x.c.gddSince)} / ${Math.trunc(x.c.threshold)} GDD` : 'No PGR logged'}</span>
      ${x.c.last && html`<span class="small nowrap muted pct">${Math.trunc(x.c.fraction * 100)}%</span>`}</button>`)}</div>`;
  const hero = html`<${Card} cls="c">
    <div class="hero">
      <${Gauge} rings=${rings}>
        <div class="big">${cycle.last ? Math.trunc(cycle.gddSince) : '–'}</div>
        <div class="tiny muted">of ${Math.trunc(cycle.threshold)} GDD</div>
        ${cycle.last && html`<div class="label" style=${{ color: z.color }}>${Math.trunc(cycle.fraction * 100)}%</div>`}
      <//>
      <div class="grow">
        <div class="label" style="color:var(--primary)">Plant growth regulator (PGR)${multi ? ` · ${(zones.find(x => x.zn.id === selId) || zones[0]).zn.name}` : ''}</div>
        <div class="title" style=${{ color: z.color }}>${z.label}</div>
        ${cycle.last ? html`<div class="small mt">Applied ${fmt.pretty(cycle.last.date)} (${relDays(cycle.last.date, today)})</div>
          <div class="small muted">${num(cycle.last.rateMlPer100m2)} mL/100 m²</div>` : html`<div class="small mt">${z.detail}</div>`}
      </div>
    </div>
    ${key}
    ${cycle.last && html`<div class="subbox mt"><${Icon} name="calendar-clock" style=${{ color: z.color }} />
      <div class="grow"><div class="label muted">Predicted reapply</div>
      <div class="strong">${cycle.predicted ? `${fmt.pretty(cycle.predicted)} (${relDays(cycle.predicted, today)})` : cycle.paused ? 'When growth returns' : 'Waiting for weather data'}</div></div>
      <${SourceBadge} src=${cycle.predictedSrc} /></div>
      <p class="small muted">${z.detail}</p>`}
    <div class="row mt"><button class="btn grow" onClick=${() => edit(0, null)}><${Icon} name="plus" />Log PGR</button>
      <button class="btn outline grow" onClick=${() => go('trends')}><${Icon} name="chart-line" />Trends</button></div>
  <//>`;

  const W = {};
  if (engine.hasWeather) {
    const t = engine.day(today);
    const last7 = engine.range(addDays(today, -7), addDays(today, -1));
    const plan = waterPlan(engine, data, currentZone(all || data));
    const soilDay = [...last7].reverse().find(d => d.soil != null);
    const soil = t.soil ?? (soilDay ? soilDay.soil : null);
    const gp7 = engine.avgGp(7);
    const timing = engine.soilTiming(s.latitude);
    const nb = engine.nBudget(data);
    W.stats = html`<div class="stats">
        <${Stat} title="Today's min / max" value=${`${t.tMin != null ? num(t.tMin, 0) : '–'}° / ${t.tMax != null ? num(t.tMax, 0) : '–'}°`} sub=${`${num(t.gdd, 1)} GDD today`} icon="sun" color=${COLORS.warn} />
        <${Stat} title="Soil temp 6 cm" value=${soil != null ? `${num(soil, 1)}°C` : '–'} sub=${soil == null ? null : soil < 10 ? 'Too cool for growth' : soil < 18 ? 'Slow growth' : 'Active'} icon="thermometer" color=${COLORS.soil} />
        <${Stat} title="Growth potential (7 d)" value=${`${num(gp7, 0)}%`} sub=${gpLabel(gp7)} icon="sprout" color="var(--primary)" />
        <${WaterTile} plan=${plan} today=${today} onDone=${mm => onWatered && onWatered(mm)} />
      </div>`;
    if (timing) W.timing = html`<${Card} title=${timing.title} icon="thermometer" cls=${timing.active ? 'ter' : ''}><p>${timing.body}</p><//>`;
    W.nitrogen = html`<${Card} title="Nitrogen this season" icon="leaf">
        <div class="row wrap"><span class="big">${num(nb.applied, 2)}</span><span class="muted grow">of ${num(nb.target, 2)} kg N/100 m²</span>
          <span class="label nowrap" style=${{ color: nb.status === 'On track' ? 'var(--primary)' : COLORS.warn }}>${nb.status}</span></div>
        <div class="mt"><${Bar} frac=${nb.fraction} mark=${nb.target > 0 ? nb.expectedByNow / nb.target : null} markColor=${COLORS.warn} /></div>
        <p class="tiny muted"><span class="strong" style=${{ color: COLORS.warn }}>▮ Expected by now: ${num(nb.expectedByNow, 2)} kg</span> (the amber marker, paced to the season's growth). Season started ${fmt.pretty(nb.seasonStart)}.${nb.defaultTarget ? ' Target is the default TifTuf maximum; set your own in Settings.' : ''}${nb.missingNpk > 0 ? ` ${nb.missingNpk} fertiliser log(s) have no NPK.` : ''}</p>
      <//>`;
    W.days = html`<${ForecastCard} engine=${engine} wx=${wx} s=${s} />`;
    if (s.stressAlerts) W.stress = html`<${StressCard} engine=${engine} data=${data} all=${all || data} />`;
    W.mow = html`<${MowCard} all=${all || data} engine=${engine} />`;
  }

  // Upcoming covers every zone, worked out the same way as the notifications.
  const lawn = all || data, lawnEngine = engine.forSettings(lawn.settings);
  const { dues, planned } = mergeUpcoming(lawnEngine.activeDues(forView(lawn, ALL_ZONES)), planDues(lawnEngine, lawn));
  const lastMow = latest(lawn.mows.filter(m => !isRemovedZone(lawn, m.zoneId ?? 0)));
  const inZone = id => (multi ? `${zoneName(lawn, id ?? 0)} · ` : '');
  const upcoming = html`<${Card} title="Upcoming" icon="bell-ring" action=${html`<button class="btn text" onClick=${() => go('logs', 2)}>All</button>`}>
    ${!dues.length && !lastMow && !planned.length && html`<p class="small muted">Log fertiliser or amendments with a reminder and they'll show here.</p>`}
    ${dues.slice(0, 6).map(d => { const over = d.date && d.date <= today; return html`<div class="list-item">
      <${Icon} name=${d.entry.form === 'Liquid' ? 'droplet' : 'wheat'} style=${{ color: over ? COLORS.danger : 'var(--primary)' }} />
      <div class="grow"><div>${d.entry.product}</div><div class="tiny muted">${inZone(d.entry.zoneId)}${d.basis}${d.plan ? ` · in your plan for ${fmt.dmy(d.plan.date)}` : ''}</div></div>
      <span class="label" style=${{ color: over ? COLORS.danger : null }}>${!d.date ? '–' : over ? 'Due' : relDays(d.date, today)}</span>
      ${d.plan && onLogPlan && html`<button class="btn text" onClick=${() => onLogPlan(d.plan.item)}>Log it</button>`}</div>`; })}
    ${planned.slice(0, 4).map(d => { const c = d.item.kind === 'PGR' ? '#7B1FA2' : '#EF6C00'; return html`<div class="list-item">
      <span class="plan-ic" style=${{ borderColor: c, color: c }}><${Icon} name=${planKind(d.item).icon} /></span>
      <div class="grow"><div>${planTitle(d.item)}</div><div class="tiny muted">${[`Planned ${d.date < today ? `for ${fmt.dmy(d.date)}` : relDays(d.date, today)}`,
        multiZone(all) ? zoneName(all, d.item.zoneId ?? 0) : null, d.basis].filter(Boolean).join(' · ')}</div></div>
      ${onLogPlan && html`<button class="btn text" onClick=${() => onLogPlan(d.item)}>${d.item.kind === 'PGR' ? 'Log PGR' : 'Log it'}</button>`}</div>`; })}
    ${runningLow(all, dues.map(d => d.entry)).map(l => html`<div class="list-item">
      <${Icon} name="package" style=${{ color: COLORS.danger }} />
      <div class="grow"><div>Running low: ${l.product.name}</div><div class="tiny muted">${fmtAmount(l.left, l.product.packUnit || 'kg')} left · next application needs ${fmtAmount(l.need, l.product.packUnit || 'kg')}</div></div>
      <span class="label" style=${{ color: COLORS.danger }}>${l.left <= 1e-9 ? 'Out' : 'Low'}</span></div>`)}
    ${lastMow && html`<div class="list-item"><${Icon} name="scissors" style="color:var(--primary)" />
      <div class="grow"><div>Last mowed at ${num(lastMow.heightMm)} mm</div><div class="tiny muted">${inZone(lastMow.zoneId)}${num(lawnEngine.gddBetween(addDays(lastMow.date, 1), today), 0)} GDD of growth since</div></div>
      <span class="label">${relDays(lastMow.date, today)}</span></div>`}
  <//>`;

  const quick = html`<div class="quick"><button class="btn" onClick=${() => edit(1, null)}><${Icon} name="scissors" />Log mow</button>
    <button class="btn" onClick=${() => edit(2, null)}><${Icon} name="flask-conical" />Log input</button>
    <button class="btn" onClick=${() => edit(3, null)}><${Icon} name="droplets" />Log irrigation</button></div>`;
  // Order: PGR, log buttons, today, spray, disease risk, forecast, reminders, seasonal, radar (same as the Android app).
  // On wide screens the PGR card and today's tiles sit side by side, with the log buttons under them.
  return html`<div class="home">
    <div class="home-hero">${hero}</div>
    <div class="span2 home-quick">${quick}</div>
    ${W.mow && html`<div class="span2">${W.mow}</div>`}
    <div class="home-stats">${W.stats || html`<${Card}><p>No weather data yet. Tap refresh when you have internet.</p><//>`}</div>
    <div class="span2"><${SprayCard} wx=${wx} s=${s} /></div>
    ${W.stress && html`<div class="span2">${W.stress}</div>`}
    <div class="span2"><${DiseaseCard} all=${all} wx=${wx} /></div>
    ${W.days && html`<div class="span2">${W.days}</div>`}
    <div>${upcoming}</div>
    ${W.nitrogen && html`<div>${W.nitrogen}</div>`}
    ${W.timing && html`<div class="span2 col">${W.timing}</div>`}
    <div class="span2"><${RadarCard} s=${s} /></div>
    <p class="tiny muted center span2">${s.locationName} · ${grassName(s)} · base ${num(s.baseTempC)}°C · reapply at ${num(s.reapplyGdd)} GDD${wx && wx.recentFetched ? ' · updated ' + new Date(wx.recentFetched).toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : ''}</p>
  </div>`;
}
export { clamp01, daysBetween };
