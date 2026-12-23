package com.turfgdd.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Air
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.turfgdd.app.data.Settings
import com.turfgdd.app.data.WeatherCache
import com.turfgdd.app.gdd.Light
import com.turfgdd.app.gdd.Spray
import com.turfgdd.app.gdd.SprayWindow
import java.time.LocalDate

fun lightColor(l: Light): Color = when (l) {
    Light.GREEN -> Color(0xFF2E7D32)
    Light.AMBER -> Color(0xFFF9A825)
    Light.RED -> Color(0xFFD32F2F)
    Light.NONE -> Color(0xFF9E9E9E)
}

private fun dayName(d: LocalDate, today: LocalDate) = when (d) {
    today -> "Today"
    today.plusDays(1) -> "Tomorrow"
    else -> d.format(java.time.format.DateTimeFormatter.ofPattern("EEE d"))
}

@Composable
fun SprayCard(wx: WeatherCache?, s: Settings) {
    val now = LocalNow.current
    val windows = remember(wx, s, now) { Spray.windows(wx, s) }
    var open by remember { mutableStateOf<SprayWindow?>(null) }
    val today = LocalDate.now()
    val next = Spray.nextGood(windows)
    val line = if (next == null) "No good window in the next 7 days" else "Next good window: ${dayName(next.date, today)} ${next.label}"
    SectionCard(title = "Spray conditions for liquids", icon = Icons.Filled.Air, fold = Fold("spray", line.takeIf { windows.isNotEmpty() }, folded = false)) {
        if (windows.isEmpty()) {
            Text("Refresh the weather to load hourly wind forecasts.", style = MaterialTheme.typography.bodySmall)
            return@SectionCard
        }
        Text(
            line,
            style = MaterialTheme.typography.titleSmall,
            color = if (next == null) lightColor(Light.AMBER) else lightColor(Light.GREEN),
        )
        Spacer(Modifier.height(10.dp))
        Row(Modifier.fillMaxWidth()) {
            Spacer(Modifier.width(84.dp))
            Text("Morning ${fmtWin(s.amStartMin, s.amEndMin)}", Modifier.weight(1f), style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant)
            Text("Evening ${fmtWin(s.pmStartMin, s.pmEndMin)}", Modifier.weight(1f), style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        windows.groupBy { it.date }.forEach { (date, ws) ->
            Row(Modifier.fillMaxWidth().padding(vertical = 3.dp), verticalAlignment = Alignment.CenterVertically) {
                Text(dayName(date, today), Modifier.width(84.dp), style = MaterialTheme.typography.bodyMedium)
                listOf(true, false).forEach { am ->
                    val w = ws.firstOrNull { it.morning == am }
                    Box(Modifier.weight(1f).padding(end = 6.dp)) {
                        if (w != null) WindowPill(w) { open = w }
                    }
                }
            }
        }
        Spacer(Modifier.height(8.dp))
        Text("Green: go. Amber: OK with care (coarse nozzles, low pressure). Red: hold off. Tap a window for the hourly detail.",
            style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
    open?.let { w -> WindowDetail(w, today) { open = null } }
}

private fun fmtWin(a: Int, b: Int) = "${com.turfgdd.app.gdd.fmtMin(a)}–${com.turfgdd.app.gdd.fmtMin(b)}"

@Composable
private fun WindowPill(w: SprayWindow, onClick: () -> Unit) {
    val c = lightColor(w.light)
    val alpha = if (w.passed) 0.35f else 1f
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(c.copy(alpha = 0.14f * alpha))
            .clickable(onClick = onClick).padding(horizontal = 10.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.size(12.dp).clip(CircleShape).background(c.copy(alpha = alpha)))
        Spacer(Modifier.width(8.dp))
        Column {
            Text(if (w.passed) "Passed" else w.light.label, style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.SemiBold, color = c.copy(alpha = alpha))
            w.maxWind?.let {
                Text("${it.toInt()}${w.maxGust?.let { g -> "–${g.toInt()}" } ?: ""} km/h", style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = alpha))
            }
        }
    }
}

@Composable
private fun WindowDetail(w: SprayWindow, today: LocalDate, onDismiss: () -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss,
        confirmButton = { TextButton(onClick = onDismiss) { Text("Close") } },
        title = { Text("${dayName(w.date, today)} ${w.label}") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(14.dp).clip(CircleShape).background(lightColor(w.light)))
                    Spacer(Modifier.width(8.dp))
                    Text(w.light.label, style = MaterialTheme.typography.titleMedium, color = lightColor(w.light))
                }
                if (w.reasons.isEmpty() && w.light == Light.GREEN) Text("Light, steady wind, no rain expected and good humidity.",
                    style = MaterialTheme.typography.bodySmall)
                w.reasons.take(6).forEach { Text("• $it", style = MaterialTheme.typography.bodySmall) }
                HorizontalDivider()
                Row { listOf("Time", "Wind", "Gust", "ΔT", "Rain", "Temp").forEach {
                    Text(it, Modifier.weight(1f), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant) } }
                w.hours.forEach { r ->
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Row(Modifier.weight(1f), verticalAlignment = Alignment.CenterVertically) {
                            Box(Modifier.size(8.dp).clip(CircleShape).background(lightColor(r.light)))
                            Spacer(Modifier.width(4.dp))
                            Text(com.turfgdd.app.gdd.fmtMin(r.time.hour * 60), style = MaterialTheme.typography.bodySmall)
                        }
                        Text(r.hour.wind?.let { "${it.toInt()}" } ?: "–", Modifier.weight(1f), style = MaterialTheme.typography.bodySmall)
                        Text(r.hour.gust?.let { "${it.toInt()}" } ?: "–", Modifier.weight(1f), style = MaterialTheme.typography.bodySmall)
                        Text(r.deltaT?.let { "%.1f".format(it) } ?: "–", Modifier.weight(1f), style = MaterialTheme.typography.bodySmall)
                        Text(r.hour.rainProb?.let { "${it.toInt()}%" } ?: "–", Modifier.weight(1f), style = MaterialTheme.typography.bodySmall)
                        Text(r.hour.temp?.let { "${it.toInt()}°" } ?: "–", Modifier.weight(1f), style = MaterialTheme.typography.bodySmall)
                    }
                }
                Text("Wind and gusts in km/h at 10 m. Delta T (dry minus wet bulb temperature) is best between 2 and 8.",
                    style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        },
    )
}
