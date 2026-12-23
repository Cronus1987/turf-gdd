// Two-way sync (sync.js) against a pretend browser and a pretend Supabase.
import test from 'node:test';
import assert from 'node:assert/strict';

// ---------- pretend browser ----------
const stores = { kv: new Map(), photos: new Map() };
const later = (req, result) => { req.result = result; setTimeout(() => req.onsuccess && req.onsuccess(), 0); return req; };
globalThis.indexedDB = { open: () => later({}, { transaction: name => {
  const t = {}; setTimeout(() => t.oncomplete && t.oncomplete(), 1);
  const s = stores[name], done = result => ({ result });
  t.objectStore = () => ({ get: k => done(structuredClone(s.get(k))), put: (v, k) => done(s.set(k, structuredClone(v)) && k), delete: k => done(s.delete(k)), getAllKeys: () => done([...s.keys()]), clear: () => done(s.clear()) });
  return t;
} }) };
globalThis.location = { hash: '', origin: 'https://app.test', pathname: '/' };
globalThis.document = { visibilityState: 'visible', addEventListener() {} };

// ---------- pretend Supabase ----------
let offline = false, authEvent = null, refuse = null, lost = null, authHook = null, authCalls = [];
let files = new Set(), cloud = [], clock = Date.parse('2026-12-22T00:00:00Z'), onPull = null;
const stamp = () => new Date(clock += 60000).toISOString();
const put = (kind, id, data, deleted = false) => { cloud = cloud.filter(r => r.kind !== kind || r.id !== String(id)); cloud.push({ kind, id: String(id), data, deleted, updated_at: stamp() }); };
const query = table => {
  let since = '', from = 0, to = 1e9, floor = '';
  const q = { select: () => q, order: () => q, range: (a, b) => { from = a; to = b; return q; }, gte: (_, v) => { floor = v; return q; }, gt: (_, v) => { since = v; return q; },
    upsert: async rows => { if (refuse) return { error: new Error(refuse) }; rows.forEach(r => put(r.kind, r.id, structuredClone(r.data), r.deleted)); return lost ? { error: new Error(lost) } : {}; },
    then: (ok, no) => (async () => {
      const data = table === 'records' ? structuredClone(cloud.filter(r => r.updated_at > since && r.updated_at >= floor).sort((a, b) => (a.updated_at < b.updated_at ? -1 : 1)).slice(from, to + 1)) : [];
      if (table === 'records' && onPull) { const f = onPull; onPull = null; await new Promise(r => setTimeout(r, 5)); f(); }
      return { data };
    })().then(ok, no) };
  return q;
};
globalThis.window = { supabase: { createClient: () => ({ from: query, rpc: async () => ({ data: false }), auth: {
  getSession: async () => { if (authHook) await authHook(); return { data: { session: offline ? null : store.state.session }, error: offline ? new Error('Failed to fetch') : null }; },
  onAuthStateChange: f => { authEvent = f; }, signOut: async o => { authCalls.push(o); return {}; } }, storage: { from: () => ({ upload: async n => { files.add(n); return {}; }, list: async () => ({ data: [] }), remove: async l => { l.forEach(n => files.delete(n)); return { data: l }; } }) } }) } };

const store = await import('../js/store.js');
const { syncNow, initAuth, signOut, deleteAccount } = await import('../js/sync.js');
const E = await import('../js/engine.js');
const { SUPABASE_URL } = await import('../js/config.js');
const { sharedSettings } = await import('../js/records.js');
const mow = id => ({ id, date: '2026-12-22', heightMm: 20, zoneId: 0, photos: [] });
const water = id => ({ id, date: '2026-12-21', mm: 10, zoneId: 0, photos: [] });
let user = 0;
/** A fresh device signed in to an empty account that has synced once. */
async function start() {
  stores.kv.clear(); cloud = []; onPull = null;
  store.set({ session: { user: { id: `u${++user}` } }, data: E.emptyData(), libraryAt: Date.now() });
  await syncNow();
}
async function sync() { await syncNow(); assert.equal(store.state.sync.error, null); }

