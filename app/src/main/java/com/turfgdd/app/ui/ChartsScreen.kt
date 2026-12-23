package com.turfgdd.app.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.foundation.background
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import com.turfgdd.app.data.AppData
import com.turfgdd.app.data.WeatherCache
import com.turfgdd.app.data.coolSeason
import com.turfgdd.app.gdd.Engine
import com.turfgdd.app.gdd.Src
import com.turfgdd.app.gdd.gp
import com.turfgdd.app.gdd.nextSpray

@Composable
fun ChartsScreen(data: AppData, wx: WeatherCache?, homeEngine: Engine, zone: com.turfgdd.app.data.Zone? = null,
                 all: AppData = data, onDone: (String, () -> Unit) -> Unit = { _, _ -> }) {
    // GDD and growth potential for the grass of the zone being viewed (All areas: the lawn default).
    val engine = homeEngine.forSettings(data.settings)
    var mode by rememberSaveable { mutableIntStateOf(0) }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Spacer(Modifier.height(4.dp))
        SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
            listOf("Outlook", "History").forEachIndexed { i, label ->
                SegmentedButton(
                    selected = mode == i, onClick = { mode = i },
                    shape = SegmentedButtonDefaults.itemShape(i, 2),
                    icon = { SegmentedButtonDefaults.Icon(mode == i) { Icon(if (i == 0) Icons.Filled.TrendingUp else Icons.Filled.History, null, Modifier.size(18.dp)) } },
                ) { Text(label) }
            }
        }
        if (!engine.hasWeather) {
            EmptyState(Icons.Filled.CloudOff, "No weather data yet", "Connect to the internet and refresh to load forecasts and history.")
        } else if (mode == 0) OutlookCharts(data, wx, engine, zone ?: all.currentZone(), all) else HistoryCharts(data, wx, engine, zone, all, onDone)
        Spacer(Modifier.height(96.dp))
    }
}

val trendRanges = listOf(30 to "30 d", 60 to "60 d", 90 to "90 d", 180 to "6 mo", 365 to "1 yr")

@Composable
private fun RangeChips(options: List<Pair<Int, String>>, selected: Int, onSelect: (Int) -> Unit) {
    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        options.forEach { (v, l) -> FilterChip(selected = selected == v, onClick = { onSelect(v) }, label = { Text(l) }) }
    }
}

/** Splits values into forecast-based and climate-average-based series, joined at the boundary. */
private fun split(values: List<Double?>, srcs: List<Src>): Pair<List<Double?>, List<Double?>> {
    val a = values.mapIndexed { i, v -> if (srcs[i] != Src.NORMAL) v else null }.toMutableList()
    val b = values.mapIndexed { i, v -> if (srcs[i] == Src.NORMAL) v else null }.toMutableList()
    val lastF = srcs.indexOfLast { it != Src.NORMAL }
    if (lastF >= 0 && lastF + 1 < values.size) b[lastF] = values[lastF]
    return a to b
}

/** All areas: one PGR cycle per zone, in the same colours as the Home gauge. */
private class ZoneSet(val name: String, val color: Color, val data: AppData, val zone: com.turfgdd.app.data.Zone)

private fun zoneSets(data: AppData): List<ZoneSet>? =
    if (!data.allAreas) null else data.zoneList().mapIndexed { i, z -> ZoneSet(z.name, ZoneColors[i % ZoneColors.size], data.forZone(z), z) }

/** Reapply lines: one red line when every zone shares an interval, otherwise one per zone in its colour. */
private fun reapplyLines(zs: List<ZoneSet>): List<HLine> {
    val ints = zs.map { it.data.settings.reapplyGdd }
    return if (ints.distinct().size <= 1) ints.firstOrNull()?.let { listOf(HLine(it, Palette.danger, "Reapply ${num(it)}")) } ?: emptyList()
    else zs.distinctBy { it.data.settings.reapplyGdd }.map { HLine(it.data.settings.reapplyGdd, it.color, "${it.name} ${num(it.data.settings.reapplyGdd)}") }
}

