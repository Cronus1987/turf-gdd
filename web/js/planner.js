// Logs > Planner: a 12-month season program of PGR, fertiliser, pre-emergent and wetting agent (port of ui/Planner.kt).
import { html, tappable, useState, Card, Icon, Bar, Confirm, EntryDialog, NumberField, TextField, TextArea, DateField, Select, Switch, parseNum, refilled } from './ui.js';
import { num, fmt, newId, addDays, ALL_ZONES, zoneList, zoneName, multiZone, currentZone, areaFor, planArea, planZoneIds, planNeedText, forZone, InputForm, RATE_UNITS, categoryOf,
  parseN, productKgPer100, clamp01, grassName, zoneModel, PLAN_KINDS, planKind, planEnd, addMonths, seasonStartOf, seasonLabel, starterPlan,
  plannedN, rateForN, planTotals, itemsInSeason, matchEntry, planView, planDate, coolFor, localNow } from './engine.js';
import { dueZones } from './logview.js';
import { jobDates, nextSpray } from './today.js';
import { update, state } from './store.js';
import { visibleLibrary, findProduct } from './library.js';
import { ProductSearch } from './dialogs.js';
import { COLORS } from './home.js';

export const PLAN_COLORS = { PGR: '#7B1FA2', INPUT: '#EF6C00' };
const colorOf = k => (k === 'PGR' ? PLAN_COLORS.PGR : PLAN_COLORS.INPUT);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monYear = d => `${MON[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`;
const zonesOk = (a, b) => a === b || a === ALL_ZONES || b === ALL_ZONES;

