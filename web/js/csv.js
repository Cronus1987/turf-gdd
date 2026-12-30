// CSV export from the Create report screen: logs, daily weather and GDD, and products, for spreadsheets or a contractor.
// Uses the report's date range and area. The Android app has the same export in report/CsvExport.kt; keep them in step.
import { ALL_ZONES, areaFor, entryArea, zoneName, zoneList, showZoneNames, categoryOf, productKgPer100, rateMeasure, nPer100, planZoneIds, workJob, workArea, sandM3 } from './engine.js';
import { reportModel } from './report.js';

export const CSV_FILES = [
  { id: 'logs', label: 'Logs', sub: 'Every PGR, mowing, input, irrigation and lawn work entry, one row each' },
  { id: 'weather', label: 'Daily weather and GDD', sub: 'Max, min, rain, evaporation, GDD and the 10-year normal' },
  { id: 'products', label: 'Products', sub: 'Your product list with analysis, rate, pack size and price' },
];
export const DEFAULT_CSV = { logs: true, weather: false, products: false };

/** A number without thousands separators, trailing zeros trimmed. Blank for null. */
export function n(v, dp = 2) {
  if (v == null || !Number.isFinite(v)) return '';
  const s = v.toFixed(dp);
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
}
function cell(v) {
  const s = v == null ? '' : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
/** CSV text with a UTF-8 byte order mark so Excel reads °, ² and accents, and CRLF line ends. */
export function toCsv(head, rows) {
  return '\uFEFF' + [head, ...rows].map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

const LOG_HEAD = ['Date', 'Type', 'Area', 'Area m²', 'Product', 'Brand', 'Category', 'Rate', 'Rate unit', 'Amount used', 'Amount unit',
  'N kg/100m²', 'Height mm', 'Clippings collected', 'Water mm', 'Days since last PGR', 'GDD since last PGR', 'Cost $', 'Notes', 'Catchers'];
const TYPE_ORDER = { PGR: 0, Input: 1, Mowing: 2, Irrigation: 3, 'Lawn work': 4 };

/** Amount of product used as [quantity, unit], in g/mL under 1 kg/L. */
function amount(rate, unit, area) {
  const per = productKgPer100(rate, unit, area);
  if (per == null || !(area > 0)) return ['', ''];
  const q = per * area / 100, m = rateMeasure(unit);
  return q < 1 ? [n(q * 1000, 1), m === 'L' ? 'mL' : 'g'] : [n(q, 2), m];
}

export function logRows(R, library = []) {
  const all = R.all, rows = [];
  const area = id => areaFor(all, id ?? ALL_ZONES);
  const name = id => (showZoneNames(all) ? zoneName(all, id ?? ALL_ZONES) : zoneList(all)[0].name);
  const price = R.d.settings.primoPricePerL;
  const pgr = all.products.find(x => String(x.id) === String(all.settings.pgrProductId)) || {};
  R.pgrRows.forEach(({ p, prevDays, prevGdd }) => {
    const ml = p.rateMlPer100m2 * p.areaM2 / 100;
    rows.push([p.date, 'PGR', name(p.zoneId), n(p.areaM2, 1), pgr.name || 'PGR', pgr.brand || '', 'PGR', n(p.rateMlPer100m2, 3), 'mL/100 m²', n(ml, 1), 'mL',
      '', '', '', '', prevDays ?? '', prevGdd != null ? n(prevGdd, 0) : '', price > 0 ? n(ml / 1000 * price, 2) : '', p.notes || '', '']);
  });
  R.inputs.forEach(e => {
    const a = entryArea(all, e), [q, qu] = amount(e.rate, e.rateUnit, a);
    const prod = e.productId ? (all.products.find(x => x.id === e.productId) || library.find(x => String(x.id) === String(e.productId))) : null;
    const c = R.inputCostOf(e);
    rows.push([e.date, 'Input', name(e.zoneId), n(a, 1), e.product || '', (prod && prod.brand) || '', categoryOf(e.category).label,
      n(e.rate, 3), e.rateUnit, q, qu, n(nPer100(e, a), 3), '', '', '', '', '', c != null ? n(c, 2) : '', e.notes || '', '']);
  });
  R.mows.forEach(m => rows.push([m.date, 'Mowing', name(m.zoneId), n(area(m.zoneId), 1), '', '', '', '', '', '', '', '',
    n(m.heightMm, 1), m.clippingsCollected ? 'Yes' : 'No', '', '', '', '', m.notes || '', n(m.catcher)]));
  R.water.forEach(w => rows.push([w.date, 'Irrigation', name(w.zoneId), n(entryArea(all, w), 1), '', '', '', '', '', '', '', '', '', '',
    n(w.mm, 1), '', '', '', w.notes || '', '']));
  R.works.forEach(w => { const a = workArea(all, w), sand = w.job === 'TOPDRESS' && w.mm > 0;
    rows.push([w.date, 'Lawn work', planZoneIds(w).map(name).join(', '), n(a, 1), '', '', workJob(w.job).label, w.job === 'SCALP' ? '' : w.mm > 0 ? n(w.mm, 1) : '', w.job !== 'SCALP' && w.mm > 0 ? 'mm' : '',
      sand ? n(sandM3(w.mm, a), 2) : '', sand ? 'm³' : '', '', w.job === 'SCALP' && w.mm > 0 ? n(w.mm, 1) : '', '', '', '', '', '', w.notes || '', '']); });
  rows.sort((a, b) => a[0].localeCompare(b[0]) || TYPE_ORDER[a[1]] - TYPE_ORDER[b[1]]);
  return rows;
}

const WX_HEAD = ['Date', 'Max °C', 'Min °C', 'Rain mm', 'Evaporation (ET0) mm', 'GDD', 'GDD running total', '10-yr normal GDD', '10-yr normal rain mm'];
export function weatherRows(R) {
  let cum = 0;
  return R.W.days.filter(v => v.src !== 'NORMAL' && v.tMax != null).map(v => {
    cum += v.gdd;
    const nd = R.eng.normalDay(v.date);
    return [v.date, n(v.tMax, 1), n(v.tMin, 1), n(v.rain, 1), n(v.et0, 1), n(v.gdd, 1), n(cum, 1), nd ? n(nd.gdd, 1) : '', nd ? n(nd.rain, 1) : ''];
  });
}

const PROD_HEAD = ['Brand', 'Product', 'Category', 'Form', 'NPK / analysis', 'Rate', 'Rate unit', 'Pack size', 'Pack unit', 'Price $', 'Price per kg or L $', 'Notes'];
export function productRows(all) {
  return [...(all.products || [])]
    .sort((a, b) => (!a.brand - !b.brand) || (a.brand || '').toLowerCase().localeCompare((b.brand || '').toLowerCase()) || a.name.toLowerCase().localeCompare(b.name.toLowerCase()))
    .map(p => [p.brand || '', p.name, categoryOf(p.category).label, p.form || '', p.npk || '', n(p.rate, 3), p.rateUnit || '',
      n(p.packSize, 2), p.packUnit || '', n(p.price, 2), p.price > 0 && p.packSize > 0 ? n(p.price / p.packSize, 2) : '', p.notes || '']);
}

/** Area label for file names: "" for the whole lawn, otherwise " - Front" etc. */
function areaTag(R) { return R.zid === ALL_ZONES ? '' : ` - ${zoneName(R.all, R.zid).replace(/[\\/:*?"<>|]/g, '')}`; }

/** The ticked CSV files as [{ name, text }]. */
export function buildCsv(all, wx, opts, files, today, library = []) {
  const R = reportModel(all, wx, opts, today, library);
  const range = `${R.from} to ${R.to}`, tag = areaTag(R), out = [];
  if (files.logs) out.push({ name: `Turf Pilot logs ${range}${tag}.csv`, text: toCsv(LOG_HEAD, logRows(R, library)) });
  if (files.weather) out.push({ name: `Turf Pilot weather ${range}${tag}.csv`, text: toCsv(WX_HEAD, weatherRows(R)) });
  if (files.products) out.push({ name: 'Turf Pilot products.csv', text: toCsv(PROD_HEAD, productRows(all)) });
  return out;
}
