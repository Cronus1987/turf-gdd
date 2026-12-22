import { html, useState, EntryDialog, NumberField, TextField, TextArea, DateField, Select, Segments, PhotoEditor, parseNum, Modal, Icon } from './ui.js';
import { num, newId, ALL_ZONES, zoneList, zoneName, multiZone, currentZone, areaFor, InputForm, ReminderMode, CATEGORIES, categoryOf, RATE_UNITS, sortProducts, productLabel, searchProducts, parseN, productKgPer100, inputCost, productNeeded, fmtAmount, MODEL_PRESETS, presetOf, zoneModel, mowProfile, targetHeight, mowRangeText } from './engine.js';
import { today } from './store.js';
import { SOILS, soilOf, WATER_DOW } from './irrigation.js';
import { visibleLibrary, needsLabelCheck } from './library.js';
import { StockAfterLine } from './stock.js';
import { stockOf, oneApplication, stocktake, fmt } from './engine.js';
import { FillFields } from './clipui.js';
import { mowsFrom } from './clippings.js';
import { MeasureMap } from './measure.js';
import { mapCovers } from './mapmath.js';
import { StressLogWarning } from './alerts.js';
import { Hold, Stress, inputsFrom } from './engine.js';

/** Bright amber banner shown whenever a rate comes from a brand's website (shared library products). */
export function LabelWarning() {
  return html`<div class="label-warn" role="alert"><${Icon} name="triangle-alert" /><div><b>Check the product label before applying.</b>
    This rate is from the brand's website. The label rate is the one that applies to your turf and situation.</div></div>`;
}

const defaultZone = (all, zone) => (!multiZone(all) ? ALL_ZONES : zone ?? currentZone(all).id);
function ZoneField({ all, zoneId, onChange }) {
  if (!multiZone(all)) return null;
  const ids = [ALL_ZONES, ...zoneList(all).map(z => z.id)];
  if (!ids.includes(zoneId)) ids.push(zoneId); // an old log of a deleted zone
  return html`<${Select} label="Zone" options=${ids} value=${zoneId} display=${id => zoneName(all, id)} onChange=${onChange} />`;
}
const modeLabel = m => (m === ReminderMode.NONE ? 'None' : m === ReminderMode.MANUAL ? 'Manual' : 'Auto');

export function PrimoDialog({ initial, all, wx, zone, settings, lastRate, onSave, onClose }) {
  const [date, setDate] = useState(initial ? initial.date : today());
  const [zoneId, setZone] = useState(initial ? initial.zoneId ?? 0 : defaultZone(all, zone));
  const def = initial ? initial.rateMlPer100m2 : lastRate ?? (settings.defaultRateMl > 0 ? settings.defaultRateMl : null);
  const [rate, setRate] = useState(def != null ? num(def, 3) : '');
  const [area, setArea] = useState(num(initial ? initial.areaM2 : areaFor(all, zoneId)));
  const [notes, setNotes] = useState(initial ? initial.notes || '' : '');
  const [photos, setPhotos] = useState(initial ? initial.photos || [] : []);
  const r = parseNum(rate), a = parseNum(area);
  const ok = r != null && r > 0 && a != null && a > 0;
  const [entryId] = useState(() => (initial ? initial.id : newId()));
  const pgr = all.settings.pgrProductId ? all.products.find(p => String(p.id) === String(all.settings.pgrProductId)) : null;
  return html`<${EntryDialog} title=${initial ? 'Edit application' : 'Log PGR'} canSave=${ok} onClose=${onClose}
    onSave=${() => onSave({ id: entryId, date, rateMlPer100m2: r, areaM2: a, notes: notes.trim(), zoneId, photos })}>
    <${DateField} label="Date applied" value=${date} onInput=${setDate} />
    ${!initial && html`<${StressLogWarning} all=${all} wx=${wx} zoneId=${zoneId} date=${date} hold=${Hold.PGR} />`}
    <${ZoneField} all=${all} zoneId=${zoneId} onChange=${z => { setZone(z); setArea(num(areaFor(all, z))); }} />
    <${NumberField} label="Rate" value=${rate} onInput=${setRate} suffix="mL / 100 m²" />
    <${NumberField} label="Area treated" value=${area} onInput=${setArea} suffix="m²" />
    ${ok && html`<div class="card sec"><div class="strong">Product needed: ${num(r * a / 100, 2)} mL</div>
      <div class="small">= ${num(r / 10, 3)} L/ha · ${num(r / 10 * settings.primoConcGPerL, 1)} g a.i./ha (at ${num(settings.primoConcGPerL)} g/L)</div>
      ${settings.primoPricePerL > 0 && html`<div class="small">Cost ≈ $${num(r * a / 100 / 1000 * settings.primoPricePerL, 2)}</div>`}</div>`}
    ${ok && pgr && html`<${StockAfterLine} product=${pgr} before=${all} countedIn="mL"
      after=${{ ...all, primo: [...all.primo.filter(x => x.id !== entryId), { id: entryId, date, rateMlPer100m2: r, areaM2: a, zoneId }] }} />`}
    <${TextArea} label="Notes (water volume, tank mix…)" value=${notes} onInput=${setNotes} />
    <${PhotoEditor} photos=${photos} onChange=${setPhotos} />
    <p class="tiny muted">Always check the product label for the registered rate for your turf and situation.</p>
  <//>`;
}

