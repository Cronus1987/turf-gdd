// The faults found in the fourth review: weather that stopped updating, Calendar labels and jobs, and logs by day.
import test from 'node:test';
import assert from 'node:assert/strict';

const kv = new Map();
globalThis.indexedDB = { open: () => { const r = { result: { transaction: () => { const t = {}; setTimeout(() => t.oncomplete && t.oncomplete(), 0);
  t.objectStore = () => ({ get: k => ({ result: kv.get(k) }), put: (v, k) => ({ result: kv.set(k, v) && k }), delete: k => ({ result: kv.delete(k) }) }); return t; } } };
  setTimeout(() => r.onsuccess(), 0); return r; } };
const E = await import('../js/engine.js');
const store = await import('../js/store.js');
const { groupLogs, calendarJobs, dueZones, isBackup, backupName } = await import('../js/logview.js');
const today = E.localNow('').slice(0, 10);

let asked = [], hold = null;
globalThis.fetch = async url => {
  asked.push(String(url)); if (hold) await hold;
  return { ok: true, json: async () => ({ utc_offset_seconds: 0, timezone: 'Australia/Sydney', current: { temperature_2m: 20 }, hourly: { time: [] },
    daily: { time: [today], temperature_2m_max: [30], temperature_2m_min: [15], precipitation_sum: [0], et0_fao_evapotranspiration: [5] } }) };
};
const fresh = at => ({ latitude: store.state.data.settings.latitude, longitude: store.state.data.settings.longitude, archive: [{ date: '2020-01-01' }], archiveFetched: at, archiveVersion: E.ARCHIVE_VERSION,
  recent: [{ date: today }], recentFetched: at, forecastFrom: today, hourly: [] });

test('weather still updates after a check that found it was fresh', async () => {
  store.set({ data: E.emptyData(), wx: fresh(Date.now()) });
  await store.refreshWeather(false, 30);
  assert.equal(asked.length, 0);
  await store.refreshWeather(true);
  assert.ok(asked.length > 0, 'the Refresh button downloads it');
});

test('moving the lawn while weather is downloading fetches the new place too', async () => {
  asked = []; let go; hold = new Promise(r => { go = r; });
  store.set({ wx: fresh(0) });
  const first = store.refreshWeather(true);
  store.set({ data: { ...store.state.data, settings: { ...store.state.data.settings, latitude: -37.8, longitude: 145 } } });
  const second = store.refreshWeather(true);
  go(); hold = null; await first; await second;
  assert.equal(store.state.wx.latitude, -37.8);
});

test('logs of one day are one group, with the zones in it, newest first', () => {
  const l = [{ id: 1, date: '2026-12-01', zoneId: 1 }, { id: 2, date: '2026-12-08', zoneId: 1 }, { id: 3, date: '2026-12-08', zoneId: 2 }];
  assert.deepEqual(groupLogs(l).map(g => [g.date, g.items.map(x => x.id)]), [['2026-12-08', [2, 3]], ['2026-12-01', [1]]]);
  const i = [{ id: 1, date: '2026-12-08', product: 'Iron' }, { id: 2, date: '2026-12-08', product: ' iron' }, { id: 3, date: '2026-12-08', product: 'Urea' }];
  assert.deepEqual(groupLogs(i, x => x.product).map(g => g.items.map(x => x.id)), [[1, 2], [3]]);
});

const zones = [1, 2, 3].map(id => ({ id, name: ['Front', 'Back', 'Side'][id - 1], areaM2: 50 }));
const lawn = { ...E.emptyData(), zones };

test('a due line names the zones still due, not the zone of the old log', () => {
  assert.equal(dueZones(lawn, [2, 3]), 'Back and Side');
  assert.equal(dueZones(lawn, [1, 2, 3]), 'All zones');
  assert.equal(dueZones(lawn, [2]), 'Back');
  assert.equal(dueZones({ ...lawn, zones: [zones[0]] }, [1]), null);
});

test('mowing and watering days are on the Calendar, for the zone being looked at', () => {
  const j = { today: [{ kind: 'mow', date: '2026-12-23', zones: [1, 2], height: 20 }, { kind: 'warn', date: '2026-12-23', zones: [] }], next: [{ kind: 'water', date: '2026-12-25', zones: [3], mm: 12 }, { kind: 'pgr', date: '2026-12-25', zones: [3] }] };
  assert.deepEqual(calendarJobs(j, null), [{ kind: 'mow', date: '2026-12-23', text: 'Mow due at 20 mm', zones: [1, 2] }, { kind: 'water', date: '2026-12-25', text: 'Water 12 mm', zones: [3] }]);
  assert.deepEqual(calendarJobs(j, 2).map(x => [x.kind, x.zones]), [['mow', [2]]]);
});

test('a backup is named after the day at the lawn, and a file without logs is not a backup', () => {
  assert.equal(backupName('2026-12-23'), 'turf-pilot-backup-2026-12-23.json');
  assert.ok(isBackup({ settings: {}, mows: [], primo: [] })); assert.ok(!isBackup({ settings: {} })); assert.ok(!isBackup(null));
});
