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
import com.turfgdd.app.gdd.StressClash
import com.turfgdd.app.gdd.StressDay
import java.time.LocalDate

/** Sun for heat, snowflake for frost (sun wins on a day with both). */
fun stressIcon(d: StressDay): Pair<ImageVector, androidx.compose.ui.graphics.Color> =
    if (d.heat) Icons.Filled.WbSunny to Palette.hot else Icons.Filled.AcUnit to Palette.cold

fun clashText(c: StressClash, today: LocalDate, zones: List<String> = emptyList()): Pair<String, String> {
    val due = if (c.due == today) "due now" else "due ${c.due.pretty()}"
    val title = (if (zones.isEmpty()) "" else zones.joinToString(", ") + ": ") + "${c.what} $due"
    val on = if (c.day.date == c.due) "that day" else c.day.date.pretty()
    val body = "${Stress.why(c.day).replaceFirstChar { it.uppercase() }} $on. " +
        (c.nextClear?.let { "Best to wait until ${if (it == today) "today" else it.pretty()}." }
            ?: "No clear day in the forecast yet, so check again in a few days.")
    return title to body
}

@Composable
fun StressCard(engine: Engine, data: AppData, all: AppData) {
    val s = data.settings
    val days = remember(engine, s) { Stress.forecast(engine, s) }
    val clashes = remember(engine, all) { Stress.clashesAll(engine.forSettings(all.settings), all) } // every zone
    val today = engine.today
    SectionCard(title = "Stress watch", icon = Icons.Filled.Thermostat) {
        if (days.isEmpty() && clashes.isEmpty()) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Filled.CheckCircle, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text("No heat or frost stress in the forecast", style = MaterialTheme.typography.bodyMedium)
            }
            return@SectionCard
        }
        clashes.forEach { (c, zones) ->
            val (t, b) = clashText(c, today, zones)
            val (ic, tint) = stressIcon(c.day)
            AlertBanner(AlertLevel.CAUTION, t, b, ic, tint)
            Spacer(Modifier.height(8.dp))
        }
        fun dn(d: LocalDate) = if (d == today) "Today" else d.pretty()
        // Herbicide-only hot days are common in summer, so they share one line.
        val herbOnly = days.filter { it.holds == listOf(Hold.HERBICIDE) }
        val major = days - herbOnly.toSet()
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
    val s = remember(all, zoneId) {
        val z = all.zoneList().firstOrNull { it.id == zoneId } ?: all.currentZone()
        all.forZone(z).settings
    }
    val engine = remember(wx, s) { Engine(wx, s) }
    if (date.isBefore(engine.today)) return
    val days = remember(engine, s) { Stress.forecast(engine, s) }
    val c = Stress.clash(hold, date, days) ?: return
    val (ic, tint) = stressIcon(c)
    val next = Stress.nextClear(hold, date, days, engine.forSettings(s).forecastEnd?.minusDays(Stress.AFTER_DAYS))
    AlertBanner(
        AlertLevel.CAUTION,
        "Stress day ${if (c.date == date) "on this date" else c.date.pretty()}: hold ${hold.label}",
        "${Stress.why(c).replaceFirstChar { it.uppercase() }}. " +
            (next?.let { "The next clear day is ${it.pretty()}. " } ?: "") + "You can still save.",
        ic, tint,
    )
}
