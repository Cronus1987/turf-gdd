// The faults found in the fifth review: planned jobs for part of the lawn, mow logs, the shared library, reports and typed numbers.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { lawnJobs } from '../js/today.js';
import { mowsFrom } from '../js/clippings.js';
import { copyOfLibrary, publishLibrary } from '../js/library.js';
import { rowsToProducts, readCsv } from '../js/importer.js';
import { toCsv, productRows } from '../js/csv.js';
import { reportModel, layoutReport, defaultOptions, toPdf, textWidth } from '../js/report.js';
import { parseNum, refilled } from '../js/ui.js';
import { setupDraft, applySetup } from '../js/setupplan.js';

const TODAY = '2026-12-23';
const zones = [1, 2, 3].map(id => ({ id, name: ['Front', 'Back', 'Side'][id - 1], areaM2: 50 }));
const lawn = (o = {}) => ({ ...E.emptyData(), zones, ...o });
const feed = { id: 900, kind: 'FERT', date: '2026-12-22', product: 'Feed', category: 'FERT_GRANULAR', form: 'Granular', rate: 20, rateUnit: 'g/m²', npk: '20-0-0', zoneId: 0 };
const input = (id, zoneId, o = {}) => ({ id, date: '2026-12-22', product: 'Feed', category: 'FERT_GRANULAR', form: 'Granular', rate: 20, rateUnit: 'g/m²', npk: '20-0-0', zoneId, reminderMode: 'NONE', photos: [], ...o });
const engine = d => new E.Engine(null, d.settings, TODAY);
const planJobs = d => { const j = lawnJobs(d, null, `${TODAY}T06:30`); return [...j.today, ...j.next].filter(x => x.kind === 'plan'); };

test('a planned feed for the whole lawn stays due on the zones it has not been put on', () => {
  const d = lawn({ plan: [feed], inputs: [input(1, 1)] });
  assert.deepEqual(E.planDues(engine(d), d).map(p => p.zones), [[2, 3]]);
  const [j] = planJobs(d);
  assert.deepEqual(j.zones, [2, 3]); assert.deepEqual(j.log.zones, [2, 3]); assert.match(j.title, /Back and Side/);
  assert.equal(E.matchEntry(feed, d.inputs, feed.date, [1, 2, 3]), null, 'not done yet for the whole lawn');
  assert.equal(E.matchEntry(feed, d.inputs, feed.date, [1]).id, 1, 'done for the first zone');
  const done = lawn({ plan: [feed], inputs: [1, 2, 3].map(z => input(z, z)) });
  assert.equal(E.planDues(engine(done), done).length, 0);
  assert.ok(E.matchEntry(feed, done.inputs, feed.date, [1, 2, 3]));
});
test('logging the planned item itself finishes it', () => {
  const d = lawn({ plan: [{ ...feed, loggedId: 1 }], inputs: [input(1, 1)] });
  assert.equal(E.planDues(engine(d), d).length, 0);
});
test('a PGR window stays open for zones that have not had any', () => {
  const win = { id: 901, kind: 'PGR', date: '2026-12-01', endDate: '2027-04-30', zoneId: 0 };
  const d = lawn({ plan: [win], primo: [{ id: 5, date: '2026-12-10', rateMlPer100m2: 4, areaM2: 50, zoneId: 1 }] });
  assert.deepEqual(E.planDues(engine(d), d, 14, 400).map(p => p.zones), [[2, 3]]);
});
test('a reminder for one zone does not take over a planned feed for the whole lawn', () => {
  const d = lawn({ plan: [{ ...feed, date: '2027-01-02' }], inputs: [input(1, 1, { date: '2026-12-05', reminderMode: 'MANUAL', intervalDays: 28 })] });
  const jobs = lawnJobs(d, null, `${TODAY}T06:30`), all = [...jobs.today, ...jobs.next];
  const e = engine(d), up = E.mergeUpcoming(e.activeDues(E.forView(d, 0)), E.planDues(e, d));
  assert.equal(up.dues[0].plan, null); assert.deepEqual(up.planned.map(p => p.zones), [[2, 3]]);
  assert.ok(all.every(j => !j.keys.includes('plan-900') || j.kind === 'plan'));
});

test('splitting an edited mow by zone never reuses the id of a neighbour', () => {
  const m = { id: 1000, date: TODAY, heightMm: 20, zoneId: 0 };
  assert.deepEqual(mowsFrom(m, [1, 2, 3], {}, 50, 5000).map(x => x.id), [1000, 5000, 5001]);
});

const own = { id: 1, name: 'Feed', rate: 20, rateUnit: 'g/m²', stockTracked: true, stockQty: 12, stockDate: TODAY, stockAt: 5, lowStockAt: 3 };
test("the shared library doesn't carry anyone's stock", async () => {
  let sent; await publishLibrary({ rpc: async (n, a) => { if (n === 'publish_library') sent = a.items; return { data: 1 }; } }, [own]);
  for (const p of [sent[0], copyOfLibrary({ ...own, lib: true })]) assert.deepEqual(Object.keys(p).filter(k => /stock/i.test(k)), []);
  assert.equal(sent[0].rate, 20);
});

test("a product without a usual rate doesn't keep the last product's", () => {
  assert.equal(refilled(0), ''); assert.equal(refilled(undefined), ''); assert.equal(refilled(2.5), '2.5');
});

