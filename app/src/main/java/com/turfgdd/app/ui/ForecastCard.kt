package com.turfgdd.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AcUnit
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Cloud
import androidx.compose.material.icons.filled.Grain
import androidx.compose.material.icons.filled.Navigation
import androidx.compose.material.icons.filled.Thunderstorm
import androidx.compose.material.icons.filled.Umbrella
import androidx.compose.material.icons.filled.WbCloudy
import androidx.compose.material.icons.filled.WbSunny
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.turfgdd.app.data.Settings
import com.turfgdd.app.data.WeatherCache
import com.turfgdd.app.gdd.Engine
import com.turfgdd.app.gdd.Light
import com.turfgdd.app.gdd.Spray
import com.turfgdd.app.gdd.Src
import com.turfgdd.app.gdd.fmtMin
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import kotlin.math.roundToInt

private val COMPASS = listOf("N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW")
private fun compass(deg: Double) = COMPASS[(((deg % 360) + 360) % 360 / 22.5).roundToInt() % 16]

/** WMO weather code to an icon and a tint. */
private fun wxIcon(code: Int?): Pair<ImageVector, Color>? = if (code == null) null else when {
    code == 0 -> Icons.Filled.WbSunny to Palette.warn
    code <= 2 -> Icons.Filled.WbCloudy to Palette.warn
    code == 3 -> Icons.Filled.Cloud to Color(0xFF90A4AE)
    code == 45 || code == 48 -> Icons.Filled.Cloud to Color(0xFF90A4AE)
    code in 51..57 -> Icons.Filled.Grain to Palette.rain
    code in 61..67 || code in 80..82 -> Icons.Filled.Umbrella to Palette.rain
    code in 71..77 || code == 85 || code == 86 -> Icons.Filled.AcUnit to Palette.cold
    code >= 95 -> Icons.Filled.Thunderstorm to Color(0xFF7E57C2)
    else -> Icons.Filled.Cloud to Color(0xFF90A4AE)
}

private val COL_W = 54.dp
private val LABEL_W = 70.dp

