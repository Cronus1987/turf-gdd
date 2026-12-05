# Turf Pilot for iPad: one-time setup

This sets up the free cloud account that keeps the phone and iPad in sync, the free website that serves the iPad app, and the reminder service. It takes about 15 minutes. Everything here is on free plans.

## 1. Supabase (database, login and reminders)
1. Sign up at [supabase.com](https://supabase.com) and create a project called **turf-pilot** in the **Sydney** region. Leave "Enable Data API" on if it's offered.
2. Go to **SQL Editor**, click **New query**, paste the whole of [`supabase/setup.sql`](../supabase/setup.sql), and press **Run**. It should finish with "Turf Pilot setup complete".
3. Go to **Edge Functions**, then **Deploy a new function**, then **Via Editor**.
   - Name it exactly `send-reminders`.
   - Delete the sample code, paste the whole of [`supabase/functions/send-reminders/index.ts`](../supabase/functions/send-reminders/index.ts), and press **Deploy**.
   - **On a phone**, long pastes get cut off. Use the three short files in [`supabase/functions/send-reminders/paste/`](../supabase/functions/send-reminders/paste/) instead: paste part 1, then part 2 straight after it, then part 3, then press **Deploy**.
   - Open the function's **Details** (or **Settings**) and turn **off** "Verify JWT" / "Enforce JWT verification", then save. (The function checks its own secret key instead.)
4. Go to **Authentication**, then **Sign In / Providers**, then **Email**, and turn **off** "Confirm email". This lets you sign in straight after creating your account. (Optional: once both devices are signed in, turn off "Allow new users to sign up" under Authentication settings so nobody else can create an account.)

## 2. Netlify (hosts the iPad app)
1. Sign up at [netlify.com](https://www.netlify.com) with **GitHub**.
2. **Add new site**, then **Import an existing project**, then **GitHub**, and pick **turf-gdd**. When GitHub asks, allow Netlify access to that repository.
3. Leave the settings as they are (they come from `netlify.toml`) and press **Deploy**.
4. Optional: under **Site configuration**, change the site name to something easy, such as `turf-pilot-keith`, so the address becomes `https://turf-pilot-keith.netlify.app`.

Netlify redeploys by itself whenever the app changes on GitHub.

## 3. Phone first
1. Install Turf Pilot 2.2 from the latest GitHub release.
2. Open **Settings**, then **Account & sync**, then **Create account** with your email and a password. Your existing logs upload.

## 4. iPad
1. Open your Netlify address in **Safari**.
2. Tap **Share**, then **Add to Home Screen**, then **Add**.
3. Open Turf Pilot from the Home Screen and **Sign in** with the same email and password. Your logs appear.
4. Go to **Settings**, then **Notifications on this device**, then **Turn on notifications**, and allow them. Tap **Test**: a notification should arrive within 2 minutes.

## How it works
- Each log entry, product, zone and the shared settings is one row in the `records` table. Row-level security means an account can only read and write its own rows. Photos go to a private `photos` storage bucket.
- The iPad's reminders come from the `send-reminders` function, which `pg_cron` calls every 2 minutes. Once a day, at the "Daily check time" from Settings (iPad time zone), it runs the same reminder rules as the Android app and pushes anything new. The phone keeps making its own reminders locally.
- The web app's engine (`web/js/engine.js`) is a straight port of the Android engine. `node web/test/engine.test.mjs` runs the same checks as the Android unit tests.
- After changing `web/js/engine.js`, `records.js`, `webpush.js` or `handler.js`, run `node tools/build-function.mjs` and redeploy the function by pasting the new `index.ts`.

## Troubleshooting
- **"The reminder service has not started yet"** when turning on notifications: the function has not run yet. Check step 1.3 (name `send-reminders`, Verify JWT off), wait 2 minutes, and try again.
- **No test notification**: in Supabase, open **Edge Functions**, then `send-reminders`, then **Logs**. You can also run `select * from cron.job_run_details order by start_time desc limit 5;` in the SQL Editor.
- **Notifications on iPad need iPadOS 16.4 or later**, and the app must be opened from the Home Screen icon, not from a Safari tab.