/** "each time you hit 220 GDD" or, when zones differ, "at each zone's interval (Front 220, Back 200 GDD)". */
private fun intervalText(zs: List<ZoneSet>): String {
    val ints = zs.map { it.data.settings.reapplyGdd }
    return if (ints.distinct().size <= 1) "each time you hit ${num(ints.firstOrNull() ?: 0.0)} GDD"
    else "at each zone's interval (" + zs.joinToString(", ") { "${it.name} ${num(it.data.settings.reapplyGdd)}" } + " GDD)"
}

/** Growth potential note for the grass being viewed. */
private fun gpNote(s: com.turfgdd.app.data.Settings): String =
    if (s.coolSeason()) "How close each day is to ideal cool-season growing temperature (${num(com.turfgdd.app.gdd.GP_COOL_OPT, 0)}°C mean). It drops on hot days, unlike GDD."
    else "How close each day is to ideal warm-season growing temperature (${num(com.turfgdd.app.gdd.GP_WARM_OPT, 0)}°C mean). It drops on very hot days, unlike GDD."

/** Forecast part solid, climate-average part dashed, one legend entry per zone. */
private fun zoneLines(zs: List<ZoneSet>, values: (ZoneSet) -> List<Double?>, srcs: List<Src>, unit: String) = zs.flatMap { z ->
    val (f, n) = split(values(z), srcs)
    listOf(ChartSeries(z.name, f, z.color, unit = unit), ChartSeries("${z.name} (avg)", n, z.color, dashed = true, legend = false, unit = unit))
}

@Composable
private fun ZoneDot(color: Color) = Box(Modifier.size(10.dp).clip(CircleShape).background(color))