export function MowDialog({ initial, all, zone, zones, defaultHeight, onSave, onClose }) {
  const [date, setDate] = useState(initial ? initial.date : today());
  const [zoneId, setZone] = useState(initial ? initial.zoneId ?? 0 : defaultZone(all, zone));
  const [height, setHeight] = useState(num(initial ? initial.heightMm : defaultHeight));
  const [clip, setClip] = useState(initial ? !!initial.clippingsCollected : true);
  const [notes, setNotes] = useState(initial ? initial.notes || '' : '');
  const [photos, setPhotos] = useState(initial ? initial.photos || [] : []);
  const [fills, setFills] = useState(initial && initial.catcher != null ? { [initial.zoneId ?? 0]: initial.catcher } : {});
  const h = parseNum(height);
  const job = !initial && zones && zones.length > 1 && zoneId === zone; // a job on the Today card for several zones
  const each = job ? zones : zoneId === ALL_ZONES && multiZone(all) ? zoneList(all).map(z => z.id) : [zoneId];
  const ask = clip && (all.settings.askCatcher || (initial && initial.catcher != null));
  const filled = ask && each.some(id => fills[id] != null);
  const save = () => { const m = { id: initial ? initial.id : newId(), date, heightMm: h, clippingsCollected: clip, notes: notes.trim(), zoneId, photos };
    // One log per zone when the zones have their own catcher fill.
    onSave(mowsFrom(m, job || filled ? each : [zoneId], ask ? fills : {}, (initial && initial.catcherL) || all.settings.catcherL)); };
  return html`<${EntryDialog} title=${initial ? 'Edit mow' : 'Log mow'} canSave=${h != null && h > 0} onClose=${onClose}
    onSave=${save}>
    <${DateField} label="Date mowed" value=${date} onInput=${setDate} />
    ${zones && zones.length > 1 && zoneId === zone
      ? html`<${JobZones} all=${all} zones=${zones} onChange=${() => setZone(ALL_ZONES)} />`
      : html`<${ZoneField} all=${all} zoneId=${zoneId} onChange=${setZone} />`}
    <${NumberField} label="Height of cut" value=${height} onInput=${setHeight} suffix="mm" />
    ${(() => { const zn = zoneList(all).find(x => x.id === zoneId) || currentZone(all);
      const mp = mowProfile(multiZone(all) ? zoneModel(all.settings, zn) : all.settings);
      return html`<p class="tiny muted">Suggested ${num(targetHeight(all, zn), 0)} mm (${mp.grass.toLowerCase()} guide ${mowRangeText(mp)}). Take off no more than a third of the leaf at once.</p>`; })()}
    <label class="switch"><div class="grow">Clippings collected</div><input type="checkbox" checked=${clip} onChange=${e => setClip(e.target.checked)} /></label>
    ${ask && html`<${FillFields} all=${all} ids=${each} fills=${fills} onChange=${setFills} />`}
    <${TextArea} label="Notes" value=${notes} onInput=${setNotes} />
    <${PhotoEditor} photos=${photos} onChange=${setPhotos} />
  <//>`;
}

function JobZones({ all, zones, onChange }) {
  return html`<div class="row"><div class="grow small">Logs ${zones.map(id => zoneName(all, id)).join(' and ')}</div><button class="btn text" onClick=${onChange}>Change</button></div>`;
}

/** The zones an entry covers: every zone for "All zones", else the one picked. */
const zonesFor = (all, zoneId) => zoneId === ALL_ZONES ? zoneList(all)
  : [zoneList(all).find(z => z.id === zoneId) || { name: zoneName(all, zoneId), areaM2: areaFor(all, zoneId) }];

