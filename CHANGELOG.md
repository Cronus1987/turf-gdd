# Changelog

## 2.40
**Sign in** and **Create account** can always be tapped, on the web app and the phone app. If something is missing, the box turns red and says what to fix, such as "Choose a password with at least 6 characters." Before, the buttons stayed grey without saying why.

There is nothing to paste into Supabase.

## 2.39
**Lawn work**: track scalping, dethatching, scarifying, coring and top dressing.
- Tap **Lawn work** on Home, in Logs > Lawn work, or on a day in Logs > Calendar. Pick **One-off job** for one of them, or **Renovation** for several together.
- A **renovation** lists the steps in the usual order. Tick the ones you want and give each its own depth and day. The Today card shows how far along it is, such as "Front renovation: 2 of 4 steps done", with **Log it** on each step.
- Pick a day to come to **plan** it. It goes on the calendar now, and on the Today card from 7 days before.
- **Top dressing** works out how much sand each area needs, and warns you above 10 mm at once.
- **Scalping** counts as a mow at that height, so your next mow date follows from it. It doesn't count in your clipping tracking.
- **PGR waits 14 days** after the last step of a renovation, so the grass can grow back. You can change the days on the form, or set 0 to not wait.
- Lawn work is in the lawn report and the CSV export too.

The Home button **Log irrigation** is now called **Log water**. Update both the phone app and the iPad, because an older version doesn't show lawn work.

For the morning notification on the iPad to include lawn work, paste the new `send-reminders` into Supabase. There is no SQL to run.

## 2.38
**Plan input**: put a product on the calendar for a day you pick.
- Tap **Plan input** on the Today card, or on a day in Logs > Calendar. Pick the product, the areas and the date.
- It uses the rate saved with the product and shows **how much you need for each area** and in total, with the cost and what it leaves in the shed when those are known.
- A **yellow warning** reminds you to check the rate on the product label, when you plan it and again when you log it.
- It goes on the calendar and in the Planner straight away, and on the Today card from 7 days before. **Log it** fills in the log. Each area is ticked off on its own.
- It stays on the day you picked. If heat, frost or the spraying weather is against it, the Today card says so.
- It replaces a reminder for the same product, and a season planner item for the same kind of product that fortnight, so a job isn't listed twice. Planned fertiliser counts towards the planned nitrogen.

PGR isn't planned this way, because its dates come from your GDD model.

For the morning notification on the iPad to include planned inputs, paste the new `send-reminders` into Supabase. There is no SQL to run.

## 2.37
**Layouts for computer screens** (web app). The app picks one from the width of the window. Phones and iPads look the same as before.
- **HD monitor**: Home has three columns: jobs, the lawn, and the weather.
- **Widescreen**: Home fills the screen with four columns, with the rain radar, Stress watch and Disease risk open. Text and buttons are larger on ultrawide and 4K screens.
- **Trends** has three or four charts across, and they are taller.
- **Calendar** writes what is on each day instead of dots. On a widescreen, the month also shows beside your logs.
- **Planner** shows the months beside the season overview, **Products** are in a grid, and **Settings** shows every part at once.

Nothing changes in the phone app, and there is nothing to paste into Supabase.

