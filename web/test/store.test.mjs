// Saving on the device (store.js): Safari can drop its database connection, and storage can be full.
import test from 'node:test';
import assert from 'node:assert/strict';

const saved = new Map(); let opens = 0, dead = false, full = false;
globalThis.indexedDB = { open: () => {
  opens++; const mine = opens, req = {};
  req.result = { transaction: () => {
    if (dead && mine === 1) throw new DOMException('The connection was closed', 'InvalidStateError');
    const t = {}; let err = false;
    setTimeout(() => { if (err) { t.error = new DOMException('full', 'QuotaExceededError'); (t.onabort || (() => {}))(); } else t.oncomplete(); }, 1);
    t.objectStore = () => ({ get: k => ({ result: saved.get(k) }), put: (v, k) => { if (full) err = true; else saved.set(k, v); return { result: k }; } });
    return t;
  } };
  setTimeout(() => req.onsuccess(), 0); return req;
} };
const store = await import('../js/store.js');
const wait = () => new Promise(r => setTimeout(r, 30));

test('a log is saved after the browser closed the database', async () => {
  await store.init(); dead = true;
  store.update(d => ({ ...d, mows: [{ id: 1, date: '2026-12-22', heightMm: 20 }] })); await wait();
  assert.equal(saved.get('data').mows.length, 1); assert.equal(store.state.error, null);
});
test('a save that fails says so', async () => {
  full = true; store.update(d => ({ ...d, mows: [] })); await wait(); full = false;
  assert.match(store.state.error, /couldn't be saved/i);
});