/** Product needed per zone and in total, from the rate and zone areas. */
function NeededBox({ need }) {
  if (!need) return null;
  const amt = q => fmtAmount(q, need.measure);
  const packs = need.packs != null && html`<div class="small">≈ ${need.packs < 1 ? `${num(need.packs, 2)} of a ${num(need.packSize)} ${need.measure} pack` : `${num(need.packs, 1)} packs of ${num(need.packSize)} ${need.measure}`}</div>`;
  if (need.rows.length === 1) {
    const z = need.rows[0];
    return html`<div class="card sec"><div class="strong">Product needed for ${z.name} (${num(z.areaM2, 0)} m²): ${amt(z.qty)}</div>${packs}</div>`;
  }
  const costs = need.total.cost != null;
  const row = (label, area, qty, cost, bold) => html`<tr class=${bold ? 'strong' : ''}><td>${label}</td><td class="r">${num(area, 0)} m²</td><td class="r">${amt(qty)}</td>${costs && html`<td class="r">$${cost.toFixed(2)}</td>`}</tr>`;
  return html`<div class="card sec"><div class="strong">Product needed</div>
    <table class="need"><tbody>${need.rows.map(z => row(z.name, z.areaM2, z.qty, z.cost))}${row('Total', need.total.areaM2, need.total.qty, need.total.cost, true)}</tbody></table>${packs}</div>`;
}