/** Up to 14 forecast days as a compact table: labels stay put, days scroll sideways. */
@Composable
fun ForecastCard(engine: Engine, wx: WeatherCache?, s: Settings) {
    val today = engine.today
    val extras = remember(wx) { (wx?.recent ?: emptyList()).associateBy { it.date } }
    val days = remember(wx, engine) {
        val end = engine.forecastEnd?.let { if (it.isAfter(today.plusDays(13))) today.plusDays(13) else it } ?: today.plusDays(6)
        engine.range(today, end).filter { it.src != Src.NORMAL }
    }
    if (days.isEmpty()) {
        SectionCard(title = "Forecast", icon = Icons.Filled.CalendarMonth) {
            Text("The saved forecast has run out. Pull down or tap refresh when you have internet.", style = MaterialTheme.typography.bodySmall)
        }
        return
    }
    val now = LocalNow.current
    val windows = remember(wx, s, days.size, now) { Spray.windows(wx, s, days = days.size.coerceAtLeast(1)) }
    val stress = remember(wx, engine, s) { if (s.stressAlerts) com.turfgdd.app.gdd.Stress.forecast(engine, s).associateBy { it.date } else emptyMap() }
    val muted = MaterialTheme.colorScheme.onSurfaceVariant
    val nowBg = MaterialTheme.colorScheme.surfaceContainerHighest
    val small = MaterialTheme.typography.labelSmall
    val body = MaterialTheme.typography.bodyMedium

    val summary = days.take(2).withIndex().filter { it.value.tMax != null && it.value.tMin != null }
        .joinToString(", ") { (i, d) -> "${if (i == 0) "Today" else "Tomorrow"} ${num(d.tMin!!, 0)}–${num(d.tMax!!, 0)}°C" }
    SectionCard(title = "${days.size}-day forecast", icon = Icons.Filled.CalendarMonth, fold = Fold("forecast", summary, folded = false)) {
        // Row heights shared by the label column and each day column so they line up.
        val heights = listOf(36.dp, 26.dp, 22.dp, 22.dp, 34.dp, 34.dp, 22.dp, 22.dp) + if (s.stressAlerts) listOf(22.dp) else emptyList()
        val labels = listOf("", "", "High °C", "Low °C", "Rain", "Wind km/h", "GDD", "Spray") + if (s.stressAlerts) listOf("Stress") else emptyList()
        Row {
            Column(Modifier.width(LABEL_W)) {
                labels.forEachIndexed { i, l ->
                    Box(Modifier.height(heights[i]).fillMaxWidth(), contentAlignment = Alignment.CenterStart) {
                        Text(l, style = small, color = muted)
                    }
                }
            }
            Row(Modifier.horizontalScroll(rememberScrollState())) {
                days.forEach { d ->
                    val x = extras[d.date.toString()]
                    val isToday = d.date == today
                    Column(
                        Modifier.width(COL_W).clip(RoundedCornerShape(10.dp)).background(if (isToday) nowBg else Color.Transparent),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Cell(heights[0]) {
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Text(if (isToday) "Today" else d.date.format(DateTimeFormatter.ofPattern("EEE")),
                                    style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.SemiBold)
                                Text(d.date.format(DateTimeFormatter.ofPattern("d MMM")), style = small, color = muted)
                            }
                        }
                        Cell(heights[1]) {
                            wxIcon(x?.code)?.let { (ic, c) -> Icon(ic, null, Modifier.size(20.dp), tint = c) } ?: Text("–", color = muted)
                        }
                        Cell(heights[2]) { Text(d.tMax?.let { "${num(it, 0)}°" } ?: "–", style = body, fontWeight = FontWeight.SemiBold, color = Palette.hot) }
                        Cell(heights[3]) { Text(d.tMin?.let { "${num(it, 0)}°" } ?: "–", style = body, fontWeight = FontWeight.SemiBold, color = Palette.cold) }
                        Cell(heights[4]) {
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                val r = d.rain
                                Text(if (r == null) "–" else "${num(r, if (r > 0 && r < 1) 1 else 0)} mm", style = MaterialTheme.typography.bodySmall)
                                x?.rainProb?.let { Text("${it.roundToInt()}%", style = small, color = muted) }
                            }
                        }
                        Cell(heights[5]) {
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                if (x?.wind == null) Text("–", color = muted) else {
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        x.windDir?.let {
                                            // The arrow points where the wind blows to, so a southerly points up.
                                            Icon(Icons.Filled.Navigation, null, Modifier.size(12.dp).rotate((it + 180).toFloat()), tint = Palette.irrigation)
                                        }
                                        Text("${x.wind.roundToInt()}", style = MaterialTheme.typography.bodySmall)
                                    }
                                    x.windDir?.let { Text(compass(it), style = small, color = muted) }
                                }
                            }
                        }
                        Cell(heights[6]) { Text(num(d.gdd, 1), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary) }
                        Cell(heights[7]) {
                            val am = windows.firstOrNull { it.date == d.date && it.morning }
                            val pm = windows.firstOrNull { it.date == d.date && !it.morning }
                            if (am == null && pm == null) Text("–", color = muted) else
                                Row(horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                                    listOf(am, pm).forEach { w ->
                                        val c = if (w == null || w.light == Light.NONE) muted else lightColor(w.light)
                                        Box(Modifier.size(10.dp).clip(CircleShape).background(if (w == null || w.passed) c.copy(alpha = 0.3f) else c))
                                    }
                                }
                        }
                        if (s.stressAlerts) Cell(heights[8]) {
                            val sd = stress[d.date]
                            if (sd == null) Text("–", color = muted) else Row(horizontalArrangement = Arrangement.spacedBy(1.dp)) {
                                if (sd.heat) Icon(Icons.Filled.WbSunny, "Heat stress", Modifier.size(15.dp), tint = Palette.hot)
                                if (sd.frost) Icon(Icons.Filled.AcUnit, "Frost", Modifier.size(15.dp), tint = Palette.cold)
                            }
                        }
                    }
                }
            }
        }
        Spacer(Modifier.height(6.dp))
        Text("Rain: mm and chance. Wind: max km/h, arrow shows where it blows. Spray: ${fmtMin(s.amStartMin)} and ${fmtMin(s.pmStartMin)} windows.${if (s.stressAlerts) " Stress: hot or frosty day, see Stress watch." else ""}",
            style = small, color = muted)
    }
}

@Composable
private fun Cell(h: Dp, content: @Composable () -> Unit) {
    Box(Modifier.height(h).fillMaxWidth(), contentAlignment = Alignment.Center) { content() }
}
