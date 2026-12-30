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
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ChevronLeft
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Layers
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.turfgdd.app.data.ALL_ZONES
import com.turfgdd.app.data.AppData
import com.turfgdd.app.gdd.Engine
import com.turfgdd.app.gdd.JobDate
import com.turfgdd.app.gdd.cycle
import com.turfgdd.app.gdd.dues
import com.turfgdd.app.gdd.end
import com.turfgdd.app.gdd.planDate
import com.turfgdd.app.gdd.start
import com.turfgdd.app.gdd.zoneIds
import java.time.LocalDate
import java.time.YearMonth
import java.time.format.DateTimeFormatter

/** Zone tag on a calendar entry: zone name + its Home gauge colour (null colour = "All zones"). */
private data class ZoneTag(val name: String, val color: Color?)

private data class CalEvent(val color: Color, val text: String, val planned: Boolean, val photos: List<String> = emptyList(), val zone: ZoneTag? = null,
                            val plan: com.turfgdd.app.data.PlanItem? = null, val work: com.turfgdd.app.data.WorkEntry? = null, val note: String? = null)

private fun zoneTag(all: AppData, id: Long): ZoneTag? {
    if (!all.showZoneNames) return null
    if (id == ALL_ZONES || all.isRemovedZone(id)) return ZoneTag(all.zoneName(id), null)
    val i = all.zoneList().indexOfFirst { it.id == id }
    return if (i < 0) null else ZoneTag(all.zoneList()[i].name, ZoneColors[i % ZoneColors.size])
}

private val cPrimo = Color(0xFF7B1FA2)
private val cMow = Color(0xFF2E7D32)
private val cInput = Color(0xFFEF6C00)
private val cWater = Color(0xFF0288D1)
private val cWork = Color(0xFF795548)

