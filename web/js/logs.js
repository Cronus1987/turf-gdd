import { fillText } from './clippings.js';
import { html, useState, Card, Icon, Empty, Bar, Confirm, PhotoStrip, Modal, toast } from './ui.js';
import { readProductFile, mergeProducts } from './importer.js';
import { showZoneNames, isRemovedZone, num, fmt, relDays, addDays, daysBetween, dowIndex, multiZone, zoneName, zoneList, forZone, ALL_ZONES, areaFor, categoryOf, InputForm, nPer100, inputCost, clamp01, sortProducts, searchProducts, mowPlan, targetHeight, currentZone, mowFrequencyText, stockOf, shedList, StockStatus } from './engine.js';
import { jobDates, cycleOnCard, duesOnCard } from './today.js';
import { update, state } from './store.js';
import { visibleLibrary, findProduct, copyOfLibrary } from './library.js';
import { LibraryProductDialog } from './dialogs.js';
import { StockTag, stockLine, BoughtMoreDialog, StocktakeDialog } from './stock.js';
import { COLORS, ZONE_COLORS } from './home.js';
import { ReportButton } from './reportui.js';
import { PlannerView } from './planner.js';
import { planKind, planEnd, planDate, matchEntry, localNow } from './engine.js';

export const LOG_TABS = [[5, 'Calendar', 'calendar-days'], [6, 'Planner', 'calendar-range'], [0, 'PGR', 'flower-2'], [1, 'Mowing', 'scissors'], [2, 'Inputs', 'flask-conical'], [3, 'Water', 'droplets'], [4, 'Products', 'package']];
const FAB = { 0: 'Log PGR', 1: 'Log mow', 2: 'Log input', 3: 'Log irrigation', 4: 'Add product' };

function LogCard({ icon, title, tag, stock, line, extra, photos, onClick, onDelete, onCopy, bottom }) {
  return html`<${Card}><div class="log" onClick=${onClick} style="cursor:pointer">
    <div class="ic"><${Icon} name=${icon} /></div>
    <div class="grow"><div class="strong">${title}${tag && html` <span class="lib-tag">${tag}</span>`}<${StockTag} status=${stock} /></div><div>${line}</div>${extra && html`<div class="small muted" style="white-space:pre-line">${extra}</div>`}</div>
    ${onDelete ? html`<button class="iconbtn" onClick=${e => { e.stopPropagation(); onDelete(); }} aria-label="Delete"><${Icon} name="trash-2" /></button>`
      : onCopy && html`<button class="iconbtn" onClick=${e => { e.stopPropagation(); onCopy(); }} aria-label="Copy to my products" title="Copy to my products"><${Icon} name="copy" /></button>`}</div>
    <${PhotoStrip} photos=${photos} />${bottom}<//>`;
}

const CAL = { primo: '#7B1FA2', mow: '#2E7D32', input: '#EF6C00', water: '#0288D1' };
// Zone tag for a calendar entry: name + the zone's Home gauge colour (null when there's only one zone).
function zoneTag(all, id) {
  if (!showZoneNames(all)) return null;
  if (id === ALL_ZONES || isRemovedZone(all, id)) return { name: zoneName(all, id), color: null };
  const i = zoneList(all).findIndex(z => z.id === id);
  return i < 0 ? null : { name: zoneList(all)[i].name, color: ZONE_COLORS[i % ZONE_COLORS.length] };
}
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
  // Predicted PGR reapply: one per zone in All areas, otherwise for the zone being viewed.
  const pred = data.allAreas ? zoneList(all) : [zoneList(all).find(z => z.id === zoneId) || currentZone(all)];
  pred.forEach(z => { const c = cycleOnCard(engine.cycle(forZone(all, z)), dates, z.id);
    if (c.predicted && c.predicted >= engine.today) add(c.predicted, { color: CAL.primo, text: c.moved ? 'PGR reapply (moved here)' : 'PGR reapply due (predicted)', planned: true, zone: zt(z.id) }); });
  duesOnCard(engine.activeDues(data), dates).forEach(d => { if (d.date) add(d.date, { color: CAL.input, text: `${d.entry.product} due`, planned: true, zone: zt(d.entry.zoneId) }); });
  // Season planner: items still to do (with Log it), and the PGR window opening and closing.
  (data.plan || []).forEach(p => {
    if (p.kind === 'PGR') {
      add(p.date, { color: CAL.primo, text: 'PGR window opens (planned)', planned: true, zone: zt(p.zoneId) });
      add(planEnd(p), { color: CAL.primo, text: 'PGR window closes (planned)', planned: true, zone: zt(p.zoneId) });
    } else {
      const due = planDate(engine, p).date, on = dates.get(`plan-${p.id}`);
      const d = on ? on.date : due; // no date = removed on the Today card
      if (d && !matchEntry(p, data.inputs, due)) add(d, { color: CAL.input, text: `Planned: ${planKind(p).label.toLowerCase()}${p.product ? ` (${p.product})` : ''}`, planned: true, zone: zt(p.zoneId), plan: p });
    }
  });
  return m;
}

