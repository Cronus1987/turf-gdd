// Reminder job for Turf Pilot (web / iPad). Called every 2 minutes by pg_cron (see supabase/setup.sql).
// It sends test notifications on request, and once a day (at the "Daily check time" from Settings, in the
// iPad's time zone) works out the same reminders the Android app does and pushes the new ones.
// The engine, records and web push code above this point are copied in by tools/build-function.mjs.

function jsonResponse(o, status = 200) {
  return new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
}

async function loadWeather(s) {
  const rec = await fetchRecent(s.latitude, s.longitude);
  const wx = { latitude: s.latitude, longitude: s.longitude, recent: rec.days, hourly: rec.hours, archive: [], timezone: rec.timezone };
  try {
    wx.archive = await fetchArchive(s.latitude, s.longitude, addDays(rec.today, -3 * 365), addDays(rec.today, -6));
  } catch (_) { /* normals are optional */ }
  return wx;
}

async function handle(body) {
  const { key, url, apikey } = body || {};
  if (!key || !url || !apikey) return jsonResponse({ error: 'missing key/url/apikey' }, 400);
  const headers = { apikey, 'Content-Type': 'application/json' };
  if (!apikey.startsWith('sb_')) headers.Authorization = `Bearer ${apikey}`; // legacy anon JWT
  const rpc = async (fn, args = {}) => {
    const r = await fetch(`${url}/rest/v1/rpc/${fn}`, { method: 'POST', headers, body: JSON.stringify({ k: key, ...args }) });
    const t = await r.text();
    if (!r.ok) throw new Error(`${fn}: ${r.status} ${t}`);
    return t ? JSON.parse(t) : null;
  };

  let vapid = await rpc('cron_vapid');
  if (!vapid || !vapid.publicKey || !vapid.privateJwk) {
    const g = await generateVapidKeys();
    vapid = await rpc('cron_vapid', { pub: g.publicKey, priv: g.privateJwk });
  }

  const jobs = (await rpc('cron_jobs')) || [];
  const log = [];
  for (const job of jobs) {
    const subs = job.subs || [];
    if (!subs.length) continue;
    const settings = { ...DEFAULT_SETTINGS, ...(job.settings || {}) };
    const tz = subs.find(s => s.tz)?.tz || 'Australia/Sydney';
    const nowDevice = localNow(tz);
    const requests = job.requests || [];
    const tests = requests.filter(r => r.kind === 'test');
    const checks = requests.filter(r => r.kind === 'check');
    const dailyDue = job.last_daily !== nowDevice.slice(0, 10) && +nowDevice.slice(11, 13) >= settings.notifyHour;
    const keys = []; let err = null; let daily = null;

    const pushAll = async (payload) => {
      let ok = 0;
      for (const s of subs) {
        try {
          const st = await sendPush(s, payload, vapid, s.origin || 'mailto:turf-pilot@example.invalid');
          if (st === 404 || st === 410) await rpc('cron_drop_sub', { ep: s.endpoint });
          else if (st >= 200 && st < 300) ok++;
          else log.push(`push ${st}`);
        } catch (e) { log.push(`push error ${e.message}`); }
      }
      return ok;
    };

    if (tests.length) await pushAll({ title: 'Turf Pilot', body: 'Notifications are working.', tag: `test-${Date.now()}` });

    if (dailyDue || checks.length) {
      try {
        const ud = await rpc('cron_user_data', { uid: job.user_id });
        const all = fromRecords(ud.records || []);
        all.settings = { ...settings, ...all.settings };
        const wx = await loadWeather(all.settings);
        const nowLawn = localNow(wx.timezone || tz);
        const done = new Set(ud.notified || []);
        const due = checkReminders(all, wx, nowLawn).filter(r => !done.has(r.key));
        for (const r of due) {
          if (await pushAll({ title: r.title, body: r.body, tag: r.key }) > 0) keys.push(r.key);
        }
        if (dailyDue) daily = nowDevice.slice(0, 10);
        log.push(`${job.user_id}: ${due.length} reminder(s)`);
      } catch (e) { err = String(e.message || e); log.push(err); }
    }
    if (tests.length || checks.length || daily || err || keys.length) {
      await rpc('cron_done', { uid: job.user_id, keys, daily, req_ids: requests.map(r => r.id), err });
    }
  }
  return jsonResponse({ ok: true, users: jobs.length, log });
}

Deno.serve(async (req) => {
  let body = {};
  try { body = await req.json(); } catch (_) { /* empty */ }
  try { return await handle(body); } catch (e) { return jsonResponse({ error: String(e.message || e) }, 500); }
});
