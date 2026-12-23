// Bulk product import from the Turf Pilot products spreadsheet (.xlsx) or a .csv saved from it.
import { CATEGORIES, InputForm, RATE_UNITS, ReminderMode, newId } from './engine.js';

// ---------- minimal .xlsx reader (zip + XML), no libraries ----------
async function unzip(buf) {
  const v = new DataView(buf), u8 = new Uint8Array(buf);
  let eocd = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('This file is not a valid .xlsx spreadsheet.');
  const count = v.getUint16(eocd + 10, true); let p = v.getUint32(eocd + 16, true);
  const files = {}; const dec = new TextDecoder();
  for (let n = 0; n < count; n++) {
    const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true);
    const nlen = v.getUint16(p + 28, true), elen = v.getUint16(p + 30, true), clen = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nlen));
    files[name] = { method, csize, off };
    p += 46 + nlen + elen + clen;
  }
  return async name => {
    const f = files[name]; if (!f) return null;
    const start = f.off + 30 + v.getUint16(f.off + 26, true) + v.getUint16(f.off + 28, true);
    const data = u8.subarray(start, start + f.csize);
    if (f.method === 0) return dec.decode(data);
    if (f.method !== 8) throw new Error('Unsupported compression in spreadsheet.');
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return dec.decode(await new Response(stream).arrayBuffer());
  };
}

const xml = s => new DOMParser().parseFromString(s, 'application/xml');
const kids = (el, tag) => [...el.getElementsByTagNameNS('*', tag)];
const colIndex = ref => { let n = 0; for (const ch of ref.replace(/\d+/g, '')) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };

export async function readXlsx(buf) {
  const get = await unzip(buf);
  const shared = []; const ss = await get('xl/sharedStrings.xml');
  if (ss) for (const si of kids(xml(ss), 'si')) shared.push(kids(si, 't').map(t => t.textContent).join(''));
  const wb = xml(await get('xl/workbook.xml')); const rels = xml(await get('xl/_rels/workbook.xml.rels'));
  const target = {}; for (const r of kids(rels, 'Relationship')) target[r.getAttribute('Id')] = r.getAttribute('Target');
  const sheets = kids(wb, 'sheet').map(s => ({ name: s.getAttribute('name'), path: target[s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || s.getAttribute('r:id')] }));
  const order = [...sheets.filter(s => s.name === 'Products'), ...sheets.filter(s => s.name !== 'Products')];
  for (const s of order) {
    const path = s.path.startsWith('/') ? s.path.slice(1) : 'xl/' + s.path.replace(/^\.\//, '');
    const doc = await get(path); if (!doc) continue;
    const rows = kids(xml(doc), 'row').map(r => { const out = [];
      let next = 0; // cells without an address follow the one before
      for (const c of kids(r, 'c')) {
        const t = c.getAttribute('t'), vEl = kids(c, 'v')[0];
        let val = null;
        if (t === 's') val = shared[+vEl?.textContent] ?? null;
        else if (t === 'inlineStr') val = kids(c, 't').map(x => x.textContent).join('');
        else if (t === 'str' || t === 'b') val = vEl ? vEl.textContent : null;
        else if (vEl) val = parseFloat(vEl.textContent);
        const ref = c.getAttribute('r'), at = ref ? colIndex(ref) : next;
        out[at] = val; next = at + 1;
      }
      return out; });
    if (rows.length && rows[0].some(h => typeof h === 'string' && h.trim().toLowerCase() === 'product name')) return rows;
  }
  throw new Error('Could not find a Products sheet with a "Product name" heading.');
}

export function readCsv(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.map(r => r.map(v => v.trim() === '' ? null : v));
}

// ---------- rows -> products ----------
const norm = s => String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
const HEAD = { name: ['product name', 'name', 'product'], brand: ['brand / maker', 'brand', 'maker'], form: ['form'], type: ['type', 'category'],
  npk: ['analysis / npk', 'npk / analysis', 'npk', 'analysis'], rate: ['usual rate', 'rate'], unit: ['rate unit', 'unit'], price: ['price ($)', 'price $', 'price'],
  pack: ['pack size'], packUnit: ['pack unit'], reminder: ['reminder'], days: ['reminder days', 'days'], notes: ['notes'] };
const toNum = v => { if (v == null || v === '') return 0; const n = typeof v === 'number' ? v : parseFloat(String(v).replace(/[$,\s]/g, '')); return isFinite(n) && n > 0 ? n : 0; };

export function rowsToProducts(rows) {
  const head = (rows[0] || []).map(norm); const col = {};
  for (const [k, names] of Object.entries(HEAD)) col[k] = head.findIndex(h => names.includes(h));
  if (col.name < 0) throw new Error('No "Product name" column found.');
  const at = (r, k) => (col[k] >= 0 ? r[col[k]] : null);
  const products = [], warnings = []; let skipped = 0;
  rows.slice(1).forEach((r, i) => {
    const name = String(at(r, 'name') ?? '').trim();
    if (!name || /^example\b/i.test(name)) { if (name) skipped++; return; }
    const line = `Row ${i + 2} (${name})`;
    const form = norm(at(r, 'form')) === 'liquid' ? InputForm.LIQUID : InputForm.GRANULAR;
    const typeTxt = norm(at(r, 'type'));
    const cat = CATEGORIES.find(c => norm(c.label) === typeTxt || norm(c.name) === typeTxt)
      || (form === InputForm.LIQUID ? CATEGORIES.find(c => c.name === 'FERT_LIQUID') : CATEGORIES.find(c => c.name === 'FERT_GRANULAR'));
    if (typeTxt && norm(cat.label) !== typeTxt && norm(cat.name) !== typeTxt) warnings.push(`${line}: unknown Type, used ${cat.label}`);
    let unit = RATE_UNITS.find(u => norm(u) === norm(at(r, 'unit')).replace('m2', 'm²'));
    if (!unit) { if (at(r, 'unit')) warnings.push(`${line}: unknown rate unit`); unit = form === InputForm.LIQUID ? 'mL/100 m²' : 'g/m²'; }
    let mode = { auto: ReminderMode.AUTO, manual: ReminderMode.MANUAL, none: ReminderMode.NONE }[norm(at(r, 'reminder'))] || ReminderMode.AUTO;
    const days = Math.round(toNum(at(r, 'days')));
    if (mode === ReminderMode.MANUAL && !days) { mode = ReminderMode.AUTO; warnings.push(`${line}: Manual reminder with no days, set to Auto`); }
    const pu = norm(at(r, 'packUnit'));
    // The cells that hold something usable. The rest are guesses for a new product and leave an existing one as it is.
    const has = k => String(at(r, k) ?? '').trim() !== '', amount = k => has(k) && (toNum(at(r, k)) > 0 || Number(at(r, k)) === 0);
    const given = ['name', ...(has('brand') ? ['brand'] : []), ...(has('form') ? ['form'] : []), ...(typeTxt && (norm(cat.label) === typeTxt || norm(cat.name) === typeTxt) ? ['category'] : []),
      ...(has('npk') ? ['npk'] : []), ...(amount('rate') ? ['rate'] : []), ...(RATE_UNITS.some(u => norm(u) === norm(at(r, 'unit')).replace('m2', 'm²')) ? ['rateUnit'] : []),
      ...(amount('price') ? ['price'] : []), ...(amount('pack') ? ['packSize'] : []), ...(pu === 'l' || pu === 'kg' ? ['packUnit'] : []),
      ...(has('reminder') ? ['reminderMode'] : []), ...(days > 0 || mode === ReminderMode.NONE ? ['intervalDays'] : []), ...(has('notes') ? ['notes'] : [])];
    products.push({ given, id: 0, name, brand: String(at(r, 'brand') ?? '').trim(), form, category: cat.name, npk: String(at(r, 'npk') ?? '').trim(),
      rate: toNum(at(r, 'rate')), rateUnit: unit, price: toNum(at(r, 'price')), packSize: toNum(at(r, 'pack')),
      packUnit: pu === 'l' ? 'L' : pu === 'kg' ? 'kg' : (form === InputForm.LIQUID ? 'L' : 'kg'),
      reminderMode: mode, intervalDays: mode === ReminderMode.NONE ? 0 : days, notes: String(at(r, 'notes') ?? '').trim() });
  });
  return { products, skipped, warnings };
}

/** Same name (ignoring case and spaces) updates the existing product with the cells that were filled in; otherwise added. */
export function mergeProducts(existing, incoming) {
  const byName = new Map(existing.map(p => [norm(p.name), p]));
  const base = newId(); let added = 0, updated = 0; const out = [...existing];
  incoming.forEach(({ given, ...p }, i) => {
    const old = byName.get(norm(p.name));
    if (old) { const np = { ...old }; for (const k of given) np[k] = p[k];
      out[out.indexOf(old)] = np; byName.set(norm(p.name), np); updated++; }
    else { const np = { ...p, id: base + i }; out.push(np); byName.set(norm(p.name), np); added++; }
  });
  return { list: out, added, updated };
}

export async function readProductFile(file) {
  const rows = /\.csv$/i.test(file.name) || file.type === 'text/csv' ? readCsv(await file.text()) : await readXlsx(await file.arrayBuffer());
  return rowsToProducts(rows);
}
