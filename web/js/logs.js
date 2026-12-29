import { fillText } from './clippings.js';
import { html, useState, useEffect, Card, Icon, Empty, Bar, PhotoStrip, Modal, toast, useWide, HD, ULTRA } from './ui.js';
import { readProductFile, mergeProducts } from './importer.js';
import { showZoneNames, isRemovedZone, num, fmt, relDays, addDays, daysBetween, dowIndex, multiZone, zoneName, zoneList, forZone, ALL_ZONES, entryArea, pgrIntervals, intervalNote, mowDays, categoryOf, InputForm, nPer100, inputCost, clamp01, sortProducts, searchProducts, mowPlan, targetHeight, currentZone, mowFrequencyText, stockOf, shedList, StockStatus } from './engine.js';
import { jobDates, lawnJobs, cycleOnCard, duesOnCard } from './today.js';
import { groupLogs, dueZones, calendarJobs } from './logview.js';
import { update, state } from './store.js';
import { visibleLibrary, findProduct, copyOfLibrary } from './library.js';
import { LibraryProductDialog } from './dialogs.js';
import { StockTag, stockLine, BoughtMoreDialog, StocktakeDialog } from './stock.js';
import { COLORS, ZONE_COLORS } from './home.js';
import { PlannerView } from './planner.js';
import { WorkList } from './work.js';
import { planNeedText, planZoneIds, planKind, planEnd, planDate, workDay, workJob, workText, matchEntry, planView, localNow } from './engine.js';

export const LOG_TABS = [[5, 'Calendar', 'calendar-days'], [6, 'Planner', 'calendar-range'], [0, 'PGR', 'flower-2'], [1, 'Mowing', 'scissors'], [2, 'Inputs', 'flask-conical'], [3, 'Water', 'droplets'], [7, 'Lawn work', 'layers'], [4, 'Products', 'package']];
const FAB = { 0: 'Log PGR', 1: 'Log mow', 2: 'Log input', 3: 'Log irrigation', 7: 'Lawn work', 4: 'Add product' };

/** The part of a card that opens it, for a finger, a mouse or the keyboard. */
function Tap({ onClick, on, children, cls = '' }) {
  return html`<div class=${'tap ' + cls} role="button" tabindex="0" aria-current=${on ? 'true' : null} onClick=${onClick}
    onKeyDown=${e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onClick(); } }}>${children}</div>`;
}

function LogCard({ icon, title, tag, stock, line, extra, photos, on, onClick, onDelete, onCopy, bottom }) {
  return html`<${Card} cls=${on ? 'picked-log' : ''}><div class="log">
    <${Tap} onClick=${onClick} on=${on} cls="log grow"><div class="ic"><${Icon} name=${icon} /></div>
      <div class="grow"><div class="strong">${title}${tag && html` <span class="lib-tag">${tag}</span>`}<${StockTag} status=${stock} /></div><div>${line}</div>${extra && html`<div class="small muted" style="white-space:pre-line">${extra}</div>`}</div><//>
    ${onDelete ? html`<button class="iconbtn" onClick=${onDelete} aria-label=${`Delete ${title}`}><${Icon} name="trash-2" /></button>`
      : onCopy && html`<button class="iconbtn" onClick=${onCopy} aria-label="Copy to my products" title="Copy to my products"><${Icon} name="copy" /></button>`}</div>
    <${PhotoStrip} photos=${photos} />${bottom}<//>`;
}

/** Everything logged on one day in one card. rows: [{ id, zone, line, extra, photos, on, onClick, onDelete }]. */
function DayCard({ icon, title, sub, rows, bottom }) {
  if (rows.length === 1) { const r = rows[0];
    return html`<${LogCard} icon=${icon} title=${title} line=${[sub, r.line].filter(Boolean).join(' · ')} extra=${[r.zone, r.extra].filter(Boolean).join(r.sep || ' · ') || null}
      photos=${r.photos} on=${r.on} onClick=${r.onClick} onDelete=${r.onDelete} bottom=${bottom} />`; }
  const same = rows.every(r => r.line === rows[0].line);
  return html`<${Card}><div class="log"><div class="ic"><${Icon} name=${icon} /></div>
      <div class="grow"><div class="strong">${title}</div><div>${[sub, same ? rows[0].line : null].filter(Boolean).join(' · ')}</div></div></div>
    ${same && rows.every(r => !r.onDelete && !r.extra && !(r.photos || []).length) ? html`<div class="day-zones">${rows.map(r => html`<button class=${'chip' + (r.on ? ' on' : '')} key=${r.id} aria-pressed=${!!r.on} onClick=${r.onClick}>${r.zone || title}</button>`)}</div>`
      : html`<div class="day-rows">${rows.map(r => html`<div class=${'day-row' + (r.on ? ' on' : '')} key=${r.id}>
      <${Tap} onClick=${r.onClick} on=${r.on} cls="grow"><div class="strong">${r.zone || title}</div>
        ${!same && html`<div class="small">${r.line}</div>`}${r.extra && html`<div class="small muted" style="white-space:pre-line">${r.extra}</div>`}<//>
      ${r.onDelete && html`<button class="iconbtn" onClick=${r.onDelete} aria-label=${`Delete ${r.zone || ''} ${title}`}><${Icon} name="trash-2" /></button>`}
      ${r.photos && r.photos.length > 0 && html`<div class="day-photos"><${PhotoStrip} photos=${r.photos} size=${56} /></div>`}</div>`)}</div>`}
    ${bottom}<//>`;
}

