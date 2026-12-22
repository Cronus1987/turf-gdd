package com.turfgdd.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.BugReport
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.turfgdd.app.data.AppData
import com.turfgdd.app.data.WeatherCache
import com.turfgdd.app.gdd.DiseaseRisk
import com.turfgdd.app.gdd.Diseases
import com.turfgdd.app.gdd.Risk
import java.time.LocalDate
import java.time.format.DateTimeFormatter

fun riskColor(r: Risk): Color = when (r) {
    Risk.LOW -> Color(0xFF2E7D32)
    Risk.MODERATE -> Color(0xFFF9A825)
    Risk.HIGH -> Color(0xFFD32F2F)
    Risk.NONE -> Color(0xFF9E9E9E)
}

@Composable
private fun RiskDot(r: Risk, size: Dp = 10.dp) = Box(Modifier.size(size).clip(CircleShape).background(riskColor(r)))

private fun dayLabel(d: LocalDate, today: LocalDate) = when (d) {
    today -> "Today"
    today.plusDays(1) -> "Tomorrow"
    else -> d.format(DateTimeFormatter.ofPattern("EEE d"))
}

/** The folded card's line: what is high now, else what turns high next, else today's highest level. */
private fun diseaseLine(rows: List<DiseaseRisk>, today: LocalDate): String {
    fun names(l: List<DiseaseRisk>) = l.mapIndexed { i, r -> if (i == 0) r.disease.name else r.disease.name.replaceFirstChar { it.lowercaseChar() } }.joinToString(" and ")
    rows.filter { it.days.first().level == Risk.HIGH }.let { if (it.isNotEmpty()) return "${names(it)} high today" }
    rows.mapNotNull { r -> r.days.firstOrNull { it.level == Risk.HIGH }?.let { r to it.date } }.minByOrNull { it.second }?.let { (r, d) ->
        return "${r.disease.name} high " + if (d == today.plusDays(1)) "tomorrow" else "from ${dayLabel(d, today)}"
    }
    return rows.filter { it.days.first().level == Risk.MODERATE }.let { if (it.isNotEmpty()) "${names(it)} moderate today" else "Low today" }
}

/** Home "Disease risk": one line per disease with today's level and dots for the next 5 days. */
@Composable
fun DiseaseCard(all: AppData, wx: WeatherCache?) {
    val today = LocalDate.now()
    val rows = remember(all, wx, today) { Diseases.risk(all, wx, today, ahead = 5, back = 0) }
    if (rows.isEmpty()) return
    var open by remember { mutableStateOf<DiseaseRisk?>(null) }
    val muted = MaterialTheme.colorScheme.onSurfaceVariant
    val noData = rows.all { it.days.first().level == Risk.NONE }
    SectionCard(title = "Disease risk", icon = Icons.Filled.BugReport,
        fold = Fold("disease", if (noData) "Refresh the weather to load the humidity forecast" else diseaseLine(rows, today),
            color = if (rows.any { it.days.first().level == Risk.HIGH }) riskColor(Risk.HIGH) else null)) {
        if (noData) {
            Text("Refresh the weather to load the humidity forecast.", style = MaterialTheme.typography.bodySmall)
            return@SectionCard
        }
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Spacer(Modifier.weight(1f))
            Text("Today", Modifier.width(92.dp), style = MaterialTheme.typography.labelSmall, color = muted)
            rows.first().days.drop(1).forEach {
                Text(it.date.format(DateTimeFormatter.ofPattern("EEE")).take(2), Modifier.width(26.dp), textAlign = TextAlign.Center,
                    style = MaterialTheme.typography.labelSmall, color = muted)
            }
        }
        rows.forEach { r ->
            val t = r.days.first()
            Row(Modifier.fillMaxWidth().clickable { open = r }.padding(vertical = 5.dp), verticalAlignment = Alignment.CenterVertically) {
                Text(r.disease.name, Modifier.weight(1f), style = MaterialTheme.typography.bodyMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Row(Modifier.width(92.dp), verticalAlignment = Alignment.CenterVertically) {
                    RiskDot(t.level)
                    Spacer(Modifier.width(5.dp))
                    Text(t.level.label, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.SemiBold, color = riskColor(t.level), maxLines = 1)
                }
                r.days.drop(1).forEach { d -> Box(Modifier.width(26.dp), contentAlignment = Alignment.Center) { RiskDot(d.level) } }
            }
        }
        Spacer(Modifier.height(4.dp))
        val anyHigh = rows.any { it.days.first().level == Risk.HIGH }
        Text(if (anyHigh) "High risk: tap a disease for what to do." else "From humidity and temperature. Tap a disease for the detail.",
            style = MaterialTheme.typography.labelSmall, color = muted)
    }
    open?.let { r -> DiseaseDetail(r, today) { open = null } }
}

@Composable
private fun DiseaseDetail(r: DiseaseRisk, today: LocalDate, onDismiss: () -> Unit) {
    val t = r.days.first()
    AlertDialog(
        onDismissRequest = onDismiss,
        confirmButton = { TextButton(onClick = onDismiss) { Text("Close") } },
        title = { Text(r.disease.name) },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    RiskDot(t.level, 14.dp)
                    Spacer(Modifier.width(8.dp))
                    Text("${t.level.label} risk today", style = MaterialTheme.typography.titleMedium, color = riskColor(t.level))
                }
                Text(r.disease.about, style = MaterialTheme.typography.bodySmall)
                HorizontalDivider()
                r.days.forEach { d ->
                    Row(verticalAlignment = Alignment.Top) {
                        Text(dayLabel(d.date, today), Modifier.width(76.dp), style = MaterialTheme.typography.bodySmall)
                        Row(Modifier.width(84.dp), verticalAlignment = Alignment.CenterVertically) {
                            RiskDot(d.level, 8.dp); Spacer(Modifier.width(4.dp))
                            Text(d.level.label, style = MaterialTheme.typography.bodySmall)
                        }
                        Text(d.why, Modifier.weight(1f), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
                HorizontalDivider()
                Text("What to do when it's high", style = MaterialTheme.typography.titleSmall)
                r.disease.todo.forEach { Text("• $it", style = MaterialTheme.typography.bodySmall) }
                Text("${r.disease.source} A guide only: check the turf and confirm a disease before treating.",
                    style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        },
    )
}