/** zones = the zones a job on the Today card covers, when that is part of the lawn; it logs one entry for each unless the zone is changed. */
export function InputDialog({ initial, all, wx, zone, zones: jobZones, library = [], recent, onSave, onClose, title }) {
  const [date, setDate] = useState(initial ? initial.date : today());
  const [zoneId, setZone] = useState(initial ? initial.zoneId ?? 0 : defaultZone(all, zone));
  const [productId, setProductId] = useState(initial ? initial.productId || 0 : 0);
  const [form, setForm] = useState(initial ? initial.form || InputForm.GRANULAR : InputForm.GRANULAR);
  const [category, setCategory] = useState(categoryOf(initial ? initial.category : 'FERT_GRANULAR'));
  const [product, setProduct] = useState(initial ? initial.product : '');
  const [rate, setRate] = useState(initial && !(title && !initial.rate) ? num(initial.rate, 3) : ''); // a planned item with no rate starts blank
  const [unit, setUnit] = useState(initial ? initial.rateUnit || 'g/m²' : 'g/m²');
  const [npk, setNpk] = useState(initial ? initial.npk || '' : '');
  const [notes, setNotes] = useState(initial ? initial.notes || '' : '');
  const [mode, setMode] = useState(initial ? initial.reminderMode || ReminderMode.AUTO : ReminderMode.AUTO);
  const [interval, setInterval_] = useState(initial && initial.intervalDays > 0 ? String(initial.intervalDays) : '');
  const [photos, setPhotos] = useState(initial ? initial.photos || [] : []);
  const [saveLib, setSaveLib] = useState(false);
  const [entryId] = useState(() => (initial ? initial.id : newId()));
  const r = parseNum(rate); const iv = parseInt(interval, 10);
  const ok = product.trim() && r != null && r >= 0 && (mode !== ReminderMode.MANUAL || iv > 0);
  const choices = [...all.products, ...visibleLibrary(all.products, library)];
  const fromLib = productId ? library.find(p => String(p.id) === String(productId)) : null;
  const lib = productId ? choices.find(p => String(p.id) === String(productId)) || (fromLib ? { ...fromLib, lib: true } : undefined) : undefined;
  const fill = p => {
    setProductId(p.id || 0); setProduct(p.name || p.product); setForm(p.form); setCategory(categoryOf(p.category));
    if (p.rate > 0) setRate(num(p.rate, 3)); setUnit(p.rateUnit); setNpk(p.npk || ''); setMode(p.reminderMode);
    setInterval_(p.intervalDays > 0 ? String(p.intervalDays) : '');
  };
  const job = jobZones && jobZones.length > 1 && zoneId === zone;
  // An edited log keeps the area it was made with, unless it moves to another zone.
  const kept = initial && initial.areaM2 > 0 && !job && zoneId === (initial.zoneId ?? 0) && all.inputs.some(x => x.id === initial.id) ? initial.areaM2 : 0;
  const area = kept || (job ? jobZones : [zoneId]).reduce((a, id) => a + areaFor(all, id), 0);
  const n = parseN(npk); const per = r != null ? productKgPer100(r, unit, area) : null;
  const isFert = category.name === 'FERT_GRANULAR' || category.name === 'FERT_LIQUID';
  const cost = lib && r != null ? inputCost({ rate: r, rateUnit: unit }, lib, area) : null;
  const save = () => {
    const np = saveLib && !lib ? { id: newId(), name: product.trim(), form, category: category.name, npk: npk.trim(), rate: r, rateUnit: unit, price: 0, packSize: 0,
      packUnit: form === InputForm.LIQUID ? 'L' : 'kg', reminderMode: mode, intervalDays: iv > 0 ? iv : 0, notes: '' } : null;
    const e = { id: entryId, date, form, category: category.name, product: product.trim(), rate: r, rateUnit: unit, npk: npk.trim(), notes: notes.trim(),
      reminderMode: mode, intervalDays: iv > 0 ? iv : 0, reminderDone: initial ? !!initial.reminderDone : false, zoneId, photos, areaM2: area, productId: np ? np.id : productId };
    onSave(job ? inputsFrom(all, e, jobZones) : [e], np);
  };
  return html`<${EntryDialog} title=${title || (initial ? 'Edit entry' : 'Log fertiliser / amendment')} canSave=${!!ok} onSave=${save} onClose=${onClose}>
    ${choices.length ? html`<${ProductSearch} products=${choices} selected=${lib} onPick=${fill} onClear=${() => setProductId(0)} />`
      : html`<p class="small muted">Your product library is empty. Add products in Logs > Products (or import a spreadsheet there) to pick them here.</p>`}
    ${needsLabelCheck(lib) && html`<${LabelWarning} />`}
    ${!choices.length && !initial && recent.length > 0 && html`<div><div class="label muted mb">Repeat a previous product</div><div class="row wrap">
        ${recent.slice(0, 6).map(p => html`<button class="chip" onClick=${() => fill({ ...p, id: 0 })}>${p.product}</button>`)}</div></div>`}
    <${DateField} label="Date applied" value=${date} onInput=${setDate} />
    ${!initial && html`<${StressLogWarning} all=${all} wx=${wx} zoneId=${zoneId} date=${date} hold=${Stress.holdOf(category.name, form)} />`}
    ${job ? html`<${JobZones} all=${all} zones=${jobZones} onChange=${() => setZone(ALL_ZONES)} />` : html`<${ZoneField} all=${all} zoneId=${zoneId} onChange=${setZone} />`}
    <${Segments} options=${InputForm.all} value=${form} onChange=${f => { setForm(f); if (f === InputForm.LIQUID && unit.startsWith('g')) setUnit('mL/100 m²'); }} />
    <${Select} label="Type" options=${CATEGORIES} value=${category} display=${c => c.label} onChange=${setCategory} />
    <${TextField} label="Product name" value=${product} onInput=${v => { setProduct(v); if (lib && v !== lib.name) setProductId(0); }} />
    <div class="row top"><${NumberField} label="Rate" value=${rate} onInput=${setRate} /><${Select} label="Unit" options=${RATE_UNITS} value=${unit} onChange=${setUnit} /></div>
    <${TextField} label="Analysis / NPK, e.g. 32-0-5" value=${npk} onInput=${setNpk}
      supporting=${n != null && per != null ? `≈ ${num(per * n / 100, 3)} kg N per 100 m²${form === InputForm.LIQUID ? ' (assumes ~1 kg/L)' : ''}` : isFert ? 'Add the N figure to count it in your nitrogen budget' : null} />
    <${NeededBox} need=${r != null ? productNeeded(r, unit, kept ? [{ name: zoneName(all, zoneId), areaM2: kept }] : job ? jobZones.flatMap(id => zonesFor(all, id)) : zonesFor(all, zoneId), lib) : null} />
    ${cost != null && html`<div class="small" style="color:var(--primary)">Cost ≈ $${num(cost, 2)}</div>`}
    ${(() => { const own = productId && r != null ? all.products.find(p => String(p.id) === String(productId)) : null;
      return own && html`<${StockAfterLine} product=${own} before=${all} countedIn=${unit}
        after=${{ ...all, inputs: [...all.inputs.filter(x => x.id !== entryId), { id: entryId, date, rate: r, rateUnit: unit, zoneId, areaM2: area, productId: own.id }] }} />`; })()}
    <${TextArea} label="Notes" value=${notes} onInput=${setNotes} />
    <${PhotoEditor} photos=${photos} onChange=${setPhotos} />
    <hr /><div class="strong">Reminder to reapply</div>
    <${Segments} options=${[ReminderMode.NONE, ReminderMode.MANUAL, ReminderMode.AUTO]} value=${mode} onChange=${setMode} labels=${modeLabel} />
    ${mode === ReminderMode.MANUAL && html`<${NumberField} label="Remind me after" value=${interval} onInput=${v => setInterval_(v.replace(/\D/g, ''))} suffix="days" decimal=${false} />`}
    ${mode === ReminderMode.AUTO && html`<p class="small muted">${category.why}</p>
      <p class="tiny muted">Auto mode uses your local temperatures: in hot weather the reminder comes sooner, in cool weather later.</p>
      <${NumberField} label="Max days (optional override)" value=${interval} onInput=${v => setInterval_(v.replace(/\D/g, ''))} suffix="days" decimal=${false} supporting=${`Leave blank for ${category.autoMaxDays} days`} />`}
    ${!lib && !initial && html`<label class="switch"><div class="grow">Save to my products</div><input type="checkbox" checked=${saveLib} onChange=${e => setSaveLib(e.target.checked)} /></label>`}
  <//>`;
}

