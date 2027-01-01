// The public getting started page (/guide): its files and jump links must exist, and the buttons it names must still be in the app.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const root = new URL('../', import.meta.url), read = f => fs.readFileSync(new URL(f, root), 'utf8');
const page = read('guide.html');

test('every file and jump link on the guide exists', () => {
  for (const [, u] of page.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (u.startsWith('#')) assert.ok(page.includes(`id="${u.slice(1)}"`), `${u} goes nowhere`);
    else if (!/^https:|^\/$|^\/how-to$/.test(u)) assert.ok(fs.existsSync(new URL(u, root)), `${u} is missing`);
  }
});

test('the buttons the guide names are still in the app', () => {
  const app = ['app', 'setup', 'settings', 'home', 'todaycard'].map(f => read(`js/${f}.js`)).join('');
  for (const b of ['Create account', 'Sign in', 'Forgot password?', 'Use my location', 'Add another area', 'No, or not yet', 'Send me the summary', 'Finish', 'Guided setup',
    'Sync now', 'Turn on notifications', 'Notifications on this device', 'Set up my lawn', 'Log mow', 'Log input', 'Log water', 'Lawn work', 'Log PGR', 'Log it', 'Reschedule'])
    assert.ok(page.includes(b) && app.includes(b), `"${b}" is not in both the guide and the app`);
});
