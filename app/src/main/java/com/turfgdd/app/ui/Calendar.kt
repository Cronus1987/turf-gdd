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
import androidx.compose.material.icons.filled.ChevronLeft
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.turfgdd.app.data.AppData
import com.turfgdd.app.gdd.Engine
import java.time.LocalDate
import java.time.YearMonth
import java.time.format.DateTimeFormatter

private data class CalEvent(val color: Color, val text: String, val planned: Boolean, val photos: List<String> = emptyList())

private val cPrimo = Color(0xFF7B1FA2)
private val cMow = Color(0xFF2E7D32)
private val cInput = Color(0xFFEF6C00)
private val cWater = Color(0xFF0288D1)

private fun events(data: AppData, engine: Engine): Map<LocalDate, List<CalEvent>> {
    val m = HashMap<LocalDate, MutableList<CalEvent>>()
    fun add(d: LocalDate, e: CalEvent) { m.getOrPut(d) { mutableListOf() } += e }
    data.primo.forEach { add(it.date.toDate(), CalEvent(cPrimo, "Primo Maxx ${num(it.rateMlPer100m2)} mL/100 m²", false, it.photos)) }
    data.mows.forEach { add(it.date.toDate(), CalEvent(cMow, "Mowed at ${num(it.heightMm)} mm", false, it.photos)) }
    data.inputs.forEach { add(it.date.toDate(), CalEvent(cInput, "${it.product} ${num(it.rate, 3)} ${it.rateUnit}", false, it.photos)) }
    data.water.forEach { add(it.date.toDate(), CalEvent(cWater, "Irrigation ${num(it.mm)} mm", false, it.photos)) }
    engine.cycle(data).predicted?.let { if (!it.isBefore(engine.today)) add(it, CalEvent(cPrimo, "Primo reapply due (predicted)", true)) }
    engine.activeDues(data).forEach { d -> d.date?.let { add(it, CalEvent(cInput, "${d.entry.product} due", true)) } }
    return m
}

@Composable
fun CalendarView(data: AppData, engine: Engine) {
    var month by rememberSaveable { mutableStateOf(YearMonth.now().toString()) }
    val ym = YearMonth.parse(month)
    var selected by remember { mutableStateOf(engine.today) }
    val ev = remember(data, engine) { events(data, engine) }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = { month = ym.minusMonths(1).toString() }) { Icon(Icons.Filled.ChevronLeft, "Previous month") }
            Text(ym.format(DateTimeFormatter.ofPattern("MMMM yyyy")), Modifier.weight(1f), textAlign = TextAlign.Center,
                style = MaterialTheme.typography.titleMedium)
            IconButton(onClick = { month = ym.plusMonths(1).toString() }) { Icon(Icons.Filled.ChevronRight, "Next month") }
        }
        Row {
            listOf("M", "T", "W", "T", "F", "S", "S").forEach {
                Text(it, Modifier.weight(1f), textAlign = TextAlign.Center, style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        val first = ym.atDay(1)
        val lead = first.dayOfWeek.value - 1
        val cells = lead + ym.lengthOfMonth()
        val rows = (cells + 6) / 7
        for (r in 0 until rows) {
            Row {
                for (c in 0 until 7) {
                    val idx = r * 7 + c - lead
                    Box(Modifier.weight(1f).aspectRatio(0.85f).padding(2.dp)) {
                        if (idx in 0 until ym.lengthOfMonth()) {
                            val d = ym.atDay(idx + 1)
                            val dayEv = ev[d].orEmpty()
                            val isSel = d == selected
                            val isToday = d == engine.today
                            Column(
                                Modifier.fillMaxSize().clip(RoundedCornerShape(10.dp))
                                    .background(if (isSel) MaterialTheme.colorScheme.primaryContainer else Color.Transparent)
                                    .then(if (isToday) Modifier.border(1.5.dp, MaterialTheme.colorScheme.primary, RoundedCornerShape(10.dp)) else Modifier)
                                    .clickable { selected = d },
                                horizontalAlignment = Alignment.CenterHorizontally,
                            ) {
                                Spacer(Modifier.height(4.dp))
                                Text("${d.dayOfMonth}", style = MaterialTheme.typography.bodyMedium,
                                    fontWeight = if (isToday) FontWeight.Bold else FontWeight.Normal)
                                Spacer(Modifier.height(3.dp))
                                Row(horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                                    dayEv.distinctBy { it.color to it.planned }.take(4).forEach { e ->
                                        Box(
                                            Modifier.size(6.dp).clip(CircleShape)
                                                .then(if (e.planned) Modifier.border(1.dp, e.color, CircleShape) else Modifier.background(e.color))
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
        Spacer(Modifier.height(8.dp))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            listOf(cPrimo to "Primo", cMow to "Mow", cInput to "Input", cWater to "Irrigation").forEach { (c, l) ->
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(8.dp).clip(CircleShape).background(c)); Spacer(Modifier.width(4.dp))
                    Text(l, style = MaterialTheme.typography.labelSmall)
                }
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(8.dp).clip(CircleShape).border(1.dp, MaterialTheme.colorScheme.onSurfaceVariant, CircleShape)); Spacer(Modifier.width(4.dp))
                Text("Due / planned", style = MaterialTheme.typography.labelSmall)
            }
        }
        Spacer(Modifier.height(12.dp))
        SectionCard(title = selected.format(DateTimeFormatter.ofPattern("EEEE d MMMM"))) {
            val list = ev[selected].orEmpty()
            if (list.isEmpty()) Text("Nothing logged.", style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant)
            list.forEach { e ->
                Row(Modifier.padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(10.dp).clip(CircleShape)
                        .then(if (e.planned) Modifier.border(1.5.dp, e.color, CircleShape) else Modifier.background(e.color)))
                    Spacer(Modifier.width(10.dp))
                    Text(e.text, style = MaterialTheme.typography.bodyMedium)
                }
                if (e.photos.isNotEmpty()) PhotoStrip(e.photos, 56.dp)
            }
            val w = engine.day(selected)
            if (w.tMax != null) {
                Spacer(Modifier.height(6.dp))
                Text("Weather: ${num(w.tMin ?: 0.0, 0)}–${num(w.tMax, 0)}°C · ${num(w.gdd, 1)} GDD" +
                    (w.rain?.takeIf { it >= 0.5 }?.let { " · ${num(it, 0)} mm rain" } ?: ""),
                    style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        Spacer(Modifier.height(96.dp))
    }
}