export function WaterDialog({ initial, all, zone, onSave, onClose }) {
  const [date, setDate] = useState(initial ? initial.date : today());
  const [zoneId, setZone] = useState(initial ? initial.zoneId ?? 0 : defaultZone(all, zone));
  const [mm, setMm] = useState(initial ? num(initial.mm) : '');
  const [notes, setNotes] = useState(initial ? initial.notes || '' : '');
  const [photos, setPhotos] = useState(initial ? initial.photos || [] : []);
  const v = parseNum(mm);
  return html`<${EntryDialog} title=${initial ? 'Edit irrigation' : 'Log irrigation'} canSave=${v != null && v > 0} onClose=${onClose}
    onSave=${() => onSave({ id: initial ? initial.id : newId(), date, mm: v, notes: notes.trim(), zoneId, photos,
      areaM2: initial && zoneId === (initial.zoneId ?? 0) && initial.areaM2 > 0 ? initial.areaM2 : areaFor(all, zoneId) })}>
    <${DateField} label="Date" value=${date} onInput=${setDate} />
    <${ZoneField} all=${all} zoneId=${zoneId} onChange=${setZone} />
    <${NumberField} label="Amount applied" value=${mm} onInput=${setMm} suffix="mm" supporting="Tip: put a few tuna cans out while watering to measure mm" />
    <${TextArea} label="Notes" value=${notes} onInput=${setNotes} />
    <${PhotoEditor} photos=${photos} onChange=${setPhotos} />
  <//>`;
}

