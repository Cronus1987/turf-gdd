package com.turfgdd.app.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import com.turfgdd.app.data.*
import com.turfgdd.app.gdd.Engine
import com.turfgdd.app.gdd.clamp01

/** Which dialog is open: tab index + entry id (null id = new entry). */
data class EditTarget(val tab: Int, val id: Long?)

@Composable
fun LogsScreen(data: AppData, engine: Engine, tab: Int, onTab: (Int) -> Unit, onEdit: (EditTarget) -> Unit) {
    val tabs = listOf("Primo" to Icons.Filled.Spa, "Mowing" to Icons.Filled.ContentCut, "Inputs" to Icons.Filled.Science, "Water" to Icons.Filled.WaterDrop)
    var toDelete by remember { mutableStateOf<Pair<String, () -> Unit>?>(null) }
    Column(Modifier.fillMaxSize()) {
        PrimaryTabRow(selectedTabIndex = tab) {
            tabs.forEachIndexed { i, (t, ic) ->
                Tab(selected = tab == i, onClick = { onTab(i) }, text = { Text(t) }, icon = { Icon(ic, null) })
            }
        }
        Box(Modifier.fillMaxSize()) {
            LazyColumn(
                Modifier.fillMaxSize(),
                contentPadding = PaddingValues(16.dp, 12.dp, 16.dp, 160.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                when (tab) {
                    0 -> {
                        val list = data.primo.sortedByDescending { it.date }
                        if (list.isEmpty()) item { EmptyState(Icons.Filled.Spa, "No applications yet", "Tap + to log your Primo Maxx application and rate.") }
                        else {
                            item { PrimoSummary(data, engine) }
                            items(list, key = { it.id }) { p ->
                                val idx = list.indexOf(p)
                                val prev = list.getOrNull(idx + 1)
                                val interval = prev?.let { engine.gddBetween(it.date.toDate(), p.date.toDate().minusDays(1)) }
                                LogCard(
                                    Icons.Filled.Spa, p.date.toDate().pretty(),
                                    "${num(p.rateMlPer100m2)} mL/100 m² over ${num(p.areaM2)} m² · ${num(p.rateMlPer100m2 * p.areaM2 / 100, 1)} mL product",
                                    listOfNotNull(interval?.let { "${num(it, 0)} GDD after previous application" }, p.notes.ifBlank { null }).joinToString("\n").ifBlank { null },
                                    onClick = { onEdit(EditTarget(0, p.id)) },
                                    onDelete = { toDelete = "this application" to { Repo.update { d -> d.copy(primo = d.primo.filter { it.id != p.id }) } } },
                                )
                            }
                        }
                    }
                    1 -> {
                        val list = data.mows.sortedByDescending { it.date }
                        if (list.isEmpty()) item { EmptyState(Icons.Filled.ContentCut, "No mows logged", "Tap + to record when you mowed and the height of cut.") }
                        else {
                            item { MowSummary(list) }
                            items(list, key = { it.id }) { m ->
                                LogCard(
                                    Icons.Filled.ContentCut, m.date.toDate().pretty(),
                                    "${num(m.heightMm)} mm" + if (m.clippingsCollected) " · clippings collected" else " · clippings returned",
                                    m.notes.ifBlank { null },
                                    onClick = { onEdit(EditTarget(1, m.id)) },
                                    onDelete = { toDelete = "this mow" to { Repo.update { d -> d.copy(mows = d.mows.filter { it.id != m.id }) } } },
                                )
                            }
                        }
                    }
                    2 -> {
                        val list = data.inputs.sortedByDescending { it.date }
                        if (list.isEmpty()) item { EmptyState(Icons.Filled.Science, "No inputs logged", "Tap + to log fertiliser, wetting agents, herbicides and amendments, with optional reminders.") }
                        val active = engine.activeDues(data).associateBy { it.entry.id }
                        items(list, key = { it.id }) { e ->
                            val due = active[e.id]
                            InputCard(e, due, engine,
                                onClick = { onEdit(EditTarget(2, e.id)) },
                                onDelete = { toDelete = "this entry" to { Repo.update { d -> d.copy(inputs = d.inputs.filter { it.id != e.id }) } } },
                                onToggleDone = { Repo.update { d -> d.copy(inputs = d.inputs.map { if (it.id == e.id) it.copy(reminderDone = !it.reminderDone) else it }) } },
                            )
                        }
                    }
                    else -> {
                        val list = data.water.sortedByDescending { it.date }
                        if (list.isEmpty()) item { EmptyState(Icons.Filled.WaterDrop, "No irrigation logged", "Log irrigation in mm so the water balance on the home screen is accurate. Rainfall is added automatically.") }
                        items(list, key = { it.id }) { w ->
                            val rain = engine.day(w.date.toDate()).rain
                            LogCard(Icons.Filled.WaterDrop, w.date.toDate().pretty(), "${num(w.mm)} mm irrigation" + (rain?.takeIf { it >= 0.5 }?.let { " · ${num(it, 0)} mm rain that day" } ?: ""),
                                w.notes.ifBlank { null },
                                onClick = { onEdit(EditTarget(3, w.id)) },
                                onDelete = { toDelete = "this entry" to { Repo.update { d -> d.copy(water = d.water.filter { it.id != w.id }) } } })
                        }
                    }
                }
            }
            ExtendedFloatingActionButton(
                onClick = { onEdit(EditTarget(tab, null)) },
                icon = { Icon(Icons.Filled.Add, null) },
                text = { Text(when (tab) { 0 -> "Log Primo"; 1 -> "Log mow"; 2 -> "Log input"; else -> "Log irrigation" }) },
                modifier = Modifier.align(Alignment.BottomEnd).padding(16.dp),
            )
        }
    }
    toDelete?.let { (what, action) -> ConfirmDelete(what, action) { toDelete = null } }
}

@Composable
private fun PrimoSummary(data: AppData, engine: Engine) {
    val list = data.primo.sortedBy { it.date }
    val year = engine.today.year
    val thisSeason = list.filter { it.date.toDate().isAfter(engine.today.minusDays(365)) }
    val totalMl = thisSeason.sumOf { it.rateMlPer100m2 * it.areaM2 / 100 }
    val intervals = list.zipWithNext { a, b -> engine.gddBetween(a.date.toDate(), b.date.toDate().minusDays(1)) }
    SectionCard(container = MaterialTheme.colorScheme.secondaryContainer) {
        Text("Last 12 months", style = MaterialTheme.typography.labelLarge)
        Text("${thisSeason.size} applications · ${num(totalMl, 0)} mL product used", style = MaterialTheme.typography.titleMedium)
        if (intervals.isNotEmpty()) Text("Average interval ${num(intervals.average(), 0)} GDD (target ${num(data.settings.reapplyGdd)})",
            style = MaterialTheme.typography.bodySmall)
        @Suppress("UNUSED_VARIABLE") val y = year
    }
}

@Composable
private fun MowSummary(list: List<MowEntry>) {
    val last30 = list.filter { it.date.toDate().isAfter(java.time.LocalDate.now().minusDays(30)) }
    SectionCard(container = MaterialTheme.colorScheme.secondaryContainer) {
        Text("Last 30 days", style = MaterialTheme.typography.labelLarge)
        Text("${last30.size} mows" + (last30.takeIf { it.isNotEmpty() }?.let { " · avg height ${num(it.map { m -> m.heightMm }.average(), 1)} mm" } ?: ""),
            style = MaterialTheme.typography.titleMedium)
        if (list.size >= 2) {
            val gaps = list.zipWithNext { a, b -> java.time.temporal.ChronoUnit.DAYS.between(b.date.toDate(), a.date.toDate()) }.take(10)
            Text("Typical gap ${num(gaps.average(), 1)} days between mows", style = MaterialTheme.typography.bodySmall)
        }
    }
}

@Composable
private fun LogCard(icon: ImageVector, title: String, line: String, extra: String?, onClick: () -> Unit, onDelete: () -> Unit,
                    trailing: (@Composable () -> Unit)? = null, bottom: (@Composable ColumnScope.() -> Unit)? = null) {
    Card(
        Modifier.fillMaxWidth().clickable(onClick = onClick),
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow),
    ) {
        Column(Modifier.padding(start = 16.dp, top = 12.dp, bottom = 12.dp, end = 4.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Surface(shape = RoundedCornerShape(12.dp), color = MaterialTheme.colorScheme.primaryContainer) {
                    Icon(icon, null, Modifier.padding(8.dp).size(20.dp), tint = MaterialTheme.colorScheme.onPrimaryContainer)
                }
                Spacer(Modifier.width(12.dp))
                Column(Modifier.weight(1f)) {
                    Text(title, style = MaterialTheme.typography.titleSmall)
                    Text(line, style = MaterialTheme.typography.bodyMedium)
                    if (extra != null) Text(extra, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                trailing?.invoke()
                IconButton(onClick = onDelete) { Icon(Icons.Filled.DeleteOutline, "Delete", tint = MaterialTheme.colorScheme.onSurfaceVariant) }
            }
            bottom?.invoke(this)
        }
    }
}

@Composable
private fun InputCard(e: InputEntry, due: com.turfgdd.app.gdd.Due?, engine: Engine, onClick: () -> Unit, onDelete: () -> Unit, onToggleDone: () -> Unit) {
    val cat = InputCategory.of(e.category)
    LogCard(
        if (e.form == InputForm.LIQUID) Icons.Filled.Opacity else Icons.Filled.Grain,
        e.product,
        "${e.date.toDate().pretty()} · ${num(e.rate, 3)} ${e.rateUnit} · ${e.form.lowercase()}",
        listOfNotNull(cat.label, e.npk.ifBlank { null }?.let { "Analysis $it" }, e.notes.ifBlank { null }).joinToString(" · "),
        onClick, onDelete,
        bottom = {
            if (due != null) {
                Spacer(Modifier.height(8.dp))
                val date = due.date
                val overdue = date != null && !date.isAfter(engine.today)
                Row(Modifier.padding(end = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        LinearProgressIndicator(
                            progress = { clamp01(due.progress).toFloat() },
                            modifier = Modifier.fillMaxWidth(),
                            color = if (overdue) Palette.danger else MaterialTheme.colorScheme.primary,
                        )
                        Spacer(Modifier.height(4.dp))
                        Text(
                            (if (date == null) "" else if (overdue) "Due now · " else "Next: ${date.pretty()} (${relDays(date, engine.today)}) · ") + due.basis,
                            style = MaterialTheme.typography.labelSmall,
                            color = if (overdue) Palette.danger else MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    TextButton(onClick = onToggleDone) { Text("Dismiss") }
                }
            } else if (e.reminderDone) {
                Row(Modifier.padding(end = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text("Reminder dismissed", style = MaterialTheme.typography.labelSmall, modifier = Modifier.weight(1f),
                        color = MaterialTheme.colorScheme.onSurfaceVariant)
                    TextButton(onClick = onToggleDone) { Text("Restore") }
                }
            }
        },
    )
}