function CalendarView({ data, all, engine, zoneId, onLogPlan }) {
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
    cells.push(html`<button class=${'c' + (d === sel ? ' sel' : '') + (d === engine.today ? ' today' : '')} onClick=${() => setSel(d)}>
      <span>${i}</span><span class="dots">${dots.map(e => html`<span class=${'dot' + (e.planned ? ' o' : '')} style=${{ background: e.color, borderColor: e.color }}></span>`)}</span></button>`);
  }
  const w = engine.day(sel);
  const list = ev.get(sel) || [];
  return html`<div class="grid two">
    <${Card}>
      <div class="row"><button class="iconbtn" onClick=${() => shift(-1)}><${Icon} name="chevron-left" /></button>
        <div class="grow center title" style="font-size:17px">${fmt.monthYear(month)}</div>
        <button class="iconbtn" onClick=${() => shift(1)}><${Icon} name="chevron-right" /></button></div>
      <div class="cal mt">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => html`<div class="h">${x}</div>`)}${cells}</div>
      <div class="legend mt">${[['PGR', CAL.primo], ['Mow', CAL.mow], ['Input', CAL.input], ['Irrigation', CAL.water]].map(([l, c]) => html`<span><span class="dot" style=${{ background: c, width: '8px', height: '8px' }}></span> ${l}</span>`)}
        <span><span class="dot o" style="width:8px;height:8px;border-color:var(--muted)"></span> Due / planned</span></div>
    <//>
    <${Card} title=${fmt.long(sel)}>
      ${!list.length && html`<p class="small muted">Nothing logged.</p>`}
      ${list.map(e => html`<div class="row" style="padding:4px 0"><span class=${'dot' + (e.planned ? ' o' : '')} style=${{ background: e.color, borderColor: e.color }}></span><span class="grow">${e.text}</span>${e.zone && html`<span class="ztag"><span class=${'dot' + (e.zone.color ? '' : ' o')} style=${{ background: e.zone.color, borderColor: 'var(--muted)' }}></span>${e.zone.name}</span>`}${e.plan && onLogPlan && html`<button class="btn text" onClick=${() => onLogPlan(e.plan)}>Log it</button>`}</div>
        <${PhotoStrip} photos=${e.photos} size=${56} />`)}
      ${w.tMax != null && html`<p class="tiny muted mt">Weather: ${num(w.tMin || 0, 0)}–${num(w.tMax, 0)}°C · ${num(w.gdd, 1)} GDD${(w.rain || 0) >= 0.5 ? ` · ${num(w.rain, 0)} mm rain` : ''}</p>`}
    <//>
  </div>`;
}