export function PlannerView({ data, all, engine, zoneId, onLog, onPlanInput }) {
  const [season, setSeason] = useState(seasonStartOf(engine.today, all.settings.latitude));
  const [editing, setEditing] = useState(null); // item, or {} for a new one
  const [del, setDel] = useState(null);
  const [clearAsk, setClearAsk] = useState(false);
  const items = itemsInSeason(data.plan, season);
  const dates = jobDates(all, state.wx, localNow(''));
  const starterZone = data.allAreas || !multiZone(all) ? ALL_ZONES : zoneId;
  const cool = coolFor(all, starterZone);
  const z = zoneList(all).find(x => x.id === starterZone);
  const grass = grassName(z && multiZone(all) ? zoneModel(all.settings, z) : all.settings);
  const prev = itemsInSeason(data.plan, addMonths(season, -12)).filter(p => p.date >= addMonths(season, -12));
  const useStarter = () => { const add = starterPlan(season, cool, planTotals(data, []).target, starterZone); update(d => ({ ...d, plan: [...(d.plan || []), ...add] })); };
  const copyLast = () => {
    const base = newId(); let i = 0;
    const shift = s => `${+s.slice(0, 4) + 1}${s.slice(4)}`.replace(/-02-29$/, '-02-28');
    const copy = prev.map(p => ({ ...p, id: base + i++, date: shift(p.date), endDate: p.endDate ? shift(p.endDate) : '', loggedId: 0 }));
    update(d => ({ ...d, plan: [...(d.plan || []), ...copy] }));
  };
  const save = p => { update(d => ({ ...d, plan: [...(d.plan || []).filter(x => x.id !== p.id), p] })); setEditing(null); };

  const months = new Map();
  for (const p of items) { const k = (p.date < season ? season : p.date).slice(0, 7); if (!months.has(k)) months.set(k, []); months.get(k).push(p); }

  return html`<div class="col">
    <div class="row"><button class="iconbtn" aria-label="Previous season" onClick=${() => setSeason(addMonths(season, -12))}><${Icon} name="chevron-left" /></button>
      <div class="grow center"><div class="title" style="font-size:17px">${seasonLabel(season)} season</div>
        <div class="tiny muted">${monYear(season)} – ${monYear(addMonths(season, 11))}</div></div>
      <button class="iconbtn" aria-label="Next season" onClick=${() => setSeason(addMonths(season, 12))}><${Icon} name="chevron-right" /></button></div>
    ${!items.length ? html`<${Card}>
        <div class="title" style="font-size:17px">No plan for this season yet</div>
        <p class="muted">Start from a program for ${grass || 'your grass'} and change anything you like, or tap Add to plan to build your own.</p>
        <p class="small muted">${cool ? 'Cool-season starter: PGR in spring and autumn, fertiliser weighted to autumn, pre-emergent in spring and autumn, wetting agent through summer.'
          : 'Warm-season starter: PGR window October to April, fertiliser in September, November, January and March (your N budget split four ways), pre-emergent in early spring and March (following soil temperature), wetting agent monthly October to March.'}</p>
        <div class="row wrap mt"><button class="btn" onClick=${useStarter}>Use starter program</button>
          ${prev.length > 0 && html`<button class="btn tonal" onClick=${copyLast}>Copy last season</button>`}</div>
      <//>`
    : html`<div class="plan-view"><div class="col plan-side"><${PlanGrid} data=${data} all=${all} items=${items} season=${season} engine=${engine} zoneId=${zoneId} />
      <${PlanN} data=${data} items=${items} /></div>
      <div class="plan-months">${[...months.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([m, list]) => html`<div class="col" key=${'m' + m}>
        <div class="brand-head">${fmt.monthYear(m)}</div>
        ${list.map(p => html`<${PlanCard} key=${p.id} p=${p} on=${dates.get(`plan-${p.id}`)} data=${data} all=${all} engine=${engine} zoneId=${zoneId} onClick=${() => (p.kind === 'INPUT' ? onPlanInput({ item: p }) : setEditing(p))}
          onDelete=${() => setDel(p)} onLog=${() => onLog(p)} />`)}</div>`)}</div></div>
      <button class="btn text" style="align-self:flex-start" onClick=${() => setClearAsk(true)}>Clear this season's plan</button>`}
    <button class="btn fab" onClick=${() => setEditing({})}><${Icon} name="plus" />Add to plan</button>
    ${editing && html`<${PlanDialog} initial=${editing.id ? editing : null} all=${all} zone=${data.allAreas ? ALL_ZONES : zoneId} season=${season}
      today=${engine.today} onSave=${save} onClose=${() => setEditing(null)} />`}
    ${del && html`<${Confirm} title="Delete?" text="Delete this planned item? This can't be undone." onOk=${() => update(d => ({ ...d, plan: d.plan.filter(x => x.id !== del.id) }))} onClose=${() => setDel(null)} />`}
    ${clearAsk && html`<${Confirm} title=${`Clear the ${seasonLabel(season)} plan?`} okText="Clear"
      text=${`Removes the ${items.length} planned items shown${data.allAreas || !multiZone(all) ? '' : ' for this zone'}. Your logs aren't touched.`}
      onOk=${() => { const ids = new Set(items.map(x => x.id)); update(d => ({ ...d, plan: d.plan.filter(x => !ids.has(x.id)) })); }} onClose=${() => setClearAsk(false)} />`}
  </div>`;
}