/** [dates] = the days jobs are on, the same as on the Today card. */
private fun events(data: AppData, all: AppData, zoneId: Long, engine: Engine, dates: Map<String, JobDate>, jobs: com.turfgdd.app.gdd.Jobs): Map<LocalDate, List<CalEvent>> {
    /** Names every zone still due; one zone keeps its colour. */
    fun due(ids: List<Long>) = com.turfgdd.app.gdd.dueZones(all, ids)?.let { ZoneTag(it, if (ids.size == 1) zoneTag(all, ids[0])?.color else null) }
    val m = HashMap<LocalDate, MutableList<CalEvent>>()
    fun add(d: LocalDate, e: CalEvent) { m.getOrPut(d) { mutableListOf() } += e }
    fun zt(id: Long) = zoneTag(all, id)
    data.primo.forEach { add(it.date.toDate(), CalEvent(cPrimo, "PGR ${num(it.rateMlPer100m2)} mL/100 m²", false, it.photos, zt(it.zoneId))) }
    data.mows.forEach { add(it.date.toDate(), CalEvent(cMow, "Mowed at ${num(it.heightMm)} mm", false, it.photos, zt(it.zoneId))) }
    data.inputs.forEach { add(it.date.toDate(), CalEvent(cInput, "${it.product} ${num(it.rate, 3)} ${it.rateUnit}", false, it.photos, zt(it.zoneId))) }
    data.water.forEach { add(it.date.toDate(), CalEvent(cWater, "Irrigation ${num(it.mm)} mm", false, it.photos, zt(it.zoneId))) }
    data.works.forEach { w ->
        val on = dates["work-${w.id}"]
        val day = if (w.done) w.date.toDate() else if (on != null) on.date else com.turfgdd.app.gdd.workDay(all, w) // no day = removed on the Today card
        val name = com.turfgdd.app.gdd.workJob(w.job).label
        if (day != null) add(day, CalEvent(cWork, listOf(if (w.done) name else "Planned: ${name.lowercase()}", com.turfgdd.app.gdd.workText(all, w)).filter { it.isNotEmpty() }.joinToString(" · "), !w.done, w.photos,
            if (w.zones.isNotEmpty()) due(w.zones) else zt(w.zoneId), work = w))
    }
    // Predicted PGR reapply: one per zone in All areas, otherwise for the zone being viewed.
    val pred = if (data.allAreas) all.zoneList() else listOf(all.zoneList().firstOrNull { it.id == zoneId } ?: all.currentZone())
    pred.forEach { z ->
        val c = dates.cycle(engine.cycle(all.forZone(z)), z.id)
        c.predicted?.let { if (!it.isBefore(engine.today)) add(it, CalEvent(cPrimo, if (c.moved) "PGR reapply (moved here)" else "PGR reapply due (predicted)", true, zone = zt(z.id))) }
    }
    dates.dues(engine.activeDues(data)).filter { dates["input-${it.due.entry.id}"]?.planned != true }.forEach { d -> d.date?.let { add(it, CalEvent(cInput, "${d.due.entry.product} due", true, zone = due(d.due.zones.ifEmpty { listOf(zoneId) }))) } }
    com.turfgdd.app.gdd.calendarJobs(jobs, if (data.allAreas) null else zoneId).forEach { j ->
        add(j.date, CalEvent(if (j.kind == com.turfgdd.app.gdd.JobKind.MOW) cMow else cWater, j.text, true, zone = due(j.zones)))
    }
    // Season planner: items still to do (with Log it), and the PGR window opening and closing.
    val view = com.turfgdd.app.gdd.planView(all, data, zoneId)
    data.plan.forEach { p ->
        val k = com.turfgdd.app.gdd.PlanKind.of(p.kind)
        if (k == com.turfgdd.app.gdd.PlanKind.PGR) {
            add(p.start, CalEvent(cPrimo, "PGR window opens (planned)", true, zone = zt(p.zoneId)))
            add(p.end, CalEvent(cPrimo, "PGR window closes (planned)", true, zone = zt(p.zoneId)))
        } else {
            val due = engine.planDate(p).date
            val on = dates["plan-${p.id}"]
            val d = if (on != null) on.date else due // no date = removed on the Today card
            if (d != null && com.turfgdd.app.gdd.matchEntry(p, view.inputs, due, view.ids, view.plan) == null) {
                val own = k == com.turfgdd.app.gdd.PlanKind.INPUT
                add(d, CalEvent(cInput, if (own) "Planned: ${p.product}" else "Planned: ${k.label.lowercase()}" + (p.product.ifBlank { null }?.let { " ($it)" } ?: ""), true,
                    zone = if (p.zones.isNotEmpty()) due(p.zones) else zt(p.zoneId), plan = p, note = if (own) com.turfgdd.app.gdd.planNeedText(all, p, p.zoneIds) else null))
            }
        }
    }
    return m
}

/** The days jobs are on, the same as on the Today card. */
@Composable
fun rememberJobDates(all: AppData): Map<String, JobDate> {
    val wx by com.turfgdd.app.data.Repo.weather.collectAsState()
    val now = LocalNow.current // spray windows pass during the day
    return remember(all, wx, now) { com.turfgdd.app.gdd.Today.dates(all, wx) }
}

@Composable
private fun rememberJobs(all: AppData): com.turfgdd.app.gdd.Jobs {
    val wx by com.turfgdd.app.data.Repo.weather.collectAsState()
    val hour = java.time.LocalTime.now().hour
    return remember(all, wx, LocalDate.now(), hour) { com.turfgdd.app.gdd.Today.jobs(all, wx) }
}

