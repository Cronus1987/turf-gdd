// The layout widths are in both ui.js and app.css. If they differ, a screen gets the columns of one layout and the styles of another.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('ui.js and app.css change layout at the same widths', () => {
  const [, ...widths] = read('js/ui.js').match(/WIDE = (\d+), HD = (\d+), ULTRA = (\d+)/), css = read('css/app.css');
  for (const w of widths) assert.ok(css.includes(`@media (min-width: ${w}px)`), `app.css has no layout from ${w} px`);
  assert.ok(css.includes(`(min-width: ${widths[1]}px) and (max-width: ${widths[2] - 1}px)`), 'the HD layout stops where widescreen starts');
});
