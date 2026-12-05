// Fills in the Supabase project URL and publishable (anon) key everywhere they're needed.
// Usage: node tools/configure.mjs https://abcd.supabase.co sb_publishable_xxx
import { readFileSync, writeFileSync } from 'node:fs';
const [url, key] = process.argv.slice(2);
if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url || '') || !key) { console.error('usage: node tools/configure.mjs https://<ref>.supabase.co <publishable key>'); process.exit(1); }
const root = new URL('..', import.meta.url).pathname;
for (const f of ['web/js/config.js', 'app/src/main/java/com/turfgdd/app/data/Cloud.kt', 'supabase/setup.sql']) {
  const p = root + f; const s = readFileSync(p, 'utf8');
  const out = s.replaceAll('__PROJECT_URL__', url).replaceAll('__PUBLISHABLE_KEY__', key);
  writeFileSync(p, out); console.log(out === s ? 'unchanged' : 'updated', f);
}
