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

## 2. Cloudflare (hosts the iPad app)
1. Sign up at [cloudflare.com](https://dash.cloudflare.com/sign-up) and open **Workers & Pages**.
2. **Create application**, connect **GitHub**, choose **Only select repositories**, and pick **turf-gdd**.
3. Name it exactly `turf-pilot`, set the build command to `exit 0`, leave the deploy command as `npx wrangler deploy`, and deploy. The rest comes from `wrangler.jsonc`.
4. Under **Workers & Pages > Account details > Subdomain**, choose the middle part of the address. The app is then at `https://turf-pilot.<subdomain>.workers.dev`.

Cloudflare publishes by itself whenever the app changes on GitHub.

## 2b. Account emails (password reset, change email)
1. In Supabase, go to **Authentication**, then **URL Configuration**.
   - Set **Site URL** to your Cloudflare address, for example `https://turf-pilot.turfpilot.workers.dev`.
   - Under **Redirect URLs**, add the same address with `/**` on the end, for example `https://turf-pilot.turfpilot.workers.dev/**`, and save.
2. Supabase's built-in email only sends to members of your Supabase team, and only a few an hour. That's fine for your own account. **Before other people use the app**, connect a free email service so their reset links arrive:
   - Sign up for a free sender such as [Resend](https://resend.com) or [Brevo](https://www.brevo.com) and get its SMTP details (host, port, username, password).
   - In Supabase, go to **Authentication**, then **Emails**, then **SMTP Settings**, turn on **Enable custom SMTP**, fill in those details, and save.

## 3. Phone first
1. Install Turf Pilot 2.2 from the latest GitHub release.
2. Open **Settings**, then **Account & sync**, then **Create account** with your email and a password. Your existing logs upload.

## 4. iPad
1. Open your Cloudflare address in **Safari**.
2. Tap **Share**, then **Add to Home Screen**, then **Add**.
3. Open Turf Pilot from the Home Screen and **Sign in** with the same email and password. Your logs appear.
4. Go to **Settings**, then **Notifications on this device**, then **Turn on notifications**, and allow them. Tap **Test**: a notification should arrive within 2 minutes.

## Updating to 2.10 (safer reminders and account options)
Do these once, in this order. Your data and notifications carry on as before.
1. **SQL Editor**: paste the whole of the new [`supabase/setup.sql`](../supabase/setup.sql) and press **Run**. It should finish with "Turf Pilot setup complete".
2. **Edge Functions**, then `send-reminders`, then **Code**: replace everything with the new [`index.ts`](../supabase/functions/send-reminders/index.ts) (or the three parts in `paste/` on a phone) and press **Deploy**. Leave "Verify JWT" off.
3. Do step 2b above (URL Configuration, and custom SMTP if other people will use the app).
4. On the iPad, open Settings and tap **Test** under Notifications. A notification should arrive within 2 minutes.

## Updating to 2.11 (shared product library)
1. **SQL Editor**: paste the whole of the new [`supabase/setup.sql`](../supabase/setup.sql) and press **Run**. It should finish with "Turf Pilot setup complete". No function changes this time.
2. That run creates the library, makes the **first account ever created** its owner, and fills the library with that account's products. Check it on the phone or iPad: Settings > Shared product library should say "You manage this library".
3. To hand the library to a different account later, open **Table Editor > app_config** and set `library_owner` to that user's id (Authentication > Users).

## Updating to 2.16 (grass type per zone)
1. **Edge Functions**, then `send-reminders`, then **Code**: replace everything with the new [`index.ts`](../supabase/functions/send-reminders/index.ts) (or the three parts in `paste/` on a phone) and press **Deploy**. Leave "Verify JWT" off. No SQL changes this time.
2. Until you do this, iPad reminders keep using the lawn's default grass model for every zone.

## Updating to 2.20 (season planner)
1. **Edge Functions**, then `send-reminders`, then **Code**: replace everything with the new [`index.ts`](../supabase/functions/send-reminders/index.ts) (or the three parts in `paste/` on a phone) and press **Deploy**. Leave "Verify JWT" off. No SQL changes this time.
2. Until you do this, the iPad shows the plan but doesn't get the 3-day reminders for planned items. The phone makes its own.

## Updating to 2.22 (disease risk alerts)
1. **Edge Functions**, then `send-reminders`, then **Code**: replace everything with the new [`index.ts`](../supabase/functions/send-reminders/index.ts) (or the three parts in `paste/` on a phone) and press **Deploy**. Leave "Verify JWT" off. No SQL changes this time.
2. Without this the Disease risk card still works on the iPad, but disease alerts only come from the phone.

## Updating to 2.23 (watering reminders)
1. **Edge Functions**, then `send-reminders`, then **Code**: replace everything with the new [`index.ts`](../supabase/functions/send-reminders/index.ts) (or the three parts in `paste/` on a phone) and press **Deploy**. Leave "Verify JWT" off. No SQL changes this time.
2. Until you do this, the iPad shows the watering plan but doesn't send the morning watering reminder.

## Updating to 2.24 (heat and frost stress alerts)
1. **Edge Functions**, then `send-reminders`, then **Code**: replace everything with the new [`index.ts`](../supabase/functions/send-reminders/index.ts) (or the three parts in `paste/` on a phone) and press **Deploy**. Leave "Verify JWT" off. No SQL changes this time.
2. Until you do this, the Stress watch card and log warnings still work on the iPad, but its frost and heat notifications don't yet say what to hold off on.

## Updating to 2.25 (product stock)
1. **Edge Functions**, then `send-reminders`, then **Code**: replace everything with the new [`index.ts`](../supabase/functions/send-reminders/index.ts) (or the three parts in `paste/` on a phone) and press **Deploy**. Leave "Verify JWT" off. No SQL changes this time.
2. Until you do this, stock still works on the iPad, but low-stock notifications only come from the phone.

## Updating to 2.26 (test notification fix)
1. **Edge Functions**, then `send-reminders`, then **Code**: replace everything with the new [`index.ts`](../supabase/functions/send-reminders/index.ts) (or the three parts in `paste/` on a phone) and press **Deploy**. Leave "Verify JWT" off. No SQL changes this time.
2. Until you do this, a test notification can repeat every 2 minutes in the watering hour, PGR reminders still come in winter, and a deleted zone still gets its own reminders on the iPad.

## Updating to 2.27 (Today card and morning summary)
1. **Edge Functions**, then `send-reminders`, then **Code**: replace everything with the new [`index.ts`](../supabase/functions/send-reminders/index.ts) (or the parts in `paste/` on a phone) and press **Deploy**. Leave "Verify JWT" off. No SQL changes this time. If you skipped the 2.26 paste, this one covers it.
2. Until you do this, the iPad still gets the old separate notifications, and they ignore jobs you removed or moved.

## Updating to 2.28 (retry and spraying weather)
1. **Edge Functions**, then `send-reminders`, then **Code**: replace everything with the new [`index.ts`](../supabase/functions/send-reminders/index.ts) (or the parts in `paste/` on a phone) and press **Deploy**. Leave "Verify JWT" off. No SQL changes this time.
2. Until you do this, the iPad's morning summary can list spray jobs on days that are too windy, repeat a disease warning in a long humid spell, and lose a summary that couldn't be delivered.

## Updating to 2.29 (clipping tracking)
Nothing to do in Supabase. The morning summary doesn't use clippings, so there's no need to paste `send-reminders` again.

## Updating to 2.30 (part-treated lawns, dormant watering and job order)
1. **Edge Functions**, then `send-reminders`, then **Code**: replace everything with the new [`index.ts`](../supabase/functions/send-reminders/index.ts) (or the parts in `paste/` on a phone) and press **Deploy**. Leave "Verify JWT" off. No SQL changes this time.
2. Until you do this, the iPad's morning summary can still list a zone you've already treated, ask for too much water in winter, and leave out what to do first.

## Updating to 2.35 (fifth review)
1. **Edge Functions**, then `send-reminders`, then **Code**: replace everything with the new [`index.ts`](../supabase/functions/send-reminders/index.ts) (or the parts in `paste/` on a phone) and press **Deploy**. Leave "Verify JWT" off. No SQL changes this time.
2. Until you do this, the iPad's morning summary can drop a planned job for the whole lawn once one zone is done.

## Moving from Netlify to Cloudflare (2.36)
1. On the iPad, open the old app with internet on so everything syncs, then turn off its notifications.
2. In Supabase, set **Site URL** to the new address and add it with `/**` to **Redirect URLs** (step 2b).
3. Open the new address in Safari, add it to the Home Screen, sign in and turn on notifications. Then delete the old icon.
4. Install 2.36 on the phone. After that the Netlify site can be deleted.

## How it works
- Each log entry, product, zone and the shared settings is one row in the `records` table. Row-level security means an account can only read and write its own rows. Photos go to a private `photos` storage bucket.
- Shared product library: the `library_products` table. Every signed-in account can read it, and nobody can write to it directly. The owner (`library_owner` in `app_config`) replaces it with `publish_library()`, which the apps call from Settings. Users' copies of library products are ordinary rows in their own `records`.
- Accounts: the sign-in screens have "Forgot password?", and Settings > Account & sync has change password, change email and delete account. Deleting calls `delete_my_account()` after the app removes the user's photos, and everything else is removed by `on delete cascade`.
- The reminder function only accepts the secret `cron_key` from the request. It takes the project address and key from Supabase's own environment, and only sends to real push services, so nobody can use it to send requests or notifications elsewhere.
- The iPad's reminders come from the `send-reminders` function, which `pg_cron` calls every 2 minutes. Once a day, at the "Morning summary time" from Settings (iPad time zone), it works out the same summary as the Android app and pushes it if there is anything to do. If the push fails, it tries again for up to 3 hours. The phone keeps making its own reminders locally.
- The web app's engine (`web/js/engine.js`) is a straight port of the Android engine. `node --test web/test/*.test.mjs` tests the web app, sync and the reminder function. `node web/test/helpers/parity.mjs <folder>` then `PARITY_DIR=<folder> ./gradlew testDebugUnitTest` checks that Android gives the same answers. GitHub runs all of these on every pull request.
- After changing `web/js/engine.js`, `irrigation.js`, `today.js`, `records.js`, `webpush.js` or `handler.js`, run `node tools/build-function.mjs` and redeploy the function by pasting the new `index.ts`.

## Troubleshooting
- **"The reminder service has not started yet"** when turning on notifications: the function has not run yet. Check step 1.3 (name `send-reminders`, Verify JWT off), wait 2 minutes, and try again.
- **No test notification**: in Supabase, open **Edge Functions**, then `send-reminders`, then **Logs**. You can also run `select * from cron.job_run_details order by start_time desc limit 5;` in the SQL Editor.
- **Reset or email-change link says "expired" or opens the wrong page**: check step 2b (Site URL and Redirect URLs). Links last an hour and work once.
- **Reset email never arrives for someone else's account**: set up custom SMTP (step 2b). Without it Supabase only emails your own team.
- **Notifications on iPad need iPadOS 16.4 or later**, and the app must be opened from the Home Screen icon, not from a Safari tab.
