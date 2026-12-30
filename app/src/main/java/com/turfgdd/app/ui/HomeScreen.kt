package com.turfgdd.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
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
import com.turfgdd.app.data.WeatherCache
import com.turfgdd.app.data.grassName
import com.turfgdd.app.gdd.Engine
import com.turfgdd.app.gdd.Zone
import com.turfgdd.app.gdd.avgGp
import com.turfgdd.app.gdd.cycle
import com.turfgdd.app.gdd.gpLabel
import com.turfgdd.app.gdd.nBudget
import com.turfgdd.app.gdd.soilTiming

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
    onOpenInputs: () -> Unit,
    onSelectZone: (Long) -> Unit = {},
    onWatered: (Int) -> Unit = {},
    onLogJob: (com.turfgdd.app.gdd.Job) -> Unit = {},
    onPlanInput: () -> Unit = {},
    onWork: (WorkForm) -> Unit = {},
    onDone: (String, () -> Unit) -> Unit = { _, _ -> },
    setupCard: (@Composable () -> Unit)? = null,
) {
    val s = data.settings
    val today = engine.today
    val hour = LocalNow.current.hour // spray windows pass during the day
    val cycle = remember(data, engine) { engine.cycle(data) }
    val onCard = rememberJobDates(allData).cycle(cycle, allData.currentZone().id)
    val multi = allData.multiZone
    val zoneCycles = remember(allData, engine) {
        if (!multi) emptyList() else allData.zoneList().mapIndexed { i, z -> Triple(z, ZoneColors[i % ZoneColors.size], engine.cycle(allData.forZone(z))) }
    }
    val selId = allData.currentZone().id
    // The cards, in the order they stack on a phone. A wide screen puts what to do and what's coming on the left, and the
    // state of the lawn on the right.
    val todayPart: @Composable ColumnScope.() -> Unit = {
        setupCard?.invoke()
        // ---------- today's jobs for every zone, worked out the same way as the morning summary ----------
        val jobs = remember(allData, wx, today, hour) { com.turfgdd.app.gdd.Today.jobs(allData, wx) }
        TodayCard(jobs, allData, wx, today, onLog = onLogJob, onPlan = onPlanInput, onAll = onOpenInputs, onDone = onDone, onLogWork = { onWork(WorkForm(it, log = true)) })
    }
    val statePart: @Composable ColumnScope.() -> Unit = {
        if (allData.settings.backupLate()) BackupWarning(allData.settings)

        ClipSuggestions(allData, engine, onDone = onDone)

        // ---------- PGR cycle ----------
        val zc = zoneColor(cycle.zone)
        SectionCard(container = MaterialTheme.colorScheme.surfaceContainer) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                val centre: @Composable BoxScope.() -> Unit = {
                    Text(if (cycle.last == null) "–" else "${cycle.gddSince.toInt()}", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                }
                if (multi) MultiZoneGauge(
                    fractions = zoneCycles.map { it.third.fraction }, colors = zoneCycles.map { it.second },
                    track = MaterialTheme.colorScheme.surfaceVariant, modifier = Modifier.size(118.dp), content = centre,
                ) else CycleGauge(
                    fraction = cycle.fraction, color = zc,
                    track = MaterialTheme.colorScheme.surfaceVariant,
                    modifier = Modifier.size(118.dp), content = centre,
                )
                Spacer(Modifier.width(16.dp))
                Column(Modifier.weight(1f)) {
                    Text("PGR" + (if (multi) " · ${allData.currentZone().name}" else ""), style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
                    Text(cycle.zone.label, style = MaterialTheme.typography.titleLarge, color = zc)
                    val due = onCard.predicted?.let { if (!it.isAfter(today)) "Due now." else if (onCard.moved) "Moved to ${it.pretty()}." else if (onCard.skipped) "Skipped this time, next due ${it.pretty()}." else "Next due ${it.pretty()}." } ?: if (cycle.paused) "Due when growth returns." else ""
                    Text(cycle.last?.let { "${cycle.gddSince.toInt()} of ${cycle.threshold.toInt()} GDD since ${it.date.toDate().pretty()}. $due" } ?: cycle.zone.detail,
                        style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    FilledTonalButton(onClick = onLogPrimo, modifier = Modifier.padding(top = 4.dp), contentPadding = PaddingValues(horizontal = 14.dp)) {
                        Icon(Icons.Filled.Add, null, Modifier.size(18.dp)); Spacer(Modifier.width(6.dp)); Text("Log PGR")
                    }
                }
            }
            if (multi) {
                Spacer(Modifier.height(8.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    zoneCycles.forEach { (z, color, c) ->
                        FilterChip(selected = z.id == selId, onClick = { onSelectZone(z.id) },
                            leadingIcon = { Box(Modifier.size(10.dp).clip(androidx.compose.foundation.shape.CircleShape).background(color)) },
                            label = { Text("${z.name} · " + if (c.last == null) "No PGR" else "${(c.fraction * 100).toInt()}%", maxLines = 1,
                                overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis) })
                    }
                }
            }
        }

        // ---------- quick actions ----------
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            QuickAction("Log mow", Icons.Filled.ContentCut, onLogMow, Modifier.weight(1f))
            QuickAction("Log input", Icons.Filled.Science, onLogInput, Modifier.weight(1f))
            QuickAction("Log water", Icons.Filled.WaterDrop, onLogWater, Modifier.weight(1f))
            QuickAction("Lawn work", Icons.Filled.Layers, { onWork(WorkForm()) }, Modifier.weight(1f))
        }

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
            val plan = remember(data, engine, allData.zones) { com.turfgdd.app.gdd.Irrigation.plan(engine, data, allData.currentZone()) }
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
        if (engine.hasWeather && s.stressAlerts) StressCard(engine, data)

        // ---------- disease risk ----------
        DiseaseCard(allData, wx)
    }
    val forecastPart: @Composable ColumnScope.() -> Unit = {
        if (engine.hasWeather) {
            ForecastCard(engine, wx, data.settings)
        }
    }
    val nitrogenPart: @Composable ColumnScope.() -> Unit = {
        // ---------- seasonal: nitrogen and soil timing ----------
        if (engine.hasWeather) {
            // ---------- nitrogen ----------
            val nb = engine.nBudget(data)
            SectionCard(title = "Nitrogen this season", icon = Icons.Filled.Eco,
                fold = Fold("nitrogen", "${num(nb.applied, 2)} of ${num(nb.target, 2)} kg N/100 m². ${nb.status}", folded = false)) {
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
        }
    }
    val timingPart: @Composable ColumnScope.() -> Unit = {
        if (engine.hasWeather) {
            // ---------- seasonal timing ----------
            engine.soilTiming(s.latitude)?.let { t ->
                SectionCard(title = t.title, icon = Icons.Filled.Thermostat,
                    container = if (t.active) MaterialTheme.colorScheme.tertiaryContainer else MaterialTheme.colorScheme.surfaceContainerLow) {
                    Text(t.body, style = MaterialTheme.typography.bodyMedium)
                }
            }
        }
    }
    val radarPart: @Composable ColumnScope.() -> Unit = {
        // ---------- rain radar (Windy), right at the bottom ----------
        RadarCard(s.latitude, s.longitude, s.locationName)
    }
    val foot: @Composable () -> Unit = {
        Text(
            "${s.locationName} · ${s.grassName()} · base ${num(s.baseTempC)}°C · reapply at ${num(s.reapplyGdd)} GDD" +
                (wx?.recentFetched?.takeIf { it > 0 }?.let {
                    " · updated " + java.text.SimpleDateFormat("d MMM h:mm a", java.util.Locale.getDefault()).format(java.util.Date(it))
                } ?: ""),
            style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth(),
        )
    }

    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Spacer(Modifier.height(4.dp))
        if (wideLayout()) {
            Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                Column(Modifier.weight(1.05f), verticalArrangement = Arrangement.spacedBy(12.dp)) { todayPart(); forecastPart(); nitrogenPart(); radarPart() }
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(12.dp)) { statePart(); timingPart() }
            }
        } else { todayPart(); statePart(); forecastPart(); nitrogenPart(); timingPart(); radarPart() }
        foot()
        Spacer(Modifier.height(if (sideMenu()) 24.dp else 96.dp))
    }
}

@Composable
private fun QuickAction(label: String, icon: androidx.compose.ui.graphics.vector.ImageVector, onClick: () -> Unit, modifier: Modifier) {
    FilledTonalButton(onClick = onClick, modifier = modifier.height(64.dp), shape = RoundedCornerShape(18.dp),
        contentPadding = PaddingValues(4.dp)) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Icon(icon, null, Modifier.size(20.dp))
            Text(label, style = MaterialTheme.typography.labelMedium, maxLines = 1)
        }
    }
}