function PlanGrid({ data, all, items, season, engine, zoneId }) {
  const months = Array.from({ length: 12 }, (_, i) => addMonths(season, i));
  const shown = data.allAreas ? zoneList(all) : [zoneList(all).find(z => z.id === zoneId) || currentZone(all)];
  const dates = jobDates(all, state.wx, localNow(''));
  const predicted = shown.flatMap(z => engine.projection(forZone(all, z), 400, nextSpray(engine, all, z, dates)).filter(p => p.reapply).map(p => p.date));
  const windows = items.filter(p => p.kind === 'PGR');
  const inWin = d => windows.some(w => d >= w.date && d <= planEnd(w));
  const view = planView(all, data, shown[0].id);
  const dueDates = new Map(items.map(p => [p.id, planDate(engine, p).date]));
  return html`<${Card} title="Season at a glance" icon="calendar-range">
    <div class="plan-grid">
      <div></div>${months.map(m => html`<div class="h">${MON[+m.slice(5, 7) - 1][0]}</div>`)}
      ${Object.values(PLAN_KINDS).map(k => {
        const color = colorOf(k.name);
        return [html`<div class="lbl">${k.short}</div>`, ...months.map(m => {
          const last = addDays(addMonths(m, 1), -1);
          const inM = d => d >= m && d <= last;
          let dots;
          if (k.name === 'PGR') {
            const done = data.primo.filter(a => inM(a.date)).map(() => true);
            const pred = [...new Set(predicted.filter(d => inM(d) && d >= engine.today && inWin(d)))].map(() => false);
            dots = [...done, ...pred].slice(0, 3);
          } else dots = items.filter(p => p.kind === k.name && inM(dueDates.get(p.id))).map(p => !!matchEntry(p, view.inputs, dueDates.get(p.id), view.ids, view.plan)).slice(0, 3);
          const shaded = k.name === 'PGR' && windows.some(w => planEnd(w) >= m && w.date <= last);
          return html`<div class="cell" style=${shaded ? { background: color + '2e' } : null}>${dots.map(f => html`<span class=${'dot' + (f ? '' : ' o')} style=${{ background: color, borderColor: color }}></span>`)}</div>`;
        })];
      })}
    </div>
    <p class="tiny muted mt">Filled dot = done, hollow = planned. PGR sprays inside the shaded window are predicted by your GDD model.</p>
  <//>`;
}

function PlanN({ data, items }) {
  const t = planTotals(data, items);
  if (!t.fertItems) return null;
  const over = t.plannedN > t.target + 0.005;
  return html`<${Card} cls="sec"><div class="label">Planned nitrogen</div>
    <div class="title" style=${{ fontSize: '17px', color: over ? COLORS.danger : null }}>${num(t.plannedN, 2)} of ${num(t.target, 2)} kg N/100 m²</div>
    <div class="mt"><${Bar} thin frac=${clamp01(t.plannedN / t.target)} color=${over ? COLORS.danger : null} /></div>
    <div class="small mt">${over ? 'Over your yearly target. Lower a rate or drop a feed.' : t.withoutN > 0 ? `${t.withoutN} feed${t.withoutN === 1 ? ' has' : 's have'} no N set yet.` : 'Within your yearly N budget.'}</div><//>`;
}

function PlanCard({ p, on, data, all, engine, zoneId, onClick, onDelete, onLog }) {
  const k = planKind(p);
  const pd = planDate(engine, p);
  const view = planView(all, data, zoneId), done = matchEntry(p, view.inputs, pd.date, view.ids, view.plan);
  const lines = [];
  if (p.kind === 'PGR') {
    lines.push(`${fmt.pretty(p.date)} to ${fmt.pretty(planEnd(p))}`);
    const n = data.primo.filter(a => zonesOk(a.zoneId ?? 0, p.zoneId ?? 0) && a.date >= p.date && a.date <= planEnd(p)).length;
    lines.push(n ? `${n} application${n === 1 ? '' : 's'} logged in the window` : 'Spray dates come from your GDD model');
  } else {
    const day = !done && on && on.date ? on.date : pd.date; // the day it's on in the Today card
    lines.push(fmt.pretty(day) + (day !== p.date ? ` (planned ${fmt.dmy(p.date)})` : ''));
    const n = plannedN(p, planArea(all, p));
    const l = [p.rate > 0 ? `${num(p.rate, 3)} ${p.rateUnit}` : null, n != null ? `${num(n, 3)} kg N/100 m²` : null, p.npk ? `NPK ${p.npk}` : null].filter(Boolean).join(' · ');
    if (l) lines.push(l);
    if (p.kind === 'INPUT') lines.push(planNeedText(all, p, planZoneIds(p)));
    if (!done && on && on.skipped) lines.push('Removed from Today');
    if (pd.basis) lines.push(pd.basis);
  }
  if (multiZone(all)) lines.push(p.zones ? dueZones(all, p.zones) : zoneName(all, p.zoneId ?? 0));
  if (p.notes) lines.push(p.notes);
  const color = colorOf(p.kind);
  const inWindow = engine.today >= p.date && engine.today <= planEnd(p);
  const btn = p.kind !== 'PGR' ? (!done && 'Log it') : (inWindow && 'Log PGR');
  return html`<${Card}><div class="log" ...${tappable(onClick)}>
    <div class="ic" style=${{ background: color + '26', color }}><${Icon} name=${k.icon} /></div>
    <div class="grow"><div class="strong">${p.kind === 'PGR' ? 'PGR window' : k.label + (p.product ? `: ${p.product}` : '')}</div>
      ${lines.map((l, i) => html`<div class=${i ? 'small muted' : ''}>${l}</div>`)}
      ${done && html`<div class="small" style="color:var(--primary);font-weight:600">Done ${fmt.pretty(done.date)}</div>`}</div>
    ${btn && html`<button class="btn tonal" onClick=${e => { e.stopPropagation(); onLog(); }}>${btn}</button>`}
    <button class="iconbtn" aria-label="Delete" onClick=${e => { e.stopPropagation(); onDelete(); }}><${Icon} name="trash-2" /></button></div><//>`;
}

