package com.turfgdd.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.turfgdd.app.data.AppData
import com.turfgdd.app.data.PlanItem
import com.turfgdd.app.data.WeatherCache
import com.turfgdd.app.data.grassName
import com.turfgdd.app.gdd.Engine
import com.turfgdd.app.gdd.Src
import com.turfgdd.app.gdd.Zone
import com.turfgdd.app.gdd.growthLabel
import com.turfgdd.app.gdd.avgGp
import com.turfgdd.app.gdd.gpLabel
import com.turfgdd.app.gdd.nBudget
import com.turfgdd.app.gdd.soilTiming
import com.turfgdd.app.gdd.planDues
import com.turfgdd.app.gdd.planKind
import com.turfgdd.app.gdd.title
import java.time.LocalDate
import java.time.temporal.ChronoUnit

fun zoneColor(z: Zone): Color = when (z) {
    Zone.NONE -> Color(0xFF9E9E9E)
    Zone.BUILDING -> Color(0xFF66BB6A)
    Zone.PEAK -> Color(0xFF2E7D32)
    Zone.SOON -> Palette.warn
    Zone.PAUSED -> Color(0xFF5C7A99)
    Zone.DUE -> Color(0xFFEF6C00)
    Zone.OVERDUE -> Palette.danger
}

@Composable
fun HomeScreen(
    data: AppData,
    allData: AppData,
    wx: WeatherCache?,
    engine: Engine,
    onLogPrimo: () -> Unit,
    onLogMow: () -> Unit,
    onLogInput: () -> Unit,
    onLogWater: () -> Unit,
    onOpenCharts: () -> Unit,
    onOpenInputs: () -> Unit,
    onSelectZone: (Long) -> Unit = {},
    onWatered: (Int) -> Unit = {},
    onLogPlan: (PlanItem) -> Unit = {},
) {
    val s = data.settings
    val today = engine.today
    val cycle = remember(data, wx) { engine.cycle(data) }
    val multi = allData.multiZone
    val zoneCycles = remember(allData, wx) {
        if (!multi) emptyList() else allData.zoneList().mapIndexed { i, z -> Triple(z, ZoneColors[i % ZoneColors.size], engine.cycle(allData.forZone(z))) }
    }
    val selId = allData.currentZone().id
    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Spacer(Modifier.height(4.dp))
        // ---------- PGR cycle hero ----------
        val zc = zoneColor(cycle.zone)
        SectionCard(container = MaterialTheme.colorScheme.surfaceContainer) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                val centre: @Composable BoxScope.() -> Unit = {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            if (cycle.last == null) "–" else "${cycle.gddSince.toInt()}",
                            style = MaterialTheme.typography.headlineLarge, fontWeight = FontWeight.Bold,
                        )
                        Text("of ${cycle.threshold.toInt()} GDD", style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant)
                        if (cycle.last != null) Text("${(cycle.fraction * 100).toInt()}%", style = MaterialTheme.typography.labelLarge, color = zc)
                    }
                }
                if (multi) MultiZoneGauge(
                    fractions = zoneCycles.map { it.third.fraction }, colors = zoneCycles.map { it.second },
                    track = MaterialTheme.colorScheme.surfaceVariant, modifier = Modifier.size(150.dp), content = centre,
                ) else CycleGauge(
                    fraction = cycle.fraction, color = zc,
                    track = MaterialTheme.colorScheme.surfaceVariant,
                    modifier = Modifier.size(150.dp), content = centre,
                )
                Spacer(Modifier.width(16.dp))
                Column(Modifier.weight(1f)) {
                    Text("Plant growth regulator (PGR)" + (if (multi) " · ${allData.currentZone().name}" else ""), style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
                    Text(cycle.zone.label, style = MaterialTheme.typography.titleLarge, color = zc)
                    Spacer(Modifier.height(4.dp))
                    if (cycle.last != null) {
                        val ld = cycle.last.date.toDate()
                        Text("Applied ${ld.pretty()} (${relDays(ld, today)})", style = MaterialTheme.typography.bodySmall)
                        Text("${num(cycle.last.rateMlPer100m2)} mL/100 m²", style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant)
                    } else {
                        Text(cycle.zone.detail, style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
            if (multi) {
                Spacer(Modifier.height(8.dp))
                zoneCycles.forEach { (z, color, c) ->
                    val on = z.id == selId
                    Surface(
                        onClick = { onSelectZone(z.id) }, shape = RoundedCornerShape(10.dp),
                        color = if (on) MaterialTheme.colorScheme.surfaceContainerHighest else Color.Transparent,
                    ) {
                        Row(Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                            Box(Modifier.size(12.dp).clip(androidx.compose.foundation.shape.CircleShape).background(color))
                            Spacer(Modifier.width(8.dp))
                            Text(z.name, style = MaterialTheme.typography.bodyMedium, fontWeight = if (on) FontWeight.SemiBold else null,
                                maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
                            Text(if (c.last == null) "No PGR logged" else "${c.gddSince.toInt()} / ${c.threshold.toInt()} GDD",
                                style = MaterialTheme.typography.bodySmall)
                            if (c.last != null) Text("${(c.fraction * 100).toInt()}%", style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant, textAlign = TextAlign.End, modifier = Modifier.width(44.dp))
                        }
                    }
                }
            }
            if (cycle.last != null) {
                Spacer(Modifier.height(12.dp))
                Surface(color = MaterialTheme.colorScheme.surfaceContainerHighest, shape = RoundedCornerShape(16.dp)) {
                    Row(Modifier.fillMaxWidth().padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Filled.Event, null, tint = zc)
                        Spacer(Modifier.width(10.dp))
                        Column(Modifier.weight(1f)) {
                            Text("Predicted reapply", style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant)
                            val p = cycle.predicted
                            Text(
                                if (p == null) (if (cycle.paused) "When growth returns" else "Waiting for weather data") else "${p.pretty()} (${relDays(p, today)})",
                                style = MaterialTheme.typography.titleMedium,
                            )
                        }
                        when (cycle.predictedSrc) {
                            Src.ACTUAL -> SourceBadge("measured", Palette.actual)
                            Src.FORECAST -> SourceBadge("forecast", Palette.forecast)
                            Src.NORMAL -> SourceBadge("climate avg", Palette.normal)
                            null -> {}
                        }
                    }
                }
                Spacer(Modifier.height(8.dp))
                Text(cycle.zone.detail, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Spacer(Modifier.height(12.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(onClick = onLogPrimo, modifier = Modifier.weight(1f)) {
                    Icon(Icons.Filled.Add, null); Spacer(Modifier.width(6.dp)); Text("Log PGR")
                }
                OutlinedButton(onClick = onOpenCharts, modifier = Modifier.weight(1f)) {
                    Icon(Icons.Filled.ShowChart, null); Spacer(Modifier.width(6.dp)); Text("Trends")
                }
            }
        }

        // ---------- quick actions ----------
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            QuickAction("Mow", Icons.Filled.ContentCut, onLogMow, Modifier.weight(1f))
            QuickAction("Input", Icons.Filled.Science, onLogInput, Modifier.weight(1f))
            QuickAction("Irrigation", Icons.Filled.WaterDrop, onLogWater, Modifier.weight(1f))
        }

        // ---------- mowing guide ----------
        if (engine.hasWeather) MowCard(allData, wx, engine)

        if (!engine.hasWeather) {
            SectionCard {
                Text("No weather data yet. Pull down or tap refresh when you have internet.",
                    style = MaterialTheme.typography.bodyMedium)
            }
        }

        // ---------- conditions ----------
        if (engine.hasWeather) {
            val t = engine.day(today)
            val last7 = engine.range(today.minusDays(7), today.minusDays(1))
            val plan = remember(data, wx, allData.zones) { com.turfgdd.app.gdd.Irrigation.plan(engine, data, allData.currentZone()) }
            val soil = t.soil ?: last7.lastOrNull { it.soil != null }?.soil
            val gp7 = engine.avgGp(7)
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                StatTile("Today's min / max",
                    "${t.tMin?.let { num(it, 0) } ?: "–"}° / ${t.tMax?.let { num(it, 0) } ?: "–"}°",
                    "${num(t.gdd, 1)} GDD today",
                    Icons.Filled.WbSunny, Palette.warn, Modifier.weight(1f))
                StatTile("Soil temp 6 cm", soil?.let { "${num(it, 1)}°C" } ?: "–",
                    if (soil == null) null else if (soil < 10) "Too cool for growth" else if (soil < 18) "Slow growth" else "Active",
                    Icons.Filled.Thermostat, Palette.soil, Modifier.weight(1f))
            }
            Row(Modifier.height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                StatTile("Growth potential (7 d)", "${num(gp7, 0)}%", gpLabel(gp7), Icons.Filled.Grass,
                    MaterialTheme.colorScheme.primary, Modifier.weight(1f).fillMaxHeight())
                plan?.let { WaterTile(it, today, onWatered, Modifier.weight(1f).fillMaxHeight()) }
            }
        }

        // ---------- spray conditions (today's go / no-go), then the forecast ----------
        SprayCard(wx, s)

        // ---------- heat and frost stress ----------
        if (engine.hasWeather && s.stressAlerts) StressCard(engine, data, allData)

        // ---------- disease risk ----------
        DiseaseCard(allData, wx)

        if (engine.hasWeather) {
            ForecastCard(engine, wx, data.settings)
        }

        // ---------- reminders ----------
        // Upcoming covers every zone, worked out the same way as the notifications.
        val lawnEngine = remember(allData, wx) { engine.forSettings(allData.settings) }
        val (dues, planned) = remember(allData, wx) {
            com.turfgdd.app.gdd.mergeUpcoming(lawnEngine.activeDues(allData.forView(com.turfgdd.app.data.ALL_ZONES)), lawnEngine.planDues(allData))
        }
        val lastMow = allData.mows.filter { !allData.isRemovedZone(it.zoneId) }.maxByOrNull { it.date }
        fun inZone(id: Long) = if (multi) allData.zoneName(id) + " · " else ""
        SectionCard(title = "Upcoming", icon = Icons.Filled.NotificationsActive,
            action = { TextButton(onClick = onOpenInputs) { Text("All") } }) {
            if (dues.isEmpty() && lastMow == null && planned.isEmpty()) {
                Text("Log fertiliser or amendments with a reminder and they'll show here.",
                    style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            dues.take(6).forEach { (d, plan) ->
                val date = d.date
                val overdue = date != null && !date.isAfter(today)
                Row(Modifier.fillMaxWidth().padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(if (d.entry.form == "Liquid") Icons.Filled.Opacity else Icons.Filled.Grain, null,
                        tint = if (overdue) Palette.danger else MaterialTheme.colorScheme.primary)
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text(d.entry.product, style = MaterialTheme.typography.bodyLarge)
                        Text(inZone(d.entry.zoneId) + d.basis + (plan?.let { " · in your plan for ${it.date.format(shortFmt)}" } ?: ""), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Text(
                        if (date == null) "–" else if (overdue) "Due" else relDays(date, today),
                        style = MaterialTheme.typography.labelLarge,
                        color = if (overdue) Palette.danger else MaterialTheme.colorScheme.onSurface,
                    )
                    if (plan != null) TextButton(onClick = { onLogPlan(plan.item) }) { Text("Log it") }
                }
            }
            planned.take(4).forEach { d -> PlannedRow(d, today, allData.multiZone, allData) { onLogPlan(d.item) } }
            val low = remember(allData, dues) { com.turfgdd.app.gdd.runningLow(allData, dues.map { it.due.entry }) }
            low.forEach { l ->
                Row(Modifier.fillMaxWidth().padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.Inventory2, null, tint = Palette.danger)
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text("Running low: ${l.product.name}", style = MaterialTheme.typography.bodyLarge)
                        Text("${fmtAmount(l.left, l.product.packUnit)} left · next application needs ${fmtAmount(l.need, l.product.packUnit)}",
                            style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Text(if (l.left <= 1e-9) "Out" else "Low", style = MaterialTheme.typography.labelLarge, color = Palette.danger)
                }
            }
            if (lastMow != null) {
                val md = lastMow.date.toDate()
                val days = ChronoUnit.DAYS.between(md, today)
                val gddSinceMow = lawnEngine.gddBetween(md.plusDays(1), today)
                Row(Modifier.fillMaxWidth().padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.ContentCut, null, tint = MaterialTheme.colorScheme.primary)
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text("Last mowed at ${num(lastMow.heightMm)} mm", style = MaterialTheme.typography.bodyLarge)
                        Text("${inZone(lastMow.zoneId)}${num(gddSinceMow, 0)} GDD of growth since", style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Text(relDays(md, today), style = MaterialTheme.typography.labelLarge)
                }
            }
        }

        // ---------- seasonal: nitrogen and soil timing ----------
        if (engine.hasWeather) {
            // ---------- nitrogen ----------
            val nb = engine.nBudget(data)
            SectionCard(title = "Nitrogen this season", icon = Icons.Filled.Eco) {
                Row(verticalAlignment = Alignment.Bottom) {
                    Text(num(nb.applied, 2), style = MaterialTheme.typography.headlineMedium)
                    Text(" of ${num(nb.target, 2)} kg N/100 m²", style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(bottom = 4.dp))
                    Spacer(Modifier.weight(1f))
                    Text(nb.status, style = MaterialTheme.typography.labelLarge,
                        color = if (nb.status == "On track") MaterialTheme.colorScheme.primary else Palette.warn)
                }
                Spacer(Modifier.height(8.dp))
                BoxWithConstraints(Modifier.fillMaxWidth().height(18.dp)) {
                    LinearProgressIndicator(progress = { com.turfgdd.app.gdd.clamp01(nb.fraction).toFloat() },
                        modifier = Modifier.fillMaxWidth().height(10.dp).align(Alignment.Center), strokeCap = androidx.compose.ui.graphics.StrokeCap.Round)
                    // Highlighted marker: where you should be by now.
                    if (nb.target > 0) {
                        val f = com.turfgdd.app.gdd.clamp01(nb.expectedByNow / nb.target).toFloat()
                        Box(Modifier.offset(x = (maxWidth * f - 2.dp).coerceIn(0.dp, maxWidth - 4.dp)).width(4.dp).fillMaxHeight()
                            .clip(RoundedCornerShape(2.dp)).background(Palette.warn))
                    }
                }
                Spacer(Modifier.height(6.dp))
                Text(androidx.compose.ui.text.buildAnnotatedString {
                    withStyle(androidx.compose.ui.text.SpanStyle(color = Palette.warn, fontWeight = FontWeight.Bold)) { append("▮ Expected by now: ${num(nb.expectedByNow, 2)} kg") }
                    append(" (the amber marker, paced to the season's growth). Season started ${nb.seasonStart.pretty()}." +
                    (if (nb.defaultTarget) " Target is the default TifTuf maximum; set your own in Settings." else "") +
                    (if (nb.missingNpk > 0) " ${nb.missingNpk} fertiliser log(s) have no NPK." else ""))
                }, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }

            // ---------- seasonal timing ----------
            engine.soilTiming(s.latitude)?.let { t ->
                SectionCard(title = t.title, icon = Icons.Filled.Thermostat,
                    container = if (t.active) MaterialTheme.colorScheme.tertiaryContainer else MaterialTheme.colorScheme.surfaceContainerLow) {
                    Text(t.body, style = MaterialTheme.typography.bodyMedium)
                }
            }
        }

        // ---------- rain radar (Windy), right at the bottom ----------
        RadarCard(s.latitude, s.longitude, s.locationName)
        Text(
            "${s.locationName} · ${s.grassName()} · base ${num(s.baseTempC)}°C · reapply at ${num(s.reapplyGdd)} GDD" +
                (wx?.recentFetched?.takeIf { it > 0 }?.let {
                    " · updated " + java.text.SimpleDateFormat("d MMM h:mm a", java.util.Locale.getDefault()).format(java.util.Date(it))
                } ?: ""),
            style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth(),
        )
        Spacer(Modifier.height(96.dp))
    }
}

@Composable
private fun QuickAction(label: String, icon: androidx.compose.ui.graphics.vector.ImageVector, onClick: () -> Unit, modifier: Modifier) {
    FilledTonalButton(onClick = onClick, modifier = modifier.height(64.dp), shape = RoundedCornerShape(18.dp),
        contentPadding = PaddingValues(4.dp)) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Icon(icon, null, Modifier.size(20.dp))
            Text("Log ${label.lowercase()}", style = MaterialTheme.typography.labelMedium, maxLines = 1)
        }
    }
}

@Suppress("unused")
private fun LocalDate.isPast() = isBefore(LocalDate.now())

/** A season planner item in Upcoming: hollow icon, "Planned" and a Log it button. */
@Composable
private fun PlannedRow(d: com.turfgdd.app.gdd.PlanDue, today: java.time.LocalDate, multiZone: Boolean, all: AppData, onLog: () -> Unit) {
    val k = d.item.planKind
    val late = d.date.isBefore(today)
    val color = if (k == com.turfgdd.app.gdd.PlanKind.PGR) planPgrColor else planInputColor
    Row(Modifier.fillMaxWidth().padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(24.dp).border(1.5.dp, color, androidx.compose.foundation.shape.CircleShape), contentAlignment = Alignment.Center) {
            Icon(k.icon(), null, Modifier.size(14.dp), tint = color)
        }
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text(d.item.title(), style = MaterialTheme.typography.bodyLarge)
            Text(listOfNotNull("Planned " + (if (late) "for ${d.date.format(shortFmt)}" else relDays(d.date, today)),
                if (multiZone) all.zoneName(d.item.zoneId) else null, d.basis).joinToString(" · "),
                style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        TextButton(onClick = onLog) { Text(if (k == com.turfgdd.app.gdd.PlanKind.PGR) "Log PGR" else "Log it") }
    }
}
