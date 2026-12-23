package com.turfgdd.app.ui

import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AcUnit
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Thermostat
import androidx.compose.material.icons.filled.WbSunny
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.turfgdd.app.data.AppData
import com.turfgdd.app.gdd.Engine
import com.turfgdd.app.gdd.Hold
import com.turfgdd.app.gdd.Stress
import com.turfgdd.app.gdd.StressDay
import java.time.LocalDate

/** Sun for heat, snowflake for frost (sun wins on a day with both). */
fun stressIcon(d: StressDay): Pair<ImageVector, androidx.compose.ui.graphics.Color> =
    if (d.heat) Icons.Filled.WbSunny to Palette.hot else Icons.Filled.AcUnit to Palette.cold

@Composable
fun StressCard(engine: Engine, data: AppData) {
    val s = data.settings
    val days = remember(engine, s) { Stress.forecast(engine, s) }
    val today = engine.today
    fun dn(d: LocalDate) = if (d == today) "Today" else d.pretty()
    // Herbicide-only hot days are common in summer, so they share one line.
    val herbOnly = days.filter { it.holds == listOf(Hold.HERBICIDE) }
    val major = days - herbOnly.toSet()
    val summary = when {
        days.isEmpty() -> "No heat or frost stress in the forecast"
        major.isEmpty() -> "Too hot for herbicide on ${herbOnly.size} ${if (herbOnly.size == 1) "day" else "days"}"
        else -> "${dn(major[0].date)}: ${Stress.why(major[0])}" + if (major.size > 1) ", and ${major.size - 1} more ${if (major.size == 2) "day" else "days"}" else ""
    }
    SectionCard(title = "Stress watch", icon = Icons.Filled.Thermostat, fold = Fold("stress", summary)) {
        if (days.isEmpty()) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Filled.CheckCircle, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text("No heat or frost stress in the forecast", style = MaterialTheme.typography.bodyMedium)
            }
            return@SectionCard
        }
        major.take(5).forEach { d ->
            val (ic, tint) = stressIcon(d)
            Row(Modifier.fillMaxWidth().padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(ic, null, tint = tint, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Column(Modifier.weight(1f)) {
                    Text(dn(d.date), style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold)
                    Text("Hold ${Stress.list(d.holds)}", style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                Text(Stress.why(d), style = MaterialTheme.typography.labelLarge, color = tint)
            }
        }
        if (major.size > 5) Text("+${major.size - 5} more stress days", style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant)
        if (herbOnly.isNotEmpty()) {
            val limit = Math.round(Stress.heatLimit(Hold.HERBICIDE, s, engine.forSettings(s).cool))
            Row(Modifier.fillMaxWidth().padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Filled.WbSunny, null, tint = Palette.hot, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Column(Modifier.weight(1f)) {
                    Text("Herbicide only: ${herbOnly.size} ${if (herbOnly.size == 1) "day" else "days"} at $limit°C+",
                        style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold)
                    Text(herbOnly.take(6).joinToString(", ") { dn(it.date) } + if (herbOnly.size > 6) "…" else "",
                        style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
        Spacer(Modifier.height(4.dp))
        Text("Applies to the day you apply and the 2 days after. Change limits in Settings.",
            style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

/** Warning for a log dialog when the date picked (or the 2 days after) is a stress day for [hold]. */
@Composable
fun StressLogWarning(all: AppData, zoneId: Long, date: LocalDate, hold: com.turfgdd.app.gdd.Hold?) {
    if (hold == null || !all.settings.stressAlerts) return
    val wx by com.turfgdd.app.data.Repo.weather.collectAsState()
    val today = LocalNow.current.toLocalDate()
    if (date.isBefore(today)) return
    // "All zones" goes by the grass that can take the least: cool-season areas hold sooner.
    val (engine, forecasts) = remember(all, zoneId, wx, today) {
        val e = Engine(wx, all.settings, today)
        val zs = all.zoneList().filter { it.id == zoneId }.ifEmpty { if (zoneId == com.turfgdd.app.data.ALL_ZONES) all.zoneList() else listOf(all.currentZone()) }
        e to zs.map { z -> Stress.forecast(e, all.forZone(z).settings) }
    }
    fun on(d: LocalDate) = forecasts.mapNotNull { Stress.clash(hold, d, it) }.minByOrNull { it.date }
    val c = on(date) ?: return
    val (ic, tint) = stressIcon(c)
    val end = engine.forecastEnd?.minusDays(Stress.AFTER_DAYS)
    val next = generateSequence(date.plusDays(1)) { it.plusDays(1) }.takeWhile { end != null && !it.isAfter(end) }.firstOrNull { on(it) == null }
    AlertBanner(
        AlertLevel.CAUTION,
        "Stress day ${if (c.date == date) "on this date" else c.date.pretty()}: hold ${hold.label}",
        "${Stress.why(c).replaceFirstChar { it.uppercase() }}. " +
            (next?.let { "The next clear day is ${it.pretty()}. " } ?: "") + "You can still save.",
        ic, tint,
    )
}
