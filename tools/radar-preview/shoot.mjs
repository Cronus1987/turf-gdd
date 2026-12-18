import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const base = process.argv[2], out = process.argv[3];
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, timezoneId: 'Australia/Sydney', locale: 'en-AU' });
async function shot(name, qs, sel, wait) {
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log(name, 'pageerror:', e.message));
  p.on('requestfailed', r => console.log(name, 'failed:', r.url().slice(0,120), r.failure()?.errorText));
  p.on('response', r => { if (r.status() >= 400) console.log(name, 'http', r.status(), r.url().slice(0,120)); });
  await p.goto(base + '?' + qs, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
  await p.waitForTimeout(wait);
  if (sel) await p.locator(sel).screenshot({ path: `${out}/${name}.png` });
  else await p.screenshot({ path: `${out}/${name}.png` });
  console.log('saved', name);
  await p.close();
}
await shot('rainviewer-card', 'only=rainviewer&still=1', '#rv', 8000);
await shot('windy-card', 'only=windy', '#wy', 15000);
await shot('rainviewer-full', 'only=rainviewer&still=1&full=1', null, 8000);
await shot('windy-full', 'only=windy&full=1', null, 15000);
await browser.close();
