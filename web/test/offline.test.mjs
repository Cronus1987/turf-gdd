// The service worker has to keep every script, or the app opens blank without internet.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root = new URL('../', import.meta.url);

test('every script is saved for offline use', () => {
  const sw = fs.readFileSync(new URL('sw.js', root), 'utf8');
  const missing = fs.readdirSync(new URL('js/', root)).filter(f => f.endsWith('.js') && !sw.includes(`'js/${f}'`));
  assert.deepEqual(missing, []);
});

/** The service worker with a pretend network and cache. */
function worker(network, cached = { 'js/app.js': 'old app', './': 'old page' }) {
  const on = {}, hit = k => (typeof k === 'string' ? k : k.url.replace('https://app.test/', '')) || './';
  const cache = { match: async k => cached[hit(k)] && { ok: true, body: cached[hit(k)] }, put: async () => {}, addAll: async () => {} };
  const timers = [];
  vm.runInNewContext(fs.readFileSync(new URL('sw.js', root), 'utf8'), { URL, Promise, location: { origin: 'https://app.test' }, fetch: network,
    setTimeout: f => { timers.push(f); }, clearTimeout() {}, caches: { open: async () => cache, match: cache.match, keys: async () => [] }, self: { addEventListener: (n, f) => { on[n] = f; }, registration: {}, clients: {} } });
  return { timers, get: (path, mode) => new Promise(res => on.fetch({ request: { url: `https://app.test/${path}`, method: 'GET', mode: mode || (path ? 'cors' : 'navigate') }, respondWith: res })) };
}
const reply = (status, body) => ({ ok: status < 400, status, body, clone: () => ({}) });

test('new files come from the internet when it answers', async () => assert.equal((await worker(async () => reply(200, 'new')).get('js/app.js')).body, 'new'));
test('a server fault opens the saved app instead of an error page', async () => {
  const w = worker(async () => reply(503, 'Site paused'));
  assert.equal((await w.get('')).body, 'old page'); assert.equal((await w.get('js/app.js')).body, 'old app');
  assert.equal((await w.get('js/none.js')).status, 503);
});
test('the saved page is never index.html, which Cloudflare answers with a redirect that Safari will not open', async () => {
  const sw = fs.readFileSync(new URL('sw.js', root), 'utf8');
  assert.ok(!/'index\.html'/.test(sw));
  const w = worker(async () => { throw new Error('offline'); }, { './': 'saved page' });
  assert.equal((await w.get('some/page', 'navigate')).body, 'saved page');
});
test('a connection that hangs opens the saved app after a few seconds', async () => {
  const w = worker(() => new Promise(() => {})), got = w.get('js/app.js');
  await new Promise(r => setImmediate(r)); w.timers.forEach(f => f());
  assert.equal((await Promise.race([got, new Promise(r => setTimeout(() => r({ body: 'still waiting' }), 200))])).body, 'old app');
});