test('a log saved while a sync is downloading is kept and uploaded', async () => {
  await start();
  put('water', 77, water(77));
  onPull = () => store.update(d => ({ ...d, mows: [...d.mows, mow(555)] }));
  await sync(); await sync();
  assert.deepEqual(store.state.data.mows.map(m => m.id), [555]);
  assert.deepEqual(store.state.data.water.map(m => m.id), [77]);
  assert.ok(cloud.some(r => r.kind === 'mow' && r.id === '555' && !r.deleted));
});

/** Rewinds the sync notes to what version 2.16 leaves behind after it has skipped a planner item. */
async function leaveOldVersion() {
  put('plan', 88, { id: 88, kind: 'FERT', date: '2027-01-15', zoneId: 0 });
  const m = stores.kv.get('syncmeta'); delete m.schema; m.cursor = stamp();
  user++; const uid = `u${user}`; m.uid = uid; // a new user id makes sync.js read the notes again
  store.set({ session: { user: { id: uid } } });
  return m;
}

test('planner items the old version skipped arrive after the update', async () => {
  await start(); await leaveOldVersion();
  await sync();
  assert.deepEqual(store.state.data.plan.map(p => p.id), [88]);
  assert.ok(!cloud.some(r => r.deleted), 'nothing is deleted from the cloud');
});

test("settings the old version didn't know come from the cloud, not from this device's defaults", async () => {
  await start();
  const old = { ...sharedSettings(E.DEFAULT_SETTINGS), latitude: -33 }; delete old.pgrHeatC;
  put('settings', 'main', { ...old, pgrHeatC: 32 });
  const m = await leaveOldVersion();
  const { stable } = await import('../js/records.js');
  m.snap['settings/main'] = stable(old);
  store.set({ data: E.normalise({ ...store.state.data, settings: { ...store.state.data.settings, ...old } }) });
  await sync();
  assert.equal(store.state.data.settings.pgrHeatC, 32);
  assert.equal(cloud.find(r => r.kind === 'settings').data.pgrHeatC, 32);
});

test('a log edited here since the last sync still wins after the update', async () => {
  await start();
  store.update(d => ({ ...d, mows: [mow(1)] })); await sync();
  put('mow', 1, { ...mow(1), heightMm: 30 });
  await leaveOldVersion();
  store.update(d => ({ ...d, mows: [{ ...mow(1), heightMm: 25 }] }));
  await sync();
  assert.equal(cloud.find(r => r.kind === 'mow').data.heightMm, 25);
});

test('a record edited while a long download is running is not missed, and nor is any other', async () => {
  await start();
  for (let i = 1; i <= 2500; i++) put('mow', i, mow(i));
  stores.kv.clear(); store.set({ session: { user: { id: `u${++user}` } }, data: E.emptyData() });
  onPull = () => put('mow', 5, { ...mow(5), heightMm: 30 });
  await sync();
  assert.equal(new Set(store.state.data.mows.map(m => m.id)).size, 2500);
  assert.equal(store.state.data.mows.find(m => m.id === 5).heightMm, 30);
});

const signIn = uid => { store.set({ session: { user: { id: uid } } }); };

test("signing in to another account leaves the first account's logs out of it, and they come back with the first", async () => {
  await start(); const a = store.state.session.user.id;
  store.update(d => ({ ...d, mows: [mow(1)], settings: { ...d.settings, themeMode: 2, latitude: -30 } })); await sync();
  store.update(d => ({ ...d, mows: [...d.mows, mow(2)] })); // not uploaded yet when the person signs out
  const mine = cloud;
  cloud = []; signIn(`u${++user}`); const b = store.state.session.user.id;
  put('water', 9, water(9)); await sync();
  assert.ok(!cloud.some(r => r.kind === 'mow'), "account B doesn't get account A's mow");
  assert.deepEqual(store.state.data.mows, []);
  assert.deepEqual(store.state.data.water.map(w => w.id), [9]);
  assert.equal(store.state.data.settings.themeMode, 2, 'the theme belongs to the device');
  assert.notEqual(store.state.data.settings.latitude, -30);
  cloud = mine; signIn(a); await sync();
  assert.deepEqual(store.state.data.mows.map(m => m.id).sort(), [1, 2]);
  assert.deepEqual(store.state.data.water, []);
  assert.ok(cloud.some(r => r.kind === 'mow' && r.id === '2' && !r.deleted), 'the log that was waiting is uploaded');
  assert.ok(!cloud.some(r => r.deleted));
  assert.notEqual(a, b);
});

