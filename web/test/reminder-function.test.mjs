// Runs the generated send-reminders function against a pretend database and push service.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { climate, weather } from './helpers/lawns.mjs';
const root = new URL('../../', import.meta.url).pathname;
const file = `${root}supabase/functions/send-reminders/index.ts`;

test('the function to paste is up to date with its source', () => {
  const before = fs.readFileSync(file, 'utf8');
  execFileSync('node', [`${root}tools/build-function.mjs`]);
  const after = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(file, before);
  assert.ok(before === after, 'run node tools/build-function.mjs and commit index.ts');
});

test('one summary goes out at the chosen time, and Test and Check now each send one notification', async () => {
  let handler, now = Date.UTC(2026, 11, 21, 19, 10); // 6:10 am in Sydney
  const RealDate = Date, realFetch = globalThis.fetch;
  globalThis.Deno = { env: { get: k => ({ SUPABASE_URL: 'https://x.test', SUPABASE_ANON_KEY: 'sb_x' }[k]) }, serve: f => { handler = f; } };
  globalThis.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } };
  const wx = weather(climate('2022-01-01', '2027-12-31'), '2026-12-22');
  const b64 = u => Buffer.from(u).toString('base64url');
  const kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const sub = { endpoint: 'https://web.push.apple.com/x', tz: 'Australia/Sydney', p256dh: b64(await crypto.subtle.exportKey('raw', kp.publicKey)), auth: b64(crypto.getRandomValues(new Uint8Array(16))) };
  const db = { notified: [], last: '2026-12-21', requests: [], vapid: null };
  let pushes = 0, status = 201;
  globalThis.fetch = async (url, o) => {
    const u = String(url), json = x => new Response(JSON.stringify(x));
    if (u.includes('push.apple')) { pushes++; return new Response('', { status }); }
    if (u.includes('open-meteo')) {
      const r = u.includes('archive') ? wx.archive.slice(-900) : wx.recent;
      return json({ timezone: 'Australia/Sydney', current: { time: '2026-12-22T06:10', temperature_2m: 20 }, hourly: { time: [] }, daily: { time: r.map(d => d.date),
        temperature_2m_max: r.map(d => d.tMax), temperature_2m_min: r.map(d => d.tMin), precipitation_sum: r.map(() => 0), et0_fao_evapotranspiration: r.map(d => d.et0) } });
    }
    const a = JSON.parse(o.body), fn = u.split('/').pop();
    if (fn === 'cron_vapid') { if (a.pub) db.vapid = { publicKey: a.pub, privateJwk: a.priv }; return json(db.vapid); }
    if (fn === 'cron_jobs') return json([{ user_id: 'u', subs: [sub], settings: {}, last_daily: db.last, requests: db.requests }]);
    if (fn === 'cron_user_data') return json({ records: [], notified: db.notified });
    if (fn === 'cron_done') { db.notified.push(...a.keys); if (a.daily) db.last = a.daily; db.requests = db.requests.filter(r => !a.req_ids.includes(r.id)); }
    return json(null);
  };
  try {
    const copy = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fn-')), 'fn.mjs');
    fs.copyFileSync(file, copy); await import(copy);
    const tick = async () => { const r = await handler(new Request('https://f', { method: 'POST', body: JSON.stringify({ key: 'k'.repeat(40) }) })); assert.equal(r.status, 200, await r.text()); now += 120000; };
    for (let i = 0; i < 20; i++) await tick();
    assert.equal(pushes, 0, 'nothing before 7 am');
    now = Date.UTC(2026, 11, 21, 20, 0); // 7 am
    for (let i = 0; i < 20; i++) await tick();
    assert.equal(pushes, 1, 'one summary'); assert.equal(db.last, '2026-12-22'); assert.ok(db.notified.includes('today-2026-12-22'));
    // The push service is down at 7 am: the summary goes out once it is back, and only once.
    Object.assign(db, { last: '2026-12-21', notified: [] }); pushes = 0; status = 503; now = Date.UTC(2026, 11, 21, 20, 0);
    for (let i = 0; i < 15; i++) await tick();
    assert.equal(pushes, 3, 'tried every ten minutes'); assert.equal(db.last, '2026-12-21'); assert.deepEqual(db.notified, []);
    pushes = 0; status = 201;
    for (let i = 0; i < 20; i++) await tick();
    assert.equal(pushes, 1); assert.equal(db.last, '2026-12-22');
    // Still down hours later: it gives up for the day.
    Object.assign(db, { last: '2026-12-21', notified: [] }); status = 503; now = Date.UTC(2026, 11, 21, 23, 0);
    await tick(); assert.equal(db.last, '2026-12-22'); status = 201;
    for (const kind of ['test', 'check']) {
      pushes = 0; db.requests = [{ id: 1, kind }];
      for (let i = 0; i < 5; i++) await tick();
      assert.equal(pushes, 1, kind); assert.deepEqual(db.requests, []);
    }
  } finally { globalThis.Date = RealDate; globalThis.fetch = realFetch; }
});