test('numbers as people type them', () => {
  for (const [s, v] of [['1,200', 1200], ['12,500.5', 12500.5], ['2,5', 2.5], ['0,125', 0.125], ['1,25', 1.25], ['1.5', 1.5], ['', null], ['abc', null], [' 40 ', 40], ['1,234,567', 1234567]]) assert.equal(parseNum(s), v, s);
});

test("the app's own products file can be imported again", () => {
  const d = lawn({ products: [{ ...own, brand: 'Acme', category: 'IRON', form: 'Liquid', npk: '6-0-0', rate: 40, rateUnit: 'mL/100 m²', packSize: 5, packUnit: 'L', price: 49.5, notes: 'x' }] });
  const text = toCsv(['Brand', 'Product', 'Category', 'Form', 'NPK / analysis', 'Rate', 'Rate unit', 'Pack size', 'Pack unit', 'Price $', 'Price per kg or L $', 'Notes'], productRows(d));
  const p = rowsToProducts(readCsv(text.replace(/^\uFEFF/, ''))).products[0];
  assert.deepEqual([p.name, p.brand, p.category, p.form, p.npk, p.rate, p.rateUnit, p.packSize, p.packUnit, p.price], ['Feed', 'Acme', 'IRON', 'Liquid', '6-0-0', 40, 'mL/100 m²', 5, 'L', 49.5]);
});

const long = 'word '.repeat(6000), url = `https://example.com/${'a'.repeat(300)}`;
const many = Array.from({ length: 24 }, (_, i) => ({ id: i + 1, name: `A long zone name number ${i + 1}`, areaM2: 20 }));
const report = (d, o = {}) => { const opts = { ...defaultOptions(TODAY, -32), breakdown: true, ...o }; for (const k of Object.keys(opts.sections)) opts.sections[k] = true; const R = reportModel(d, null, opts, TODAY); return { R, doc: layoutReport(R) }; };
test('nothing in a report runs off the page', () => {
  const d = { ...E.emptyData(), zones: many, primo: many.map(z => ({ id: z.id, date: `2026-12-${String(z.id).padStart(2, '0')}`.replace(/-2[4]$/, '-23'), rateMlPer100m2: 4, areaM2: 20, zoneId: z.id, notes: url })),
    inputs: [input(50, 0, { notes: long, product: 'P'.repeat(120) })], mows: [{ id: 60, date: TODAY, heightMm: 20, zoneId: 1, notes: 'short' }] };
  const { doc } = report(d, { title: 'The very long name of a lawn care report for the bowling club greens', preparedBy: 'Somebody With A Long Name', preparedFor: 'The Dubbo Bowling Club Committee' });
  for (const [i, ops] of doc.pages.entries()) {
    for (const o of ops) if (o.t === 'text') {
      const w = textWidth(o.s, o.size, o.bold), x = o.anchor === 'end' ? o.x - w : o.anchor === 'middle' ? o.x - w / 2 : o.x;
      assert.ok(o.y < 842 - 20 && x >= 39 && x + w <= 596 - 39, `page ${i + 1}: "${o.s.slice(0, 40)}" at ${Math.round(x)}, ${Math.round(o.y)}, ${Math.round(w)} wide`);
    }
    const head = ops.filter(o => o.t === 'text' && o.y <= (i ? 50 : 72) && o.anchor === 'end').map(o => o.x - textWidth(o.s, o.size, o.bold)), t = ops.find(o => o.t === 'text' && o.bold && o.size >= 9);
    assert.ok(t.x + textWidth(t.s, t.size, true) < Math.min(...head), `title of page ${i + 1} runs into the details`);
  }
  assert.ok(doc.pages.length > 5);
});
test('trade marks and accents print in the PDF', () => {
  const { doc } = report(lawn({ inputs: [input(1, 1, { product: 'Primo® Maxx™ Größe ñ Ł 好' })] }));
  const pdf = new TextDecoder('latin1').decode(toPdf(doc));
  assert.ok(pdf.includes('Primo\\256 Maxx\\231 Gr\\366\\337e \\361 L ?'), pdf.match(/Primo[^)]*/)[0]);
});
test('the water used by a zone comes from its area when it was watered', () => {
  const d = lawn({ water: [{ id: 1, date: '2026-12-20', mm: 10, zoneId: 1, areaM2: 100, photos: [] }, { id: 2, date: '2026-12-21', mm: 10, zoneId: 0, areaM2: 200, photos: [] }] });
  const { R } = report(d);
  assert.ok(Math.abs(R.perZone.reduce((a, z) => a + z.irrKl, 0) - R.irrKl) < 1e-9, `${R.perZone.map(z => z.irrKl)} against ${R.irrKl}`);
  assert.ok(Math.abs(R.perZone[0].irrKl - 5 / 3) < 1e-9);
});
test('small negative numbers do not print as minus nothing', () => { assert.equal(E.num(-0.004, 2), '0'); assert.equal(E.num(-0.3, 0), '0'); });
test('a size typed as 1,200 in the setup is not 1.2 m²', () => {
  const x = setupDraft(E.emptyData()); x.areas[0] = { ...x.areas[0], name: 'Front', g: 'couch_220', m: '1,200' };
  assert.equal(E.zoneList(applySetup(E.emptyData(), x))[0].areaM2, 1200);
});
