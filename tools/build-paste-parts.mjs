// Makes a compact copy of the reminder function split into 3 short parts, for pasting into the Supabase
// dashboard from a phone (long pastes get cut off). Paste part 1, then 2, then 3, one after another.
// Run: node tools/build-paste-parts.mjs   (needs network for `npx esbuild` the first time)
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const tmp = '/tmp/tp-fn-entry.js';
writeFileSync(tmp, [
  `import { DEFAULT_SETTINGS, localNow, addDays, fetchRecent, fetchArchive, checkReminders, Engine } from '${root}web/js/engine.js';`,
  `import { waterReminders } from '${root}web/js/irrigation.js';`,
  `import { fromRecords } from '${root}web/js/records.js';`,
  `import { generateVapidKeys, sendPush } from '${root}web/js/webpush.js';`,
  readFileSync(root + 'supabase/functions/send-reminders/handler.js', 'utf8'),
].join('\n'));
execSync(`npx --yes esbuild@0.24.0 ${tmp} --bundle --minify --line-limit=120 --format=esm --platform=neutral --target=es2022 --outfile=/tmp/tp-fn.js`, { stdio: 'inherit' });
const lines = readFileSync('/tmp/tp-fn.js', 'utf8').trimEnd().split('\n');
const total = lines.join('\n').length, parts = [[]];
let size = 0;
for (const l of lines) { if (size > total / 3 && parts.length < 3) { parts.push([]); size = 0; } parts[parts.length - 1].push(l); size += l.length + 1; }
const dir = root + 'supabase/functions/send-reminders/paste/';
mkdirSync(dir, { recursive: true });
parts.forEach((p, i) => {
  const head = `// Turf Pilot send-reminders, PART ${i + 1} of 3. Paste parts 1, 2 and 3 one after another.\n`;
  writeFileSync(`${dir}part-${i + 1}-of-3.ts`, head + p.join('\n') + '\n');
  console.log(`part ${i + 1}: ${(head.length + p.join('\n').length)} bytes`);
});