@Composable
fun CalendarView(data: AppData, all: AppData, zoneId: Long, engine: Engine, onLogPlan: (com.turfgdd.app.data.PlanItem) -> Unit = {},
                 onPlanInput: (com.turfgdd.app.data.PlanItem?, LocalDate?) -> Unit = { _, _ -> }, onWork: (WorkForm) -> Unit = {}) {
    var month by rememberSaveable { mutableStateOf(YearMonth.now().toString()) }
    val ym = YearMonth.parse(month)
    var selected by remember { mutableStateOf(engine.today) }
    val dates = rememberJobDates(all)
    val jobs = rememberJobs(all)
    val ev = remember(data, all, zoneId, engine, dates, jobs) { events(data, all, zoneId, engine, dates, jobs) }
    // [cell] = the height of a day when the whole month has to fit the screen, null = by its width.
    val monthGrid: @Composable (androidx.compose.ui.unit.Dp?) -> Unit = { cell ->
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
                    Box(Modifier.weight(1f).then(if (cell == null) Modifier.aspectRatio(0.85f) else Modifier.height(cell)).padding(2.dp)) {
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
            listOf(cPrimo to "PGR", cMow to "Mow", cInput to "Input", cWater to "Irrigation", cWork to "Lawn work").forEach { (c, l) ->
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
    }
    val dayCard: @Composable () -> Unit = {
        SectionCard(title = selected.format(DateTimeFormatter.ofPattern("EEEE d MMMM"))) {
            val list = ev[selected].orEmpty()
            if (list.isEmpty()) Text("Nothing logged or due.", style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant)
            list.forEach { e ->
                Row(Modifier.padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(10.dp).clip(CircleShape)
                        .then(if (e.planned) Modifier.border(1.5.dp, e.color, CircleShape) else Modifier.background(e.color)))
                    Spacer(Modifier.width(10.dp))
                    Column(Modifier.weight(1f)) {
                        Text(e.text, style = MaterialTheme.typography.bodyMedium)
                        if (e.note != null) Text(listOfNotNull(e.zone?.name, e.note).joinToString(": "), style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    if (e.note == null) e.zone?.let { ZoneChip(it) }
                    e.plan?.let { p ->
                        TextButton(onClick = { onLogPlan(p) }) { Text("Log it") }
                        if (com.turfgdd.app.gdd.PlanKind.of(p.kind) == com.turfgdd.app.gdd.PlanKind.INPUT) IconButton(onClick = { onPlanInput(p, null) }) { Icon(Icons.Filled.Edit, "Edit ${p.product}") }
                    }
                    e.work?.let { w ->
                        if (!w.done) TextButton(onClick = { onWork(WorkForm(w, log = true)) }) { Text("Log it") }
                        IconButton(onClick = { onWork(WorkForm(w)) }) { Icon(Icons.Filled.Edit, "Edit ${com.turfgdd.app.gdd.workJob(w.job).label.lowercase()}") }
                    }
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
            FlowRow(Modifier.padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                if (!selected.isBefore(engine.today)) FilledTonalButton(onClick = { onPlanInput(null, selected) }) {
                    Icon(Icons.Filled.Add, null, Modifier.size(18.dp)); Spacer(Modifier.width(6.dp)); Text("Plan input")
                }
                FilledTonalButton(onClick = { onWork(WorkForm(date = selected)) }) {
                    Icon(Icons.Filled.Layers, null, Modifier.size(18.dp)); Spacer(Modifier.width(6.dp)); Text("Lawn work")
                }
            }
        }
    }
    if (wideLayout()) BoxWithConstraints(Modifier.fillMaxSize().padding(16.dp)) {
        val cell = ((maxHeight - 124.dp) / 6).coerceIn(40.dp, 104.dp) // under the month's name and above the key
        Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
            Column(Modifier.weight(1.35f).verticalScroll(rememberScrollState())) { monthGrid(cell) }
            Column(Modifier.weight(1f).verticalScroll(rememberScrollState())) { dayCard() }
        }
    } else Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
        monthGrid(if (sideMenu()) 52.dp else null) // a phone held sideways
        Spacer(Modifier.height(12.dp))
        dayCard()
        Spacer(Modifier.height(if (sideMenu()) 24.dp else 96.dp))
    }
}

/** Small pill with the zone's colour dot and name, shown at the end of a calendar entry. */
@Composable
private fun ZoneChip(z: ZoneTag) {
    Row(
        Modifier.padding(start = 8.dp).widthIn(max = 140.dp).clip(RoundedCornerShape(50))
            .background(MaterialTheme.colorScheme.surfaceVariant).padding(start = 6.dp, end = 8.dp, top = 1.dp, bottom = 1.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.size(7.dp).clip(CircleShape).then(
            if (z.color != null) Modifier.background(z.color) else Modifier.border(1.dp, MaterialTheme.colorScheme.onSurfaceVariant, CircleShape)))
        Spacer(Modifier.width(4.dp))
        Text(z.name, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant,
            maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
}
