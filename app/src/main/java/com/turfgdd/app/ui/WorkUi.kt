package com.turfgdd.app.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Layers
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.turfgdd.app.data.*
import com.turfgdd.app.gdd.*
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.temporal.ChronoUnit

/**
 * What the Lawn work form is open for: [item] = the job being changed or logged, [group] = the steps of the renovation being
 * changed, neither = a new one. [log] = "Log it" on a planned job. [date] = the day picked on the calendar.
 */
data class WorkForm(val item: WorkEntry? = null, val group: List<WorkEntry>? = null, val log: Boolean = false, val date: LocalDate? = null)

private const val ONE = "One-off job"
private const val RENO = "Renovation"
private val dowFmt = DateTimeFormatter.ofPattern("EEE d")
private val String.lower get() = replaceFirstChar { it.lowercaseChar() }
private fun mmOf(s: String) = parseNum(s)?.takeIf { it > 0 } ?: 0.0

/** One step on the renovation form. */
private data class Step(val job: WorkJob, val was: WorkEntry?, val on: Boolean, val mm: String, val date: LocalDate) {
    val done get() = was?.done == true
}

/** How much sand a depth takes, and a warning when it is too deep. */
@Composable
private fun SandBox(rows: List<Pair<String, Double>>, mm: Double) {
    if (!(mm > 0) || rows.isEmpty()) return
    val total = rows.sumOf { it.second }
    Surface(color = MaterialTheme.colorScheme.tertiaryContainer, shape = MaterialTheme.shapes.medium) {
        Column(Modifier.fillMaxWidth().padding(12.dp)) {
            Text("${if (rows.size == 1) "${rows[0].first} needs" else "You need"} ${m3Text(sandM3(mm, total))} of sand", style = MaterialTheme.typography.titleSmall)
            Text((if (rows.size > 1) rows.joinToString(", ") { "${it.first} ${m3Text(sandM3(mm, it.second))}" } + ". " else "") + "${num(total, 0)} m² at ${num(mm)} mm.", style = MaterialTheme.typography.bodySmall)
            if (mm > MAX_SAND_MM) Text("More than $MAX_SAND_MM mm at once can smother the grass. Do it in two goes.", style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.Bold)
            else Text("Keep it to $MAX_SAND_MM mm or less, so the leaf tips still show.", style = MaterialTheme.typography.bodySmall)
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Areas(all: AppData, ticked: Set<Long>, onChange: (Set<Long>) -> Unit) {
    if (!all.multiZone) return
    val zones = all.zoneList()
    val whole = zones.all { it.id in ticked }
    Column {
        Text("Areas", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(whole, { onChange(if (whole) emptySet() else zones.map { it.id }.toSet()) }, label = { Text("All areas") })
            zones.forEach { z -> FilterChip(z.id in ticked, { onChange(if (z.id in ticked) ticked - z.id else ticked + z.id) }, label = { Text("${z.name} (${num(z.areaM2, 0)} m²)") }) }
        }
    }
}

/** Lawn work: a one-off scalp, dethatch, scarify, core or top dress, or a renovation made of several of them. Same as web/js/work.js. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun WorkDialog(form: WorkForm, zone: Long, today: LocalDate, all: AppData, onSave: (List<WorkEntry>, List<Long>) -> Unit, onDelete: (() -> Unit)?, onDismiss: () -> Unit) {
    val item = form.item; val group = form.group; val log = form.log
    val zones = all.zoneList(); val ids = zones.map { it.id }; val multi = all.multiZone
    val was = item ?: group?.firstOrNull()
    val target = remember { targetHeight(all, zones.firstOrNull { it.id == zone } ?: all.currentZone()) }
    fun usual(job: String) = workMm(all, job, target).let { if (it > 0) num(it) else "" }
    fun dayOf(w: WorkEntry) = workDay(all, w) ?: w.date.toDate()
    var mode by remember { mutableStateOf(if (group != null) RENO else ONE) }
    var ticked by remember { mutableStateOf(when {
        !multi -> ids.toSet()
        was == null -> if (zone != ALL_ZONES) setOf(zone) else emptySet()
        ALL_ZONES in was.zoneIds -> ids.toSet()
        else -> was.zoneIds.toSet()
    }) }
    // One-off job
    var job by remember { mutableStateOf(item?.job ?: "") }
    var date by remember { mutableStateOf(if (log) today else item?.let(::dayOf) ?: form.date ?: today) }
    var mm by remember { mutableStateOf(item?.mm?.takeIf { it > 0 }?.let { num(it) } ?: "") }
    var notes by remember { mutableStateOf(item?.notes ?: "") }
    var photos by remember { mutableStateOf(item?.photos ?: emptyList()) }
    // Renovation
    var steps by remember { mutableStateOf(WORK_JOBS.map { j ->
        val s = group?.firstOrNull { it.job == j.id }
        Step(j, s, if (group != null) s != null else j.id != "DETHATCH", if (s != null) (if (s.mm > 0) num(s.mm) else "") else usual(j.id), s?.let(::dayOf) ?: form.date ?: today)
    }) }
    var open by remember { mutableStateOf("") }
    var hold by remember { mutableStateOf("${group?.first()?.holdDays ?: HOLD_DAYS}") }
    var tick by remember { mutableStateOf<Boolean?>(null) } // "already done", for work dated today. null = not touched
    val id = remember { newId() }

    val reno = mode == RENO
    val step = item != null && item.group != 0L
    val on = steps.filter { it.on }
    val start = on.minOfOrNull { it.date } ?: form.date ?: today
    val picked = zones.filter { it.id in ticked }
    val rows = if (multi) picked.map { it.name to it.areaM2 } else listOf("The lawn" to zones[0].areaM2)
    // An old log keeps the area it was saved with.
    val saved = item?.areaM2?.takeIf { item.done && it > 0 && picked.size < 2 }
    val sandRows = if (saved != null) rows.map { it.first to saved } else rows
    val isToday = if (reno) on.any { it.date == today && !it.done } else date == today && !log
    val done = tick ?: if (reno) false else item?.done ?: true
    val holdDays = if (hold.isBlank()) 0.0 else hold.d() ?: -1.0
    val later = if (reno) on.any { it.date.isAfter(today) } else date.isAfter(today)
    val muted = MaterialTheme.colorScheme.onSurfaceVariant
    val small = MaterialTheme.typography.bodySmall

    fun finish(w: WorkEntry, old: WorkEntry?): WorkEntry {
        val n = w.withZones(ticked, all).copy(areaM2 = null)
        if (!n.done) return n
        val same = old != null && old.done && (old.areaM2 ?: 0.0) > 0 && old.zoneIds == n.zoneIds
        return n.copy(areaM2 = if (same) old!!.areaM2 else all.entryArea(n))
    }
    fun wasAt(w: WorkEntry?) = w?.copy(date = dayOf(w).toString())
    fun save() {
        if (!reno) {
            val w = (item ?: WorkEntry(id, "", job)).copy(job = job, date = date.toString(), mm = mmOf(mm), notes = notes.trim(), photos = photos,
                done = log || workDone(wasAt(item), date, today, done))
            onSave(listOf(finish(w, item)), emptyList()); return
        }
        val g = group?.first()?.group ?: id
        onSave(on.map { s ->
            finish((s.was ?: WorkEntry(id + WORK_JOBS.indexOf(s.job), "", s.job.id)).copy(date = s.date.toString(), mm = mmOf(s.mm), group = g, holdDays = Math.round(holdDays).toInt(),
                done = (s.done && !s.date.isAfter(today)) || workDone(wasAt(s.was), s.date, today, done)), s.was)
        }, steps.filter { !it.on }.mapNotNull { it.was?.id })
    }
    val ok = ticked.isNotEmpty() && if (reno) on.isNotEmpty() && holdDays in 0.0..90.0 else job.isNotEmpty() && !(log && date.isAfter(today))
    fun set(j: WorkJob, f: (Step) -> Step) { steps = steps.map { if (it.job == j) f(it) else it } }
    /** Moves every step that isn't done by the same number of days. */
    fun moveStart(d: LocalDate) { val by = ChronoUnit.DAYS.between(start, d); steps = steps.map { if (it.done) it else it.copy(date = if (it.on) it.date.plusDays(by) else d) } }
    val name = workJob(job).label.lower

    EntryDialog(when { log -> "Log $name"; step -> "Edit $name"; was == null -> "Lawn work"; reno -> "Edit renovation"; else -> "Edit lawn work" }, ok, ::save, onDismiss) {
        if (was == null) Segments(listOf(ONE, RENO), mode, { mode = it })
        val doneSwitch: @Composable (String) -> Unit = { title ->
            Row(Modifier.fillMaxWidth().heightIn(min = 48.dp).toggleable(done, role = Role.Switch) { tick = it }, verticalAlignment = Alignment.CenterVertically) {
                Text(title, Modifier.weight(1f), style = MaterialTheme.typography.bodyLarge)
                Switch(done, null)
            }
        }
        if (!reno) {
            if (!log && !step) Column {
                Text("Job", style = MaterialTheme.typography.labelMedium, color = muted)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    WORK_JOBS.forEach { j -> FilterChip(job == j.id, { job = j.id; mm = usual(j.id) }, label = { Text(j.label) }) }
                }
            }
            DateField("Date", date, { date = it })
            if (log && date.isAfter(today)) Text("Pick today or an earlier day.", style = small, color = MaterialTheme.colorScheme.error)
            if (isToday) doneSwitch("Already done")
            if (!step) Areas(all, ticked) { ticked = it }
            else if (multi) Text("Part of the renovation on ${dueZones(all, item!!.zoneIds.let { if (it == listOf(ALL_ZONES)) emptyList() else it })}.", style = small, color = muted)
            if (job.isNotEmpty()) NumberField(workJob(job).field, mm, { mm = it }, suffix = "mm")
            if (job == "TOPDRESS") SandBox(sandRows, mmOf(mm))
            if (job == "SCALP") Text("Once it's done it counts as a mow at this height, so your next mow date follows from it.", style = MaterialTheme.typography.labelSmall, color = muted)
            OutlinedTextField(notes, { notes = it }, label = { Text("Notes") }, modifier = Modifier.fillMaxWidth())
            PhotoEditor(photos) { photos = it }
        } else {
            Areas(all, ticked) { ticked = it }
            DateField("Start date", start, ::moveStart)
            Column {
                Text("Steps, in the order to do them", style = MaterialTheme.typography.labelMedium, color = muted)
                steps.forEach { s ->
                    val shown = s.on && open == s.job.id
                    HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                    Row(Modifier.fillMaxWidth().heightIn(min = 56.dp), verticalAlignment = Alignment.CenterVertically) {
                        Checkbox(s.on, { on -> set(s.job) { it.copy(on = on, date = if (it.on || it.was != null) it.date else start) } }, Modifier.semantics { contentDescription = s.job.label }, enabled = !s.done)
                        if (!s.on) Text(s.job.label, Modifier.weight(1f), style = MaterialTheme.typography.bodyLarge)
                        else Row(Modifier.weight(1f).clickable(onClickLabel = if (shown) "Close" else "Change the depth or day") { open = if (shown) "" else s.job.id }.padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                            Column(Modifier.weight(1f)) {
                                Text(s.job.label, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.SemiBold)
                                val text = workText(all, WorkEntry(0, "", s.job.id, mm = mmOf(s.mm)).withZones(ticked, all))
                                Text(listOfNotNull("Done".takeIf { s.done }, text.ifEmpty { "Tap to add a depth" }).joinToString(" · "), style = small, color = muted)
                            }
                            Surface(shape = RoundedCornerShape(10.dp), border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline), color = androidx.compose.ui.graphics.Color.Transparent) {
                                Text(s.date.format(dowFmt), Modifier.padding(horizontal = 10.dp, vertical = 6.dp), style = MaterialTheme.typography.labelLarge)
                            }
                        }
                    }
                    if (shown) Column(Modifier.padding(bottom = 10.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        NumberField(s.job.field, s.mm, { v -> set(s.job) { it.copy(mm = v) } }, suffix = "mm")
                        DateField("Day", s.date, { d -> set(s.job) { it.copy(date = d) } })
                        if (s.job.id == "TOPDRESS") SandBox(rows, mmOf(s.mm))
                    }
                }
            }
            if (isToday) doneSwitch("Today's steps are already done")
            NumberField("Hold PGR after the last step", hold, { hold = it }, suffix = "days", supporting = "Gives the grass time to grow back. 0 = don't hold it.", decimal = false, error = holdDays !in 0.0..90.0)
        }
        if (later) Text("A day to come goes on the calendar now, and on the Today card from 7 days before.", style = MaterialTheme.typography.labelSmall, color = muted)
        if (onDelete != null) TextButton(onClick = onDelete) { Text("Delete ${if (step) "this step" else if (reno) "this renovation" else "this job"}", color = MaterialTheme.colorScheme.error) }
    }
}

/** One step of a renovation: a tick when it is done, otherwise its day and Log it. */
@Composable
fun WorkStepRow(all: AppData, w: WorkEntry, today: LocalDate, onLog: (() -> Unit)?, onOpen: (() -> Unit)? = null) {
    val day = workDay(all, w)
    val line = listOf(when {
        w.done -> "Done ${w.date.toDate().format(dowFmt)}"
        day == null -> "Taken off the plan"
        day == today -> "Today"
        day.isBefore(today) -> "Was planned for ${day.format(dowFmt)}"
        else -> day.format(dowFmt)
    }, workText(all, w)).filter { it.isNotEmpty() }.joinToString(" · ")
    val label = workJob(w.job).label
    HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
    Row(Modifier.fillMaxWidth().heightIn(min = 52.dp).then(if (onOpen != null) Modifier.clickable(onClick = onOpen) else Modifier), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.width(28.dp)) { if (w.done) Icon(Icons.Filled.Check, null, Modifier.size(18.dp), tint = MaterialTheme.colorScheme.primary) }
        Column(Modifier.weight(1f).padding(vertical = 6.dp)) {
            Text(label, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold)
            Text(line, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        if (!w.done && onLog != null) FilledTonalButton(onClick = onLog, modifier = Modifier.padding(start = 8.dp).semantics { contentDescription = "Log ${label.lower}" }, contentPadding = PaddingValues(horizontal = 14.dp)) { Text("Log it", maxLines = 1) }
    }
}

/** Logs > Lawn work: renovations and one-off jobs, newest first. */
@Composable
fun WorkList(data: AppData, all: AppData, today: LocalDate, state: LazyListState, onOpen: (WorkForm) -> Unit, onDelete: (List<WorkEntry>, String) -> Unit) {
    val list = remember(data, all) { groupWorks(all, data.works) }
    val muted = MaterialTheme.colorScheme.onSurfaceVariant
    LazyColumn(Modifier.fillMaxSize(), state = state, contentPadding = PaddingValues(16.dp, 12.dp, 16.dp, if (sideMenu()) 96.dp else 160.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        if (list.isEmpty()) item { EmptyState(Icons.Filled.Layers, "No lawn work yet", "Tap + to log or plan scalping, dethatching, scarifying, coring or top dressing, on its own or as a renovation.") }
        items(list, key = { it.key }) { g ->
            val w = g.items[0]
            val reno = g.group != 0L
            val name = if (reno) RENO else workJob(w.job).label
            val title = listOfNotNull(name, dueZones(all, w.zoneIds.let { if (it == listOf(ALL_ZONES)) emptyList() else it })).joinToString(" · ")
            val planned = !reno && !w.done
            Card(Modifier.fillMaxWidth(), shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow)) {
                Column(Modifier.clickable { onOpen(if (reno) WorkForm(group = g.items) else WorkForm(w)) }.padding(start = 16.dp, top = 12.dp, bottom = 12.dp, end = 4.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        LogIcon(Icons.Filled.Layers)
                        Spacer(Modifier.width(12.dp))
                        Column(Modifier.weight(1f)) {
                            Text(title, style = MaterialTheme.typography.titleSmall)
                            Text(listOfNotNull("Planned".takeIf { planned }, if (g.from == g.to) g.from.pretty() else "${g.from.pretty()} to ${g.to.pretty()}",
                                (if (reno) "${g.items.count { it.done }} of ${g.items.size} done" else workText(all, w)).ifEmpty { null }).joinToString(" · "), style = MaterialTheme.typography.bodyMedium)
                            if (!reno && w.notes.isNotBlank()) Text(w.notes, style = MaterialTheme.typography.bodySmall, color = muted)
                        }
                        if (planned) FilledTonalButton(onClick = { onOpen(WorkForm(w, log = true)) }, contentPadding = PaddingValues(horizontal = 14.dp)) { Text("Log it", maxLines = 1) }
                        IconButton(onClick = { onDelete(g.items, name) }) { Icon(Icons.Filled.DeleteOutline, "Delete $title", tint = muted) }
                    }
                    if (reno) Column(Modifier.padding(top = 8.dp, end = 12.dp)) {
                        g.items.forEach { x ->
                            WorkStepRow(all, x, today, onLog = { onOpen(WorkForm(x, log = true)) }, onOpen = { onOpen(WorkForm(x)) })
                            if (x.notes.isNotBlank()) Text(x.notes, Modifier.padding(start = 28.dp, bottom = 6.dp), style = MaterialTheme.typography.bodySmall, color = muted)
                        }
                    }
                    val photos = g.items.flatMap { it.photos }
                    if (photos.isNotEmpty()) { Spacer(Modifier.height(8.dp)); PhotoStrip(photos) }
                }
            }
        }
    }
}