@Composable
private fun OutlookCharts(data: AppData, wx: WeatherCache?, engine: Engine, zone: com.turfgdd.app.data.Zone, all: AppData) {
    val s = data.settings
    var horizon by rememberSaveable { mutableIntStateOf(s.defaultTrendDays) }
    RangeChips(trendRanges, horizon) { horizon = it }
    // The first spray is on the day the Today card gives it. Zones that never had PGR are left out.
    val cards = rememberJobDates(all)
    val first = if (data.allAreas) null else cards.nextSpray(engine, all, zone)
    val proj = remember(data, engine, horizon, first) { engine.projection(data, horizon, first) }
    val dates = proj.map { it.date }
    val srcs = proj.map { it.src }
    val (fc, nm) = split(proj.map { it.cum }, srcs)
    val reIdx = proj.indices.filter { proj[it].reapply }
    val fEnd = proj.indexOfLast { it.src != Src.NORMAL }
    val zs = remember(data) { zoneSets(data)?.filter { it.data.primo.isNotEmpty() } }
    val none = zs?.isEmpty() ?: data.primo.isEmpty()
    val zProj = remember(data, engine, horizon, cards) { zs?.map { engine.projection(it.data, horizon, cards.nextSpray(engine, all, it.zone)) } }
    val zReg = remember(data, engine, horizon, cards) { zs?.map { engine.regulationOutlook(it.data, horizon, cards.nextSpray(engine, all, it.zone)) } }
    val zApps = zs?.indices?.flatMap { k -> zProj!![k].indices.filter { zProj[k][it].reapply }.map { it to zs[k] } }?.sortedBy { it.first }
    val zMarkers = zApps?.associate { (i, z) -> i to z.color } ?: emptyMap()

    if (none) SectionCard(title = "Growth regulation outlook", icon = Icons.Filled.Spa) {
        Text("Log a PGR application to see when it wears off and when to spray next.",
            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    } else if (zs != null) SectionCard(title = "Growth regulation outlook", icon = Icons.Filled.Spa) {
        Text(
            "GDD since each zone's last PGR application, assuming you reapply ${intervalText(zs)}. One line per zone.",
            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(8.dp))
        TimeChart(
            dates, zoneLines(zs, { z -> zProj!![zs.indexOf(z)].map { it.cum } }, srcs, " GDD"),
            hLines = reapplyLines(zs),
            markers = zApps!!.map { it.first }, markerColors = zMarkers, height = 240.dp,
        )
        Spacer(Modifier.height(12.dp))
        Text("${zApps.size} projected application${if (zApps.size == 1) "" else "s"} in the next $horizon days",
            style = MaterialTheme.typography.titleSmall)
        zApps.take(12).forEach { (i, z) ->
            Row(Modifier.fillMaxWidth().padding(vertical = 3.dp), verticalAlignment = Alignment.CenterVertically) {
                ZoneDot(z.color)
                Spacer(Modifier.width(8.dp))
                Text("${z.name} · ${dates[i].pretty()}", Modifier.weight(1f), style = MaterialTheme.typography.bodyMedium)
                if (srcs[i] == Src.NORMAL) SourceBadge("climate avg", Palette.normal) else SourceBadge("forecast", Palette.forecast)
            }
        }
        if (zApps.size > 12) Text("…and ${zApps.size - 12} more", style = MaterialTheme.typography.labelSmall)
        Spacer(Modifier.height(8.dp))
        Text(
            "Solid = Open-Meteo forecast (up to ${if (fEnd >= 0) fEnd + 1 else 0} days). Dashed = 10-year climate average for each " +
                "day of the year. The further ahead, the less certain.",
            style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    } else SectionCard(title = "Growth regulation outlook", icon = Icons.Filled.Spa) {
        Text(
            "GDD since your last PGR application, assuming you reapply each time you hit ${num(s.reapplyGdd)} GDD.",
            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(8.dp))
        TimeChart(
            dates, listOf(
                ChartSeries("Forecast (16 d)", fc, Palette.forecast, fill = true, unit = " GDD"),
                ChartSeries("Climate average", nm, Palette.normal, dashed = true, fill = true, unit = " GDD"),
            ),
            hLines = listOf(HLine(s.reapplyGdd, Palette.danger, "Reapply ${num(s.reapplyGdd)}")),
            markers = reIdx, markerColor = MaterialTheme.colorScheme.tertiary, height = 240.dp,
        )
        Spacer(Modifier.height(12.dp))
        Text("${reIdx.size} projected application${if (reIdx.size == 1) "" else "s"} in the next $horizon days",
            style = MaterialTheme.typography.titleSmall)
        reIdx.take(12).forEach { i ->
            Row(Modifier.fillMaxWidth().padding(vertical = 3.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Filled.Event, null, Modifier.size(18.dp), tint = MaterialTheme.colorScheme.tertiary)
                Spacer(Modifier.width(8.dp))
                Text(dates[i].pretty(), Modifier.weight(1f), style = MaterialTheme.typography.bodyMedium)
                if (srcs[i] == Src.NORMAL) SourceBadge("climate avg", Palette.normal) else SourceBadge("forecast", Palette.forecast)
            }
        }
        if (reIdx.size > 12) Text("…and ${reIdx.size - 12} more", style = MaterialTheme.typography.labelSmall)
        Spacer(Modifier.height(8.dp))
        Text(
            "Solid = Open-Meteo forecast (up to ${if (fEnd >= 0) fEnd + 1 else 0} days). Dashed = 10-year climate average for each " +
                "day of the year. The further ahead, the less certain.",
            style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }

    if (!none) SectionCard(title = "Growth regulation %", icon = Icons.Filled.Speed) {
        if (zs != null) {
            Text(
                "About " + zs.indices.joinToString(", ") { k -> "${zs[k].name} ${num(zReg!![k].firstOrNull()?.second ?: 0.0, 0)}%" } +
                        " of peak regulation today. Assumes you reapply ${intervalText(zs)}.",
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Spacer(Modifier.height(8.dp))
            TimeChart(dates, zoneLines(zs, { z -> zReg!![zs.indexOf(z)].map { it.second } }, srcs, "%"),
                hLines = listOf(HLine(100.0, MaterialTheme.colorScheme.outline, "Peak")),
                markers = zApps!!.map { it.first }, markerColors = zMarkers, height = 200.dp)
        } else {
        val reg = remember(data, engine, horizon, first) { engine.regulationOutlook(data, horizon, first) }
        val (rf, rn) = split(reg.map { it.second }, srcs)
        val now = reg.firstOrNull()?.second ?: 0.0
        Text(
            "About ${num(now, 0)}% of peak regulation today. Assumes you reapply at ${num(s.reapplyGdd)} GDD each time.",
            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(8.dp))
        TimeChart(dates, listOf(
            ChartSeries("Forecast", rf, Palette.forecast, fill = true, unit = "%"),
            ChartSeries("Climate average", rn, Palette.normal, dashed = true, fill = true, unit = "%"),
        ), hLines = listOf(HLine(100.0, MaterialTheme.colorScheme.outline, "Peak")), markers = reIdx, height = 200.dp)
        }
        Text(
            "Estimated from GDD since each application. Regulation peaks at about " +
                (if (zs != null && zs.map { it.data.settings.reapplyGdd }.distinct().size > 1) "your interval ÷ 1.3" else "${num((zs?.firstOrNull()?.data?.settings ?: s).reapplyGdd / 1.3, 0)} GDD (your interval ÷ 1.3)") +
                ", fades after that, and can turn negative (rebound growth) if you don't reapply. " +
                "It shows the pattern, not a measured % cut in clippings.",
            style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }

    SectionCard(title = "Growth potential outlook", icon = Icons.Filled.Grass) {
        val gps = proj.map { engine.day(it.date).gp() }
        val (pf, pn) = split(gps, srcs)
        TimeChart(dates, listOf(
            ChartSeries("Forecast", pf, Palette.forecast, fill = true, unit = "%"),
            ChartSeries("Climate average", pn, Palette.normal, dashed = true, fill = true, unit = "%"),
        ), hLines = listOf(HLine(100.0, MaterialTheme.colorScheme.outline, "Optimal")), height = 180.dp)
        Text(gpNote(s),
            style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }

    SectionCard(title = "Daily GDD outlook", icon = Icons.Filled.BarChart) {
        val g = proj.map { engine.day(it.date).gdd }
        val (gf, gn) = split(g, srcs)
        TimeChart(dates, listOf(
            ChartSeries("Forecast", gf, Palette.forecast, bar = true, unit = " GDD"),
            ChartSeries("Climate average", gn.mapIndexed { i, v -> if (i == fEnd) null else v }, Palette.normal.copy(alpha = 0.6f), bar = true, unit = " GDD"),
        ), height = 180.dp)
        val total = g.sum()
        Text("≈ ${num(total, 0)} GDD expected over the next $horizon days (avg ${num(total / g.size, 1)}/day)",
            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }

    SectionCard(title = "Temperature outlook", icon = Icons.Filled.Thermostat) {
        val days = proj.map { engine.day(it.date) }
        val (xf, xn) = split(days.map { it.tMax }, srcs)
        val (mf, mn) = split(days.map { it.tMin }, srcs)
        TimeChart(dates, listOf(
            ChartSeries("Max", xf, Palette.hot, unit = "°C"),
            ChartSeries("Max (avg)", xn, Palette.hot.copy(alpha = 0.6f), dashed = true, unit = "°C"),
            ChartSeries("Min", mf, Palette.cold, unit = "°C"),
            ChartSeries("Min (avg)", mn, Palette.cold.copy(alpha = 0.6f), dashed = true, unit = "°C"),
        ), hLines = listOf(HLine(s.baseTempC, MaterialTheme.colorScheme.outline, "Base ${num(s.baseTempC)}°C")),
            forceZero = false, height = 200.dp)
    }
}

@Composable
private fun HistoryCharts(data: AppData, wx: WeatherCache?, engine: Engine, zone: com.turfgdd.app.data.Zone? = null,
                          all: AppData = data, onDone: (String, () -> Unit) -> Unit = { _, _ -> }) {
    val s = data.settings
    var range by rememberSaveable { mutableIntStateOf(s.defaultTrendDays) }
    RangeChips(trendRanges, range) { range = it }
    val today = engine.today
    val from = today.minusDays(range.toLong())
    val to = today.minusDays(1)
    val hist = remember(data, engine, range) { engine.history(data, from, to) }
    val dates = hist.map { it.first.date }
    val days = hist.map { it.first }
    val appIdx = data.primo.mapNotNull { p -> dates.indexOf(p.date.toDate()).takeIf { it >= 0 } }
    val zs = remember(data) { zoneSets(data) }
    val zHist = remember(data, engine, range) { zs?.map { z -> engine.history(z.data, from, to).map { it.second } } }

    SectionCard(title = "Actual growth regulation", icon = Icons.Filled.Spa) {
        if (data.primo.isEmpty()) {
            Text("Log a PGR application to see your actual regulation cycles here.",
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        } else if (zs != null) {
            Text("Measured GDD since each zone's last application, one line per zone. Peaks above the red line mean the interval was exceeded.",
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.height(8.dp))
            val marks = zs.flatMap { z -> z.data.primo.mapNotNull { p -> dates.indexOf(p.date.toDate()).takeIf { it >= 0 }?.let { it to z.color } } }
            TimeChart(dates, zs.indices.map { k -> ChartSeries(zs[k].name, zHist!![k], zs[k].color, unit = " GDD") },
                hLines = reapplyLines(zs),
                markers = marks.map { it.first }, markerColors = marks.toMap(), height = 220.dp)
            val ints = zs.mapNotNull { z ->
                val own = z.data.primo.filter { it.date.toDate().let { d -> !d.isBefore(from) && !d.isAfter(to) } }.sortedBy { it.date }
                val ze = engine.forSettings(z.data.settings)
                own.zipWithNext { a, b -> ze.gddBetween(a.date.toDate(), b.date.toDate().minusDays(1)) }
                    .takeIf { it.isNotEmpty() }?.let { "${z.name} ${num(it.average(), 0)} GDD" }
            }
            if (ints.isNotEmpty()) Text("Average interval between applications: " + ints.joinToString(" · "), style = MaterialTheme.typography.bodySmall)
        } else {
            Text("Measured GDD since each application. Peaks above the red line mean the interval was exceeded.",
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.height(8.dp))
            TimeChart(dates, listOf(ChartSeries("GDD since application", hist.map { it.second }, Palette.actual, fill = true, unit = " GDD")),
                hLines = listOf(HLine(s.reapplyGdd, Palette.danger, "Reapply ${num(s.reapplyGdd)}")),
                markers = appIdx, height = 220.dp)
            val inRange = data.primo.filter { it.date.toDate().let { d -> !d.isBefore(from) && !d.isAfter(to) } }
            if (inRange.isNotEmpty()) {
                val avgInt = inRange.sortedBy { it.date }.zipWithNext { a, b -> engine.gddBetween(a.date.toDate(), b.date.toDate().minusDays(1)) }
                if (avgInt.isNotEmpty()) Text("Average interval between your applications: ${num(avgInt.average(), 0)} GDD",
                    style = MaterialTheme.typography.bodySmall)
            }
        }
    }

    ClipSuggestions(all, engine, if (data.allAreas) null else zone?.id, onDone)
    ClippingsCard(all, engine, zone, data.allAreas)

    SectionCard(title = "Temperatures", icon = Icons.Filled.Thermostat) {
        TimeChart(dates, listOf(
            ChartSeries("Max", days.map { it.tMax }, Palette.hot, unit = "°C"),
            ChartSeries("Min", days.map { it.tMin }, Palette.cold, unit = "°C"),
            ChartSeries("Soil 6 cm", days.map { it.soil }, Palette.soil, dashed = true, unit = "°C"),
        ), hLines = listOf(HLine(s.baseTempC, MaterialTheme.colorScheme.outline, "Base ${num(s.baseTempC)}°C")),
            forceZero = false, height = 200.dp, markers = appIdx)
        val mx = days.mapNotNull { it.tMax }; val mn = days.mapNotNull { it.tMin }
        if (mx.isNotEmpty()) Text("Avg max ${num(mx.average(), 1)}°C · avg min ${num(mn.average(), 1)}°C · hottest ${num(mx.max(), 1)}°C · coldest ${num(mn.min(), 1)}°C",
            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        if (days.none { it.soil != null } || range > 92)
            Text("Soil temperature is available for the last ~3 months only.", style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant)
    }

    SectionCard(title = "Daily GDD", icon = Icons.Filled.BarChart) {
        val c = days.sumOf { it.gdd }
        TimeChart(dates, listOf(
            ChartSeries("Daily GDD", days.map { it.gdd }, Palette.forecast.copy(alpha = 0.7f), bar = true, unit = ""),
        ), height = 160.dp, markers = appIdx)
        Text("${num(c, 0)} GDD in the last $range days (base ${num(s.baseTempC)}°C)", style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant)
    }

    SectionCard(title = "Growth potential", icon = Icons.Filled.Grass) {
        val gps = days.map { it.gp() }
        TimeChart(dates, listOf(ChartSeries("Growth potential", gps, Palette.forecast, fill = true, unit = "%")),
            hLines = listOf(HLine(100.0, MaterialTheme.colorScheme.outline, "Optimal")), height = 160.dp, markers = appIdx)
        gps.filterNotNull().takeIf { it.isNotEmpty() }?.let {
            Text("Average ${num(it.average(), 0)}% over the last $range days", style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }

    SectionCard(title = "Rain & irrigation", icon = Icons.Filled.WaterDrop) {
        val irr = dates.map { d -> data.water.filter { it.date.toDate() == d }.sumOf { it.mm }.takeIf { it > 0 } }
        TimeChart(dates, listOf(
            ChartSeries("Rain", days.map { it.rain }, Palette.rain, bar = true, unit = " mm"),
            ChartSeries("Irrigation", irr, Palette.irrigation.copy(alpha = 0.8f), bar = true, unit = " mm"),
        ), height = 160.dp)
        val rain = days.sumOf { it.rain ?: 0.0 }
        val et = days.sumOf { it.et0 ?: 0.0 }
        Text("Rain ${num(rain, 0)} mm · irrigation ${num(irr.sumOf { it ?: 0.0 }, 0)} mm · evapotranspiration (ET₀) ${num(et, 0)} mm",
            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        val plan = remember(data, engine, zone) { waterPlanLine(data, engine, zone) }
        if (plan != null) Text(plan, style = MaterialTheme.typography.bodySmall)
    }
}

/** Watering plan for the next 7 days, one part per zone in All areas. */
private fun waterPlanLine(data: AppData, engine: Engine, zone: com.turfgdd.app.data.Zone?): String? {
    fun one(d: AppData, z: com.turfgdd.app.data.Zone?): String? {
        val sm = com.turfgdd.app.gdd.Irrigation.summary(com.turfgdd.app.gdd.Irrigation.plan(engine, d, z), engine.today) ?: return null
        val n = sm.next ?: return "none needed"
        return "${sm.waterings} watering${if (sm.waterings > 1) "s" else ""}, ${sm.totalMm} mm (next ${n.mm} mm " +
            (if (n.date == engine.today) "today" else n.date.format(dayFmt)) + ")"
    }
    val parts = if (data.allAreas) data.zoneList().mapNotNull { z -> one(data.forZone(z), z)?.let { "${z.name}: $it" } }
    else listOfNotNull(one(data, zone))
    return if (parts.isEmpty()) null else "Watering plan, next 7 days: " + parts.joinToString(" · ")
}
