import { chromium, devices } from 'playwright';
import { mkdirSync } from 'fs';
const base = process.argv[2], out = process.argv[3];
mkdirSync(out, { recursive: true });
const q = '?type=map&location=coordinates&metricRain=mm&metricTemp=%C2%B0C&metricWind=km%2Fh&zoom=6&overlay=radar&product=radar&level=surface&lat=-32.25&lon=148.6&detailLat=-32.25&detailLon=148.6&marker=true&message=true';
const wvUA = 'Mozilla/5.0 (Linux; Android 14; Pixel 7 Build/UQ1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36';
const browser = await chromium.launch();
const cases = [
  ['top-desktop', 'https://embed.windy.com/embed.html' + q, {}],
  ['top-webview-ua', 'https://embed.windy.com/embed.html' + q, { ...devices['Pixel 7'], userAgent: wvUA }],
  ['top-mobile', 'https://embed.windy.com/embed.html' + q, { ...devices['Pixel 7'] }],
  ['iframe-webview-ua', base + '/iframe.html' + q, { ...devices['Pixel 7'], userAgent: wvUA }],
];
for (const [name, url, opts] of cases) {
  const ctx = await browser.newContext({ viewport: { width: 380, height: 300 }, ...opts, ...(opts.viewport ? { viewport: { width: 380, height: 300 } } : {}) });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log(name, 'pageerror:', e.message));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log(name, 'console:', m.text().slice(0, 200)); });
  p.on('response', r => { if (r.status() >= 400) console.log(name, 'http', r.status(), r.url().slice(0, 150)); });
  p.on('requestfailed', r => console.log(name, 'failed:', r.url().slice(0, 150), r.failure()?.errorText));
  await p.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(e => console.log(name, 'goto', e.message));
  await p.waitForTimeout(12000);
  await p.screenshot({ path: `${out}/${name}.png` });
  console.log('saved', name);
  await ctx.close();
}
await browser.close();
