// Clipping tracking: what each mow is worth, when an interval is suggested, and what answering it changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import * as C from '../js/clippings.js';
import { season } from './helpers/clipseason.mjs';

test('no suggestion before three finished cycles', () => {
  const { engine, data } = season({ fits: 150, days: 40 });
  const c = C.clippings(engine, data);
  assert.ok(c.mows.length > 0 && c.cycles < 3);
  assert.equal(c.suggest, null);
});

test('PGR that wears off early gets a shorter interval, 20 GDD at most', () => {
  const { engine, data } = season({ fits: 150, days: 100 });
  const c = C.clippings(engine, data);
  assert.ok(c.cycles >= 3);
  assert.equal(c.suggest.to, 200);
  assert.ok(c.suggest.back < 220, `back ${c.suggest.back}`);
  // Mows show the dip: held back mid-cycle, close to usual at the end.
  const near = (a, b) => { const l = c.mows.filter(m => m.gdd >= a && m.gdd < b); return l.reduce((t, m) => t + m.pct, 0) / l.length; };
  assert.ok(near(80, 140) < near(180, 240) - 15);
});

test('PGR that lasts longer gets a longer interval, and a matching one is left alone', () => {
  const long = season({ fits: 300, days: 100 });
  assert.equal(C.clippings(long.engine, long.data).suggest.to, 240);
  const same = season({ fits: 220, days: 100 });
  assert.equal(C.clippings(same.engine, same.data).suggest, null);
});

test('mowing once a week is enough for a suggestion', () => {
  const early = season({ fits: 140, days: 110, every: 6 }), same = season({ fits: 220, days: 110, every: 6 });
  assert.equal(C.clippings(early.engine, early.data).suggest.to, 200);
  assert.equal(C.clippings(same.engine, same.data).suggest, null);
});

test('answering waits for three more cycles', () => {
  const { engine, data, today } = season({ fits: 150, days: 100 });
  assert.equal(C.clippings(engine, data, today).suggest, null);
});

test('blank fills, changed cut heights and long gaps are left out', () => {
  const { engine, data } = season({ fits: 220, days: 60 });
  const n = C.clippings(engine, data).mows.length;
  const mid = data.mows[4];
  const edit = f => C.clippings(engine, { ...data, mows: data.mows.map(m => (m.id === mid.id ? { ...m, ...f } : m)) }).mows.length;
  assert.equal(edit({ catcher: null }), n - 1);
  assert.equal(edit({ heightMm: mid.heightMm + 5 }), n - 2); // this mow, and the one cut back down after it
  assert.equal(C.clippings(engine, { ...data, mows: [data.mows[0]] }).mows.length, 0);
});

test('a bigger catcher from the next mow on keeps the same meaning', () => {
  const { engine, data } = season({ fits: 220, days: 60 });
  const a = C.clippings(engine, data), k = data.mows.length - 3;
  const b = C.clippings(engine, { ...data, mows: data.mows.map((m, i) => (i < k || m.catcher == null ? m : { ...m, catcher: m.catcher / 2, catcherL: 100 })) });
  a.mows.forEach((m, i) => assert.ok(Math.abs(m.pct - b.mows[i].pct) < 1e-6));
});

test('Use changes one zone only and keeps its cut height', () => {
  const all = { ...E.emptyData(), settings: { ...E.DEFAULT_SETTINGS, mowHeightMm: 18 }, zones: [{ id: 1, name: 'Front', areaM2: 50 }, { id: 2, name: 'Back', areaM2: 80 }] };
  const d = C.answerSuggestion(all, all.zones[0], 200, '2026-12-22');
  assert.equal(E.forZone(d, d.zones[0]).settings.reapplyGdd, 200);
  assert.equal(E.forZone(d, d.zones[1]).settings.reapplyGdd, 220);
  assert.equal(E.forZone(d, d.zones[0]).settings.baseTempC, 10);
  assert.equal(E.targetHeight(d, d.zones[0]), 18);
  assert.equal(C.clipSince(d, d.zones[0]), '2026-12-22');
  const keep = C.answerSuggestion(all, all.zones[0], null, '2026-12-22');
  assert.equal(E.forZone(keep, keep.zones[0]).settings.reapplyGdd, 220);
  // One lawn, with or without a saved zone, uses the model in Settings.
  for (const zones of [[], [{ id: 1, name: 'Lawn', areaM2: 50 }]]) {
    const one = { ...all, zones };
    const r = C.answerSuggestion(one, E.zoneList(one)[0], 200, '2026-12-22');
    assert.equal(E.forZone(r, E.zoneList(r)[0]).settings.reapplyGdd, 200);
    assert.equal(r.settings.modelPreset, 'couch_220');
    assert.equal(C.clipSince(r, E.zoneList(r)[0]), '2026-12-22');
  }
});

test('one log per zone with its own fill', () => {
  const m = { id: 10, date: '2026-12-22', heightMm: 20, clippingsCollected: true, zoneId: 0 };
  assert.deepEqual(C.mowsFrom(m, [1, 2], { 1: 0, 2: 0.5 }, 50).map(x => [x.id, x.zoneId, x.catcher, x.catcherL, x.clippingsCollected]),
    [[10, 1, 0, 50, false], [11, 2, 0.5, 50, true]]);
  const blank = C.mowsFrom({ ...m, catcher: 1, catcherL: 50 }, [0], {}, 50)[0];
  assert.ok(!('catcher' in blank) && !('catcherL' in blank));
});
