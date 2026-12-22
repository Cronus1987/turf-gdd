// Guided setup: when it shows, what the answers change, and that a lawn already in use keeps everything it wasn't asked about.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import * as S from '../js/setupplan.js';

const TODAY = '2026-12-22';
const ORANGE = { name: 'Orange, NSW', latitude: -33.28, longitude: 149.1 };
const lawn = o => ({ ...E.emptyData(), ...o });
const answers = (d, o = {}) => ({ ...S.setupDraft(d), loc: ORANGE, pgr: 'no', ...o });
const area = (i, m, g, o = {}) => ({ ...S.newArea(i), m, g, ...o });
const used = () => lawn({
  settings: { ...E.DEFAULT_SETTINGS, reapplyGdd: 200, nTargetKgPer100m2: 1.1, pgrProductId: 9, mowHeightMm: 18, defaultRateMl: 4 },
  zones: [{ id: 1, name: 'Front', areaM2: 120.5, soil: 'clay', waterDays: [2, 5], clipDate: '2026-11-01' },
    { id: 5, name: 'Back', areaM2: 80, modelPreset: 'kikuyu_220', baseTempC: 10, reapplyGdd: 240, soil: 'sandy', sprinklerMmHr: 12 },
    { id: 7, name: 'Old', areaM2: 40, removed: true }],
  primo: [{ id: 3, date: '2026-12-01', rateMlPer100m2: 4, areaM2: 200, zoneId: 0 }],
  inputs: [{ id: 4, date: '2026-12-02', product: 'Urea', rate: 1, rateUnit: 'kg/100 m²', zoneId: 0 }],
  products: [{ id: 9, name: 'Primo' }],
});

test('only a new lawn needs the setup', () => {
  assert.ok(S.needsSetup(E.emptyData()));
  assert.ok(S.needsSetup(lawn({ settings: { ...E.DEFAULT_SETTINGS, themeMode: 2 } })), 'the theme belongs to the device');
  assert.ok(!S.needsSetup(lawn({ settings: { ...E.DEFAULT_SETTINGS, latitude: -33 } })));
  assert.ok(!S.needsSetup(lawn({ zones: [{ id: 1, name: 'Lawn', areaM2: 100 }] })));
  assert.ok(!S.needsSetup(lawn({ mows: [{ id: 1, date: TODAY }] })));
  assert.ok(!S.needsSetup(lawn({ products: [{ id: 1, name: 'x' }] })));
  assert.ok(!S.needsSetup(used()));
});

test('one area: it becomes the lawn, called Front lawn', () => {
  const d = E.emptyData();
  assert.equal(S.setupDraft(d).areas[0].name, 'Front lawn');
  const r = S.applySetup(d, answers(d, { areas: [area(0, '150', 'buffalo_220')], soil: 'sandy', days: [1, 4], rate: '10', hour: 6 }));
  assert.equal(r.settings.locationName, 'Orange, NSW');
  assert.deepEqual([r.settings.modelPreset, r.settings.baseTempC, r.settings.reapplyGdd, r.settings.lawnAreaM2, r.settings.nTargetKgPer100m2], ['buffalo_220', 10, 220, 150, 1]);
  assert.equal(r.zones.length, 1);
  const z = r.zones[0];
  assert.deepEqual([z.id, z.name, z.areaM2, z.soil, z.waterDays, z.sprinklerMmHr], [1, 'Front lawn', 150, 'sandy', [1, 4], 10]);
  assert.equal(E.targetHeight(r, z), 40);
  assert.equal(r.settings.notifyHour, 6);
  assert.ok(r.settings.mowReminderSmart && r.settings.primoNotify);
  assert.equal(r.primo.length, 0);
  assert.ok(!S.needsSetup(r));
});

test('answers that match the defaults still finish the setup', () => {
  const d = E.emptyData();
  assert.ok(!S.needsSetup(S.applySetup(d, answers(d, { loc: { name: 'Dubbo, NSW', latitude: -32.25, longitude: 148.6 }, mow: false, areas: [area(0, '100', 'couch_220')] }))));
});

test('two areas: each has its own grass and height', () => {
  const d = E.emptyData();
  const r = S.applySetup(d, answers(d, { areas: [area(0, '120', 'couch_220', { h: 15 }), area(1, '60,5', 'fescue_200'), area(2, '20', 'couch_220')] }));
  const [f, b, c] = r.zones;
  assert.equal(new Set(r.zones.map(z => z.id)).size, 3);
  assert.deepEqual([f.modelPreset, b.modelPreset, c.modelPreset], ['', 'fescue_200', '']);
  assert.deepEqual(r.zones.map(z => E.targetHeight(r, z)), [15, 60, 25]);
  assert.equal(b.areaM2, 60.5);
  assert.equal(E.zoneModel(r.settings, b).reapplyGdd, 200);
  assert.equal(r.settings.nTargetKgPer100m2, 0, 'couch keeps the default target');
});