export function LogsScreen({ data, all, engine, zoneId, tab, setTab, edit, onReport, onLogPlan }) {
  const [del, setDel] = useState(null);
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
  const remove = (key, id, what) => setDel({ what, run: () => update(d => ({ ...d, [key]: d[key].filter(x => x.id !== id) })) });
  const desc = arr => [...arr].sort((a, b) => b.date.localeCompare(a.date));
  let body;
  if (tab === 5) body = html`<${CalendarView} data=${data} all=${all} engine=${engine} zoneId=${zoneId} onLogPlan=${onLogPlan} />`;
  else if (tab === 6) body = html`<${PlannerView} data=${data} all=${all} engine=${engine} zoneId=${zoneId} onLog=${onLogPlan} />`;
  else if (tab === 0) {
    const list = desc(data.primo);
    const yr = list.filter(p => p.date > addDays(engine.today, -365));
    const asc = [...list].reverse();
    const ze = engine.forSettings(data.settings); // this zone's grass model
    const ints = asc.slice(1).map((p, i) => ze.gddBetween(asc[i].date, addDays(p.date, -1)));
    body = !list.length ? html`<${Empty} icon="flower-2" title="No applications yet" text="Tap + to log your PGR application and rate." />` : html`
      <${Card} cls="sec"><div class="label">Last 12 months</div><div class="title" style="font-size:17px">${yr.length} applications · ${num(yr.reduce((a, p) => a + p.rateMlPer100m2 * p.areaM2 / 100, 0), 0)} mL product used</div>
        ${ints.length > 0 && html`<div class="small">Average interval ${num(ints.reduce((a, b) => a + b, 0) / ints.length, 0)} GDD (target ${num(data.settings.reapplyGdd)})</div>`}<//>
      ${list.map((p, i) => { const prev = list[i + 1]; const iv = prev ? ze.gddBetween(prev.date, addDays(p.date, -1)) : null;
        return html`<${LogCard} key=${p.id} icon="flower-2" title=${fmt.pretty(p.date)} photos=${p.photos}
          line=${`${num(p.rateMlPer100m2)} mL/100 m² over ${num(p.areaM2)} m² · ${num(p.rateMlPer100m2 * p.areaM2 / 100, 1)} mL product`}
          extra=${[zl(p.zoneId), iv != null ? `${num(iv, 0)} GDD after previous application` : null, p.notes || null].filter(Boolean).join('\n') || null}
          onClick=${() => edit(0, p.id)} onDelete=${() => remove('primo', p.id, 'this application')} />`; })}`;
  } else if (tab === 1) {
    const list = desc(data.mows);
    const l30 = list.filter(m => m.date > addDays(engine.today, -30));
    const gaps = list.slice(0, 11).slice(1).map((m, i) => daysBetween(m.date, list[i].date));
    const guide = data.allAreas || !engine.hasWeather ? null
      : mowPlan(engine, data, targetHeight(all, zoneList(all).find(z => z.id === zoneId) || currentZone(all)));
    body = !list.length ? html`<${Empty} icon="scissors" title="No mows logged" text="Tap + to record when you mowed and the height of cut." />` : html`
      <${Card} cls="sec"><div class="label">Last 30 days</div><div class="title" style="font-size:17px">${l30.length} mows${l30.length ? ` · avg height ${num(l30.reduce((a, m) => a + m.heightMm, 0) / l30.length, 1)} mm` : ''}</div>
        ${gaps.length > 0 && html`<div class="small">Typical gap ${num(gaps.reduce((a, b) => a + b, 0) / gaps.length, 1)} days between mows</div>`}
        ${guide && html`<div class="small">Guide right now: ${mowFrequencyText(guide.intervalDays)} at ${num(guide.targetMm, 0)} mm${guide.intervalDays != null && guide.intervalDays <= 21 ? ` (a gap of about ${num(guide.intervalDays, 0)} days)` : ''}</div>`}<//>
      ${list.map(m => html`<${LogCard} key=${m.id} icon="scissors" title=${fmt.pretty(m.date)} photos=${m.photos}
        line=${`${num(m.heightMm)} mm · ${m.catcher != null ? fillText(m.catcher) : `clippings ${m.clippingsCollected ? 'collected' : 'returned'}`}`}
        extra=${[zl(m.zoneId), m.notes || null].filter(Boolean).join(' · ') || null}
        onClick=${() => edit(1, m.id)} onDelete=${() => remove('mows', m.id, 'this mow')} />`)}`;
  } else if (tab === 2) {
    const list = desc(data.inputs);
    const active = new Map(duesOnCard(engine.activeDues(data), cardDates(all)).map(d => [d.entry.id, d]));
    const nb = engine.nBudget(data);
    const yAgo = addDays(engine.today, -365);
    const spend = data.inputs.filter(e => e.date > yAgo).reduce((a, e) => a + (inputCost(e, productOf(e.productId), areaFor(all, e.zoneId ?? 0)) || 0), 0)
      + (data.settings.primoPricePerL > 0 ? data.primo.filter(p => p.date > yAgo).reduce((a, p) => a + p.rateMlPer100m2 * p.areaM2 / 100 / 1000 * data.settings.primoPricePerL, 0) : 0);
    const toggle = id => update(d => ({ ...d, inputs: d.inputs.map(e => (e.id === id ? { ...e, reminderDone: !e.reminderDone } : e)) }));
    body = !list.length ? html`<${Empty} icon="flask-conical" title="No inputs logged" text="Tap + to log fertiliser, wetting agents, herbicides and amendments, with optional reminders." />` : html`
      <${Card} cls="sec"><div class="label">This season</div><div class="title" style="font-size:17px">${num(nb.applied, 2)} of ${num(nb.target, 2)} kg N/100 m² · ${nb.status}</div>
        ${spend > 0 && html`<div class="small">Spend in the last 12 months: $${num(spend, 2)}</div>`}
        ${nb.missingNpk > 0 && html`<div class="small">${nb.missingNpk} fertiliser entr${nb.missingNpk === 1 ? 'y has' : 'ies have'} no NPK, so ${nb.missingNpk === 1 ? "it isn't" : "they aren't"} counted</div>`}<//>
      ${list.map(e => {
        const due = active.get(e.id); const area = areaFor(all, e.zoneId ?? 0);
        const n = nPer100(e, area); const cost = inputCost(e, productOf(e.productId), area);
        const over = due && due.date && due.date <= engine.today;
        const bottom = due ? html`<div class="row mt"><div class="grow"><${Bar} thin frac=${clamp01(due.progress)} color=${over ? COLORS.danger : null} />
            <div class="tiny mt" style=${{ color: over ? COLORS.danger : 'var(--muted)' }}>${!due.date ? '' : over ? 'Due now · ' : `${due.moved ? 'Moved to' : due.skipped ? 'Skipped this time, next' : 'Next:'} ${fmt.pretty(due.date)} (${relDays(due.date, engine.today)}) · `}${due.basis}</div></div>
            <button class="btn text" onClick=${() => toggle(e.id)}>Dismiss</button></div>`
          : e.reminderDone ? html`<div class="row"><span class="tiny muted grow">Reminder dismissed</span><button class="btn text" onClick=${() => toggle(e.id)}>Restore</button></div>` : null;
        return html`<${LogCard} key=${e.id} icon=${e.form === InputForm.LIQUID ? 'droplet' : 'wheat'} title=${e.product} photos=${e.photos} bottom=${bottom}
          line=${`${fmt.pretty(e.date)} · ${num(e.rate, 3)} ${e.rateUnit} · ${(e.form || '').toLowerCase()}`}
          extra=${[zl(e.zoneId), categoryOf(e.category).label, e.npk ? `NPK ${e.npk}` : null, n != null ? `${num(n, 3)} kg N/100 m²` : null, cost != null ? `$${num(cost, 2)}` : null, e.notes || null].filter(Boolean).join(' · ')}
          onClick=${() => edit(2, e.id)} onDelete=${() => remove('inputs', e.id, 'this entry')} />`; })}`;
  } else if (tab === 4) {
    const shed = shedList(all);
    const only = shedOnly && shed.length > 0;
    const shared = only ? [] : visibleLibrary(all.products, library);
    const order = new Map(shed.map(([p], i) => [p.id, i]));
    const list = only ? searchProducts(shed.map(x => x[0]), pq).sort((a, b) => order.get(a.id) - order.get(b.id)) : searchProducts(all.products, pq);
    const low = shed.filter(x => x[1].status !== StockStatus.OK).length;
    const shedFilter = shed.length > 0 && html`<div class="row wrap" key="shed" style="gap:8px;align-items:center">
      <button class=${'chip' + (!only ? ' on' : '')} onClick=${() => setShedOnly(false)}>All products</button>
      <button class=${'chip' + (only ? ' on' : '')} onClick=${() => setShedOnly(true)}><${Icon} name="package" />In the shed (${shed.length})</button>
      ${low > 0 && html`<span class="small stock-bad strong">${low} low</span>`}</div>`;
    const libList = searchProducts(shared, pq);
    const total = all.products.length + shared.length;
    const searchBox = total > 0 && html`<label class="field"><div class="search-in"><${Icon} name="search" />
      <input type="search" value=${pq} placeholder=${`Search ${total} products`} autocomplete="off" onInput=${e => setPq(e.target.value)} /></div></label>`;
    const grouped = (items, card, pre) => { const showBrands = items.some(p => (p.brand || '').trim()); let lastBrand = null;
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
  function productCard(p) { const used = all.inputs.filter(e => e.productId === p.id).length;
        const st = stockOf(p, all);
        const stop = f => e => { e.stopPropagation(); f(); };
        const bottom = html`<div class=${'small' + (st && st.status !== StockStatus.OK ? ' stock-bad' : st ? '' : ' muted')} style="margin-top:6px">
            ${st ? stockLine(p, st) + (String(all.settings.pgrProductId) === String(p.id) ? ' · PGR' : '') : 'Stock not tracked'}</div>
          <div class="stock-row">${st && html`<button class="chip" onClick=${stop(() => setStockEdit({ p, bought: true }))}><${Icon} name="plus" />Bought more</button>`}
            <button class="chip" onClick=${stop(() => setStockEdit({ p, bought: false }))}><${Icon} name="package" />${st ? 'Stocktake' : 'Track stock'}</button></div>`;
        return html`<${LogCard} key=${p.id} icon=${p.form === InputForm.LIQUID ? 'droplet' : 'wheat'} title=${p.name} stock=${st && st.status} bottom=${bottom}
          tag=${p.libraryId && Number(p.rate) === Number(p.libraryRate) && p.rateUnit === p.libraryRateUnit ? 'Check label' : null}
          line=${[categoryOf(p.category).label, p.npk ? `NPK ${p.npk}` : null].filter(Boolean).join(' · ')}
          extra=${[p.rate > 0 ? `Usual rate ${num(p.rate, 3)} ${p.rateUnit}` : null, p.price > 0 && p.packSize > 0 ? `$${num(p.price, 2)} per ${num(p.packSize)} ${p.packUnit}` : null, used ? `Used ${used} time${used === 1 ? '' : 's'}` : null].filter(Boolean).join(' · ') || null}
          onClick=${() => edit(4, p.id)} onDelete=${() => setDel({ what: 'this product', run: () => update(d => ({ ...d, products: d.products.filter(x => x.id !== p.id) })) })} />`; }
  function libraryCard(p) {
    return html`<${LogCard} key=${'lib-' + p.id} icon=${p.form === InputForm.LIQUID ? 'droplet' : 'wheat'} title=${p.name} tag="Library"
      line=${[categoryOf(p.category).label, p.npk ? `NPK ${p.npk}` : null].filter(Boolean).join(' · ')}
      extra=${[p.rate > 0 ? `Website rate ${num(p.rate, 3)} ${p.rateUnit}` : null, p.price > 0 && p.packSize > 0 ? `$${num(p.price, 2)} per ${num(p.packSize)} ${p.packUnit}` : null].filter(Boolean).join(' · ') || null}
      onClick=${() => setLibView(p)} onCopy=${() => copyToMine(p)} />`; }
  function waterList() {
    const list = desc(data.water);
    return !list.length ? html`<${Empty} icon="droplets" title="No irrigation logged" text="Log irrigation in mm so the water balance on the home screen is accurate. Rainfall is added automatically." />`
      : list.map(w => { const rain = engine.day(w.date).rain;
        return html`<${LogCard} key=${w.id} icon="droplets" title=${fmt.pretty(w.date)} photos=${w.photos}
          line=${`${num(w.mm)} mm irrigation${rain != null && rain >= 0.5 ? ` · ${num(rain, 0)} mm rain that day` : ''}`}
          extra=${[zl(w.zoneId), w.notes || null].filter(Boolean).join(' · ') || null}
          onClick=${() => edit(3, w.id)} onDelete=${() => remove('water', w.id, 'this entry')} />`; });
  }
  return html`<div>
    ${onReport && html`<${ReportButton} onClick=${onReport} />`}
    <div class="tabs">${LOG_TABS.map(([id, l, ic]) => html`<button class=${'chip' + (tab === id ? ' on' : '')} onClick=${() => setTab(id)}><${Icon} name=${ic} />${l}</button>`)}</div>
    <div class=${tab === 5 ? '' : 'col'} style=${{ maxWidth: tab === 5 ? 'none' : '760px', margin: '0 auto' }}>${body}</div>
    ${tab !== 5 && tab !== 6 && html`<button class="btn fab" onClick=${() => edit(tab, null)}><${Icon} name="plus" />${FAB[tab]}</button>`}
    ${imp && (() => { const names = new Set(all.products.map(p => p.name.trim().toLowerCase().replace(/\s+/g, ' ')));
      const upd = imp.products.filter(p => names.has(p.name.trim().toLowerCase().replace(/\s+/g, ' '))).length;
      const brands = new Set(imp.products.map(p => p.brand).filter(Boolean)).size;
      return html`<${Modal} title="Import products" onClose=${() => setImp(null)} actions=${html`
        <button class="btn text" onClick=${() => setImp(null)}>Cancel</button><button class="btn text" onClick=${runImport}>Import</button>`}>
        <p><b>${imp.products.length}</b> products from <b>${brands}</b> brand${brands === 1 ? '' : 's'}: ${imp.products.length - upd} new, ${upd} will update products you already have (matched by name).</p>
        ${imp.skipped > 0 && html`<p class="small muted">${imp.skipped} example row${imp.skipped === 1 ? '' : 's'} skipped.</p>`}
        ${imp.warnings.length > 0 && html`<div class="small muted"><div class="strong">Notes</div>${imp.warnings.slice(0, 12).map(w => html`<div>${w}</div>`)}${imp.warnings.length > 12 && html`<div>…and ${imp.warnings.length - 12} more</div>`}</div>`}
        <p class="small muted">Products sync to your other devices after import.</p>
      <//>`; })()}
    ${stockEdit && (stockEdit.bought ? html`<${BoughtMoreDialog} product=${stockEdit.p} onSave=${saveStock} onClose=${() => setStockEdit(null)} />`
      : html`<${StocktakeDialog} product=${stockEdit.p} all=${all} onSave=${saveStock} onClose=${() => setStockEdit(null)} />`)}
    ${libView && html`<${LibraryProductDialog} product=${libView} onCopy=${() => copyToMine(libView)} onClose=${() => setLibView(null)} />`}
    ${del && html`<${Confirm} title="Delete?" text=${`Delete ${del.what}? This can't be undone.`} onOk=${del.run} onClose=${() => setDel(null)} />`}
  </div>`;
}
