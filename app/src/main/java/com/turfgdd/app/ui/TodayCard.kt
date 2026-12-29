package com.turfgdd.app.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.turfgdd.app.data.AppData
import com.turfgdd.app.data.Repo
import com.turfgdd.app.data.WeatherCache
import com.turfgdd.app.gdd.Job
import com.turfgdd.app.gdd.JobKind
import com.turfgdd.app.gdd.Jobs
import com.turfgdd.app.gdd.Today
import com.turfgdd.app.gdd.WarnIcon
import java.time.LocalDate
import java.time.format.DateTimeFormatter

private val dowFmt = DateTimeFormatter.ofPattern("EEE d")

private fun Job.look(): Pair<ImageVector, Color?> = when (icon) {
    WarnIcon.FROST -> Icons.Filled.AcUnit to Palette.cold
    WarnIcon.HEAT -> Icons.Filled.WbSunny to Palette.hot
    WarnIcon.RAIN -> Icons.Filled.WaterDrop to Palette.rain
    WarnIcon.DISEASE -> Icons.Filled.Warning to Palette.danger
    null -> when (kind) {
        JobKind.WATER -> Icons.Filled.WaterDrop
        JobKind.MOW -> Icons.Filled.ContentCut
        JobKind.WORK -> Icons.Filled.Layers
        JobKind.PGR -> Icons.Filled.Grass
        JobKind.PLAN -> Icons.Filled.Event
        else -> if (spray) Icons.Filled.Science else Icons.Filled.Grain
    } to null
}

/** The job without its day, for messages: "Liquid Iron", "Mow Front and Back". */
private fun Job.plain() = title.replace(Regex(" is (due|open)$"), "").replace(Regex(" risk high.*$"), " warning").replace(Regex(": \\d+ of \\d+ steps? done$"), "")

/** Top of Home: what to do today, then the next 7 days. [onDone] shows a message with an Undo button. */
@Composable
fun TodayCard(jobs: Jobs, all: AppData, wx: WeatherCache?, today: LocalDate, onLog: (Job) -> Unit, onPlan: () -> Unit, onAll: () -> Unit, onDone: (String, () -> Unit) -> Unit, onLogWork: (com.turfgdd.app.data.WorkEntry) -> Unit = {}) {
    var move by remember { mutableStateOf<Job?>(null) }
    val muted = MaterialTheme.colorScheme.onSurfaceVariant
    val next = jobs.next
    val blank = jobs.today.isEmpty() && next.isEmpty() && all.primo.isEmpty() && all.mows.isEmpty() && all.inputs.isEmpty() && all.works.isEmpty()
    fun undo(job: Job): () -> Unit = { Repo.update { it.clearMarks(job.keys) } }

    // Folded, the card still names today's jobs, or the next one.
    val line = if (jobs.today.isNotEmpty()) jobs.today.joinToString(", ") { it.title }
        else "Nothing to do today" + (next.firstOrNull()?.let { ". Next: ${it.title}, ${if (it.date == today.plusDays(1)) "tomorrow" else it.date.format(dowFmt)}" } ?: "")
    SectionCard(title = "Today", icon = Icons.Filled.Checklist,
        fold = Fold("today", line.takeIf { !blank }, folded = false, color = if (jobs.today.any { it.kind == JobKind.WARN }) MaterialTheme.colorScheme.error else null),
        action = { Text(today.pretty(), style = MaterialTheme.typography.bodySmall, color = muted) }) {
        if (jobs.today.any { it.kind != JobKind.WARN }) Text("Do today", style = MaterialTheme.typography.labelMedium, color = muted)
        jobs.today.forEach { j ->
            key(j.keys.first()) {
                JobRow(j, all, today, onLogWork, onLog = { onLog(j) }, onMove = { move = j }, onRemove = {
                    Repo.update { it.setMarks(j.keys, null, today) }
                    onDone(if (j.kind == JobKind.WATER) "Watering removed for today" else "${j.plain()} removed for this time", undo(j))
                })
            }
        }
        if (blank) Text("Log a mow, a PGR application or a product with a reminder, and your jobs will show here.",
            style = MaterialTheme.typography.bodySmall, color = muted)
        else if (jobs.today.isEmpty()) Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Filled.CheckCircle, null, Modifier.size(20.dp), tint = MaterialTheme.colorScheme.primary)
            Spacer(Modifier.width(8.dp))
            Text("Nothing to do today", style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.SemiBold)
        }
        if (next.isNotEmpty()) {
            Spacer(Modifier.height(12.dp))
            Text(if (next.any { it.date.isAfter(today.plusDays(7)) }) "Coming up" else "Next 7 days", style = MaterialTheme.typography.labelMedium, color = muted)
            next.forEach { j ->
                Row(Modifier.fillMaxWidth().padding(vertical = 5.dp)) {
                    Text(if (j.date == today.plusDays(1)) "Tomorrow" else j.date.format(dowFmt), Modifier.width(80.dp).padding(top = 2.dp),
                        style = MaterialTheme.typography.labelMedium)
                    Column(Modifier.weight(1f)) {
                        Text(j.title, style = MaterialTheme.typography.bodyMedium)
                        if (j.detail.isNotEmpty()) Text(j.detail, style = MaterialTheme.typography.bodySmall, color = muted)
                    }
                }
            }
        }
        if (jobs.paused) Text("PGR is paused because the grass isn't growing.", Modifier.padding(top = 8.dp), style = MaterialTheme.typography.bodySmall, color = muted)
        Row(Modifier.padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            FilledTonalButton(onClick = onPlan, contentPadding = PaddingValues(horizontal = 14.dp)) {
                Icon(Icons.Filled.Add, null, Modifier.size(18.dp)); Spacer(Modifier.width(6.dp)); Text("Plan input")
            }
            if (!blank) TextButton(onClick = onAll) { Text("All reminders") }
        }
    }

    move?.let { j ->
        RescheduleDialog(j, all, wx, today, onDismiss = { move = null }) { date ->
            Repo.update { it.setMarks(j.keys, date, today) }
            onDone("${j.plain()} moved to ${if (date == today.plusDays(1)) "tomorrow" else date.pretty()}", undo(j))
            move = null
        }
    }
}