/** The right side of Logs on a wide screen: one log in full. rows: [[label, value]]; blank values are left out. */
function Detail({ icon, title, sub, rows, notes, photos, extra, onEdit, onDelete }) {
  return html`<${Card} cls="detail"><div class="log"><div class="ic"><${Icon} name=${icon} /></div>
      <div class="grow"><div class="title">${title}</div>${sub && html`<div class="muted">${sub}</div>`}</div></div>
    <dl class="facts">${rows.filter(r => r[1] != null && r[1] !== '').map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>
    ${notes && html`<div class="label muted mt">Notes</div><p style="white-space:pre-line">${notes}</p>`}
    <${PhotoStrip} photos=${photos} size=${140} />${extra}
    <div class="row mt2"><button class="btn" onClick=${onEdit}><${Icon} name="pencil" />Edit</button>
      <button class="btn text" style="color:var(--danger)" onClick=${onDelete}><${Icon} name="trash-2" />Delete</button></div><//>`;
}

/** The + button. It shrinks to a round one while the list is scrolled down, so it covers less of it. */
function Fab({ label, onClick }) {
  const [mini, setMini] = useState(false);
  useEffect(() => {
    let y = window.scrollY;
    const f = () => { const n = Math.max(0, window.scrollY); if (Math.abs(n - y) < 8) return; setMini(n > y && n > 60); y = n; };
    window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, []);
  return html`<button class=${'btn fab' + (mini ? ' mini' : '')} aria-label=${label} onClick=${onClick}><${Icon} name="plus" /><span>${label}</span></button>`;
}

const CAL = { primo: '#7B1FA2', mow: '#2E7D32', input: '#EF6C00', water: '#0288D1', work: '#795548' };
// Zone tag for a calendar entry: name + the zone's Home gauge colour (null when there's only one zone).
function zoneTag(all, id) {
  if (!showZoneNames(all)) return null;
  if (id === ALL_ZONES || isRemovedZone(all, id)) return { name: zoneName(all, id), color: null };
  const i = zoneList(all).findIndex(z => z.id === id);
  return i < 0 ? null : { name: zoneList(all)[i].name, color: ZONE_COLORS[i % ZONE_COLORS.length] };
}
const dueTag = (all, ids) => { const name = dueZones(all, ids); return name && { name, color: ids.length === 1 ? (zoneTag(all, ids[0]) || {}).color : null }; };
// The days jobs are on, the same as on the Today card.
const cardDates = all => jobDates(all, state.wx, localNow(''));
function events(data, engine, all, zoneId) {
  const dates = cardDates(all);
  const m = new Map();
  const add = (d, e) => { if (!m.has(d)) m.set(d, []); m.get(d).push(e); };
  const zt = id => zoneTag(all, id ?? ALL_ZONES);
  data.primo.forEach(p => add(p.date, { color: CAL.primo, text: `PGR ${num(p.rateMlPer100m2)} mL/100 m²`, photos: p.photos, zone: zt(p.zoneId) }));
  data.mows.forEach(p => add(p.date, { color: CAL.mow, text: `Mowed at ${num(p.heightMm)} mm`, photos: p.photos, zone: zt(p.zoneId) }));
  data.inputs.forEach(p => add(p.date, { color: CAL.input, text: `${p.product} ${num(p.rate, 3)} ${p.rateUnit}`, photos: p.photos, zone: zt(p.zoneId) }));
  data.water.forEach(p => add(p.date, { color: CAL.water, text: `Irrigation ${num(p.mm)} mm`, photos: p.photos, zone: zt(p.zoneId) }));
  (data.works || []).forEach(w => {
    const on = dates.get(`work-${w.id}`), day = w.done ? w.date : on ? on.date : workDay(all, w), text = workText(all, w), ids = planZoneIds(w); // no day = removed on the Today card
    if (day) add(day, { color: CAL.work, text: [`${w.done ? '' : 'Planned: '}${w.done ? workJob(w.job).label : workJob(w.job).label.toLowerCase()}`, text].filter(Boolean).join(' · '), planned: !w.done, photos: w.photos,
      zone: w.zones ? dueTag(all, ids) : zt(w.zoneId), work: w });
  });
  // Predicted PGR reapply: one per zone in All areas, otherwise for the zone being viewed.
  const pred = data.allAreas ? zoneList(all) : [zoneList(all).find(z => z.id === zoneId) || currentZone(all)];
  pred.forEach(z => { const c = cycleOnCard(engine.cycle(forZone(all, z)), dates, z.id);
    if (c.predicted && c.predicted >= engine.today) add(c.predicted, { color: CAL.primo, text: c.moved ? 'PGR reapply (moved here)' : 'PGR reapply due (predicted)', planned: true, zone: zt(z.id) }); });
  duesOnCard(engine.activeDues(data), dates).forEach(d => { if (d.date && !(dates.get(`input-${d.entry.id}`) || {}).planned) add(d.date, { color: CAL.input, text: `${d.entry.product} due`, planned: true, zone: dueTag(all, d.zones || [zoneId]) }); });
  calendarJobs(lawnJobs(all, state.wx, localNow('')), data.allAreas ? null : zoneId).forEach(j => add(j.date, { color: CAL[j.kind], text: j.text, planned: true, zone: dueTag(all, j.zones) }));
  // Season planner: items still to do (with Log it), and the PGR window opening and closing.
  const view = planView(all, data, zoneId);
  (data.plan || []).forEach(p => {
    if (p.kind === 'PGR') {
      add(p.date, { color: CAL.primo, text: 'PGR window opens (planned)', planned: true, zone: zt(p.zoneId) });
      add(planEnd(p), { color: CAL.primo, text: 'PGR window closes (planned)', planned: true, zone: zt(p.zoneId) });
    } else {
      const due = planDate(engine, p).date, on = dates.get(`plan-${p.id}`);
      const d = on ? on.date : due; // no date = removed on the Today card
      if (d && !matchEntry(p, view.inputs, due, view.ids, view.plan)) add(d, { color: CAL.input, text: p.kind === 'INPUT' ? `Planned: ${p.product}` : `Planned: ${planKind(p).label.toLowerCase()}${p.product ? ` (${p.product})` : ''}`, planned: true,
        zone: p.zones ? dueTag(all, p.zones) : zt(p.zoneId), plan: p, note: p.kind === 'INPUT' ? planNeedText(all, p, planZoneIds(p)) : null });
    }
  });
  return m;
}

/** What is on a day, in words. The same job on several zones is one line, with the zones after it. */
function dayWords(list) {
  const by = new Map();
  for (const e of list) { const k = `${e.color}|${!!e.planned}|${e.text}`; if (!by.has(k)) by.set(k, { ...e, zones: [] }); if (e.zone) by.get(k).zones.push(e.zone.name); }
  const l = [...by.values()], n = l.length > 3 ? 2 : 3;
  return html`<span class="evs">${l.slice(0, n).map(e => { const t = [e.text, e.zones.join(', ')].filter(Boolean).join(' · ');
    return html`<span class=${'ev' + (e.planned ? ' o' : '')} title=${t} style=${{ '--ev': e.color }}>${t}</span>`; })}${l.length > n && html`<span class="ev more">+${l.length - n} more</span>`}</span>`;
}

/** `slim` = beside the logs on a widescreen: the day goes under the month. */
function CalendarView({ data, all, engine, zoneId, onLogPlan, onPlanInput, onWork, slim }) {
  const words = useWide(HD) && !slim; // room to write what is on each day, not only dots
  const [month, setMonth] = useState(engine.today.slice(0, 7));
  const [sel, setSel] = useState(engine.today);
  const ev = events(data, engine, all, zoneId);
  const first = `${month}-01`;
  const len = daysBetween(first, addDays(`${month}-28`, 4).slice(0, 7) + '-01');
  const lead = dowIndex(first);
  const shift = n => { const [y, m] = month.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); setMonth(d.toISOString().slice(0, 7)); };
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(html`<div></div>`);
  for (let i = 1; i <= len; i++) {
    const d = `${month}-${String(i).padStart(2, '0')}`;
    const list = ev.get(d) || [];
    const dots = []; const seen = new Set();
    for (const e of list) { const k = e.color + !!e.planned; if (!seen.has(k) && dots.length < 4) { seen.add(k); dots.push(e); } }
    cells.push(html`<button class=${'c' + (d === sel ? ' sel' : '') + (d === engine.today ? ' today' : '')} aria-label=${`${fmt.long(d)}${list.length ? `, ${list.length} ${list.length === 1 ? 'entry' : 'entries'}` : ''}`} aria-pressed=${d === sel} onClick=${() => setSel(d)}>
      <span>${i}</span>${words ? dayWords(list)
        : html`<span class="dots">${dots.map(e => html`<span class=${'dot' + (e.planned ? ' o' : '')} style=${{ background: e.color, borderColor: e.color }}></span>`)}</span>`}</button>`);
  }
  const w = engine.day(sel);
  const list = ev.get(sel) || [];
  const weeks = Math.ceil((lead + len) / 7);
  return html`<div class=${slim ? 'col slim-cal' : 'grid two calview' + (words ? ' words' : '')} style=${{ '--weeks': weeks }}>
    <${Card}>
      <div class="row"><button class="iconbtn" aria-label="Previous month" onClick=${() => shift(-1)}><${Icon} name="chevron-left" /></button>
        <div class="grow center title" style="font-size:17px">${fmt.monthYear(month)}</div>
        <button class="iconbtn" aria-label="Next month" onClick=${() => shift(1)}><${Icon} name="chevron-right" /></button></div>
      <div class="cal mt">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => html`<div class="h">${x}</div>`)}${cells}</div>
      <div class="legend mt">${[['PGR', CAL.primo], ['Mow', CAL.mow], ['Input', CAL.input], ['Irrigation', CAL.water], ['Lawn work', CAL.work]].map(([l, c]) => html`<span><span class="dot" style=${{ background: c, width: '8px', height: '8px' }}></span> ${l}</span>`)}
        <span><span class="dot o" style="width:8px;height:8px;border-color:var(--muted)"></span> Due / planned</span></div>
    <//>
    <${Card} title=${fmt.long(sel)}>
      ${!list.length && html`<p class="small muted">Nothing logged or due.</p>`}
      ${list.map(e => html`<div class="row" style="padding:4px 0"><span class=${'dot' + (e.planned ? ' o' : '')} style=${{ background: e.color, borderColor: e.color }}></span><span class="grow">${e.text}${e.note && html`<span class="small muted" style="display:block">${[e.zone && e.zone.name, e.note].filter(Boolean).join(': ')}</span>`}</span>${e.zone && !e.note && html`<span class="ztag"><span class=${'dot' + (e.zone.color ? '' : ' o')} style=${{ background: e.zone.color, borderColor: 'var(--muted)' }}></span>${e.zone.name}</span>`}${e.plan && onLogPlan && html`<button class="btn text" onClick=${() => onLogPlan(e.plan)}>Log it</button>`}${e.plan && e.plan.kind === 'INPUT' && html`<button class="iconbtn" aria-label=${`Edit ${e.plan.product}`} onClick=${() => onPlanInput({ item: e.plan })}><${Icon} name="pencil" /></button>`}${e.work && onWork && html`${!e.work.done && html`<button class="btn text" onClick=${() => onWork({ item: e.work, log: true })}>Log it</button>`}
          <button class="iconbtn" aria-label=${`Edit ${workJob(e.work.job).label.toLowerCase()}`} onClick=${() => onWork({ item: e.work })}><${Icon} name="pencil" /></button>`}</div>
        <${PhotoStrip} photos=${e.photos} size=${56} />`)}
      ${w.tMax != null && html`<p class="tiny muted mt">Weather: ${num(w.tMin || 0, 0)}–${num(w.tMax, 0)}°C · ${num(w.gdd, 1)} GDD${(w.rain || 0) >= 0.5 ? ` · ${num(w.rain, 0)} mm rain` : ''}</p>`}
      ${sel >= engine.today && html`<button class="btn tonal mt" onClick=${() => onPlanInput({ date: sel })}><${Icon} name="plus" />Plan input</button>`}
      ${onWork && html`<button class="btn tonal mt" style="margin-left:8px" onClick=${() => onWork({ date: sel })}><${Icon} name="layers" />Lawn work</button>`}
    <//>
  </div>`;
}

