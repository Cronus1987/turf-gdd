// Clipping tracking screens: catcher fill in Log mow, the Trends chart and the interval suggestion. Rules are in clippings.js.
import { html, useState, useMemo, Card, Icon, NumberField, parseNum, toast } from './ui.js';
import { num, fmt, zoneList, multiZone, zoneName, regulationAt, currentZone } from './engine.js';
import { FILLS, CLIP, zoneClippings, clipSuggestions, answerSuggestion, suggestText } from './clippings.js';
import { ZONE_COLORS } from './home.js';
import { update } from './store.js';

const zoneColor = (all, id) => ZONE_COLORS[Math.max(0, zoneList(all).findIndex(z => z.id === id)) % ZONE_COLORS.length];
function ZoneTag({ all, id }) {
  return html`<span class="row" style="gap:8px"><span class="dot" style=${{ background: zoneColor(all, id), width: '10px', height: '10px' }}></span>${zoneName(all, id)}</span>`;
}

/** One zone's catcher fill. value = number of catchers, null = not recorded. */
function FillRow({ label, value, onChange }) {
  const preset = FILLS.some(f => f[0] === value);
  const [more, setMore] = useState(value != null && !preset);
  const [text, setText] = useState(value != null && !preset ? num(value) : '');
  const pick = v => { setMore(false); onChange(!more && v === value ? null : v); };
  return html`<div class="fill" role="group" aria-label=${`Catcher fill${typeof label === 'string' ? ' ' + label : ''}`}>
    ${label && html`<div class="strong small">${label}</div>`}
    <div class="fills">${FILLS.map(([v, l, name]) => html`<button type="button" aria-label=${name} aria-pressed=${!more && value === v} class=${!more && value === v ? 'on' : ''} onClick=${() => pick(v)}>${l}</button>`)}
      <button type="button" aria-label="More than one catcher" aria-pressed=${more} class=${more ? 'on' : ''} onClick=${() => { setMore(!more); onChange(more ? null : parseNum(text)); }}>More</button></div>
    ${more && html`<${NumberField} label="Number of catchers" value=${text} onInput=${v => { setText(v); const n = parseNum(v); onChange(n != null && n >= 0 && n <= 100 ? n : null); }} />`}
  </div>`;
}
/** Catcher fill for each zone a mow covers. fills = { zoneId: catchers or null }. */
export function FillFields({ all, ids, fills, onChange }) {
  return html`<div class="col">
    <div><div class="strong">Catcher fill (optional)</div><div class="small muted">How full was the catcher${ids.length > 1 ? ' after each zone' : ''}?</div></div>
    ${ids.map(id => html`<${FillRow} key=${id} label=${multiZone(all) ? html`<${ZoneTag} all=${all} id=${id} />` : null} value=${fills[id] ?? null} onChange=${v => onChange({ ...fills, [id]: v })} />`)}
    <p class="tiny muted">Not sure? Leave it blank. It isn't counted as zero.</p></div>`;
}

/** Growth after each mow against GDD since PGR: one dot per mow, and the PGR curve that fits them. */
function ClipChart({ c, interval, sel, onSel }) {
  const dots = c.mows.filter(m => m.gdd != null);
  const W = 360, H = 230, L = 40, R = 10, T = 24, B = 38;
  const xMax = Math.max(interval * 1.15, Math.min(interval * 2, Math.max(0, ...dots.map(m => m.gdd)) + 10));
  const yMax = Math.min(200, Math.max(125, Math.ceil(Math.max(0, ...dots.map(m => m.pct)) / 25) * 25));
  const x = g => L + g / xMax * (W - L - R), y = p => T + (1 - Math.min(p, yMax) / yMax) * (H - T - B);
  const step = xMax > 450 ? 100 : 50;
  const curve = Array.from({ length: 61 }, (_, i) => { const g = xMax * i / 60; return `${i ? 'L' : 'M'}${x(g).toFixed(1)},${y(100 * (1 - c.cut * regulationAt(g, c.interval))).toFixed(1)}`; }).join('');
  const label = (tx, ty, s, a = 'middle', extra = {}) => html`<text x=${tx} y=${ty} text-anchor=${a} font-size="11" fill="var(--muted)" ...${extra}>${s}</text>`;
  return html`<svg class="clip-chart" viewBox=${`0 0 ${W} ${H}`} role="img" aria-label=${`Clippings by GDD since PGR, ${dots.length} mows`}>
    ${[0, 50].map(p => html`<line x1=${L} x2=${W - R} y1=${y(p)} y2=${y(p)} stroke="var(--line)" />`)}
    <line x1=${L} x2=${W - R} y1=${y(100)} y2=${y(100)} stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="5 4" />
    ${[0, 50, 100].map(p => label(L - 6, y(p) + 4, `${p}%`, 'end'))}
    ${Array.from({ length: Math.floor(xMax / step) + 1 }, (_, i) => label(x(i * step), H - B + 16, i * step))}
    ${label((L + W - R) / 2, H - 6, 'GDD since PGR')}${label(x(xMax * 0.45), y(100) - 7, 'Usual growth')}
    <line x1=${x(interval)} x2=${x(interval)} y1=${T - 6} y2=${H - B} stroke="var(--text)" stroke-width="1.5" />
    ${label(Math.min(W - R, x(interval) + 30), T - 11, `Reminder at ${num(interval)}`, 'end', { fill: 'var(--text)', 'font-weight': 600 })}
    <path d=${curve} fill="none" stroke="var(--primary)" stroke-width="2" />
    ${[...dots].sort((a, b) => a.current - b.current).map(m => html`<g onClick=${() => onSel(m.id)} style="cursor:pointer"><circle cx=${x(Math.min(m.gdd, xMax))} cy=${y(m.pct)} r="14" fill="transparent" />
      <circle cx=${x(Math.min(m.gdd, xMax))} cy=${y(m.pct)} r=${m.id === sel ? 7 : m.current ? 6 : 4.5} fill=${m.current ? 'var(--primary)' : 'var(--surface)'} stroke=${m.current ? 'var(--surface)' : 'var(--primary)'} stroke-width="2" />
      <title>${fmt.pretty(m.date)}: ${num(m.pct, 0)}% of usual</title></g>`)}
  </svg>`;
}

