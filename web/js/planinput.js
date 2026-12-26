// Plan input: one product on a picked day for the zones ticked, with how much it takes (port of ui/PlanInput.kt).
// It is a season planner item of kind INPUT, so it shows on the Today card, the Calendar and in Logs > Planner.
import { html, useState, EntryDialog, NumberField, TextArea, DateField, Select, parseNum, refilled } from './ui.js';
import { num, newId, zoneList, multiZone, areaFor, InputForm, RATE_UNITS, productNeeded, inputsFrom, markFor, planZoneIds, withPlanZones, ALL_ZONES } from './engine.js';
import { today } from './store.js';
import { visibleLibrary, findProduct } from './library.js';
import { ProductSearch, NeededBox, LabelWarning } from './dialogs.js';
import { StockAfterLine } from './stock.js';

/** initial = the item being changed; date = the day picked on the calendar. */
export function PlanInputDialog({ initial: i, date: day, all, library = [], onSave, onDelete, onClose }) {
  const multi = multiZone(all), zones = zoneList(all), ids = zones.map(z => z.id);
  const mark = i && markFor(all, `plan-${i.id}`);
  const start = i ? (mark && mark.date) || i.date : day || today();
  const [product, setProduct] = useState(i ? findProduct(all.products, library, i.productId) || { ...i, id: i.productId, name: i.product } : null);
  const [date, setDate] = useState(start);
  const [ticked, setTicked] = useState(() => (!multi ? ids : !i ? [] : planZoneIds(i).includes(ALL_ZONES) ? ids : planZoneIds(i)));
  const [rate, setRate] = useState(i ? refilled(i.rate) : '');
  const [unit, setUnit] = useState(i ? i.rateUnit : 'g/m²');
  const [notes, setNotes] = useState(i ? i.notes || '' : '');
  const [id] = useState(() => (i ? i.id : newId()));
  const choices = [...all.products, ...visibleLibrary(all.products, library)];
  const r = parseNum(rate), whole = ids.every(z => ticked.includes(z));
  const pgr = !!product && !!product.id && String(product.id) === String(all.settings.pgrProductId);
  const late = date < today() && date !== start;
  const ok = product && !pgr && ticked.length > 0 && r > 0 && !late;
  const pick = p => { setProduct(p); setRate(refilled(p.rate)); setUnit(p.rateUnit || 'g/m²'); };
  const flip = z => setTicked(ticked.includes(z) ? ticked.filter(x => x !== z) : [...ticked, z]);
  const save = () => onSave(withPlanZones({ id, kind: 'INPUT', date, endDate: '', productId: product.id || 0, product: product.name, form: product.form || InputForm.GRANULAR,
    category: product.category || 'OTHER', rate: r, rateUnit: unit, npk: product.npk || '', nKg: 0, soil: '', notes: notes.trim(), loggedId: i ? i.loggedId || 0 : 0 }, ticked, all));
  const picked = zones.filter(z => ticked.includes(z.id));
  const own = product && product.id ? all.products.find(p => String(p.id) === String(product.id)) : null;
  // What it leaves in the shed, counted as if it went on now.
  const used = own && r > 0 && picked.length ? inputsFrom(all, { id: newId(), date: today(), rate: r, rateUnit: unit, productId: own.id }, multi ? picked.map(z => z.id) : [ALL_ZONES]) : null;
  return html`<${EntryDialog} title=${i ? 'Edit planned input' : 'Plan input'} canSave=${!!ok} onSave=${save} onClose=${onClose}>
    ${choices.length || product ? html`<${ProductSearch} products=${choices} selected=${product} onPick=${pick} onClear=${() => setProduct(null)} noMatch="No match. Add the product in Logs > Products first." />`
      : html`<p class="small muted">Your product library is empty. Add products in Logs > Products to plan them here.</p>`}
    ${pgr && html`<p class="small" style="color:var(--danger)">${product.name} is your PGR, and its dates come from your GDD model. To change the day, tap Reschedule when it shows on the Today card.</p>`}
    <${LabelWarning} saved />
    <${DateField} label="Date to apply" value=${date} onInput=${setDate} />
    ${late && html`<p class="small" style="color:var(--danger)">Pick today or a later day.</p>`}
    ${multi && html`<div role="group" aria-label="Areas"><div class="label muted">Areas</div>
      <div class="chips"><button class=${'chip' + (whole ? ' on' : '')} aria-pressed=${whole} onClick=${() => setTicked(whole ? [] : ids)}>All areas</button>
        ${zones.map(z => html`<button class=${'chip' + (ticked.includes(z.id) ? ' on' : '')} key=${z.id} aria-pressed=${ticked.includes(z.id)} onClick=${() => flip(z.id)}>${z.name} (${num(z.areaM2, 0)} m²)</button>`)}</div></div>`}
    <div class="row top"><${NumberField} label="Rate" value=${rate} onInput=${setRate} /><${Select} label="Unit" options=${RATE_UNITS} value=${unit} onChange=${setUnit} /></div>
    ${product && !pgr && !(r > 0) && html`<p class="small muted">${product.rate > 0 ? 'Enter a rate' : `${product.name} has no rate saved. Enter the one on the label`} to see how much you need.</p>`}
    ${product && r > 0 && !picked.length && html`<p class="small muted">Pick the areas to see how much you need.</p>`}
    ${product && r > 0 && picked.length > 0 && html`<${NeededBox} need=${productNeeded(r, unit, picked.map(z => ({ name: z.name, areaM2: areaFor(all, z.id) })), product)} />`}
    ${used && html`<${StockAfterLine} product=${own} before=${all} countedIn=${unit} after=${{ ...all, inputs: [...all.inputs, ...used] }} />`}
    <${TextArea} label="Notes" value=${notes} onInput=${setNotes} />
    <p class="tiny muted">It goes on the calendar now, and on the Today card from 7 days before.</p>
    ${onDelete && html`<button class="btn text" style="align-self:flex-start;color:var(--danger)" onClick=${onDelete}>Delete this planned input</button>`}
  <//>`;
}