## 2.36
- **The iPad app has a new address**: [turf-pilot.turfpilot.workers.dev](https://turf-pilot.turfpilot.workers.dev), on Cloudflare instead of Netlify. Add it to the Home Screen again and sign in. Your logs come from your account.
- The phone app's password reset and email change links open the new address.

Nothing to paste into Supabase for this one, but the new address has to be in Authentication > URL Configuration.

## 2.35
A fifth review of the whole app. No new features, only faults fixed.

**Sync**
- **Settings changed on two devices** are now combined, rather than the last one replacing the rest.
- **Undoing or deleting** something just after a dropped connection no longer brings it back.
- **The iPad opens straight away with no signal** and stays signed in. Signing out there only signs out that device.
- Deleting an account no longer touches another account's photos on the same device.

**Jobs and planner**
- **Planned items track each zone.** Treating the front no longer ticks off the back.
- **Heat, frost and other alerts** cover every zone, not only the one on screen.
- Logging watering from Today has an Undo, and only logs the zones still due.
- Android reminders stay on time after daylight saving, and the app moves to the new day if left open overnight.

**Forms and numbers**
- Sizes typed with a comma, such as 1,200, are read properly. A number that can't be read is pointed out instead of saved as something else.
- **Save waits for photos** that are still loading, and two photos added together are both kept.
- A form stays open when Android switches to dark mode.
- Messages no longer cover form buttons or the Log button.

**Report and backups**
- Long words, long notes and accented letters print properly, and water is totalled per zone.
- A full phone or iPad now shows a message instead of failing quietly or crashing.

**After updating:** paste `send-reminders` into Supabase again so the iPad's morning summary matches. No SQL changes.

## 2.34
**New layouts**
- **iPad and tablets held sideways** get a menu down the side. Home has two columns: what to do and the forecast on the left, the state of the lawn on the right.
- **Logs** show the list on the left and the picked log in full on the right. **Settings** shows the list of parts beside the one you picked. **Calendar** fits the month on one screen beside the day.
- **Phones**: logs from the same day share a card, the + button shrinks while you scroll down, and small buttons are easier to hit. A phone held sideways gets the side menu too.
- **Deleting a log** happens straight away, with an Undo button for a few seconds.
- **Create report** is now only the page button at the top of Logs.

**Fixes**
- **iPad weather** no longer stops updating until the app is closed.
- **Forms stay open** until you tap Save, Cancel or the ×, so a tap beside one doesn't lose what you typed. On Android, turning the phone keeps it too.
- **Changing accounts** no longer mixes two lawns. The first account's logs are put aside on the device and come back when you sign in to it again.
- **Calendar** names the zones still due, and shows the coming mowing and watering days.
- **Android stays signed in** when the server is busy. Only a refused sign-in signs you out.
- **Deleted photos** are removed from your account after a week.
- **iPad backups** use your own date in the file name.
- A damaged data file on Android can no longer load as an empty lawn.
- The logs spreadsheet names your PGR product.

Nothing to paste into Supabase for this one.

## 2.33
- **Measure on the map is gone**, from the guided setup and from adding or editing a zone. Type the size, or use Length × width in the setup, as before. Sizes you already saved stay as they are.
- The iPad fixes from 2.32 stay.

Nothing to paste into Supabase for this one.

## 2.32
**Measure on the map**
- **Tap the corners of your lawn on a satellite photo** and the app works out the size. It's in the guided setup and in Settings > Lawn zones, when you add or edit a zone.
- The location button finds your house. Drag a corner to adjust it, tap a side to add a corner, and Undo steps back.
- Areas you've already measured in the setup show as dashed outlines, so front and back don't overlap.
- The photos are from the NSW Government, so the map shows for lawns in NSW, the ACT and some border towns. Everywhere else, type the size or use Length × width as before.
- Only the size is saved, never the outline.

**iPad fixes**
- **Adding a zone in Settings works again.** Since 2.26, tapping Save did nothing.
- Dialogs in Settings open in the middle of the screen instead of the left corner, and the Guided setup button is laid out properly.

Nothing to paste into Supabase for this one.

## 2.31
**Guided setup**
- **New lawns start with a five-step setup**: location, areas and grass, soil and watering days, cut height and PGR, and the morning summary. A last page shows your answers and what the app worked out from them. Nothing is saved until you tap Finish.
- **Not sure of your grass or soil?** Pick whether the lawn browns off in winter, and squeeze a handful of damp soil.
- **Length × width** works out an area's size for you.
- **Existing lawns don't see it.** It only opens when there are no logs, zones or changed settings, and on an account only after the first sync.
- **Settings > Guided setup** runs it again with your current settings filled in. Only the answers you change are saved, and your logs stay as they are.
- If you skip it, Home shows a **Finish setting up** card until you set the lawn up or hide it.
- **Yearly nitrogen to suit the grass.** Buffalo, kikuyu, zoysia, fescue, bluegrass and ryegrass picked in the setup get a university figure instead of TifTuf's. Lawns already set up keep the target they have.
- Phone: a new install asks to send notifications in the setup instead of as soon as it opens.

Nothing to paste into Supabase for this one.

## 2.30
**Fixes**
- **A reminder for the whole lawn no longer covers zones you've already treated.** If you put iron on every zone and then again on the front, the next reminder is for the other zones only, and Log it saves just those.
- **Watering drops right back in winter.** While cold has stopped the grass growing, the plan uses 0.2 of evaporation instead of 0.6, so it asks for much less water.
- **PGR interval suggestions work if you mow once a week.** A cycle now counts with two recorded mows instead of three, with a stricter check before anything is suggested.
- **Logs > PGR and Logs > Mowing in All areas** measure each zone on its own. Before, a spray on the back counted as the previous spray for the front, and mowing three zones in a day counted as three mows. The lawn report counts mows the same way.
- **Trends shows the same next PGR date as the Today card**, and leaves out zones that have never had PGR. The planner's predicted sprays follow the same date.
- **Changing or deleting a zone no longer changes old logs.** Each input and irrigation log now keeps the area it covered, so stock, cost and report figures stay put. If you're fixing a wrong area, turn on **Correct past logs too**.
- **Phone: a warning when the weekly backup stops working**, on Home and in Settings, with a Back up now button. Before, it failed silently.

**Improvements**
- **What to do first**: when jobs share a day, the Today card says so, for example "Spray first, then wait 6 hours before you mow" or "Water before you spray".
- **iPad: blank cells in a spreadsheet import keep what a product already has.** Before, they wiped its price, rate and notes.

The iPad's morning summary needs the send-reminders function pasted into Supabase again (docs/IPAD-SETUP.md).

## 2.29
**Clipping tracking**
- **Catcher fill in Log mow**: tap how full the catcher was (0, ¼, ½, ¾, Full or More) for each zone. It's optional. If you leave it blank, the mow still saves and isn't counted as zero. When you log all zones at once with fills, each zone gets its own log.
- **Clippings since PGR** in Trends > History shows how hard the PGR is holding growth back in each zone. Each dot is one mow, compared with what that zone would usually grow, adjusted for its size, the days since the last mow and the growing weather.
- **A suggested PGR interval for each zone.** After three cycles with at least three recorded mows each, the app says if a zone's PGR clearly wears off sooner or lasts longer than your reminder. It's on Home and in Trends, with **Keep** and **Use** buttons. Nothing changes by itself, a suggestion moves the interval by 20 GDD at most, and the next one waits for three more cycles.
- Settings > Lawn & product has the **catcher size** (50 L unless you change it) and a switch to stop asking.
- The logs CSV has a new Catchers column at the end.

**Home**
- **The Today card folds away too.** Folded, it still lists today's jobs, or the next one coming up, in one line.

## 2.28
**A shorter Home and Settings**
- **Cards fold away.** Tap a card's heading to fold or open it. A folded card still shows its main point in one line, such as "Dollar spot high today". Each device remembers its own.
- On Home, Stress watch, Disease risk and Rain radar start folded. Spray conditions, the forecast and nitrogen start open.
- In Settings, everything except Account & sync starts folded, with the current setting shown under each heading.

**Spray jobs wait for spraying weather**
- PGR and liquid products now move to the first day that has a usable spray window and no heat or frost. Before, they stayed on Today through windy days. The job says why it's waiting. Amber windows still count as usable. A day you pick yourself with Reschedule isn't changed.

**Fixes**
- **Removed and rescheduled jobs now show the same date everywhere**: the calendar, Logs, planner, lawn report, PGR gauge and phone widget all follow the bin and Reschedule. Before, only the Today card and the morning summary did.
- **One disease warning per humid spell.** A long spell could send a new warning every day.
- **iPad: a morning summary that couldn't be delivered was lost for the day.** It's now tried again for up to 3 hours. This and the other summary changes need the send-reminders function pasted into Supabase again (docs/IPAD-SETUP.md).
- **Restoring a backup says what you'd lose**: how many logs aren't in the backup, and that the change syncs to your other device.
- **Sync could miss a record** on accounts with more than 1,000 records if something changed during the download.

## 2.27
**A Today card at the top of Home**
- **What to do today, for every zone, in one list**: watering, mowing, PGR, products and planner items, then the next 7 days. Tap **Log it** (or **Done** for watering) and the log opens already filled in. A mow due on two zones is one job and logs both.
- **Bin**: removes a job this time only. Mowing, PGR and products come back one normal interval later, watering comes back tomorrow if it's still needed, and a planner item goes from the list but stays in your planner. Nothing is deleted from your logs, and **Undo** puts it straight back.
- **Reschedule**: pick one of three suggested days with the forecast for each, or any other date. The job and its reminder move to that day. Undo works here too.
- Jobs you remove or move on the phone also change on the iPad, and the other way round.
- **Heat and frost are taken into account.** If PGR, fertiliser or a herbicide falls due in a hot or frosty spell, the job moves to the first clear day and says why. If there's no clear day yet, it says to hold off.
- Spray jobs say whether today has a good window, or when the next one is. Jobs also say when there isn't enough product in the shed.

**One notification a day**
- **A single morning summary** with the day's jobs and any warnings replaces the separate notifications. Nothing is sent on a day with nothing to do. Choose the time in Settings > Notifications > **Morning summary time**.
- Warnings that last several days, low stock and seasonal timing only trigger a summary once.
- The separate watering time and the good spray window alert are gone, because both are in the summary.
- iPad notifications need the send-reminders function pasted into Supabase again (docs/IPAD-SETUP.md).

**A shorter Home**
- The PGR gauge is smaller. The Mowing and Upcoming cards and the clash warnings on Stress watch are gone, because the Today card covers them. **All reminders** opens the full list in Logs.

## 2.26
A reliability update. There are no new screens.

**Fixes**
- **iPad: a log saved while a sync was running could disappear.** It's now kept and uploaded.
- **iPad: planner items made on the phone didn't show up** when the iPad updated from a version without the planner. The first sync after an update now reads everything again. That also stops an updated device from overwriting newer settings with its own old ones.
- **iPad: the app could open blank without internet.** One file wasn't saved for offline use.
- **iPad: one tap on the test notification could send a new one every 2 minutes** during the watering hour. This fix needs the send-reminders function pasted into Supabase again (docs/IPAD-SETUP.md).
- **All areas hid due dates.** If two zones had the same product, only one zone's date was shown in the calendar, inputs and report. Each zone's date now shows.
- **Deleting a zone changed your other zones.** Its logs were counted for the whole lawn, which reset PGR cycles. The logs now stay in your history as "Side (removed)" without counting for other zones, and the app asks before deleting. Zones deleted before this update aren't changed back.
- **Phone: if the saved logs can't be read, the app keeps a copy** and downloads them again from your account. Before, the next sync could have deleted them from the account too.
- Phone: reminders go back to your chosen time after daylight saving changes, once you open the app.

**Better advice**
- **PGR pauses when the grass isn't growing.** In winter the gauge says "Paused: not growing" and PGR reminders stop. The predicted date moves to when growth returns.
- **The nitrogen year can follow the season planner** (September to August). New setups do this. If yours starts in another month, Settings > Nitrogen budget has a **Match the planner** button.
- **Upcoming and the Stress watch warnings on Home cover every zone**, not only the selected one.
- A reminder and a planned item for the same job show as one line in Upcoming.

**Behind the scenes**
- Every change is now tested automatically, including a check that the phone and the iPad give the same answers for 52 made-up lawns.

## 2.25
- **Product stock in the shed.** Edit a product in Logs > Products and turn on **Stock in the shed**. Enter how much you have (in kg or L, the same unit as the pack size) and, if you like, a **Warn me below** level. Leave the warning level blank to be warned when there's less than one application left at your usual rate.
- **Each log takes off what it used**: rate × area, so 2.5 kg/100 m² on a 300 m² lawn takes off 7.5 kg, and an "All zones" log uses your whole lawn. Tick **This is my plant growth regulator** on your PGR product and PGR logs take their mL off it too.
- Stock is worked out from your last stocktake, so editing or deleting a log puts the product back by itself. Logs dated before the stocktake don't come off.
- **Bought more** on a product adds packs (one pack by default). **Stocktake** sets the exact amount you counted in the shed.
- While you log, a line under the product shows what it uses and what's left, e.g. "Uses 7.5 kg · 11 kg left after this", in red if it leaves you low or short.
- **Warnings**: an amber **Low** or red **Out** tag on the product, a **Running low** line in Home's Upcoming card when a product coming due (or your PGR) can't cover its next application, and one notification when a product drops below its warning level or runs out.
- Logs > Products has an **In the shed** filter that lists only the products you hold, out and low ones first.
- Stock syncs between the phone and the iPad with the products. Same on both.
- iPad notifications for low stock need the updated send-reminders function pasted into Supabase (docs/IPAD-SETUP.md).

## 2.24
- **Heat and frost stress alerts.** A new **Stress watch** card on Home, under the spray card, lists the hot and frosty days in the 14-day forecast and what to hold off on, such as "Thu 24 Dec, 39°C high: hold PGR, herbicide, liquid fertiliser and granular fertiliser". Hot days that only affect herbicide share one line. With nothing coming up it shows one line: "No heat or frost stress in the forecast".
- **Due dates that clash** get an amber banner on the card, for example "PGR due now. 36°C high Wed 23 Dec. Best to wait until Fri 25 Dec."
- **Default rules**: herbicide is held from a 30°C high, PGR from 35°C, liquid fertiliser and iron from 35°C, and granular fertiliser from 38°C (unless you water it in). A frost (2°C low or below) holds PGR, herbicide and liquid fertiliser. The day you apply and the 2 days after all count. Zones with a cool-season grass hold 4°C lower. Change any of these in **Settings > Heat and frost stress**, or turn the feature off there.
- The **14-day forecast** has a new Stress row with a sun on heat days and a snowflake on frost days.
- **Logging** PGR, herbicide or fertiliser for a stress day shows a warning with the next clear day. It's only a warning, so you can still save.
- The **"Frost likely tomorrow"** and **"Heat stress day tomorrow"** notifications now add what's due soon, for example "PGR is due tomorrow, so wait until Mon 28 Dec." Frost alerts now start at your frost setting (2°C) instead of 1°C.
- Same on the phone and the iPad. For the iPad notifications, re-paste the send-reminders function in Supabase (see docs/IPAD-SETUP.md).

## 2.23
- **Irrigation scheduler.** Home now tells you when to water and how much, for the zone you're looking at, in place of the 7-day water balance tile. It reads like "23 mm today, about 77 min at 18 mm/h", with a dot for each of the next 7 days (teal = water, blue = rain due) and a **Done** button that logs the irrigation in one tap. Tap the tile for the 14-day plan and how full the soil is each morning.
- **How it works**: each zone keeps a daily soil-water bucket. It loses the lawn's water use (evaporation, ET0, × 0.6 for warm-season grass or × 0.8 for cool-season) and gains rain and the irrigation you log. When the root zone is half dry, it says to water enough to fill it again. It uses the 16-day forecast the app already downloads. Rain under 2 mm doesn't count, and forecast rain only counts at 60% chance or more. When rain due in the next two days will top the soil back up, it says wait.
- **Per-zone watering settings** in Settings > Lawn zones: soil type (sandy, loam or clay sets how much water the soil holds), sprinkler rate in mm/h (to show minutes) and watering days (for water restrictions or a set roster).
- **Watering reminder**: a notification on the morning of a watering day, at 6 am by default (Settings > Notifications > Watering days). The iPad needs the reminder function updated first (see docs/IPAD-SETUP.md, "Updating to 2.19").
- Trends > History shows the watering plan for the next 7 days under Rain & irrigation.
- Same on the phone and the iPad.

## 2.22
- **Disease risk on Home.** A new **Disease risk** card under Spray conditions shows one line per disease with today's risk (low, moderate or high) and a dot for each of the next 5 days. Tap a disease to see why it's flagged, the next few days with the numbers behind them, and what to do when it's high.
- **Dollar spot** uses the published Smith-Kerns model: the 5-day average humidity and temperature give a % chance, high at 20% (you can change this in Settings). It was built on bentgrass, so on couch it's a guide.
- **Pythium blight** uses the Nutter weather rule: a high of 30°C or more, a low of 20°C or more and 14+ hours above 90% humidity.
- **Large patch** (couch, buffalo, zoysia, kikuyu) watches for soil at 10 to 21°C with long wet spells, mostly in autumn and spring. **Brown patch** shows instead for cool-season grass, on warm, humid nights. Each zone's own grass decides which one shows.
- **Alerts**: a notification when a disease turns high within the next 3 days, once per spell. Turn it off, or turn single diseases off, under Settings > Disease risk.
- It uses the humidity and temperature the app already downloads. The weather now keeps the last 7 days of hourly readings, so the 5-day averages work straight away after a refresh.
- iPad alerts need the updated reminder function pasted into Supabase (see the setup guide). Same on the phone and the iPad.

## 2.21
- **Mowing guide.** A new Mowing card on Home, under the Log buttons, shows one line per zone: the predicted next mow day (or "Mow now"), the cut height and how often to mow right now, for example "Front: Mow Thu (in 3 days) · about 2× a week · 25 mm".
- **Cut height for each grass.** Home-lawn guides: couch 20–30 mm (25), buffalo 35–50 (40), zoysia 25–40 (30), kikuyu 30–40 (35), ryegrass 40–50 (45), Kentucky bluegrass 45–65 (50), tall fescue 50–75 (60). Set your own in Settings > Lawn & product > Cut height (it replaces "Usual mowing height"), or per zone under Settings > Lawn zones.
- **When to mow** uses the one-third rule: mow before the grass reaches 1.5× the height you last cut it to. Daily growth is estimated from growth potential in the forecast and your PGR regulation % (a regulated lawn grows about half as fast at peak). The growth rates are estimates, so treat the day as a guide.
- **Raise the cut in stress.** Before a run of hot days (2+ days at 35°C or more, 30°C for cool-season grass), before frost, or when growth is slow in the cool months, the card suggests raising the cut by about 20%.
- **Smart mow reminder.** Settings > Notifications has a new Smart mow reminder that tells you on the predicted day instead of after a fixed number of days. The fixed-days reminder is still there when Smart is off.
- The Log mow dialog shows the suggested height, and Logs > Mowing shows the guide's gap next to your typical gap.
- Same on the phone and the iPad. For iPad push reminders, paste the updated send-reminders function into Supabase.

## 2.20
- **Season planner.** A new **Planner** tab in Logs, next to Calendar, lays out a 12-month program of PGR, fertiliser, pre-emergent and wetting agent. The season runs September to August, and the arrows step to last season or next.
- **Season at a glance**: a grid with a row each for PGR, fertiliser, pre-emergent and wetting agent and a column for each month. Filled dots are done, hollow dots are planned. The PGR row shades the months of your PGR window and shows the sprays your GDD model predicts inside it.
- **Starter program**: one tap fills in a program for your grass. For warm-season grass (couch/TifTuf, buffalo, zoysia, kikuyu): a PGR window from October to April, fertiliser in September, November, January and March (your yearly N budget split four ways), pre-emergent at the start of September and in mid March, and wetting agent on the 10th of each month from October to March. Cool-season grass gets PGR in spring and autumn, fertiliser weighted to autumn and wetting agent through summer. **Copy last season** repeats last season's plan a year later.
- **Edit anything**: tap an item to change its date, zone, product (from your products or the shared library), rate and notes, or tap + **Add to plan**. Fertiliser shows the kg N/100 m² it gives, and with a planned N and a product's analysis it can work out the rate for you. A **Planned nitrogen** card keeps the season's total against your N budget.
- **Pre-emergent follows soil temperature**: the spring one moves to the day the soil's 5-day average reaches 13°C, and the autumn one to when it drops below 21°C, using measured and forecast soil temperatures. Turn this off on an item to keep its fixed date.
- **Log it**: each planned item has a Log it button (on the Planner, in Upcoming on Home and on the Calendar) that opens the input form with the product, rate and zone filled in. Logging an input of the same type within two weeks of the planned date also counts it as done. The PGR window has a Log PGR button while it's open.
- **On the calendar and Home**: planned items show as hollow dots on the Calendar, and items due in the next two weeks (or up to two weeks late) show in Upcoming on Home.
- **Reminders**: a notification 3 days before each planned item, using the existing "Input reminders" setting.
- The plan syncs between the phone and the iPad. iPad reminders for planned items need the updated reminder function pasted into Supabase (see the setup guide). Same on the phone and the iPad.

## 2.19
- **CSV export for spreadsheets or a contractor.** At the bottom of Create report there's a new **Spreadsheet (CSV) files** group with an **Export CSV** button. It uses the dates and area you've picked for the report.
- Tick the files you want: **Logs** (every PGR, input, mowing and irrigation entry, one row each, with area, product, brand, rate, amount used, N per 100 m², height, clippings, water, GDD since the last PGR, cost and notes), **Daily weather and GDD** (max, min, rain, evaporation, GDD, running total and the 10-year normal) and **Products** (brand, analysis, rate, pack size and price).
- The files open cleanly in Excel, Numbers and Google Sheets, with dates like 2026-11-02 so they sort properly. On the phone they go to the share sheet together. On the iPad they go to the share sheet, or download where sharing isn't available.

## 2.18.1
- **Fixed the missing Preview and Share PDF buttons on the phone.** On some phones the Create report screen ran past the bottom of the screen, so the buttons never showed and there was no way to make the report. The screen now fits the phone, with Preview and Share PDF along the bottom and a Preview button at the top as well.
- The iPad was not affected.

## 2.18
- **Shareable lawn report.** A new **Create report** button sits at the top of Logs, and there's a report icon in the top bar on Trends and Logs. It makes a professional A4 PDF you can send by email, Messages, WhatsApp, Drive and so on.
- **Pick the dates**: last 30 days, this month, this season (the growing season since 1 September), last 90 days, year to date, or any custom From and To dates. Turn on **Compare with same dates last year** to show the change from last year.
- **Pick the area**: all areas or one zone. With all areas, **Break down by area** adds a row per zone to the nitrogen, mowing and irrigation tables.
- **Pick the sections**: Summary (headline tiles and auto-written highlights), PGR program (GDD chart and every application with the GDD between sprays), Inputs (product, type, rate, kg N and cost), Nitrogen budget, Mowing, Weather (temperature and rain chart, monthly table against the 10-year normal, soil temperature), Irrigation & water balance (rain + irrigation vs evaporation, deficit or surplus), Spray record (wind, temperature and rain on each spray day), Costs, Photos, Coming up (next PGR and inputs due) and Notes from logs.
- **Pick the look**: Detailed (charts and tables), One page (headline numbers, highlights and what's coming up) or Table only, plus your own title, "Prepared by" and "Prepared for".
- **Preview** shows the pages before you send them. On the phone, Share PDF opens the share sheet. On the iPad, Share opens the share sheet and Save downloads the PDF. Your last choices are remembered.
- The weather history now keeps daily wind for the spray record. It downloads once in the background after you update.
- Same on the phone and the iPad.

## 2.17
- **New app logo.** Turf Pilot has a new icon: a green grass tuft inside a growth ring on a dark green tile. It replaces the old sun-and-grass icon on the phone's home screen and app drawer, and on the iPad web app.
- On Android it is an adaptive icon, so it fits whatever icon shape your launcher uses (circle, squircle or rounded square). With themed icons turned on, the ring and grass show in your theme colour.
- On the iPad, the new logo shows on the sign-in screen and in notifications straight away. iPadOS keeps the old Home Screen icon until you remove Turf Pilot from the Home Screen and add it again (Safari > Share > Add to Home Screen). Your data is kept, because it's synced to your account.

## 2.16.1
- **Fixed temperatures losing a digit.** Any reading that rounded to a whole ten, like 30°C or 20°C, showed as "3°" or "2°" on the phone. This hit the current temperature, today's tiles, the 14-day forecast and other whole-number readouts. The iPad was not affected.

## 2.16
- **More grass types.** Settings > GDD model now has a Grass type list with buffalo (St Augustine), zoysia, kikuyu, perennial ryegrass, Kentucky bluegrass and tall fescue, alongside couch/bermuda (TifTuf) and bentgrass. Picking one sets the base temperature and reapply interval, and you can still change both.
- **Each zone can have its own grass.** With two or more zones, edit a zone under Settings > Lawn zones and pick its grass type, or leave it on "Lawn default". The Home gauge rings, predicted reapply dates, reminders, calendar and Trends all use each zone's own grass.
- Warm-season grasses use base 10°C and 220 GDD. Only couch has its own research; buffalo, zoysia and kikuyu use the couch numbers. Cool-season grasses use base 0°C and 200 GDD, from the bentgrass research. Each grass shows a note saying whether its numbers come from a study or are borrowed.
- **Cool-season growth potential.** Ryegrass, Kentucky bluegrass, tall fescue and bentgrass zones use the cool-season growth potential curve (best at a 20°C daily mean) instead of the couch one (31°C).
- In All areas on Trends, zones with different intervals each get their own reapply line in the zone's colour.
- Your existing zones stay on the lawn default (TifTuf couch, 10°C, 220 GDD), so nothing changes until you pick a grass.
- iPad reminders need the updated reminder function pasted into Supabase (see the setup guide). Same on the phone and the iPad.

## 2.15
- **Zone on calendar entries.** In Logs > Calendar, each entry in the list for the day you tap now ends with a small tag showing which zone it was done on (for example "Front lawn"), with a dot in that zone's Home gauge colour. Entries logged to every zone say "All zones". The month grid itself is unchanged, so the screen stays as compact as before.
- Due reminders and the predicted PGR reapply date are tagged too. In All areas, each zone gets its own predicted reapply date on the calendar.
- Tags only show when you have more than one zone. Same on the phone and the iPad.

## 2.14
- **All areas in Trends and Logs.** The zone drop-down under the Trends and Logs heading now has an "All areas" choice at the top, and both screens open on it. It shows every PGR application, mow, input and irrigation from all your zones together, each tagged with its zone. Pick a zone from the drop-down to see just that one, as before.
- **Each zone's own PGR cycle in All areas.** On Trends, the growth regulation outlook, growth regulation % and actual growth regulation charts show one line per zone, in the same colours as the Home gauge, each following that zone's own applications. Application markers and the projected application list are coloured and named by zone, and the average interval is shown per zone.
- Picking a zone in Trends or Logs no longer changes the zone shown on Home. Home still switches zones from the gauge key.
- In All areas, the nitrogen figure on the Inputs tab is per 100 m² of the whole lawn: an input on one zone counts for that zone's share of the total area.
- **Where you should be on nitrogen.** The bar in Home's "Nitrogen this season" card now has a highlighted amber marker at the "Expected by now" amount, so you can see at a glance whether you're ahead of or behind pace. The "Expected by now" figure under it is in the same amber.
- New logs started from Logs while All areas is showing default to "All zones". From a single zone, they default to that zone.
- Same on the phone and the iPad.

## 2.13
- **Product needed per zone.** When you log a fertiliser or other input, a box under the rate now shows how much product to measure out. Pick one zone to see the amount for that zone, or All zones to see each zone with its area and amount, and a total at the bottom. Same on the phone and the iPad.
- Amounts are in kg for granular rates (g/m², kg/100 m², kg/ha) and L for liquid rates (mL/100 m², L/100 m², L/ha), shown in g or mL when under 1. A "kg total" or "L total" rate is split across the zones by area.
- If the product has a price and pack size saved, the box also shows the cost per zone and roughly how many packs you need (for example "≈ 0.25 of a 20 kg pack").
- It updates as you change the rate, unit or zone, and uses the zone areas from Settings.

## 2.12
- **Town search.** Settings > Location now has a search box. Type a town, suburb or postcode (for example "Dubbo" or "2830"), tap the search button, then pick the right place from the list. The name, latitude and longitude fill in for you and the weather refreshes. Free, no account needed (Open-Meteo place search).
- **Use my location.** A new button in Settings > Location uses the phone's or iPad's GPS to set your exact spot and names it after the nearest town. The phone asks for location permission the first time you tap it, and only then. On the iPad, Safari asks to share your location.
- You can still type the name and coordinates by hand, and "Reset to Dubbo" is still there.
- Same on the phone app and the iPad/iPhone web app. Your location is saved to your account as before.

## 2.11
- **Shared product library.** The library owner's product list is now a shared library that everyone signed in to Turf Pilot can see, on the phone and the iPad. It shows under Logs > Products (below your own products, grouped by brand) and in the product search when you log an input. Only the library owner can change it. Your own products stay private to you.
- **Copy to edit.** Tap a library product to see its details, then "Copy to my products" (or tap the copy icon on its card). The copy is yours to change: rate, price, pack size, reminder and so on. The library version stays the same.
- **Check-the-label warning.** Library rates come from the brands' websites. Every time you pick a library product, log it or open it, a bright amber banner says to check the product label before applying. Copies show the same banner, and a "Check label" tag in your list, until you change the rate.
- **Publishing (library owner only).** Settings > Shared product library has "Publish my products to the library". Edit or import your own products as usual, then publish to replace the library for everyone.
- The phone keeps a copy of the library so it works offline. It refreshes when the app syncs (at most every 10 minutes) and when you tap Sync now.
- Needs the updated setup.sql run once in Supabase (see the setup guide). The reminder function is unchanged.

## 2.10
- **Forgot password.** The sign-in screen now has "Forgot password?" on the phone and the iPad. It emails a link that opens the Turf Pilot web app, where you choose a new password, then you sign in as normal.
- **Change password, change email and delete account.** All three are under Settings > Account & sync, on both apps. Each one asks for your current password first. Deleting removes your account and everything stored in the cloud (synced logs, products, zones, settings, photos and iPad reminders). The phone keeps its own copy of your logs; the iPad is cleared.
- **Safer reminder service.** The iPad reminder function now only talks to your own Supabase project and to real push services (Apple, Google, Mozilla, Microsoft). Before, anyone who found it could use it to send requests and notifications through your account. Needs the updated setup.sql and function pasted into Supabase (see the setup guide).

## 2.9.2
- **Rain radar fixed on Android.** The Windy map now draws properly on Home and in full screen (base map, towns and rain), instead of plain grey or blank. Cause: the way the app embedded the map hid Windy's map layers. Checked on an Android emulator before release.
- The temporary "Radar check" line under the map is gone.

## 2.9.1
- **Rain radar fix (phone app).** The Windy map could show as plain grey on Android, with only Windy's buttons and timeline visible. The radar now loads the same way as on the iPad (embedded in a small page, with the rounded corners drawn there), so the map, towns and rain should show again.
- A short "Radar check" line under the map shows whether the phone's map graphics (WebGL) work and lists any failed loads, to help track down the grey map. It will be removed once the radar is confirmed working.
- The full-screen radar no longer runs under the phone's navigation bar, and has an "open in browser" button that shows the same radar on windy.com.

## 2.9
- **Live rain radar.** A Windy radar map now sits at the very bottom of Home. It's centred on your location and zoomed to show about 250 km each way. Drag or pinch to move around, press play to see the last few hours, or tap the full-screen button for a bigger map. Free, no account needed. Same on the phone app and the iPad/iPhone web app.
- **Home reordered.** Home now runs: PGR gauge, the Log mow / input / irrigation buttons (moved up so all logging is together), today's tiles, spray conditions, 14-day forecast, Upcoming, Nitrogen, seasonal soil timing, then the rain radar at the very bottom. The phone and iPad now use the same order.

## 2.8.1
- **Spray conditions moved.** The spray conditions card now sits right below the 14-day forecast on Home.

## 2.8
- **14-day forecast table.** The "Next 7 days" strip on Home is now a compact 14-day forecast: weather icon, high and low, rain (mm and chance), wind (speed, direction and an arrow), GDD, and spray dots for your morning and evening windows. Labels stay on the left and the days scroll sideways, so the card stays small. Same on the phone app and the iPad/iPhone web app.
- Spray windows now use 15 days of hourly forecast (was 8) so the dots cover the whole table.

## 2.7
- **Cleaner Home.** The zone picker under the title is gone from Home. Tap a zone in the PGR key on the gauge card to switch zones instead. Trends and Logs still have the picker.
- **Today's temperatures up front.** The first Home tile now shows today's min / max as the big number, with today's GDD underneath.

## 2.6
- **PGR instead of Primo.** The app now says "PGR" (plant growth regulator) instead of "Primo" or "Primo Maxx": Home, the PGR log tab, buttons, reminders, calendar and the widget. Your logs are unchanged.
- **All zones on one gauge.** With more than one lawn zone, the Home gauge shows a ring per zone, each in its own colour, with a key listing each zone's GDD and %. Tap a zone in the key to switch to it.

## 2.5
- **Search your product library.** When logging an input, type a name, brand or analysis to find a product and fill in its details. The Products tab has a search box too. Same on the iPad and iPhone.
- If the library is empty, the log form says where to add products.

## 2.4
- **Nitrogen budget fix.** Only nitrogen counts now: an analysis like "6.3% Fe" or "MCPA 150 g/L" no longer adds to your N total. "32-0-5", "7.2% N" and "N 20%" still work.
- iPad/iPhone web app: **Import from spreadsheet** on the Products tab loads the products template (.xlsx or .csv); products with the same name are updated, not duplicated. Imported products sync to the phone.

## 2.3
- **Brands for products.** Add a brand or maker to each product. The Products list is grouped by brand, and the product picker when logging shows "Brand · Name". Syncs with the iPad.
- iPad/iPhone web app: phone layout, date box and Save/Cancel fixes.

## 2.2
- **Sign in and sync** (Settings > Account & sync). Your logs, products, zones, settings and photos now sync with **Turf Pilot for iPad**, a new web app you add to the iPad's Home Screen. The first time you sign in, your existing logs upload to the cloud.
- Changes made on the iPad show up on the phone when you open the app (and before the daily reminder check).
- Theme, backup folder and the selected zone stay separate on each device.

## 2.1
- Renamed the app from **Turf GDD** to **Turf Pilot**. The package ID is unchanged, so it installs over earlier versions and keeps your data.
- Backups are now named `turf-pilot-backup-<date>.zip`.

## 2.0
- **Nitrogen budget**: shows kg N per 100 m² applied this season against a yearly target, and whether you are ahead or behind for this point in the season (paced to the season's growth). If you don't set a target, it uses 1.4 kg N/100 m²/yr (Lawn Solutions Australia's maximum for TifTuf). You can also choose the month the season starts.
- **Growth potential**: a warm-season model (peaks at a 31 °C daily mean). It appears as a Home tile plus Outlook and History charts.
- **Seasonal soil-temperature timing**: a spring summer-grass pre-emergent alert (soil holding at 13 °C) and an autumn spring dead spot / winter grass window (soil cooling from 21 °C to 15 °C), with notifications.
- **Product library**: a Products tab where you save each product's NPK, usual rate, price, pack size and default reminder, then pick it when logging. Inputs show N and cost, with 12-month spend (including an optional Primo price).
- **Photos** on every log entry, from the gallery or the camera.
- **Calendar**: a month view of every application, mow, input and irrigation, plus predicted due dates.
- **Home-screen widget**: shows Primo %, the next reapply date and the next spray-window light.
- **Backup**: exports are now a .zip that includes photos (old .json backups still restore). An optional weekly automatic backup to a folder keeps the latest 4.
- **Lawn zones** (for example front and back), each with its own area, Primo cycle, logs and reminders. Entries can apply to one zone or to all zones.

## 1.2
- Log irrigation straight from the Home screen.
- Trends open on 30 days by default (configurable). The ranges are now 30 / 60 / 90 days, 6 months and 1 year.
- New **Growth regulation %** outlook chart: an estimated regulation strength as % of peak, with overlapping reapplications.
- Removed the cumulative GDD chart from History.
- Iron and Seaweed / biostimulant are now separate input types.

## 1.1
- **Spray-conditions traffic light** for liquids, covering your morning (7–10 am) and evening (7–8:30 pm) windows over the next 7 days. Each window is rated on wind, gusts, Delta T, rain chance and heat, and you can tap one for hourly detail. Window times and max wind are configurable.
- Alert for a good spray window when Primo or a liquid input is due within 3 days.

## 1.0
- First release: Primo Maxx GDD tracking (base 10 °C, reapply at 220 GDD, configurable presets), with a predicted reapply date.
- Outlook and History charts. The outlook uses the 16-day forecast, then 10-year climate averages.
- Primo, mowing, fertiliser/amendment and irrigation logs, with manual or automatic (weather-based) reminders and phone notifications.
- Water balance, soil temperature, a 7-day forecast strip, dark mode and JSON backup.