export function ProductDialog({ initial, all, onSave, onClose }) {
  const i = initial || {};
  const [name, setName] = useState(i.name || '');
  const [brand, setBrand] = useState(i.brand || '');
  const [form, setForm] = useState(i.form || InputForm.GRANULAR);
  const [category, setCategory] = useState(categoryOf(i.category || 'FERT_GRANULAR'));
  const [npk, setNpk] = useState(i.npk || '');
  const [rate, setRate] = useState(i.rate > 0 ? num(i.rate, 3) : '');
  const [unit, setUnit] = useState(i.rateUnit || 'g/m²');
  const [price, setPrice] = useState(i.price > 0 ? num(i.price, 2) : '');
  const [pack, setPack] = useState(i.packSize > 0 ? num(i.packSize, 3) : '');
  const [packUnit, setPackUnit] = useState(i.packUnit || 'kg');
  const [mode, setMode] = useState(i.reminderMode || ReminderMode.AUTO);
  const [interval, setInterval_] = useState(i.intervalDays > 0 ? String(i.intervalDays) : '');
  const [notes, setNotes] = useState(i.notes || '');
  const [stockNow] = useState(() => (initial ? stockOf(initial, all) : null));
  const stockStart = stockNow ? num(Math.max(0, stockNow.left), 3) : '';
  const [tracked, setTracked] = useState(!!i.stockTracked);
  const [stock, setStock] = useState(stockStart);
  const [warnAt, setWarnAt] = useState(i.lowStockAt > 0 ? num(i.lowStockAt, 3) : '');
  const [isPgr, setIsPgr] = useState(!!initial && String(all.settings.pgrProductId) === String(initial.id));
  const stockOk = !tracked || parseNum(stock) >= 0;
  const save = () => {
    let p = { id: initial ? initial.id : newId(), name: name.trim(), form, category: category.name, npk: npk.trim(), rate: parseNum(rate) || 0, rateUnit: unit,
      price: parseNum(price) || 0, packSize: parseNum(pack) || 0, packUnit, reminderMode: mode, intervalDays: parseInt(interval, 10) || 0, notes: notes.trim(), brand: brand.trim(),
      ...(i.libraryId ? { libraryId: i.libraryId, libraryRate: i.libraryRate, libraryRateUnit: i.libraryRateUnit } : {}),
      stockTracked: tracked, stockQty: i.stockQty || 0, stockDate: i.stockDate || '', stockAt: i.stockAt || 0, lowStockAt: parseNum(warnAt) > 0 ? parseNum(warnAt) : 0 };
    // A new amount (or a unit change) is a stocktake: logs from now on come off it.
    if (tracked && (stock !== stockStart || !i.stockTracked || (i.packUnit || 'kg') !== packUnit)) p = stocktake(p, parseNum(stock) || 0);
    onSave(p, isPgr && tracked);
  };
  const draft = { id: initial ? initial.id : -1, name, form, category: category.name, rate: parseNum(rate) || 0, rateUnit: unit, packUnit, stockTracked: true };
  const one = tracked ? oneApplication(draft, isPgr ? { ...all, settings: { ...all.settings, pgrProductId: draft.id } } : all) : null;
  return html`<${EntryDialog} title=${initial ? 'Edit product' : 'Add product'} canSave=${!!name.trim() && stockOk} onClose=${onClose} onSave=${save}>
    ${needsLabelCheck({ ...i, rate: parseNum(rate) || 0, rateUnit: unit }) && html`<${LabelWarning} />
      <p class="tiny muted" style="margin-top:-4px">Copied from the shared library. The warning goes away once you change the usual rate to the one on your label.</p>`}
    <${TextField} label="Product name" value=${name} onInput=${setName} />
    <${TextField} label="Brand / maker (optional)" value=${brand} onInput=${setBrand} />
    <${Segments} options=${InputForm.all} value=${form} onChange=${f => { setForm(f); setPackUnit(f === InputForm.LIQUID ? 'L' : 'kg'); if (f === InputForm.LIQUID && unit.startsWith('g')) setUnit('mL/100 m²'); }} />
    <${Select} label="Type" options=${CATEGORIES} value=${category} display=${c => c.label} onChange=${setCategory} />
    <${TextField} label="Analysis / NPK, e.g. 32-0-5" value=${npk} onInput=${setNpk} />
    <div class="row top"><${NumberField} label="Usual rate" value=${rate} onInput=${setRate} /><${Select} label="Unit" options=${RATE_UNITS} value=${unit} onChange=${setUnit} /></div>
    <div class="row top"><${NumberField} label="Price" value=${price} onInput=${setPrice} suffix="$" /><${NumberField} label="Pack size" value=${pack} onInput=${setPack} suffix=${packUnit} /></div>
    <div class="strong">Default reminder</div>
    <${Segments} options=${[ReminderMode.NONE, ReminderMode.MANUAL, ReminderMode.AUTO]} value=${mode} onChange=${setMode} labels=${modeLabel} />
    ${mode !== ReminderMode.NONE && html`<${NumberField} label=${mode === ReminderMode.MANUAL ? 'Every' : 'Max days (optional)'} value=${interval} onInput=${v => setInterval_(v.replace(/\D/g, ''))} suffix="days" decimal=${false} />`}
    <hr />
    <label class="switch"><div class="grow"><div class="strong">Stock in the shed</div><div class="small muted">Each log takes off what it used, and you're warned when it runs low.</div></div>
      <input type="checkbox" checked=${tracked} onChange=${e => setTracked(e.target.checked)} /></label>
    ${tracked && html`
      <div class="row top"><${NumberField} label="In stock" value=${stock} onInput=${setStock} suffix=${packUnit} /><${NumberField} label="Warn me below" value=${warnAt} onInput=${setWarnAt} suffix=${packUnit} /></div>
      <p class="small muted">${[!warnAt.trim() ? (one != null ? `Leave "Warn me below" blank to be warned when there's less than one application (${fmtAmount(one, packUnit)}).`
          : 'Leave "Warn me below" blank to be warned only when it runs out. Set a usual rate to warn at one application.') : null,
        i.stockTracked && i.stockDate ? `Last stocktake ${fmt.pretty(i.stockDate)}. Changing the amount starts a new stocktake.` : null].filter(Boolean).join(' ')}</p>
      <label class="switch"><div class="grow">This is my plant growth regulator (PGR logs take it off)</div><input type="checkbox" checked=${isPgr} onChange=${e => setIsPgr(e.target.checked)} /></label>
      ${isPgr && packUnit !== 'L' && html`<p class="small stock-bad">PGR logs are in mL, so set the form to Liquid to count it in L.</p>`}`}
    <${TextArea} label="Notes" value=${notes} onInput=${setNotes} />
  <//>`;
}

