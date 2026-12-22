package com.turfgdd.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.WaterDrop
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.turfgdd.app.gdd.Irrigation
import com.turfgdd.app.gdd.PlanDay
import com.turfgdd.app.gdd.WATER_DOW
import com.turfgdd.app.gdd.WaterPlan
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import kotlin.math.roundToInt

private val dowFmt = DateTimeFormatter.ofPattern("EEE")

/** Irrigation scheduler tile on Home: next watering, 7 day dots and a one-tap Done. Tap for the full plan. */
@Composable
fun WaterTile(plan: WaterPlan, today: LocalDate, onDone: (Int) -> Unit, modifier: Modifier = Modifier) {
    val sm = remember(plan, today) { Irrigation.summary(plan, today) } ?: return
    var open by remember { mutableStateOf(false) }
    Card(
        modifier = modifier.clickable { open = true },
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow),
    ) {
        Column(Modifier.padding(14.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Filled.WaterDrop, null, tint = Palette.irrigation, modifier = Modifier.size(22.dp))
                Spacer(Modifier.weight(1f))
                if (sm.today && sm.next != null) {
                    FilledTonalButton(onClick = { onDone(sm.next.mm) }, contentPadding = PaddingValues(horizontal = 10.dp, vertical = 0.dp),
                        modifier = Modifier.height(30.dp)) {
                        Icon(Icons.Filled.Check, null, Modifier.size(16.dp)); Spacer(Modifier.width(4.dp))
                        Text("Done", style = MaterialTheme.typography.labelMedium)
                    }
                } else Spacer(Modifier.height(30.dp))
            }
            Spacer(Modifier.height(4.dp))
            val next = sm.next
            Text(
                if (next == null) "Not needed" else "${next.mm} mm " + when (next.date) {
                    today -> "today"; today.plusDays(1) -> "tomorrow"; else -> next.date.format(dowFmt)
                },
                style = MaterialTheme.typography.titleLarge,
            )
            Text("Watering", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            sm.sub?.let { Text(it, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant) }
            Spacer(Modifier.height(6.dp))
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                sm.week.forEach { d -> DayDot(d, today) }
            }
        }
    }
    if (open) WaterPlanDialog(plan, today, sm.title, sm.sub) { open = false }
}

@Composable
private fun DayDot(d: PlanDay, today: LocalDate) {
    val water = d.mm > 0 || d.logged > 0
    val rain = d.rain >= Irrigation.MIN_RAIN
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(if (d.date == today) "T" else WATER_DOW[d.date.dayOfWeek.value - 1].take(1),
            style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        val base = Modifier.size(10.dp).clip(CircleShape)
        Box(
            if (water) base.alpha(if (d.logged > 0) 0.55f else 1f).background(Palette.irrigation)
            else base.background(if (rain) Palette.rain.copy(alpha = 0.33f) else Color.Transparent)
                .border(1.5.dp, if (rain) Palette.rain else MaterialTheme.colorScheme.outline, CircleShape)
        )
    }
}

@Composable
private fun WaterPlanDialog(plan: WaterPlan, today: LocalDate, title: String, sub: String?, onDismiss: () -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss,
        confirmButton = { TextButton(onClick = onDismiss) { Text("Close") } },
        title = { Text("Watering plan") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(title, style = MaterialTheme.typography.titleMedium, color = Palette.irrigation)
                sub?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant) }
                Spacer(Modifier.height(4.dp))
                Row { listOf("Day" to 1.4f, "Water" to 1.4f, "Rain" to 0.8f, "Soil" to 0.7f).forEach { (h, w) ->
                    Text(h, Modifier.weight(w), style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant) } }
                plan.days.forEach { d ->
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(if (d.date == today) "Today" else d.date.format(dayFmt), Modifier.weight(1.4f), style = MaterialTheme.typography.bodySmall)
                        Text(
                            when {
                                d.mm > 0 -> "${d.mm} mm" + (d.minutes?.let { " · ${Irrigation.minLabel(it)}" } ?: "")
                                d.logged > 0 -> "${d.logged.roundToInt()} mm done"
                                d.held != null -> "Wait for rain"
                                else -> "–"
                            },
                            Modifier.weight(1.4f), style = MaterialTheme.typography.bodySmall,
                            color = if (d.mm > 0) Palette.irrigation else MaterialTheme.colorScheme.onSurfaceVariant,
                            fontWeight = if (d.mm > 0) FontWeight.SemiBold else null,
                        )
                        Text(if (d.rain > 0) "${d.rain.roundToInt()} mm" else "–", Modifier.weight(0.8f), style = MaterialTheme.typography.bodySmall)
                        Text("${((1 - d.depletion / plan.bucket.taw) * 100).roundToInt()}%", Modifier.weight(0.7f), style = MaterialTheme.typography.bodySmall)
                    }
                }
                Spacer(Modifier.height(6.dp))
                val b = plan.bucket
                Text(
                    "Soil is how full the root zone is each morning. ${b.soil.label} soil and ${if (b.cool) "cool" else "warm"}-season grass hold " +
                        "about ${b.taw.roundToInt()} mm in the top ${(b.rootMm / 10).roundToInt()} cm; it says water when half is used " +
                        "(${b.raw.roundToInt()} mm) and tops it back up. Water use is evaporation (ET0) × ${if (plan.dormant) "${Irrigation.DORMANT_KC} while the grass is dormant" else b.kc}. Rain under " +
                        "${Irrigation.MIN_RAIN.roundToInt()} mm, or forecast with under 60% chance, isn't counted." +
                        (if (plan.allowed.isNotEmpty()) " Watering days: ${plan.allowed.joinToString(", ") { WATER_DOW[it] }}." else "") +
                        " Set soil, sprinkler rate and watering days for each zone in Settings › Lawn zones.",
                    style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        },
    )
}
