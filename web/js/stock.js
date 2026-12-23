// Product stock in the shed: tags, the "left after this" line in log dialogs, and the Bought more / Stocktake dialogs.
// The maths is in engine.js (product stock), shared with the reminder function and matching the Android app.
import { html, useState, Modal, NumberField, parseNum } from './ui.js';
import { num, fmtAmount, stockOf, stocktake, boughtMore, StockStatus, fmt } from './engine.js';

export function StockTag({ status }) {
  if (status === StockStatus.LOW) return html`<span class="stock-tag low">Low</span>`;
  if (status === StockStatus.OUT) return html`<span class="stock-tag out">Out</span>`;
  return null;
}

const unitOf = p => p.packUnit || 'kg';

/** "In stock 11 kg" line for a product card. */
export function stockLine(p, s) {
  let t = `In stock ${fmtAmount(Math.max(0, s.left), unitOf(p))}`;
  if (s.left < -1e-9) t += ` (logs add up to ${fmtAmount(-s.left, unitOf(p))} more than you had)`;
  if (s.unknown > 0) t += ` · ${s.unknown} log${s.unknown === 1 ? '' : 's'} not counted`;
  return t;
}

/** Under the product in a log dialog: what this log takes off and what's left. before = data as saved, after = with this log saved. */
export function StockAfterLine({ product: p, before, after, countedIn }) {
  if (!p) return null;
  const b = stockOf(p, before), a = stockOf(p, after);
  if (!b || !a) return null;
  const u = unitOf(p); const uses = b.left - a.left;
  let text, cls = 'small';
  if (a.unknown > b.unknown) { text = `Can't take this off stock: ${p.name} is counted in ${u} but this rate is in ${countedIn}.`; cls += ' muted'; }
  else if (Math.abs(uses) < 1e-9 && a.used === b.used) { text = `Applied before your last stocktake (${fmt.pretty(p.stockDate)}), so it doesn't come off the stock.`; cls += ' muted'; }
  else if (a.left < -1e-9) { text = `Uses ${fmtAmount(uses, u)} · only ${fmtAmount(Math.max(0, b.left), u)} in the shed, ${fmtAmount(-a.left, u)} short`; cls += ' stock-bad'; }
  else { text = `Uses ${fmtAmount(uses, u)} · ${fmtAmount(a.left, u)} left after this`; if (a.status !== StockStatus.OK) cls += ' stock-bad'; }
  return html`<div class=${cls} style=${cls === 'small' ? 'color:var(--primary)' : ''}>${text}</div>`;
}

export function BoughtMoreDialog({ product: p, onSave, onClose }) {
  const byPack = p.packSize > 0;
  const [packs, setPacks] = useState('1');
  const [amount, setAmount] = useState('');
  const add = byPack ? (parseNum(packs) != null ? parseNum(packs) * p.packSize : null) : parseNum(amount);
  return html`<${Modal} title=${`Bought more ${p.name}`} keep onClose=${onClose} actions=${html`
    <button class="btn text" onClick=${onClose}>Cancel</button>
    <button class="btn save" disabled=${!(add > 0)} onClick=${() => onSave(boughtMore(p, add))}>Add</button>`}>
    ${byPack ? html`<${NumberField} label="Packs" value=${packs} onInput=${setPacks} suffix=${`× ${num(p.packSize)} ${unitOf(p)}`}
        supporting=${add > 0 ? `Adds ${fmtAmount(add, unitOf(p))}` : null} />`
      : html`<${NumberField} label="Amount bought" value=${amount} onInput=${setAmount} suffix=${unitOf(p)} supporting="Set a pack size on the product to add whole packs" />`}
  <//>`;
}

export function StocktakeDialog({ product: p, all, onSave, onClose }) {
  const cur = stockOf(p, all);
  const [amount, setAmount] = useState(cur ? num(Math.max(0, cur.left), 3) : '');
  const v = parseNum(amount);
  return html`<${Modal} title=${`Stocktake: ${p.name}`} keep onClose=${onClose} actions=${html`
    <button class="btn text" onClick=${onClose}>Cancel</button>
    <button class="btn save" disabled=${!(v >= 0)} onClick=${() => onSave(stocktake(p, v))}>Save</button>`}>
    <p class="small muted">How much is in the shed right now? Logs from now on come off this amount.</p>
    <${NumberField} label="In the shed" value=${amount} onInput=${setAmount} suffix=${unitOf(p)} supporting=${p.packSize > 0 ? `One pack is ${num(p.packSize)} ${unitOf(p)}` : null} />
  <//>`;
}
