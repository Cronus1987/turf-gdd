// The public Android download (/android): the page, the redirect and the release build must agree on the file's name.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const root = new URL('../', import.meta.url), read = f => fs.readFileSync(new URL(f, root), 'utf8');

test('the download link gets a file that every release publishes', () => {
  const [, file] = read('_redirects').match(/^\/android\.apk https:\/\/github\.com\/Cronus1987\/turf-gdd\/releases\/latest\/download\/(\S+) 302$/m);
  const build = read('../.github/workflows/build.yml');
  assert.match(build, new RegExp(`app-release\\.apk ${file}\\n`));
  assert.match(build.slice(build.indexOf('files: |')), new RegExp(`^ +${file}$`, 'm'));
});

test('the download page uses that link, and its guide links exist', () => {
  const page = read('android.html'), guide = read('guide.html');
  assert.ok(page.includes('href="/android.apk"') && page.includes("location.href = '/android.apk'"));
  for (const [, id] of page.matchAll(/href="\/guide#([^"]+)"/g)) assert.ok(guide.includes(`id="${id}"`), `/guide#${id} goes nowhere`);
  for (const g of ['guide.html', 'how-to.html']) assert.ok(read(g).includes('turf-pilot.turfpilot.workers.dev/android"'), `${g} doesn't link to the download`);
});