test('not sure of the grass: the warm or cool-season numbers', () => {
  const d = E.emptyData();
  const w = S.applySetup(d, answers(d, { areas: [area(0, '100', 'warm')] }));
  assert.ok(!E.coolSeason(w.settings) && E.targetHeight(w, w.zones[0]) === 30);
  const c = S.applySetup(d, answers(d, { areas: [area(0, '100', 'cool')] }));
  assert.ok(E.coolSeason(c.settings) && c.settings.reapplyGdd === 200 && E.targetHeight(c, c.zones[0]) === 50);
});

test('the last PGR application starts the ring for the whole lawn', () => {
  const d = E.emptyData(), areas = [area(0, '100', 'couch_220'), area(1, '50', 'couch_220')];
  const r = S.applySetup(d, answers(d, { areas, pgr: 'yes', last: '2026-12-10', ml: '4' }));
  assert.equal(r.primo.length, 1);
  assert.deepEqual([r.primo[0].date, r.primo[0].rateMlPer100m2, r.primo[0].areaM2, r.primo[0].zoneId], ['2026-12-10', 4, 150, 0]);
  assert.equal(S.applySetup(d, answers(d, { areas, pgr: 'yes' })).primo.length, 0);
});

test('running it again without changing anything changes nothing', () => {
  for (const d of [used(), lawn({ ...used(), zones: used().zones.slice(0, 1) }), lawn({ ...used(), settings: { ...used().settings, modelPreset: 'custom', baseTempC: 12, reapplyGdd: 260 } }),
    S.applySetup(E.emptyData(), answers(E.emptyData(), { areas: [area(0, '100', 'cool'), area(1, '50', 'warm')], pgr: 'yes', last: '2026-12-10', ml: '4' }))]) {
    assert.deepEqual(S.applySetup(d, S.setupDraft(d)), d);
  }
});

test('running it again only changes the answers that changed', () => {
  const d = used(), x = S.setupDraft(d);
  x.areas[1] = { ...x.areas[1], g: 'buffalo_220', h: 0, m: '90' };
  x.areas.push({ ...S.newArea(2, x.areas[0]), m: '30' });
  x.days = [6];
  const r = S.applySetup(d, x);
  const [f, b, gone, extra] = r.zones;
  assert.deepEqual(f, { ...d.zones[0], waterDays: [6] });
  assert.deepEqual([b.id, b.modelPreset, b.reapplyGdd, b.areaM2, b.soil, b.sprinklerMmHr], [5, 'buffalo_220', 220, 90, 'sandy', 12]);
  assert.equal(E.targetHeight(r, b), 40);
  assert.deepEqual(gone, d.zones[2]);
  assert.deepEqual([extra.name, extra.areaM2, extra.soil, E.zoneModel(r.settings, extra).reapplyGdd], ['Area 3', 30, 'clay', 200]);
  assert.deepEqual(r.settings, d.settings);
  assert.deepEqual(r.primo, d.primo);
  assert.equal(r.inputs[0].areaM2, 200.5, 'the old log keeps the area it covered');
});

test('one lawn with its own cut height splits in two', () => {
  const d = lawn({ settings: { ...E.DEFAULT_SETTINGS, mowHeightMm: 18 }, mows: [{ id: 2, date: '2026-12-01', zoneId: 0 }] });
  const x = S.setupDraft(d);
  assert.equal(x.areas[0].name, 'Lawn');
  x.areas.push({ ...S.newArea(1, x.areas[0]), m: '40' });
  const r = S.applySetup(d, x);
  assert.deepEqual(r.zones.map(z => E.targetHeight(r, z)), [18, 25]);
  assert.equal(r.zones[0].id, 1);
});

test('what each step needs before Next', () => {
  const x = S.setupDraft(E.emptyData());
  assert.ok(S.setupNeeds(1, x, TODAY));
  assert.ok(S.setupNeeds(2, x, TODAY));
  assert.equal(S.setupNeeds(2, { ...x, areas: [area(0, '10', 'couch_220')] }, TODAY), '');
  assert.ok(S.setupNeeds(3, { ...x, rate: 'abc' }, TODAY));
  assert.ok(S.setupNeeds(4, x, TODAY));
  assert.equal(S.setupNeeds(4, { ...x, pgr: 'yes' }, TODAY), '');
  assert.ok(S.setupNeeds(4, { ...x, pgr: 'yes', last: TODAY }, TODAY));
  assert.ok(S.setupNeeds(4, { ...x, pgr: 'yes', last: '2026-12-23', ml: '4' }, TODAY));
  assert.equal(S.setupNeeds(4, { ...x, pgr: 'yes', last: TODAY, ml: '4' }, TODAY), '');
});
