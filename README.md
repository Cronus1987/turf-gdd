# Turf Pilot

Turf Pilot (formerly Turf GDD) is a personal Android lawn manager for timing **Primo Maxx** (trinexapac-ethyl) on TifTuf couch (hybrid bermudagrass) using growing degree days (GDD), set up for Dubbo, NSW.

## Features
- **Primo Maxx cycle**: GDD since your last application, a status gauge (taking effect → peak → reapply soon → due → overdue), and a predicted reapply date.
- **Outlook charts (30 / 60 / 90 / 365 days)**: projected regulation cycles and dates. The first 16 days come from the Open-Meteo forecast. After that the app uses a 10-year climate average for each day of the year, shown dashed and labelled "climate avg".
- **History charts**: actual regulation cycles with application markers, max/min/soil temperature, daily and cumulative GDD, rain and irrigation.
- **Logs**: Primo Maxx (date, mL/100 m², area, with product and a.i. calculator), mowing (date, height in mm, clippings), fertiliser and amendments (granular or liquid, type, product, rate, NPK), and irrigation (mm).
- **Reminders**: each input can have no reminder, a manual interval in days, or **Auto**. Auto is weather-based: growth-driven products like fertiliser and iron are due after a GDD target, capped at a maximum number of days. Others use typical label intervals.
- **Phone notifications**, checked daily at a time you choose: Primo early warning and due, inputs due, an optional mow reminder, and frost, heat or heavy-rain alerts.
- **Extras**: 7-day water balance (rain + irrigation − 0.6 × ET₀), soil temperature, growth-rate status, 7-day forecast strip, light/dark/system theme with optional Material You colour, and JSON backup/restore.

## GDD model
Daily GDD = max(0, (Tmax + Tmin) / 2 − base). The default is base **10 °C** with reapplication at **220 GDD**:
- Peak growth suppression of hybrid bermudagrass came at ~166–177 GDD (base 10 °C) (Reasor et al., 2018).
- Kreuser & Soldat (2011) suggested reapplying at 1.3× the peak, which gives ~216–230 GDD. Parkes & Reasor used this for ultradwarf bermudagrass greens ([article](https://issuu.com/leadingedgepubs/docs/ms-turfgrass-2019-winter/s/10319291)).
- Auburn University GDD study: [etd.auburn.edu/handle/10415/6777](https://etd.auburn.edu/handle/10415/6777).

All values can be changed in Settings, and there are presets for tighter and more relaxed home-lawn intervals.

Weather data comes from [Open-Meteo](https://open-meteo.com/) (free, no key, CC BY 4.0).

## Build
GitHub Actions builds a signed APK on every push to `main` and attaches it to a GitHub Release.
To build locally, open the project in Android Studio and run `./gradlew assembleRelease`.