export function LogsScreen({ data, all, engine, zoneId, tab, setTab, edit: editLog, onLogPlan, onPlanInput, onWork, onDeleteWork }) {
  const wide = useWide(), hd = useWide(HD), ultra = useWide(ULTRA);
  const edit = (t, id) => (t === 7 ? onWork({}) : editLog(t, id));
  const [picked, setPicked] = useState({}); // wide screens: the log shown on the right, per tab
  const [imp, setImp] = useState(null);
  const [pq, setPq] = useState('');
  const [libView, setLibView] = useState(null);
  const [shedOnly, setShedOnly] = useState(false);
  const [stockEdit, setStockEdit] = useState(null); // { p, bought }
  const saveStock = np => { update(d => ({ ...d, products: d.products.map(x => (x.id === np.id ? np : x)) })); setStockEdit(null); };
  const library = state.library || [];
  const productOf = id => findProduct(all.products, library, id);
  const copyToMine = p => { update(d => ({ ...d, products: [...d.products, copyOfLibrary(p)] })); setLibView(null);
    toast(`${p.name} copied to your products. Tap it there to change the rate or price.`); };
  const pickImport = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const r = await readProductFile(f); if (!r.products.length) throw new Error('No products found in that file.'); setImp(r); }
    catch (err) { toast(`Couldn't read the file: ${err.message}`); } };
  const runImport = () => { let res; update(d => { res = mergeProducts(d.products, imp.products); return { ...d, products: res.list }; });
    setImp(null); toast(`Imported: ${res.added} new, ${res.updated} updated`); };
  const importBtn = html`<label class="btn outline" style="align-self:flex-start"><${Icon} name="upload" />Import from spreadsheet
    <input type="file" accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" style="display:none" onChange=${pickImport} /></label>`;
  const zl = id => (showZoneNames(all) ? zoneName(all, id ?? 0) : null);
  const remove = (key, item, what) => {
    update(d => ({ ...d, [key]: d[key].filter(x => x.id !== item.id) }));
    toast(`${what} deleted`, { label: 'Undo', run: () => update(d => (d[key].some(x => x.id === item.id) ? d : { ...d, [key]: [...d[key], item] })) });
  };
  /** One row of a day: a tap opens it, or shows it on the right of a wide screen. */
  const row = (key, e, what, r) => ({ id: e.id, zone: zl(e.zoneId), photos: e.photos, on: wide && shown && shown.id === e.id, ...r,
    onClick: () => (wide ? setPicked(x => ({ ...x, [tab]: e.id })) : edit(tab, e.id)), onDelete: wide ? null : () => remove(key, e, what) });
  const pick = list => (wide ? list.find(e => e.id === picked[tab]) || list[0] : null);
  let shown = null, detail = null;
  const desc = arr => [...arr].sort((a, b) => b.date.localeCompare(a.date));
  let body;
  if (tab === 5) body = html`<${CalendarView} data=${data} all=${all} engine=${engine} zoneId=${zoneId} onLogPlan=${onLogPlan} onPlanInput=${onPlanInput} onWork=${onWork} />`;
  else if (tab === 7) body = html`<${WorkList} data=${data} all=${all} today=${engine.today} onOpen=${onWork} onDelete=${onDeleteWork} />`;
  else if (tab === 6) body = html`<${PlannerView} data=${data} all=${all} engine=${engine} zoneId=${zoneId} onLog=${onLogPlan} onPlanInput=${onPlanInput} />`;
  else if (tab === 0) {
    const list = desc(data.primo);
    const yr = list.filter(p => p.date > addDays(engine.today, -365));
    const ints = pgrIntervals(engine, data);
    const amount = p => `${num(p.rateMlPer100m2)} mL/100 m² over ${num(p.areaM2)} m² · ${num(p.rateMlPer100m2 * p.areaM2 / 100, 1)} mL product`;
    shown = pick(list);
    if (shown) detail = html`<${Detail} icon="flower-2" title=${fmt.pretty(shown.date)} sub="PGR" notes=${shown.notes} photos=${shown.photos}
      rows=${[['Zone', zl(shown.zoneId)], ['Rate', `${num(shown.rateMlPer100m2)} mL/100 m²`], ['Area', `${num(shown.areaM2)} m²`], ['Product used', `${num(shown.rateMlPer100m2 * shown.areaM2 / 100, 1)} mL`], ['Interval', intervalNote(ints.by.get(shown.id))]]}
      onEdit=${() => edit(0, shown.id)} onDelete=${() => remove('primo', shown, 'PGR log')} />`;
    body = !list.length ? html`<${Empty} icon="flower-2" title="No applications yet" text="Tap + to log your PGR application and rate." />` : html`
      <${Card} cls="sec"><div class="label">Last 12 months</div><div class="title" style="font-size:17px">${yr.length} applications · ${num(yr.reduce((a, p) => a + p.rateMlPer100m2 * p.areaM2 / 100, 0), 0)} mL product used</div>
        ${ints.all.length > 0 && html`<div class="small">Average interval ${num(ints.all.reduce((a, b) => a + b, 0) / ints.all.length, 0)} GDD${ints.target ? ` (target ${num(ints.target)})` : ''}</div>`}<//>
      ${groupLogs(list).map(g => html`<${DayCard} key=${g.key} icon="flower-2" title=${fmt.pretty(g.date)}
        rows=${g.items.map(p => row('primo', p, 'PGR log', { line: amount(p), sep: '\n', extra: [intervalNote(ints.by.get(p.id)), p.notes].filter(Boolean).join('\n') }))} />`)}`;
  } else if (tab === 1) {
    const list = desc(data.mows);
    const mown = mowDays(data, engine.today);
    const clip = m => (m.catcher != null ? fillText(m.catcher) : `clippings ${m.clippingsCollected ? 'collected' : 'returned'}`);
    shown = pick(list);
    if (shown) detail = html`<${Detail} icon="scissors" title=${fmt.pretty(shown.date)} sub="Mow" notes=${shown.notes} photos=${shown.photos}
      rows=${[['Zone', zl(shown.zoneId)], ['Height of cut', `${num(shown.heightMm)} mm`], ['Clippings', clip(shown).replace('clippings ', '').replace(/^./, c => c.toUpperCase())]]}
      onEdit=${() => edit(1, shown.id)} onDelete=${() => remove('mows', shown, 'Mow')} />`;
    const guide = data.allAreas || !engine.hasWeather ? null
      : mowPlan(engine, data, targetHeight(all, zoneList(all).find(z => z.id === zoneId) || currentZone(all)));
    body = !list.length ? html`<${Empty} icon="scissors" title="No mows logged" text="Tap + to record when you mowed and the height of cut." />` : html`
      <${Card} cls="sec"><div class="label">Last 30 days</div><div class="title" style="font-size:17px">${mown.days ? `Mowed on ${mown.days} day${mown.days === 1 ? '' : 's'} · avg height ${num(mown.height, 1)} mm` : 'No mows'}</div>
        ${mown.gap != null && html`<div class="small">Typical gap ${num(mown.gap, 1)} days between mows${data.allAreas ? ' of a zone' : ''}</div>`}
        ${guide && html`<div class="small">Guide right now: ${mowFrequencyText(guide.intervalDays)} at ${num(guide.targetMm, 0)} mm${guide.intervalDays != null && guide.intervalDays <= 21 ? ` (a gap of about ${num(guide.intervalDays, 0)} days)` : ''}</div>`}<//>
      ${groupLogs(list).map(g => html`<${DayCard} key=${g.key} icon="scissors" title=${fmt.pretty(g.date)}
        rows=${g.items.map(m => row('mows', m, 'Mow', { line: `${num(m.heightMm)} mm · ${clip(m)}`, extra: m.notes }))} />`)}`;
  } else if (tab === 2) {
    const list = desc(data.inputs);
    const active = new Map(duesOnCard(engine.activeDues(data), cardDates(all)).map(d => [d.entry.id, d]));
    const nb = engine.nBudget(data);
    const yAgo = addDays(engine.today, -365);
    const spend = data.inputs.filter(e => e.date > yAgo).reduce((a, e) => a + (inputCost(e, productOf(e.productId), entryArea(all, e)) || 0), 0)
      + (data.settings.primoPricePerL > 0 ? data.primo.filter(p => p.date > yAgo).reduce((a, p) => a + p.rateMlPer100m2 * p.areaM2 / 100 / 1000 * data.settings.primoPricePerL, 0) : 0);
    const setDone = (ids, done) => update(d => ({ ...d, inputs: d.inputs.map(e => (ids.includes(e.id) ? { ...e, reminderDone: done } : e)) }));
    const cost = e => inputCost(e, productOf(e.productId), entryArea(all, e));
    const dose = e => `${num(e.rate, 3)} ${e.rateUnit} · ${(e.form || '').toLowerCase()}`;
    const facts = e => { const n = nPer100(e, entryArea(all, e)), c = cost(e); return [categoryOf(e.category).label, e.npk ? `NPK ${e.npk}` : null, n != null ? `${num(n, 3)} kg N/100 m²` : null, c != null ? `$${num(c, 2)}` : null, e.notes || null].filter(Boolean).join(' · '); };
    /** The reminders of one card. Zones due on the same day share a line. */
    const reminders = items => {
      const by = new Map();
      for (const e of items) { const d = active.get(e.id); if (!d) continue; const k = `${d.date}|${d.moved}|${d.skipped}|${d.basis}`; if (by.has(k)) { by.get(k).ids.push(e.id); by.get(k).zones.push(...(d.zones || [])); } else by.set(k, { d, ids: [e.id], zones: [...(d.zones || [])] }); }
      const off = items.filter(e => e.reminderDone && !active.has(e.id)).map(e => e.id);
      return [...by.values()].map(({ d, ids, zones }) => { const over = d.date && d.date <= engine.today;
        const where = zones.length ? dueZones(all, zones) : null, named = items.length === 1 ? zl(items[0].zoneId) : null;
        return html`<div class="row mt"><div class="grow"><${Bar} thin frac=${clamp01(d.progress)} color=${over ? COLORS.danger : null} />
          <div class="tiny mt" style=${{ color: over ? COLORS.danger : 'var(--muted)' }}>${where && where !== named ? `${where} · ` : ''}${!d.date ? '' : over ? 'Due now · ' : `${d.moved ? 'Moved to' : d.skipped ? 'Skipped this time, next' : 'Next:'} ${fmt.pretty(d.date)} (${relDays(d.date, engine.today)}) · `}${d.basis}</div></div>
          <button class="btn text" onClick=${() => setDone(ids, true)}>Dismiss</button></div>`; })
        .concat(off.length ? html`<div class="row"><span class="tiny muted grow">Reminder dismissed</span><button class="btn text" onClick=${() => setDone(off, false)}>Restore</button></div>` : []);
    };
    shown = pick(list);
    if (shown) { const e = shown, n = nPer100(e, entryArea(all, e)), c = cost(e);
      detail = html`<${Detail} icon=${e.form === InputForm.LIQUID ? 'droplet' : 'wheat'} title=${e.product} sub=${fmt.pretty(e.date)} notes=${e.notes} photos=${e.photos} extra=${reminders([e])}
        rows=${[['Zone', zl(e.zoneId)], ['Type', categoryOf(e.category).label], ['Rate', `${num(e.rate, 3)} ${e.rateUnit}`], ['Area', `${num(entryArea(all, e))} m²`], ['NPK', e.npk], ['Nitrogen', n != null ? `${num(n, 3)} kg N/100 m²` : null], ['Cost', c != null ? `$${num(c, 2)}` : null]]}
        onEdit=${() => edit(2, e.id)} onDelete=${() => remove('inputs', e, e.product)} />`; }
    body = !list.length ? html`<${Empty} icon="flask-conical" title="No inputs logged" text="Tap + to log fertiliser, wetting agents, herbicides and amendments, with optional reminders." />` : html`
      <${Card} cls="sec"><div class="label">This season</div><div class="title" style="font-size:17px">${num(nb.applied, 2)} of ${num(nb.target, 2)} kg N/100 m² · ${nb.status}</div>
        ${spend > 0 && html`<div class="small">Spend in the last 12 months: $${num(spend, 2)}</div>`}
        ${nb.missingNpk > 0 && html`<div class="small">${nb.missingNpk} fertiliser entr${nb.missingNpk === 1 ? 'y has' : 'ies have'} no NPK, so ${nb.missingNpk === 1 ? "it isn't" : "they aren't"} counted</div>`}<//>
      ${groupLogs(list, e => e.product).map(g => html`<${DayCard} key=${g.key} icon=${g.items[0].form === InputForm.LIQUID ? 'droplet' : 'wheat'} title=${g.items[0].product} sub=${fmt.pretty(g.date)}
        rows=${g.items.map(e => row('inputs', e, e.product, { line: dose(e), extra: facts(e) }))} bottom=${reminders(g.items)} />`)}`;
  } else if (tab === 4) {
    const shed = shedList(all);
    const only = shedOnly && shed.length > 0;
    const shared = only ? [] : visibleLibrary(all.products, library);
    const order = new Map(shed.map(([p], i) => [p.id, i]));
    const list = only ? searchProducts(shed.map(x => x[0]), pq).sort((a, b) => order.get(a.id) - order.get(b.id)) : searchProducts(all.products, pq);
    shown = pick(list);
    if (shown) detail = productDetail(shown);
    const low = shed.filter(x => x[1].status !== StockStatus.OK).length;
    const shedFilter = shed.length > 0 && html`<div class="row wrap" key="shed" style="gap:8px;align-items:center">
      <button class=${'chip' + (!only ? ' on' : '')} onClick=${() => setShedOnly(false)}>All products</button>
      <button class=${'chip' + (only ? ' on' : '')} onClick=${() => setShedOnly(true)}><${Icon} name="package" />In the shed (${shed.length})</button>
      ${low > 0 && html`<span class="small stock-bad strong">${low} low</span>`}</div>`;
    const libList = searchProducts(shared, pq);
    const total = all.products.length + shared.length;
    const searchBox = total > 0 && html`<label class="field"><div class="search-in"><${Icon} name="search" />
      <input type="search" value=${pq} placeholder=${`Search ${total} product${total === 1 ? '' : 's'}`} aria-label="Search products" autocomplete="off" onInput=${e => setPq(e.target.value)} /></div></label>`;
    const grouped = (items, card, pre) => { const showBrands = !hd && items.some(p => (p.brand || '').trim()); let lastBrand = null;
      return items.map(p => { const b = (p.brand || '').trim(); const head = showBrands && b !== lastBrand; lastBrand = b;
        return [head && html`<div class="brand-head" key=${pre + b}>${b || 'No brand'}</div>`, card(p)]; }); };
    const mineHead = shared.length > 0 && html`<div class="sec-head" key="mine">My products <span class="muted small">${all.products.length}</span></div>`;
    const libHead = shared.length > 0 && html`<div class="sec-head" key="lib">Shared library <span class="muted small">${shared.length}</span>
      <div class="tiny muted" style="font-weight:400">Everyone using Turf Pilot sees these. Rates are from the brands' websites, so check the label. Copy one to change it.</div></div>`;
    body = !total ? [html`<${Empty} icon="package" title="No products saved" text="Save each product once with its NPK, usual rate and price. Then pick it when logging and the details fill in for you." />`, importBtn]
      : [importBtn, searchBox, shedFilter, !list.length && !libList.length && html`<p class="small muted center">No products match "${pq}".</p>`,
        mineHead, !all.products.length && shared.length > 0 && html`<p class="small muted">You haven't added any of your own yet. Tap + to add one, or copy one from the shared library below.</p>`,
        ...(only ? list.map(productCard) : grouped(list, productCard, 'b-')),
        libList.length > 0 && libHead, ...grouped(libList, libraryCard, 'l-')];
  } else {
    body = waterList();
  }
  function stockChips(p) { const st = stockOf(p, all);
    return html`<div class="stock-row">${st && html`<button class="chip" onClick=${() => setStockEdit({ p, bought: true })}><${Icon} name="plus" />Bought more</button>`}
      <button class="chip" onClick=${() => setStockEdit({ p, bought: false })}><${Icon} name="package" />${st ? 'Stocktake' : 'Track stock'}</button></div>`; }
  function stockText(p) { const st = stockOf(p, all);
    return html`<div class=${'small' + (st && st.status !== StockStatus.OK ? ' stock-bad' : st ? '' : ' muted')} style="margin-top:6px">
      ${st ? stockLine(p, st) + (String(all.settings.pgrProductId) === String(p.id) ? ' · PGR' : '') : 'Stock not tracked'}</div>`; }
  function usedCount(p) { return all.inputs.filter(e => e.productId === p.id).length; }
  function productDetail(p) { const used = usedCount(p);
    return html`<${Detail} icon=${p.form === InputForm.LIQUID ? 'droplet' : 'wheat'} title=${p.name} sub=${p.brand} notes=${p.notes}
      rows=${[['Type', categoryOf(p.category).label], ['NPK', p.npk], ['Usual rate', p.rate > 0 ? `${num(p.rate, 3)} ${p.rateUnit}` : null], ['Price', p.price > 0 && p.packSize > 0 ? `$${num(p.price, 2)} per ${num(p.packSize)} ${p.packUnit}` : null], ['Used', used ? `${used} time${used === 1 ? '' : 's'}` : 'Not yet']]}
      extra=${[stockText(p), stockChips(p)]} onEdit=${() => edit(4, p.id)} onDelete=${() => remove('products', p, p.name)} />`; }
  function productCard(p) { const used = usedCount(p), st = stockOf(p, all);
    return html`<${LogCard} key=${p.id} icon=${p.form === InputForm.LIQUID ? 'droplet' : 'wheat'} title=${p.name} stock=${st && st.status} bottom=${[stockText(p), !wide && stockChips(p)]}
      tag=${p.libraryId && Number(p.rate) === Number(p.libraryRate) && p.rateUnit === p.libraryRateUnit ? 'Check label' : null}
      line=${[hd && (p.brand || '').trim(), categoryOf(p.category).label, p.npk ? `NPK ${p.npk}` : null].filter(Boolean).join(' · ')}
      extra=${[p.rate > 0 ? `Usual rate ${num(p.rate, 3)} ${p.rateUnit}` : null, p.price > 0 && p.packSize > 0 ? `$${num(p.price, 2)} per ${num(p.packSize)} ${p.packUnit}` : null, used ? `Used ${used} time${used === 1 ? '' : 's'}` : null].filter(Boolean).join(' · ') || null}
      on=${wide && shown && shown.id === p.id} onClick=${() => (wide ? setPicked(x => ({ ...x, 4: p.id })) : edit(4, p.id))} onDelete=${wide ? null : () => remove('products', p, p.name)} />`; }
  function libraryCard(p) {
    return html`<${LogCard} key=${'lib-' + p.id} icon=${p.form === InputForm.LIQUID ? 'droplet' : 'wheat'} title=${p.name} tag="Library"
      line=${[hd && (p.brand || '').trim(), categoryOf(p.category).label, p.npk ? `NPK ${p.npk}` : null].filter(Boolean).join(' · ')}
      extra=${[p.rate > 0 ? `Website rate ${num(p.rate, 3)} ${p.rateUnit}` : null, p.price > 0 && p.packSize > 0 ? `$${num(p.price, 2)} per ${num(p.packSize)} ${p.packUnit}` : null].filter(Boolean).join(' · ') || null}
      onClick=${() => setLibView(p)} onCopy=${() => copyToMine(p)} />`; }
  function waterList() {
    const list = desc(data.water);
    const rainOn = d => { const r = engine.day(d).rain; return r != null && r >= 0.5 ? `${num(r, 0)} mm rain that day` : null; };
    shown = pick(list);
    if (shown) detail = html`<${Detail} icon="droplets" title=${fmt.pretty(shown.date)} sub="Irrigation" notes=${shown.notes} photos=${shown.photos}
      rows=${[['Zone', zl(shown.zoneId)], ['Amount', `${num(shown.mm)} mm`], ['Rain', rainOn(shown.date)]]} onEdit=${() => edit(3, shown.id)} onDelete=${() => remove('water', shown, 'Irrigation log')} />`;
    return !list.length ? html`<${Empty} icon="droplets" title="No irrigation logged" text="Log irrigation in mm so the water balance on the home screen is accurate. Rainfall is added automatically." />`
      : groupLogs(list).map(g => html`<${DayCard} key=${g.key} icon="droplets" title=${fmt.pretty(g.date)}
          rows=${g.items.map(w => row('water', w, 'Irrigation log', { line: [`${num(w.mm)} mm irrigation`, rainOn(w.date)].filter(Boolean).join(' · '), extra: w.notes }))} />`);
  }
  return html`<div>
    <div class="tabs">${LOG_TABS.map(([id, l, ic]) => html`<button class=${'chip' + (tab === id ? ' on' : '')} aria-pressed=${tab === id} onClick=${() => setTab(id)}><${Icon} name=${ic} />${l}</button>`)}
      ${wide && FAB[tab] && html`<button class="btn add-log" onClick=${() => edit(tab, null)}><${Icon} name="plus" />${FAB[tab]}</button>`}</div>
    ${detail ? html`<div class=${'split' + (tab === 4 ? ' products' : ultra ? ' three' : '')}><div class=${'col' + (tab === 4 ? ' cards' : '')}>${body}</div><div class="split-side">${detail}</div>
        ${ultra && tab !== 4 && html`<div class="split-side"><${CalendarView} data=${data} all=${all} engine=${engine} zoneId=${zoneId} onLogPlan=${onLogPlan} onPlanInput=${onPlanInput} onWork=${onWork} slim /></div>`}</div>`
      : html`<div class=${tab === 5 ? '' : 'col'} style=${{ maxWidth: tab === 5 || (hd && tab === 6) ? 'none' : wide && tab === 6 ? '900px' : '760px', margin: '0 auto' }}>${body}</div>`}
    ${!wide && FAB[tab] && html`<${Fab} label=${FAB[tab]} onClick=${() => edit(tab, null)} />`}
    ${imp && (() => { const names = new Set(all.products.map(p => p.name.trim().toLowerCase().replace(/\s+/g, ' ')));
      const upd = imp.products.filter(p => names.has(p.name.trim().toLowerCase().replace(/\s+/g, ' '))).length;
      const brands = new Set(imp.products.map(p => p.brand).filter(Boolean)).size;
      return html`<${Modal} title="Import products" onClose=${() => setImp(null)} actions=${html`
        <button class="btn text" onClick=${() => setImp(null)}>Cancel</button><button class="btn text" onClick=${runImport}>Import</button>`}>
        <p><b>${imp.products.length}</b> products from <b>${brands}</b> brand${brands === 1 ? '' : 's'}: ${imp.products.length - upd} new, ${upd} will update products you already have (matched by name). Blank cells keep what the product already has.</p>
        ${imp.skipped > 0 && html`<p class="small muted">${imp.skipped} example row${imp.skipped === 1 ? '' : 's'} skipped.</p>`}
        ${imp.warnings.length > 0 && html`<div class="small muted"><div class="strong">Notes</div>${imp.warnings.slice(0, 12).map(w => html`<div>${w}</div>`)}${imp.warnings.length > 12 && html`<div>…and ${imp.warnings.length - 12} more</div>`}</div>`}
        <p class="small muted">Products sync to your other devices after import.</p>
      <//>`; })()}
    ${stockEdit && (stockEdit.bought ? html`<${BoughtMoreDialog} product=${stockEdit.p} onSave=${saveStock} onClose=${() => setStockEdit(null)} />`
      : html`<${StocktakeDialog} product=${stockEdit.p} all=${all} onSave=${saveStock} onClose=${() => setStockEdit(null)} />`)}
    ${libView && html`<${LibraryProductDialog} product=${libView} onCopy=${() => copyToMine(libView)} onClose=${() => setLibView(null)} />`}
  </div>`;
}