test('logs made before the first sign-in ever still go to that account', async () => {
  stores.kv.clear(); cloud = [];
  store.set({ session: null, data: { ...E.emptyData(), mows: [mow(3)] } });
  signIn(`u${++user}`); await sync();
  assert.ok(cloud.some(r => r.kind === 'mow' && r.id === '3'));
});

test('a photo no log uses any more leaves the cloud a week later, not straight away', async () => {
  await start(); const uid = store.state.session.user.id, real = Date.now;
  try {
    stores.photos.set('p_1.jpg', 'x'); stores.photos.set('p_2.jpg', 'y');
    store.update(d => ({ ...d, mows: [{ ...mow(1), photos: ['p_1.jpg', 'p_2.jpg'] }] })); await sync();
    assert.ok(files.has(`${uid}/p_1.jpg`));
    store.update(d => ({ ...d, mows: [{ ...mow(1), photos: ['p_2.jpg'] }] })); await sync();
    assert.ok(files.has(`${uid}/p_1.jpg`), 'kept, in case it is undone');
    Date.now = () => real() + 6 * 86400000; await sync(); assert.ok(files.has(`${uid}/p_1.jpg`));
    Date.now = () => real() + 8 * 86400000; await sync();
    assert.ok(!files.has(`${uid}/p_1.jpg`)); assert.ok(!stores.photos.has('p_1.jpg'));
    assert.ok(files.has(`${uid}/p_2.jpg`)); assert.ok(stores.photos.has('p_2.jpg'));
  } finally { Date.now = real; }
});

test('a photo that comes back within the week is kept', async () => {
  await start(); const uid = store.state.session.user.id, real = Date.now;
  try {
    stores.photos.set('p_3.jpg', 'x');
    const log = { ...mow(1), photos: ['p_3.jpg'] };
    store.update(d => ({ ...d, mows: [log] })); await sync();
    store.update(d => ({ ...d, mows: [] })); await sync();
    store.update(d => ({ ...d, mows: [log] })); await sync();
    Date.now = () => real() + 8 * 86400000; await sync();
    assert.ok(files.has(`${uid}/p_3.jpg`));
    store.update(d => ({ ...d, mows: [] })); await sync(); // the week starts again
    assert.ok(files.has(`${uid}/p_3.jpg`));
  } finally { Date.now = real; }
});

/** Closes and opens the app: only what was stored is left. */
function reopen() { const m = stores.kv.get('syncmeta'); m.uid = `u${++user}`; store.set({ session: { user: { id: m.uid } }, data: structuredClone(stores.kv.get('data')) }); }

test('a sync that is cut off after the download does not write old values over newer ones later', async () => {
  await start();
  store.update(d => ({ ...d, mows: [mow(1)] })); await sync();
  put('mow', 1, { ...mow(1), heightMm: 30 });
  store.update(d => ({ ...d, water: [water(2)] }));
  refuse = 'the connection dropped'; await syncNow(); refuse = null;
  reopen();
  assert.equal(store.state.data.mows[0].heightMm, 30);
  put('mow', 1, { ...mow(1), heightMm: 35 }); // changed again on the other device
  await sync();
  assert.equal(cloud.find(r => r.kind === 'mow').data.heightMm, 35);
  assert.equal(store.state.data.mows[0].heightMm, 35);
  assert.ok(cloud.some(r => r.kind === 'water' && r.id === '2'));
});

test('two devices that change different settings keep both changes', async () => {
  await start();
  store.update(d => ({ ...d, settings: { ...d.settings, latitude: -33, herbHeatC: 29 } })); await sync();
  const s = cloud.find(r => r.kind === 'settings').data;
  put('settings', 'main', { ...s, pgrHeatC: 33, herbHeatC: 28 });
  store.update(d => ({ ...d, settings: { ...d.settings, latitude: -34, herbHeatC: 27 } })); await sync();
  for (const x of [store.state.data.settings, cloud.find(r => r.kind === 'settings').data]) {
    assert.equal(x.latitude, -34, 'changed here'); assert.equal(x.pgrHeatC, 33, 'changed there'); assert.equal(x.herbHeatC, 27, 'changed on both: this device wins');
  }
});

