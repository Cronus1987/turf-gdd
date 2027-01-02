# Turf Pilot

Turf Pilot (formerly Turf GDD) is a personal Android app for managing a TifTuf couch (hybrid bermudagrass) lawn in Dubbo, NSW. It was built around timing a **plant growth regulator (PGR)** such as Primo Maxx (trinexapac-ethyl) by growing degree days (GDD). It now also covers spray conditions, nutrition, mowing, water and seasonal jobs.

Current version: **2.40** (see [CHANGELOG.md](CHANGELOG.md)).

## Install / update
1. On your phone, open **[turf-pilot.turfpilot.workers.dev/android](https://turf-pilot.turfpilot.workers.dev/android)**. The newest version downloads by itself. Older versions are under [releases](../../releases).
2. Tap it. If Android asks, allow your browser or Files app to install unknown apps.
3. New versions install over the old one and keep your data.

## iPad (web app) and sync
**Open the web app: [turf-pilot.turfpilot.workers.dev](https://turf-pilot.turfpilot.workers.dev)** (in Safari, tap Share > Add to Home Screen).

Turf Pilot also runs on the iPad as a web app saved to the Home Screen (`web/`), with the same features apart from the widget. A login backed by Supabase keeps the phone and the iPad in sync, and the iPad gets its reminders as push notifications from a scheduled Supabase function (`supabase/`). One-time setup: [docs/IPAD-SETUP.md](docs/IPAD-SETUP.md).

**Account:** Forgot password (on the sign-in screen), change password, change email and delete account (Settings > Account & sync), on both the phone and the iPad. Reset and email-change links open the web app.

## Getting started guide
New users: **[turf-pilot.turfpilot.workers.dev/guide](https://turf-pilot.turfpilot.workers.dev/guide)**. It opens without signing in, so the link can go in a message or a bio. The page is `web/guide.html`, with its pictures and a PDF copy in `web/guide-files/`. To update the PDF, print the page to A4. `web/test/guide.test.mjs` fails if a button the guide names is renamed in the app.

## User guide
How to use every part of the app after signing in, including what each report tells you: **[turf-pilot.turfpilot.workers.dev/how-to](https://turf-pilot.turfpilot.workers.dev/how-to)**. The page is `web/how-to.html`, with its pictures, sample reports and a PDF copy in `web/how-to-files/`. The pictures show a made-up lawn, so keep real account data out of them. To update the PDF, print the page to A4. `web/test/how-to.test.mjs` fails if a report section or a button the guide names changes in the app.

## Computer screens and layouts
The web app also runs in a browser on a computer. It picks a layout from the width of the window, and changes as you resize it:

| Window width | Made for | Home |
|---|---|---|
| under 700 px | Phone | One column, menu along the bottom |
| 700 to 999 px | iPad upright | Cards in pairs, menu along the bottom |
| 1000 to 1499 px | iPad sideways, small laptop | Two columns, side menu |
| 1500 to 2199 px | HD monitor, laptop | Three columns: jobs, lawn, weather |
| 2200 px and up | 1440p, ultrawide, 4K | Four columns, with the rain radar, Stress watch and Disease risk open |

From 1500 px, Calendar writes what is on each day, Planner shows the months beside the overview, Products are in a grid and Settings shows every part at once. From 2200 px, the logs have the calendar beside them. From 3000 px, everything is also drawn a size larger. The widths are in `web/js/ui.js` and `web/css/app.css`.

## App icon
The icon is a grass tuft inside a growth ring on a dark green tile. Android uses an adaptive icon (`app/src/main/res/mipmap-*/ic_launcher_foreground.png` and `ic_launcher_monochrome.png` for themed icons, background colour `ic_launcher_background`). The web app uses `web/icons/` (`icon-192.png` and `icon-512.png` with rounded corners, full-square `icon-512-maskable.png` and `apple-touch-icon.png`).

## Guided setup
A new lawn starts with five short steps: location, areas (name, size, grass), soil and watering days, cut height and PGR, and the morning summary. A last page lists the answers and what the app worked out from them, such as the PGR interval, watering amount and yearly nitrogen. Nothing is saved until you tap Finish.

- It only opens when there are no logs, zones or changed settings. On an account, it waits for the first sync, so a saved lawn comes down instead.
- Skip it at any step. Home then keeps a small **Finish setting up** card until you set the lawn up or hide it.
- **Settings > Guided setup** runs it again, filled in with your current settings. It only changes the answers you change, and never your logs.
- Yearly nitrogen: couch keeps the TifTuf maximum (1.4 kg/100 m²). Other grasses get the lower of the published figures from [UC IPM](https://ipm.ucanr.edu/TOOLS/TURF/MAINTAIN/fertrate.html), [NC State](https://content.ces.ncsu.edu/caring-for-your-lawn-and-the-environment) and the [University of Maryland](https://extension.umd.edu/node/3112): buffalo, kikuyu and zoysia 1.0, tall fescue and Kentucky bluegrass 1.3, ryegrass 1.5.

## Home screen
Top to bottom (same on the phone and the iPad): the Today card, the PGR gauge with Log PGR, the Log mow / Log input / Log water / Lawn work buttons, today's tiles (min/max, soil temp, growth potential, next watering), spray conditions, Stress watch (heat and frost), disease risk, the 14-day forecast, nitrogen this season, seasonal soil timing, and a live rain radar at the bottom.

- **Today card**: every zone's jobs for today (watering, mowing, PGR, products, planner items) and any warnings, then the next 7 days. **Log it** opens the log already filled in. The **bin** removes a job this time only, and it comes back one normal interval later. **Reschedule** moves it to a suggested day or any date. Both have Undo and sync between devices.
- Jobs that fall due in a hot or frosty spell move to the first clear day and say why. PGR and liquid products also wait for a day with a usable spray window.
- A removed or rescheduled job shows its new date in the calendar, Logs, planner, lawn report, PGR gauge and widget too.
- **Job order**: when jobs share a day and a zone, the Today card says what to do first: 6 hours between mowing and PGR (Primo Maxx II label), water before spraying a leaf product, and water after spreading fertiliser.
- **Cards fold away**: tap a card's heading. A folded card keeps a one-line summary, and each device remembers its own. The Today card can fold too, and still names today's jobs. Stress watch, Disease risk, the radar and most Settings cards start folded.

## Features

### Plant growth regulator (PGR)
- **Cycle gauge** on Home: GDD since your last PGR application, with one coloured ring per lawn zone and a key (tap a zone to switch to it), a status (taking effect, peak, reapply soon, due, overdue) and a predicted reapply date. A badge shows whether the date comes from measured, forecast or climate-average data.
- **Grass types**: pick couch/bermuda (TifTuf), buffalo, zoysia, kikuyu, perennial ryegrass, Kentucky bluegrass, tall fescue or bentgrass in Settings, or give each lawn zone its own grass. Each sets the zone's GDD base temperature, reapply interval and growth potential curve.
- **Paused when dormant**: when the grass is barely growing (14-day growth potential under 10%, the app's "Dormant" level), the gauge says "Paused: not growing", PGR reminders stop, and the predicted date moves to when growth returns.
- **Dose calculator**: product needed for your area, L/ha, g a.i./ha and optional cost.
- **Outlook (30 d to 1 yr)**: projected regulation cycles with reapply dates, an estimated **growth regulation %**, growth potential, daily GDD and temperature outlook. The first 16 days come from the Open-Meteo forecast. After that the app uses a 10-year climate average, shown dashed and labelled.
- **History**: actual regulation cycles with application markers, temperatures (max, min and soil), growth potential, daily GDD, rain and irrigation.

### Clipping tracking
- **Catcher fill**: when you log a mow, tap how full the catcher was for each zone (optional). Settings > Lawn & product has the catcher size and an off switch.
- **Clippings since PGR** (Trends > History): each mow's clippings against the zone's usual growth, plotted by GDD since PGR. Catches are turned into litres per 100 m² for each day of ideal growth (growth potential) since the last mow. Mows after a gap of over 21 days, or with a cut height more than 2 mm different, are left out.
- **Suggested interval**: after three finished cycles with two recorded mows each, so mowing once a week is enough, the app looks for the interval (1.3 × the peak, as in the GDD model) that best fits the zone's clippings. It only suggests a change when that fits clearly better (at least 25% less error), by 20 GDD at most, and never applies it by itself. In simulated seasons it made a wrong suggestion in about 2–3% of cases when the current interval was already right.

### Spray conditions
- A **traffic light** covers your morning and evening spray windows for the next 7 days. Each window is rated on wind, gusts, Delta T, rain chance (during and in the 3 hours after) and heat. You can tap a window for hourly detail.
- An alert tells you about a good window when PGR or a liquid input is due within 3 days.

### Heat and frost stress
- **Stress watch** on Home lists the hot and frosty days in the forecast and what to hold off on. Herbicide-only hot days share one line. The Today card moves a PGR or input job that clashes with a stress day to the first clear day.
- **Default rules** (all changeable in Settings > Heat and frost stress): herbicide from a 30°C high, PGR from 35°C, liquid fertiliser and iron from 35°C, granular fertiliser from 38°C, and PGR, herbicide and liquid fertiliser on a frost (2°C low or below). The day you apply and the 2 days after count. Zones with a cool-season grass hold 4°C lower.
- A **Stress** row on the 14-day forecast shows a sun on heat days and a snowflake on frost days.
- **Log warning**: logging PGR, herbicide or fertiliser for a stress day shows a warning with the next clear day. You can still save.
- The morning summary warns of frost and extreme heat the day before.
- The alert banner (`ui/AlertBanner.kt`, `web/js/alerts.js`) is shared, so other alerts can use the same look.

### Disease risk
- A compact **Disease risk** card on Home rates each disease low, moderate or high for today and the next 5 days, from hourly humidity and temperature. Tap a disease for the reasons and what to do.
- **Dollar spot**: Smith-Kerns model (Smith et al. 2018), logit = −11.4041 + 0.0894 × RH + 0.1932 × T using 5-day averages of daily mean humidity and air temperature, used when that temperature is 10–35 °C. High at 20% (changeable), moderate from half of it. Built on bentgrass, so a guide on couch.
- **Pythium blight**: Nutter, Cole & Schein (1983): high ≥ 30 °C, low ≥ 20 °C and ≥ 14 h above 90% humidity.
- **Large patch** (warm-season grass): 3-day soil average at 6 cm of 10–21 °C plus wet days (10+ h above 90% humidity or 5+ mm rain). **Brown patch** (cool-season grass): low ≥ 20 °C with 10+ humid hours (moderate from 16 °C and 8 h).
- A warning on the Today card and in the morning summary when a disease turns high within 3 days, once per humid spell. Settings > Disease risk turns diseases and alerts on or off and sets the dollar spot level.

### Nutrition and inputs
- **Fertiliser and amendment log** (granular or liquid, type, product, rate, NPK). Iron, seaweed/biostimulant, wetting agent, herbicides, fungicide/insecticide, amendments and topdressing are separate types.
- **Product needed per zone**: when logging an input, a box under the rate shows how much product each zone needs and the total (kg or L, in g or mL for small amounts), plus cost per zone and how many packs when the product has a price and pack size.
- **Reminders**: none, manual (every X days) or **Auto**. Auto is weather-based: growth-driven products come due after a GDD target, capped at a number of days.
- **Nitrogen budget**: kg N per 100 m² this season against your yearly target, paced to the season's growth. The year starts with the season planner's (September in the south) unless you pick a month in Settings. If you don't set a target, it uses 1.4 kg N/100 m²/yr, Lawn Solutions Australia's maximum for TifTuf.
- **Product library**: save each product's NPK, rate, price and default reminder once, then pick it when logging. Shows N and cost per application and 12-month spend.
- **Area saved with each log**: input and irrigation logs keep the area they covered, so resizing or deleting a zone doesn't change old amounts. When you change a zone's area, **Correct past logs too** fixes them if the old area was simply wrong.
- **Product stock in the shed**: turn on stock for a product, enter how much you have, and each log that uses it takes off rate × area (PGR logs take mL off the product marked as your plant growth regulator). **Bought more** adds packs and **Stocktake** sets the amount you counted. Editing or deleting a log puts the stock back. Products get an amber Low or red Out tag, the Today card says when there isn't enough for a job, and the morning summary tells you once when a product runs low or out. Logs > Products has an "In the shed" filter with low products first.
- **Shared product library**: one list of products (with the brands' website rates) that everyone signed in can see and pick from. Only the library owner can change it, using Settings > Shared product library > Publish. Anyone can copy a library product into their own list and change it. Whenever a library product, or an unchanged copy, is picked, a bright amber banner says to check the product label before applying.

### Lawn records
- **Mowing log** (date, height in mm, clippings) with an optional mow reminder: after a fixed number of days, or **Smart** (on the day the mowing guide predicts).
- **Mowing guide**: the Today card shows the predicted mow day and cut height for each zone. Each grass has a home-lawn cut height guide (couch 20–30 mm, buffalo 35–50, zoysia 25–40, kikuyu 30–40, ryegrass 40–50, Kentucky bluegrass 45–65, tall fescue 50–75) and you can set your own cut height in Settings or per zone. The next mow follows the one-third rule (mow before the grass reaches 1.5× the last cut). Daily growth is estimated from growth potential and the PGR regulation % (about half the growth at peak suppression); the growth rates are estimates, so treat the day as a guide. Before heat runs (2+ days over 35°C, 30°C for cool-season grass), frost, or in slow cool-season growth, the guide suggests raising the cut by about 20%. The Log mow dialog shows the suggested height, and Logs > Mowing shows the guide's gap next to your typical gap.
- **Lawn work** (Home, Logs > Lawn work, or a day in Logs > Calendar): scalping, dethatching, scarifying, coring and top dressing.
  - **One-off job**: one of them, with its areas, date, depth, notes and photos.
  - **Renovation**: several of them as steps, in the usual order, each with its own depth and day. The Today card shows how many steps are done, and each has **Log it**.
  - A day to come is a plan: it goes on the Calendar, and on the Today card from 7 days before (up to 14 days after, if it isn't done).
  - Top dressing works out the sand (m³) and warns above 10 mm at once. A scalp counts as a mow at that height for the mowing guide, but not in clipping tracking.
  - PGR waits 14 days after the last step of a renovation. Change the days on the form; 0 turns it off. The 14 days are a cautious default, not a label rule.
- **Irrigation log** (mm).
- **Irrigation scheduler**: a daily soil-water bucket for each zone. It loses ET₀ × 0.6 (warm-season) or × 0.8 (cool-season) each day, or × 0.2 while cold has stopped growth, and gains rain (2 mm or more, and 60%+ chance for forecasts) and logged irrigation. When the root zone is half dry it says "Water X mm on <day>", enough to fill it back up, using the 16-day forecast. It waits when rain due in the next two days will do the job. Each zone has a soil type (sandy, loam or clay sets the bucket size), an optional sprinkler rate (shows minutes) and optional watering days. The Home tile shows the next watering, 7 day dots and a **Done** button that logs it; tap it for the 14-day plan. Trends > History shows the plan for the next 7 days. Watering days are in the Today card and the morning summary.
- **Photos** on any entry, from the gallery or the camera.
- **Calendar** of everything logged plus upcoming due dates. With more than one zone, each entry for the picked day has a small tag with the zone name and its Home gauge colour.
- **Lawn report**: tap **Create report** at the top of Logs (or the report icon on Trends and Logs) to make a professional PDF to share. Pick the dates (last 30 days, this month, this season, last 90 days, year to date or custom), all areas or one zone, and tick the sections you want: summary tiles and highlights, PGR program, inputs, nitrogen budget, mowing, weather (vs the 10-year normal), irrigation and water balance (rain + irrigation vs ET₀), spray record (wind, temperature and rain on each spray day), costs, photos, what's coming up and your notes. Options: compare with the same dates last year, break down by area, Detailed / One page / Table only, and a title, "prepared by" and "prepared for". Preview it, then share it through the phone's share sheet or save it on the iPad.
- **Plan input** (Today card, or a day in Logs > Calendar): pick a product, the areas and a date. It shows how much product each area needs from the rate saved with the product, with a yellow reminder to check the label, and goes on the Calendar, the Planner and the Today card (from 7 days before) with **Log it**.
- **Season planner** (Logs > Planner): a 12-month program (September to August) of PGR window, fertiliser, pre-emergent and wetting agent, with a month grid, a one-tap starter program for your grass that fits your N budget, pre-emergent dates that follow soil temperature (13 °C spring, 21 °C autumn), planned items on the Calendar and the Today card with a **Log it** button.
- **Lawn zones** (for example front and back), each with its own area, PGR cycle, logs and reminders. Trends and Logs open on **All areas** (every zone together); pick a zone from the drop-down under the heading to see just that one.

### Seasonal and weather
- **Your location** (Settings > Location): search for a town, suburb or postcode, or tap **Use my location** to use the phone's or iPad's GPS. You can still type coordinates by hand. Everything (forecast, GDD, spray light, soil temperatures, radar and reminders) follows the location, and it's saved to your account.
- **Growth potential** (warm-season model, peak at a 31 °C mean) and soil temperature on Home.
- **Seasonal timing alerts**: spring summer-grass pre-emergent (soil holding at 13 °C), and the autumn spring dead spot / winter grass window (soil 21 → 15 °C).
- Frost, heat (38 °C+) and heavy-rain alerts, plus a compact 14-day forecast table on Home (weather, high/low, rain mm and chance, wind speed and direction, GDD and spray dots for each day).
- **Live rain radar** (free Windy embed) at the bottom of Home, centred on your location with about 250 km each way, with a full-screen view.

### App
- **One morning summary** at a time you choose, with the day's jobs and any warnings and nothing on a day with nothing to do, plus a **home-screen widget** (PGR %, next reapply, next spray light).
- Light, dark or system theme, with optional Material You colour.
- **Backup**: a .zip with photos (manual export/restore), plus optional weekly automatic backups to a folder (keeps the latest 4). Home and Settings show a warning if the last one is over 10 days old. Before a restore, the app says how many logs aren't in the backup and would be deleted.

## GDD model
Daily GDD = max(0, (Tmax + Tmin) / 2 − base). The default is base **10 °C** with reapplication at **220 GDD**:
- Peak growth suppression of hybrid bermudagrass came at about 166–177 GDD (base 10 °C) (Reasor et al., 2018).
- Kreuser & Soldat (2011) suggest reapplying at 1.3× the peak, which gives about 216–230 GDD. Parkes & Reasor used this on ultradwarf bermudagrass greens ([article](https://issuu.com/leadingedgepubs/docs/ms-turfgrass-2019-winter/s/10319291); [Auburn study](https://etd.auburn.edu/handle/10415/6777)).
- The **growth regulation %** is an estimate shaped from that research. It peaks at interval ÷ 1.3, fades afterwards and shows a mild rebound if you don't reapply. It is not a measured clipping reduction.

All values can be changed in Settings, with presets for tighter and more relaxed home-lawn intervals.

### Grass types
Each lawn zone can use its own grass (Settings > Lawn zones). Zones left on "Lawn default" use the model in Settings > GDD model.

| Grass | Base | Reapply at | Evidence |
|---|---|---|---|
| Couch / bermuda (TifTuf) | 10 °C | 220 GDD | Studied: Reasor et al. 2018; Brown et al. 2021 |
| Buffalo (St Augustine) | 10 °C | 220 GDD | No GDD study. Uses the couch model; suppression lasts ~4 weeks like couch (McCarty et al. 2004) |
| Zoysia | 10 °C | 220 GDD | No GDD study. Uses the couch model; suppression lasted 4–6 weeks (Qian & Engelke 1999) |
| Kikuyu | 10 °C | 220 GDD | No PGR timing study. Uses the couch model |
| Perennial ryegrass | 0 °C | 200 GDD | No study. Uses the bentgrass/Poa model (Kreuser & Soldat 2011) |
| Kentucky bluegrass | 0 °C | 200 GDD | Partly studied: PGRs work less well and intervals stretch at high rates (Henke, Soldat & Kreuser 2017) |
| Tall fescue | 0 °C | 200 GDD | No GDD study. Uses the cool-season model |
| Bentgrass | 0 °C | 200 GDD | Studied: Kreuser & Soldat 2011 |

Cool-season grasses use the cool-season growth potential curve (best at a 20 °C daily mean, Gelernter & Stowell 2005); warm-season grasses use the 31 °C curve. Where there is no study, fine-tune the interval against your own clippings.

Weather data comes from [Open-Meteo](https://open-meteo.com/) (free, no key, CC BY 4.0).

## Build
GitHub Actions builds a signed APK on every push to `main` and publishes a GitHub Release. The release notes come from the matching section of `CHANGELOG.md`, so add a section for each new `versionName`. Each release also carries the app as `TurfPilot.apk`. The download link (`web/android.html`, and `/android.apk` in `web/_redirects`) needs that fixed name to always get the newest release, so don't rename it.
To build locally, open the project in Android Studio and run `./gradlew assembleRelease`.