/** lawn = lawn settings (the default grass); showGrass = false for the only zone (a single lawn uses the GDD model card). */
export function ZoneDialog({ zone, lawn, showGrass = true, onSave, onClose }) {
  const [name, setName] = useState(zone.name);
  const [area, setArea] = useState(num(zone.areaM2));
  // null = lawn default
  const [grass, setGrass] = useState(zone.modelPreset ? presetOf(zone.modelPreset) : null);
  const own = zoneModel(lawn, zone);
  const [zBase, setZBase] = useState(num(own.baseTempC));
  const [zInt, setZInt] = useState(num(own.reapplyGdd));
  const [past, setPast] = useState(false);
  const a = parseNum(area);
  const zb = parseNum(zBase), zi = parseNum(zInt);
  const custom = grass && grass.id === 'custom';
  const customOk = !custom || (zb >= -5 && zb <= 20 && zi >= 20 && zi <= 2000);
  const [mow, setMow] = useState(zone.mowHeightMm ? num(zone.mowHeightMm) : '');
  const zm = mow.trim() ? parseNum(mow) : null;
  const mowOk = !mow.trim() || (zm >= 1 && zm <= 200);
  const mp = mowProfile(grass ? { ...lawn, modelPreset: grass.id, baseTempC: custom && zb != null ? zb : grass.base } : lawn);
  const [soil, setSoil] = useState(soilOf(zone.soil));
  const [rate, setRate] = useState(zone.sprinklerMmHr > 0 ? num(zone.sprinklerMmHr, 1) : '');
  const [days, setDays] = useState(zone.waterDays || []);
  const r = parseNum(rate);
  const [map, setMap] = useState(false);
  const [corners, setCorners] = useState([]);
  if (map) return html`<${MeasureMap} name=${name} place=${{ lat: lawn.latitude, lon: lawn.longitude }} corners=${corners} onClose=${() => setMap(false)}
    onUse=${(m2, c) => { setArea(num(m2)); setCorners(c); setMap(false); }} />`;
  const save = () => onSave({ ...zone, name: name.trim(), areaM2: a, modelPreset: grass ? grass.id : '',
    baseTempC: !grass ? null : custom ? zb : grass.base, reapplyGdd: !grass ? null : custom ? zi : grass.threshold, mowHeightMm: zm,
    soil: soil.id, sprinklerMmHr: r > 0 ? r : 0, waterDays: [...days].sort() }, past);
  return html`<${Modal} title=${zone.id ? 'Edit zone' : 'Add zone'} onClose=${onClose} actions=${html`
    <button class="btn text" onClick=${onClose}>Cancel</button>
    <button class="btn text" disabled=${!name.trim() || !(a > 0) || !customOk || !mowOk} onClick=${save}>Save</button>`}>
    <${TextField} label="Name" value=${name} onInput=${setName} />
    <${NumberField} label="Area" value=${area} onInput=${setArea} suffix="m²" />
    ${mapCovers(lawn.latitude, lawn.longitude) && html`<button class="btn tonal" onClick=${() => setMap(true)}><${Icon} name="map-pin" />Measure on the map</button>`}
    ${zone.id > 0 && a > 0 && a !== zone.areaM2 && html`<label class="switch"><div class="grow">Correct past logs too<div class="tiny muted">On if the old area was wrong. Off if the zone changed size, so old logs keep the area and amounts they had.</div></div>
      <input type="checkbox" checked=${past} onChange=${e => setPast(e.target.checked)} /></label>`}
    ${showGrass && html`<${Select} label="Grass type" options=${[null, ...MODEL_PRESETS]} value=${grass}
      display=${p => (p ? p.label : `Lawn default (${presetOf(lawn.modelPreset).short})`)} onChange=${setGrass} />
    ${custom && html`<div class="row top"><${NumberField} label="Base temp" value=${zBase} onInput=${setZBase} suffix="°C" />
      <${NumberField} label="Reapply at" value=${zInt} onInput=${setZInt} suffix="GDD" /></div>`}
    <p class="tiny muted">${(grass || presetOf(lawn.modelPreset)).note}</p>
    <${NumberField} label="Cut height" value=${mow} onInput=${setMow} suffix="mm" />
    <p class="tiny muted">For the mowing guide. Blank = ${!grass && lawn.mowHeightMm > 0 ? `lawn cut height (${num(lawn.mowHeightMm)} mm)` : `${mp.grass.toLowerCase()} guide (${mp.defaultMm} mm, range ${mowRangeText(mp)})`}.</p>`}
    <div class="label muted mt">Watering plan</div>
    <${Select} label="Soil" options=${SOILS} value=${soil} display=${x => x.label} onChange=${setSoil} />
    <p class="tiny muted">${soil.note}</p>
    <${NumberField} label="Sprinkler rate (optional)" value=${rate} onInput=${setRate} suffix="mm/h" supporting="Run the sprinkler 15 min into a few tuna cans, then multiply the mm by 4" />
    <div class="small">Watering days</div>
    <div class="chips">${WATER_DOW.map((d, i) => html`<button class=${'chip' + (days.includes(i) ? ' on' : '')} onClick=${() => setDays(days.includes(i) ? days.filter(x => x !== i) : [...days, i])}>${d}</button>`)}</div>
    <p class="tiny muted">${days.length ? 'Watering only goes on these days.' : 'None picked: any day.'} Use this for water restrictions or a set roster.</p>
  <//>`;
}