function Learning({ c }) {
  const n = Math.min(CLIP.CYCLES, c.cycles);
  return html`<div class="clip-steps" role="img" aria-label=${`${n} of ${CLIP.CYCLES} cycles recorded`}>${Array.from({ length: CLIP.CYCLES }, (_, i) => html`<span class=${i < n ? 'on' : ''}></span>`)}</div>
    <p class="small muted">${n} of ${CLIP.CYCLES} cycles recorded. A cycle counts once it has ${CLIP.MOWS} mows with a catcher fill. Until then the line is the app's usual estimate.</p>`;
}

/** Trends > History: clippings since PGR for one zone, or a line per zone in All areas. */
export function ClippingsCard({ all, engine, zone, allAreas }) {
  const zones = allAreas ? zoneList(all) : [zone || currentZone(all)];
  const rows = useMemo(() => zones.map(z => ({ z, c: zoneClippings(engine, all, z) })), [all, engine, allAreas, zone && zone.id]);
  const [sel, setSel] = useState(null);
  if (!all.settings.askCatcher && !rows.some(r => r.c && r.c.mows.length)) return null;
  const wrap = body => html`<${Card} title="Clippings since PGR" icon="scissors" cls="span2">${body}<//>`;
  const last = c => c.mows[c.mows.length - 1];
  if (allAreas && zones.length > 1) {
    return wrap(html`${rows.map(({ z, c }) => html`<div class="row" style="padding:4px 0"><span class="grow"><${ZoneTag} all=${all} id=${z.id} /></span>
        <span class="small">${c && c.mows.length ? `${num(last(c).pct, 0)}% of usual, ${fmt.pretty(last(c).date)}` : 'Nothing recorded yet'}</span></div>`)}
      <p class="tiny muted">Pick one zone at the top to see its chart.</p>`);
  }
  const { c } = rows[0];
  if (!c || !c.mows.length) return wrap(html`<p class="small muted">Tap how full the catcher was when you log a mow, and this shows how hard the PGR is holding growth back. It needs two mows in a row to start.</p>`);
  const m = c.mows.find(x => x.id === sel) || last(c);
  const dots = c.mows.some(x => x.gdd != null);
  return wrap(html`
    <div class="big">${num(m.pct, 0)}% of usual</div>
    <p class="small muted">${m === last(c) ? 'Last mow, ' : ''}${fmt.pretty(m.date)}${m.gdd != null ? `, about ${num(m.gdd, 0)} GDD after PGR` : ''}</p>
    ${dots ? html`<${ClipChart} c=${c} interval=${c.interval0} sel=${m.id} onSel=${setSel} />
      <div class="legend"><span><i class="full"></i>This cycle</span><span><i class="hollow"></i>Earlier cycles</span></div>` : html`<p class="small">Log a PGR application to see the chart.</p>`}
    ${c.cycles < CLIP.CYCLES && html`<${Learning} c=${c} />`}
    <p class="tiny muted">Each dot is one mow. The lower it sits, the harder the PGR is holding the grass back. Dots are adjusted for zone size, days since the last mow and growing weather. Mows where the cut height changed by more than ${CLIP.HEIGHT} mm are left out.</p>`);
}

/** Interval suggestions waiting for an answer, one card per zone. Shown on Home and in Trends. */
export function ClipSuggestions({ all, engine, zoneId }) {
  const list = useMemo(() => clipSuggestions(engine, all), [all, engine]).filter(x => zoneId == null || x.zone.id === zoneId);
  if (!list.length) return null;
  const answer = (x, to) => { update(d => answerSuggestion(d, x.zone, to, engine.today));
    toast(to ? `${multiZone(all) ? x.zone.name + ' now reapplies' : 'Now reapplies'} at ${num(to)} GDD` : `Kept at ${num(x.from)} GDD`, { label: 'Undo', run: () => update(d => ({ ...d, zones: d.zones.map(z => (z.id === x.zone.id ? x.zone : z)),
      settings: multiZone(d) ? d.settings : { ...d.settings, reapplyGdd: all.settings.reapplyGdd, clipDate: all.settings.clipDate } })) }); };
  return html`<div class="col span2">${list.map(x => html`<${Card} title=${`${multiZone(all) ? x.zone.name + ': try' : 'Try'} ${num(x.suggest.to)} GDD between PGR`} icon="flower-2">
    <p>${suggestText(x.from, x.suggest)}</p>
    ${multiZone(all) && html`<p class="small muted">Only ${x.zone.name} changes.</p>`}
    <div class="row wrap mt" style="justify-content:flex-end"><button class="btn tonal" onClick=${() => answer(x, null)}>Keep ${num(x.from)}</button>
      <button class="btn" onClick=${() => answer(x, x.suggest.to)}>Use ${num(x.suggest.to)}</button></div><//>`)}</div>`;
}
