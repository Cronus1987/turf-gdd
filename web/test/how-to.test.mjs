// The public user guide (/how-to): its files and jump links must exist, and it must still match the app's buttons, tabs and reports.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SECTIONS, LAYOUTS, PRESETS } from '../js/report.js';
const root = new URL('../', import.meta.url), read = f => fs.readFileSync(new URL(f, root), 'utf8');
const page = read('how-to.html');
const has = s => page.includes(s.replaceAll('&', '&amp;'));

test('every file and jump link on the user guide exists', () => {
  for (const [, u] of page.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (u.startsWith('#')) assert.ok(page.includes(`id="${u.slice(1)}"`), `${u} goes nowhere`);
    else if (u === '/guide') assert.ok(fs.existsSync(new URL('guide.html', root)));
    else if (!/^https:|^\/$/.test(u)) assert.ok(fs.existsSync(new URL(u, root)), `${u} is missing`);
  }
});

test('the user guide explains every report section and look', () => {
  for (const s of [...SECTIONS.map(x => x.label), ...LAYOUTS.map(x => x[1])]) assert.ok(page.includes(`>${s.replaceAll('&', '&amp;')}</h4>`), `"${s}" has no heading in the guide`);
  assert.ok(PRESETS.some(x => x[1] === 'This season') && has('This season'));
});

test('the buttons the user guide names are still in the app', () => {
  const app = fs.readdirSync(new URL('js/', root)).filter(f => f.endsWith('.js')).map(f => read(`js/${f}`)).join('');
  for (const b of ['Log it', 'Done', 'Reschedule', 'Plan input', 'All reminders', 'Taking effect', 'Peak suppression', 'Reapply soon', 'Reapply now', 'Wait for rain', 'Log mow', 'Log PGR', 'Log input', 'Log water',
    'Lawn work', 'Clippings collected', 'Product needed', 'Save to my products', 'One-off job', 'Renovation', 'Growth regulation outlook', 'Actual growth regulation', 'Clippings since PGR', 'Use starter program',
    'Add to plan', 'Copy last season', 'Season at a glance', 'Import from spreadsheet', 'In the shed', 'Bought more', 'Stocktake', 'This is my plant growth regulator', 'Compare with same dates last year',
    'Break down by area', 'Share PDF', 'Spreadsheet (CSV) files', 'Export CSV', 'Daily weather and GDD', 'Morning summary time', 'Smart mow reminder', 'Correct past logs too', 'Account & sync', 'Heat and frost stress', 'Spray windows'])
    assert.ok(has(b) && (app.includes(b) || app.includes(b.replaceAll('&', '&amp;'))), `"${b}" is not in both the guide and the app`);
});