test('settings changed on two devices that never uploaded any keep both changes', async () => {
  await start(); // standard settings don't upload
  put('settings', 'main', { ...sharedSettings(E.DEFAULT_SETTINGS), pgrHeatC: 31 });
  store.update(d => ({ ...d, settings: { ...d.settings, notifyHour: 9 } }));
  await sync();
  assert.equal(store.state.data.settings.pgrHeatC, 31); assert.equal(cloud.find(r => r.kind === 'settings').data.notifyHour, 9);
});
test('an upload that was saved but never answered can still be undone', async () => {
  await start();
  store.update(d => ({ ...d, mows: [mow(5)], settings: { ...d.settings, notifyHour: 9 } }));
  lost = 'No answer'; await syncNow(); lost = null;
  assert.ok(cloud.some(r => r.id === '5')); assert.equal(store.state.sync.error, 'No answer');
  store.update(d => ({ ...d, mows: [], settings: { ...d.settings, notifyHour: 7 } }));
  await sync();
  assert.deepEqual(store.state.data.mows, []); assert.equal(cloud.find(r => r.id === '5').deleted, true);
  assert.equal(store.state.data.settings.notifyHour, 7); assert.equal(cloud.find(r => r.kind === 'settings').data.notifyHour, 7);
});
test('a first sync of thousands of logs is quick', async () => {
  await start();
  for (let i = 1; i <= 6000; i++) cloud.push({ kind: 'mow', id: String(i), data: mow(i), deleted: false, updated_at: stamp() });
  stores.kv.clear(); store.set({ session: { user: { id: `u${++user}` } }, data: E.emptyData() });
  const t = performance.now(); await sync();
  assert.equal(store.state.data.mows.length, 6000);
  assert.ok(performance.now() - t < 1500, `took ${Math.round(performance.now() - t)} ms`);
});

test('signing out only signs out this device', async () => {
  await start(); authCalls = []; await signOut();
  assert.deepEqual(authCalls, [{ scope: 'local' }]); assert.equal(store.state.session, null);
});

test("deleting an account leaves another account's photos that wait on this device", async () => {
  await start(); const a = store.state.session.user.id;
  stores.photos.clear(); stores.photos.set('a.jpg', 'x');
  store.update(d => ({ ...d, mows: [{ ...mow(1), photos: ['a.jpg'] }] })); await sync();
  cloud = []; signIn(`u${++user}`); await sync(); stores.photos.set('b.jpg', 'y');
  store.update(d => ({ ...d, mows: [{ ...mow(2), photos: ['b.jpg'] }] })); await sync();
  await deleteAccount();
  assert.ok(stores.kv.has(`account-${a}`)); assert.deepEqual([...stores.photos.keys()], ['a.jpg']);
});

test('opened without internet, the app stays signed in and does not wait for the login service', async () => {
  const key = `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`, session = { user: { id: 'me', email: 'e' }, expires_at: 1 };
  globalThis.localStorage = { getItem: k => (k === key ? JSON.stringify(session) : null) };
  store.set({ session: null }); offline = true;
  let release; authHook = () => new Promise(r => { release = r; });
  await Promise.race([initAuth(), new Promise((_, no) => setTimeout(() => no(new Error('the app waited')), 300))]);
  assert.equal(store.state.session.user.id, 'me');
  authEvent('INITIAL_SESSION', null); if (release) release(); await new Promise(r => setTimeout(r, 20));
  assert.equal(store.state.session.user.id, 'me', 'no login screen');
  authHook = null; await syncNow(); assert.match(store.state.sync.error, /internet|sign/i);
  offline = false;
  authEvent('SIGNED_OUT', null); assert.equal(store.state.session, null, 'a login that ended for real');
});

test('a deletion made on the other device is applied', async () => {
  await start();
  store.update(d => ({ ...d, mows: [mow(1)] })); await sync();
  put('mow', 1, {}, true); await sync();
  assert.deepEqual(store.state.data.mows, []);
  process.nextTick(() => setTimeout(() => process.exit(process.exitCode ?? 0), 50)); // sync timers would keep Node open
});
