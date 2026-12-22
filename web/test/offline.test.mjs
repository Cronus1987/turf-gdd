// The service worker has to keep every script, or the app opens blank without internet.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const root = new URL('../', import.meta.url);

test('every script is saved for offline use', () => {
  const sw = fs.readFileSync(new URL('sw.js', root), 'utf8');
  const missing = fs.readdirSync(new URL('js/', root)).filter(f => f.endsWith('.js') && !sw.includes(`'js/${f}'`));
  assert.deepEqual(missing, []);
});
