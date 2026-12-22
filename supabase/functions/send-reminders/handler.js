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

// Only real push services are contacted, so a bad row in push_subs can't make the job call other servers.
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^(web\.push|[a-z0-9-]+\.push)\.apple\.com$/, /^updates\.push\.services\.mozilla\.com$/,
  /^[a-z0-9.-]+\.notify\.windows\.com$/, /^android\.googleapis\.com$/];
function isPushEndpoint(ep) {
  try { const u = new URL(ep); return u.protocol === 'https:' && PUSH_HOSTS.some(re => re.test(u.hostname)); } catch (_) { return false; }
}

// The project address and key come from Supabase itself, never from the request, so callers can't point the
// job at another server. The cron key in the body is checked by the database before anything else happens.
function projectKey(req) {
  try { const k = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') || '{}'); if (k.default) return k.default; } catch (_) { /* fall through */ }
  return Deno.env.get('SUPABASE_ANON_KEY') || req.headers.get('apikey') || '';
}

async function handle(body, req) {
  const { key } = body || {};
  const url = (Deno.env.get('SUPABASE_URL') || '').replace(/\/$/, '');
  const apikey = projectKey(req);
  if (typeof key !== 'string' || key.length < 32) return jsonResponse({ error: 'forbidden' }, 403);
  if (!url || !apikey) return jsonResponse({ error: 'function is missing SUPABASE_URL or its API key' }, 500);
  const headers = { apikey, 'Content-Type': 'application/json' };
  if (!apikey.startsWith('sb_')) headers.Authorization = `Bearer ${apikey}`; // legacy anon JWT
  const rpc = async (fn, args = {}) => {
    const r = await fetch(`${url}/rest/v1/rpc/${fn}`, { method: 'POST', headers, body: JSON.stringify({ k: key, ...args }) });
    const t = await r.text();
    if (!r.ok) throw new Error(`${fn}: ${r.status} ${t}`);
    return t ? JSON.parse(t) : null;
  };

  let vapid;
  try { vapid = await rpc('cron_vapid'); } catch (e) {
    if (/forbidden/.test(e.message)) return jsonResponse({ error: 'forbidden' }, 403);
    throw e;
  }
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
    // Watering reminders go out in their own hour (default 6 am). A "water-chk-<date>" key marks the day as checked,
    // so the weather is only fetched once.
    const waterOn = settings.waterNotify !== false;
    const waterHour = +nowDevice.slice(11, 13) === (settings.waterHour ?? 6);
    const waterKey = `water-chk-${nowDevice.slice(0, 10)}`;
    const keys = []; let err = null; let daily = null;

    const pushAll = async (payload) => {
      let ok = 0;
      for (const s of subs) {
        if (!isPushEndpoint(s.endpoint)) { await rpc('cron_drop_sub', { ep: s.endpoint }); log.push('dropped non-push endpoint'); continue; }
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

    if (dailyDue || checks.length || (waterOn && waterHour)) {
      try {
        const ud = await rpc('cron_user_data', { uid: job.user_id });
        const done = new Set(ud.notified || []);
        const full = dailyDue || checks.length;
        if (full || !done.has(waterKey)) {
          const all = fromRecords(ud.records || []);
          all.settings = { ...settings, ...all.settings };
          const wx = await loadWeather(all.settings);
          const nowLawn = localNow(wx.timezone || tz);
          const lawnToday = nowLawn.slice(0, 10);
          const waterTime = waterOn && +nowDevice.slice(11, 13) >= (settings.waterHour ?? 6);
          const water = waterTime ? waterReminders(all, new Engine(wx, all.settings, lawnToday), lawnToday) : [];
          if (waterTime) keys.push(waterKey);
          const due = [...(full ? checkReminders(all, wx, nowLawn) : []), ...water].filter(r => !done.has(r.key));
          for (const r of due) {
            if (await pushAll({ title: r.title, body: r.body, tag: r.key }) > 0) keys.push(r.key);
          }
          log.push(`${job.user_id}: ${due.length} reminder(s)`);
        }
        if (dailyDue) daily = nowDevice.slice(0, 10);
      } catch (e) { err = String(e.message || e); log.push(err); }
    }
    if (tests.length || checks.length || daily || err || keys.length) {
      await rpc('cron_done', { uid: job.user_id, keys, daily, req_ids: requests.map(r => r.id), err });
    }
  }
  return jsonResponse({ ok: true, users: jobs.length, log });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return jsonResponse({ error: 'POST only' }, 405);
  let body = {};
  try { body = await req.json(); } catch (_) { /* empty */ }
  try { return await handle(body, req); } catch (e) { return jsonResponse({ error: String(e.message || e) }, 500); }
});