export function PlanDialog({ initial, all, zone, season, today, onSave, onClose }) {
  const library = state.library || [];
  const inSeason = today >= season && today < addMonths(season, 12);
  const defDate = inSeason ? today : season;
  const [kind, setKind] = useState(initial ? initial.kind : 'FERT');
  const [date, setDate] = useState(initial ? initial.date : defDate);
  const [end, setEnd] = useState(initial && initial.endDate ? initial.endDate : addDays(addMonths(defDate.slice(0, 7) + '-01', 7), -1));
  const [zoneId, setZone] = useState(initial ? initial.zoneId ?? 0 : (!multiZone(all) ? ALL_ZONES : zone ?? currentZone(all).id));
  const [productId, setProductId] = useState(initial ? initial.productId || 0 : 0);
  const [product, setProduct] = useState(initial ? initial.product || '' : '');
  const [form, setForm] = useState(initial ? initial.form || InputForm.GRANULAR : InputForm.GRANULAR);
  const [category, setCategory] = useState(initial ? initial.category || '' : '');
  const [rate, setRate] = useState(initial && initial.rate > 0 ? num(initial.rate, 3) : '');
  const [unit, setUnit] = useState(initial ? initial.rateUnit || 'g/m²' : 'g/m²');
  const [npk, setNpk] = useState(initial ? initial.npk || '' : '');
  const [nKg, setNKg] = useState(initial && initial.nKg > 0 ? num(initial.nKg, 3) : '');
  const [soil, setSoil] = useState(initial ? !!initial.soil : true);
  const [notes, setNotes] = useState(initial ? initial.notes || '' : '');
  const k = PLAN_KINDS[kind];
  const ok = (kind !== 'PGR' || end >= date) && (!rate || parseNum(rate) != null) && (!nKg || parseNum(nKg) != null);
  const choices = [...all.products, ...visibleLibrary(all.products, library)].filter(p => !k.categories.length || k.categories.includes(categoryOf(p.category).name));
  const picked = productId ? findProduct(all.products, library, productId) : null;
  const soilSide = date < addMonths(seasonStartOf(date, all.settings.latitude), 6) ? 'spring' : 'autumn';
  const pick = p => {
    setProductId(p.id); setProduct(p.name); setForm(p.form || InputForm.GRANULAR); setCategory(p.category); setNpk(p.npk || ''); setUnit(p.rateUnit || 'g/m²');
    const forN = kind === 'FERT' && parseNum(nKg) != null ? rateForN(parseNum(nKg), p.npk) : null;
    if (forN != null) { setRate(num(forN, 3)); setUnit('g/m²'); } else setRate(refilled(p.rate));
  };
  const save = () => {
    const pgr = kind === 'PGR';
    onSave({ id: initial ? initial.id : newId(), kind, date, endDate: pgr ? end : '', zoneId, productId: pgr ? 0 : productId, product: pgr ? '' : product.trim(), form,
      category: pgr ? '' : category || (k.categories[0] || ''), rate: parseNum(rate) || 0, rateUnit: unit, npk: kind === 'FERT' ? npk.trim() : '',
      nKg: kind === 'FERT' ? parseNum(nKg) || 0 : 0, soil: kind === 'PRE_EM' && soil ? soilSide : '', notes: notes.trim(), loggedId: initial ? initial.loggedId || 0 : 0 });
  };
  const r = parseNum(rate); const nPct = parseN(npk);
  const fromRate = r != null && nPct != null ? (productKgPer100(r, unit, areaFor(all, zoneId)) ?? 0) * nPct / 100 : null;
  return html`<${EntryDialog} title=${initial ? 'Edit planned item' : 'Add to plan'} canSave=${!!ok} onSave=${save} onClose=${onClose}>
    <${Select} label="Type" options=${Object.keys(PLAN_KINDS).filter(x => x !== 'INPUT')} value=${kind} display=${x => PLAN_KINDS[x].label}
      onChange=${x => { setKind(x); setCategory(PLAN_KINDS[x].categories[0] || ''); setProductId(0);
        if (x === 'WETTING') { setForm(InputForm.LIQUID); if (unit.startsWith('g')) setUnit('mL/100 m²'); } }} />
    <${DateField} label=${kind === 'PGR' ? 'Window opens' : 'Planned date'} value=${date} onInput=${setDate} />
    ${kind === 'PGR' && html`<${DateField} label="Window closes" value=${end} onInput=${setEnd} />
      <p class="small muted">Inside the window, the spray dates come from your GDD model and show on Home and the Calendar as usual.</p>`}
    ${multiZone(all) && html`<${Select} label="Zone" options=${[ALL_ZONES, ...zoneList(all).map(z => z.id)]} value=${zoneId} display=${id => zoneName(all, id)} onChange=${setZone} />`}
    ${kind !== 'PGR' && html`
      ${choices.length > 0 && html`<${ProductSearch} products=${choices} selected=${picked} onPick=${pick} onClear=${() => setProductId(0)} />`}
      <${TextField} label="Product (optional)" value=${product} onInput=${v => { setProduct(v); if (picked && v !== picked.name) setProductId(0); }} />
      <div class="row" style="gap:8px;align-items:flex-start"><div class="grow"><${NumberField} label="Rate" value=${rate} onInput=${setRate} /></div>
        <div class="grow"><${Select} label="Unit" options=${RATE_UNITS} value=${unit} onChange=${setUnit} /></div></div>
      ${kind === 'FERT' && html`
        <${TextField} label="Analysis / NPK, e.g. 32-0-5" value=${npk} onInput=${setNpk} />
        <${NumberField} label="Planned N" value=${nKg} onInput=${setNKg} suffix="kg N/100 m²" supporting="Used until you pick a product. With a product, its rate sets the N." />
        ${fromRate != null ? html`<p class="small">This rate gives ${num(fromRate, 3)} kg N/100 m².</p>`
          : parseNum(nKg) != null && nPct != null && html`<button class="btn text" style="align-self:flex-start" onClick=${() => { const v = rateForN(parseNum(nKg), npk); if (v != null) { setRate(num(v, 3)); setUnit('g/m²'); } }}>Work out the rate for this N</button>`}`}
      ${kind === 'PRE_EM' && html`<${Switch} title="Follow soil temperature" checked=${soil} onChange=${setSoil}
        sub=${soilSide === 'spring' ? 'Moves to when the soil averages 13°C, before summer grass germinates.' : 'Moves to when the soil drops below 21°C, the winter grass window.'} />`}`}
    <${TextArea} label="Notes" value=${notes} onInput=${setNotes} />
  <//>`;
}