@Composable
private fun JobRow(job: Job, all: AppData, today: LocalDate, onLogWork: (com.turfgdd.app.data.WorkEntry) -> Unit, onLog: () -> Unit, onMove: () -> Unit, onRemove: () -> Unit) {
    var why by remember { mutableStateOf(false) }
    val warn = job.kind == JobKind.WARN
    val muted = MaterialTheme.colorScheme.onSurfaceVariant
    val (icon, tint) = job.look()
    val pad = PaddingValues(horizontal = 14.dp)
    Row(Modifier.fillMaxWidth().padding(vertical = 8.dp)) {
        Icon(icon, null, Modifier.padding(top = 2.dp).size(22.dp), tint = tint ?: MaterialTheme.colorScheme.primary)
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text(job.title, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.SemiBold)
            if (job.group != 0L) {
                if (job.lead.isNotEmpty()) Text(job.lead, style = MaterialTheme.typography.bodySmall, color = muted)
                Spacer(Modifier.height(4.dp))
                com.turfgdd.app.gdd.renoSteps(all, job.group).forEach { w -> WorkStepRow(all, w, today, onLog = if ("work-${w.id}" in job.keys) ({ onLogWork(w) }) else null) }
            } else if (job.detail.isNotEmpty()) Text(job.detail, style = MaterialTheme.typography.bodySmall, color = muted)
            if (why) Text("${job.why}. See the Disease risk card for more.", style = MaterialTheme.typography.bodySmall, color = muted)
            // Weather warnings pass by themselves, so only disease warnings get buttons.
            if (!warn || job.icon == WarnIcon.DISEASE) Row(Modifier.fillMaxWidth().padding(top = 4.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                if (warn) FilledTonalButton(onClick = { why = !why }, contentPadding = pad) { Text("Why?") }
                else {
                    if (job.group == 0L) Button(onClick = onLog, contentPadding = pad) { Text(if (job.kind == JobKind.WATER) "Done" else "Log it", maxLines = 1) }
                    FilledTonalButton(onClick = onMove, contentPadding = pad) { Text("Reschedule", maxLines = 1) }
                }
                Spacer(Modifier.weight(1f))
                IconButton(onClick = onRemove) { Icon(Icons.Filled.DeleteOutline, "Remove ${job.plain()}", tint = muted) }
            }
        }
    }
}

@Composable
private fun RescheduleDialog(job: Job, all: AppData, wx: WeatherCache?, today: LocalDate, onDismiss: () -> Unit, onMove: (LocalDate) -> Unit) {
    val options = remember(job) { Today.moveOptions(all, wx, job) }
    var date by remember { mutableStateOf(options.first { it.best }.date) }
    var other by remember { mutableStateOf(false) }
    val ok = date.isAfter(today)
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Reschedule ${job.plain()}") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()).selectableGroup(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                options.forEach { o ->
                    DayOption(if (o.date == today.plusDays(1)) "Tomorrow, ${o.date.pretty()}" else o.date.pretty(), o.note, !other && o.date == date) { other = false; date = o.date }
                }
                DayOption("Pick a date", "", other) { other = true }
                if (other) {
                    DateField("New date", date, { date = it })
                    if (!ok) Text("Pick a day after today.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.error)
                }
            }
        },
        confirmButton = { Button(onClick = { onMove(date) }, enabled = ok) { Text("Move it") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
    )
}

@Composable
private fun DayOption(title: String, note: String, on: Boolean, onClick: () -> Unit) {
    val c = MaterialTheme.colorScheme
    Surface(shape = RoundedCornerShape(14.dp), color = if (on) c.secondaryContainer else Color.Transparent,
        contentColor = if (on) c.onSecondaryContainer else c.onSurface, border = BorderStroke(1.dp, if (on) c.primary else c.outlineVariant),
        modifier = Modifier.fillMaxWidth().selectable(on, role = Role.RadioButton, onClick = onClick)) {
        Column(Modifier.heightIn(min = 48.dp).padding(horizontal = 14.dp, vertical = 10.dp), verticalArrangement = Arrangement.Center) {
            Text(title, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.SemiBold)
            if (note.isNotEmpty()) Text(note, style = MaterialTheme.typography.bodySmall)
        }
    }
}