/** Type-to-search picker for the product library. */
export function ProductSearch({ products, selected, onPick, onClear }) {
  const [q, setQ] = useState('');
  if (selected) return html`<div class="picked"><div class="grow"><div class="tiny muted">${selected.lib ? 'From the shared library' : 'From your products'}</div><div class="strong">${productLabel(selected)}</div></div>
    <button class="btn text" onClick=${() => { setQ(''); onClear(); }}>Change</button></div>`;
  const hits = q.trim() ? searchProducts(products, q) : [];
  return html`<div class="psearch">
    <label class="field"><span>Search products</span>
      <div class="search-in"><${Icon} name="search" /><input type="search" value=${q} placeholder=${`Name, brand or analysis (${products.length} products)`} autocomplete="off"
        onInput=${e => setQ(e.target.value)} /></div></label>
    ${q.trim() && html`<div class="hits">${hits.length ? hits.slice(0, 8).map(p => html`<button class="hit" onClick=${() => { onPick(p); setQ(''); }}>
        <div class="strong">${productLabel(p)}${p.lib && html` <span class="lib-tag">Library</span>`}</div><div class="tiny muted">${[categoryOf(p.category).label, p.npk || null, p.rate > 0 ? `${num(p.rate, 3)} ${p.rateUnit}` : null].filter(Boolean).join(' · ')}</div></button>`)
      : html`<div class="small muted">No match. Type the product details below instead.</div>`}
      ${hits.length > 8 && html`<div class="tiny muted">${hits.length - 8} more, keep typing to narrow it down</div>`}</div>`}
  </div>`;
}

/** Read-only view of a shared library product, with the label warning and a button to make a private copy. */
export function LibraryProductDialog({ product: p, onCopy, onClose }) {
  const rows = [['Brand', p.brand], ['Type', categoryOf(p.category).label], ['Form', (p.form || '').toLowerCase()], ['Analysis / NPK', p.npk],
    ['Website rate', p.rate > 0 ? `${num(p.rate, 3)} ${p.rateUnit}` : null],
    ['Price', p.price > 0 && p.packSize > 0 ? `$${num(p.price, 2)} per ${num(p.packSize)} ${p.packUnit}` : null],
    ['Reminder', p.reminderMode === ReminderMode.NONE ? 'None' : p.reminderMode === ReminderMode.MANUAL ? `Every ${p.intervalDays} days` : 'Auto'],
    ['Notes', p.notes]].filter(r => r[1]);
  return html`<${Modal} title=${p.name} onClose=${onClose} actions=${html`
    <button class="btn text" onClick=${onClose}>Close</button>
    <button class="btn text" onClick=${onCopy}>Copy to my products</button>`}>
    <div class="col">
      <${LabelWarning} />
      <div class="kv">${rows.map(([k, v]) => html`<div class="muted small">${k}</div><div>${v}</div>`)}</div>
      <div class="tiny muted">This is a shared library product. Copy it to your products to change the rate, price or pack size.</div>
    </div>
  <//>`;
}
