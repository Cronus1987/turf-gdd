package com.turfgdd.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.turfgdd.app.data.*
import com.turfgdd.app.gdd.*
import java.time.LocalDate
import java.time.YearMonth
import java.time.format.DateTimeFormatter

val planPgrColor = Color(0xFF7B1FA2)
val planInputColor = Color(0xFFEF6C00)

fun PlanKind.icon(): ImageVector = when (this) {
    PlanKind.PGR -> Icons.Filled.Spa
    PlanKind.FERT -> Icons.Filled.Grain
    PlanKind.PRE_EM -> Icons.Filled.Shield
    PlanKind.WETTING -> Icons.Filled.WaterDrop
    PlanKind.INPUT -> Icons.Filled.Science
}

private val monFmt = DateTimeFormatter.ofPattern("MMM yyyy")
private val monthHead = DateTimeFormatter.ofPattern("MMMM yyyy")

/** Logs > Planner: a 12-month program of PGR, fertiliser, pre-emergent and wetting agent. */
@Composable
fun PlannerView(data: AppData, all: AppData, zoneId: Long, engine: Engine, onLog: (PlanItem) -> Unit, onPlanInput: (PlanItem?, LocalDate?) -> Unit = { _, _ -> }) {
    val lat = all.settings.latitude
    var seasonStr by rememberSaveable { mutableStateOf(seasonStart(engine.today, lat).toString()) }
    val season = LocalDate.parse(seasonStr)
    val items = remember(data.plan, season) { itemsInSeason(data.plan, season) }
    val dates = rememberJobDates(all)
    var editing by remember { mutableStateOf<PlanItem?>(null) }
    var adding by remember { mutableStateOf(false) }
    var toDelete by remember { mutableStateOf<PlanItem?>(null) }
    var clearAsk by remember { mutableStateOf(false) }
    val starterZone = if (data.allAreas || !all.multiZone) ALL_ZONES else zoneId
    val cool = all.coolFor(starterZone)
    val grass = if (all.multiZone && starterZone != ALL_ZONES) all.zoneList().firstOrNull { it.id == starterZone }?.applyTo(all.settings)?.grassName() else all.settings.grassName()

    Box(Modifier.fillMaxSize()) {
        LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp, 8.dp, 16.dp, 160.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item(key = "season") {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconButton(onClick = { seasonStr = season.minusYears(1).toString() }) { Icon(Icons.Filled.ChevronLeft, "Previous season") }
                    Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                        Text("${seasonLabel(season)} season", style = MaterialTheme.typography.titleMedium)
                        Text("${season.format(monFmt)} – ${season.plusYears(1).minusDays(1).format(monFmt)}",
                            style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    IconButton(onClick = { seasonStr = season.plusYears(1).toString() }) { Icon(Icons.Filled.ChevronRight, "Next season") }
                }
            }
            if (items.isEmpty()) {
                item(key = "empty") {
                    SectionCard {
                        Text("No plan for this season yet", style = MaterialTheme.typography.titleMedium)
                        Spacer(Modifier.height(4.dp))
                        Text("Start from a program for ${grass ?: "your grass"} and change anything you like, or tap Add to plan to build your own.",
                            style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Spacer(Modifier.height(4.dp))
                        Text(if (cool) "Cool-season starter: PGR in spring and autumn, fertiliser weighted to autumn, pre-emergent in spring and autumn, wetting agent through summer."
                            else "Warm-season starter: PGR window October to April, fertiliser in September, November, January and March (your N budget split four ways), pre-emergent in early spring and March (following soil temperature), wetting agent monthly October to March.",
                            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Spacer(Modifier.height(12.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(onClick = {
                                val target = planTotals(data, emptyList()).target
                                val add = starterPlan(season, cool, target, starterZone)
                                Repo.update { d -> d.copy(plan = d.plan + add) }
                            }) { Text("Use starter program") }
                            val prev = itemsInSeason(data.plan, season.minusYears(1))
                            if (prev.isNotEmpty()) OutlinedButton(onClick = {
                                var i = 0L; val base = newId()
                                val copy = prev.filter { !it.start.isBefore(season.minusYears(1)) }.map {
                                    it.copy(id = base + i++, date = it.start.plusYears(1).toString(),
                                        endDate = it.endDate.takeIf { e -> e.isNotBlank() }?.let { e -> LocalDate.parse(e).plusYears(1).toString() } ?: "",
                                        loggedId = 0)
                                }
                                Repo.update { d -> d.copy(plan = d.plan + copy) }
                            }) { Text("Copy last season") }
                        }
                    }
                }
            } else {
                item(key = "grid") { PlanGrid(data, all, items, season, engine, dates, zoneId) }
                item(key = "n") { PlanNCard(data, items) }
                val byMonth = items.groupBy { YearMonth.from(maxOf(it.start, season)) }.toSortedMap()
                byMonth.forEach { (ym, list) ->
                    item(key = "m-$ym") {
                        Text(ym.atDay(1).format(monthHead), style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.padding(start = 4.dp, top = 8.dp))
                    }
                    items(list, key = { it.id }) { p ->
                        PlanCard(p, dates["plan-${p.id}"], data, all, zoneId, engine, onClick = { if (p.planKind == PlanKind.INPUT) onPlanInput(p, null) else editing = p }, onDelete = { toDelete = p }, onLog = { onLog(p) })
                    }
                }
                item(key = "clear") {
                    TextButton(onClick = { clearAsk = true }) { Text("Clear this season's plan") }
                }
            }
        }
        ExtendedFloatingActionButton(
            onClick = { adding = true },
            icon = { Icon(Icons.Filled.Add, null) }, text = { Text("Add to plan") },
            modifier = Modifier.align(Alignment.BottomEnd).padding(16.dp),
        )
    }

    if (adding || editing != null) {
        val init = editing
        PlanDialog(init, all, if (data.allAreas) ALL_ZONES else zoneId, season, engine.today,
            onSave = { p -> Repo.update { d -> d.copy(plan = d.plan.filter { it.id != p.id } + p) }; adding = false; editing = null },
            onDismiss = { adding = false; editing = null })
    }
    toDelete?.let { p -> ConfirmDelete("this planned item", { Repo.update { d -> d.copy(plan = d.plan.filter { it.id != p.id }) } }) { toDelete = null } }
    if (clearAsk) {
        val ids = items.map { it.id }.toSet()
        AlertDialog(onDismissRequest = { clearAsk = false },
            title = { Text("Clear the ${seasonLabel(season)} plan?") },
            text = { Text("Removes the ${items.size} planned items shown${if (data.allAreas || !all.multiZone) "" else " for this zone"}. Your logs aren't touched.") },
            confirmButton = { TextButton(onClick = { Repo.update { d -> d.copy(plan = d.plan.filter { it.id !in ids }) }; clearAsk = false }) { Text("Clear") } },
            dismissButton = { TextButton(onClick = { clearAsk = false }) { Text("Cancel") } })
    }
}

/** The 12-month overview: one row per kind, one column per month. Filled = done, hollow = planned. */
@Composable
private fun PlanGrid(data: AppData, all: AppData, items: List<PlanItem>, season: LocalDate, engine: Engine, dates: Map<String, com.turfgdd.app.gdd.JobDate>, zoneId: Long) {
    val months = (0 until 12).map { YearMonth.from(season.plusMonths(it.toLong())) }
    // Predicted PGR sprays from the GDD model (one set per zone in All areas).
    val predicted = remember(data, engine, dates) {
        val shown = if (data.allAreas) all.zoneList() else listOf(all.zoneList().firstOrNull { it.id == zoneId } ?: all.currentZone())
        shown.flatMap { z -> engine.projection(all.forZone(z), 400, dates.nextSpray(engine, all, z)).filter { it.reapply }.map { it.date } }
    }
    val windows = items.filter { it.planKind == PlanKind.PGR }
    val view = planView(all, data, if (data.allAreas) zoneId else (all.zoneList().firstOrNull { it.id == zoneId } ?: all.currentZone()).id)
    fun inWindow(d: LocalDate) = windows.any { !d.isBefore(it.start) && !d.isAfter(it.end) }
    val muted = MaterialTheme.colorScheme.onSurfaceVariant
    SectionCard(title = "Season at a glance", icon = Icons.Filled.Event) {
        Row {
            Spacer(Modifier.width(72.dp))
            months.forEach { m ->
                Text(m.month.name.take(1), Modifier.weight(1f), textAlign = TextAlign.Center, style = MaterialTheme.typography.labelSmall, color = muted)
            }
        }
        PlanKind.entries.forEach { k ->
            Row(Modifier.padding(vertical = 3.dp).height(22.dp), verticalAlignment = Alignment.CenterVertically) {
                Text(k.short, Modifier.width(72.dp), style = MaterialTheme.typography.labelMedium, maxLines = 1)
                months.forEach { m ->
                    val first = m.atDay(1); val last = m.atEndOfMonth()
                    val color = if (k == PlanKind.PGR) planPgrColor else planInputColor
                    val dots: List<Boolean> = if (k == PlanKind.PGR) {
                        val done = data.primo.map { it.date.toDate() }.filter { !it.isBefore(first) && !it.isAfter(last) }.map { true }
                        val pred = predicted.filter { !it.isBefore(first) && !it.isAfter(last) && !it.isBefore(engine.today) && inWindow(it) }.distinct().map { false }
                        (done + pred).take(3)
                    } else items.filter { it.planKind == k }.filter { val d = engine.planDate(it).date; !d.isBefore(first) && !d.isAfter(last) }
                        .map { matchEntry(it, view.inputs, engine.planDate(it).date, view.ids, view.plan) != null }.take(3)
                    val shaded = k == PlanKind.PGR && windows.any { !it.end.isBefore(first) && !it.start.isAfter(last) }
                    Box(Modifier.weight(1f).fillMaxHeight().padding(horizontal = 1.dp).clip(RoundedCornerShape(4.dp))
                        .background(if (shaded) color.copy(alpha = 0.18f) else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f)),
                        contentAlignment = Alignment.Center) {
                        Row(horizontalArrangement = Arrangement.spacedBy(1.dp)) {
                            dots.forEach { filled ->
                                Box(Modifier.size(6.dp).clip(CircleShape).then(if (filled) Modifier.background(color) else Modifier.border(1.dp, color, CircleShape)))
                            }
                        }
                    }
                }
            }
        }
        Spacer(Modifier.height(6.dp))
        Text("Filled dot = done, hollow = planned. PGR sprays inside the shaded window are predicted by your GDD model.",
            style = MaterialTheme.typography.labelSmall, color = muted)
    }
}

@Composable
private fun PlanNCard(data: AppData, items: List<PlanItem>) {
    val t = planTotals(data, items)
    if (t.fertItems == 0) return
    val over = t.plannedN > t.target + 0.005
    SectionCard(container = MaterialTheme.colorScheme.secondaryContainer) {
        Text("Planned nitrogen", style = MaterialTheme.typography.labelLarge)
        Text("${num(t.plannedN, 2)} of ${num(t.target, 2)} kg N/100 m²", style = MaterialTheme.typography.titleMedium,
            color = if (over) Palette.danger else MaterialTheme.colorScheme.onSecondaryContainer)
        LinearProgressIndicator(progress = { clamp01(t.plannedN / t.target).toFloat() }, modifier = Modifier.fillMaxWidth().padding(vertical = 6.dp),
            color = if (over) Palette.danger else MaterialTheme.colorScheme.primary)
        Text(when {
            over -> "Over your yearly target. Lower a rate or drop a feed."
            t.withoutN > 0 -> "${t.withoutN} feed${if (t.withoutN == 1) " has" else "s have"} no N set yet."
            else -> "Within your yearly N budget."
        }, style = MaterialTheme.typography.bodySmall)
    }
}

@Composable
private fun PlanCard(p: PlanItem, on: com.turfgdd.app.gdd.JobDate?, data: AppData, all: AppData, zoneId: Long, engine: Engine, onClick: () -> Unit, onDelete: () -> Unit, onLog: () -> Unit) {
    val k = p.planKind
    val pd = engine.planDate(p)
    val view = planView(all, data, zoneId)
    val done = matchEntry(p, view.inputs, pd.date, view.ids, view.plan)
    val lines = ArrayList<String>()
    if (k == PlanKind.PGR) {
        lines += "${p.start.pretty()} to ${p.end.pretty()}"
        val sprays = data.primo.count { zonesOk(it.zoneId, p.zoneId) && !it.date.toDate().isBefore(p.start) && !it.date.toDate().isAfter(p.end) }
        lines += if (sprays > 0) "$sprays application${if (sprays == 1) "" else "s"} logged in the window" else "Spray dates come from your GDD model"
    } else {
        val day = on?.date?.takeIf { done == null } ?: pd.date // the day it's on in the Today card
        lines += day.pretty() + if (day != p.start) " (planned ${p.start.format(shortFmt)})" else ""
        val rate = if (p.rate > 0) "${num(p.rate, 3)} ${p.rateUnit}" else null
        val n = p.plannedN(all.planArea(p))?.let { "${num(it, 3)} kg N/100 m²" }
        listOfNotNull(rate, n, p.npk.ifBlank { null }?.let { "NPK $it" }).joinToString(" · ").ifBlank { null }?.let { lines += it }
        if (k == PlanKind.INPUT) planNeedText(all, p, p.zoneIds)?.let { lines += it }
        if (done == null && on?.skipped == true) lines += "Removed from Today"
        pd.basis?.let { lines += it }
    }
    if (all.multiZone) lines += if (p.zones.isNotEmpty()) dueZones(all, p.zones) ?: "" else all.zoneName(p.zoneId)
    if (p.notes.isNotBlank()) lines += p.notes
    val color = if (k == PlanKind.PGR) planPgrColor else planInputColor
    Card(Modifier.fillMaxWidth().clickable(onClick = onClick), shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow)) {
        Row(Modifier.padding(start = 16.dp, top = 12.dp, bottom = 12.dp, end = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            Surface(shape = RoundedCornerShape(12.dp), color = color.copy(alpha = 0.15f)) {
                Icon(k.icon(), null, Modifier.padding(8.dp).size(20.dp), tint = color)
            }
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(if (k == PlanKind.PGR) "PGR window" else k.label + (p.product.ifBlank { null }?.let { ": $it" } ?: ""), style = MaterialTheme.typography.titleSmall)
                lines.forEachIndexed { i, l ->
                    Text(l, style = if (i == 0) MaterialTheme.typography.bodyMedium else MaterialTheme.typography.bodySmall,
                        color = if (i == 0) MaterialTheme.colorScheme.onSurface else MaterialTheme.colorScheme.onSurfaceVariant)
                }
                if (done != null) Text("Done ${done.date.toDate().pretty()}", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
            }
            if (k != PlanKind.PGR && done == null) FilledTonalButton(onClick = onLog, contentPadding = PaddingValues(horizontal = 12.dp)) { Text("Log it") }
            else if (k == PlanKind.PGR && !engine.today.isBefore(p.start) && !engine.today.isAfter(p.end)) FilledTonalButton(onClick = onLog, contentPadding = PaddingValues(horizontal = 12.dp)) { Text("Log PGR") }
            IconButton(onClick = onDelete) { Icon(Icons.Filled.DeleteOutline, "Delete", tint = MaterialTheme.colorScheme.onSurfaceVariant) }
        }
    }
}

private fun zonesOk(a: Long, b: Long) = a == b || a == ALL_ZONES || b == ALL_ZONES

/** Add or edit a planned item. */
@Composable
fun PlanDialog(initial: PlanItem?, all: AppData, zone: Long, season: LocalDate, today: LocalDate, onSave: (PlanItem) -> Unit, onDismiss: () -> Unit) {
    val library by Cloud.library.collectAsStateWithLifecycle()
    var kind by remember { mutableStateOf(initial?.planKind ?: PlanKind.FERT) }
    val defDate = if (!today.isBefore(season) && today.isBefore(season.plusYears(1))) today else season
    var date by remember { mutableStateOf(initial?.start ?: defDate) }
    var end by remember { mutableStateOf(initial?.end?.takeIf { initial.endDate.isNotBlank() } ?: defDate.plusMonths(6)) }
    var zoneId by remember { mutableStateOf(initial?.zoneId ?: defaultZone(all, zone)) }
    var productId by remember { mutableStateOf(initial?.productId ?: 0L) }
    var product by remember { mutableStateOf(initial?.product ?: "") }
    var form by remember { mutableStateOf(initial?.form ?: InputForm.GRANULAR) }
    var category by remember { mutableStateOf(initial?.category ?: "") }
    var rate by remember { mutableStateOf(initial?.rate?.takeIf { it > 0 }?.let { num(it, 3) } ?: "") }
    var unit by remember { mutableStateOf(initial?.rateUnit ?: "g/m²") }
    var npk by remember { mutableStateOf(initial?.npk ?: "") }
    var nKg by remember { mutableStateOf(initial?.nKg?.takeIf { it > 0 }?.let { num(it, 3) } ?: "") }
    var soil by remember { mutableStateOf(initial?.soil?.isNotBlank() ?: true) }
    var notes by remember { mutableStateOf(initial?.notes ?: "") }
    fun dbl(s: String) = parseNum(s)
    val ok = (kind != PlanKind.PGR || !end.isBefore(date)) && (rate.isBlank() || dbl(rate) != null) && (nKg.isBlank() || dbl(nKg) != null)
    val shared = remember(all.products, library) { visibleLibrary(all.products, library.items) }
    val choices = (all.products + shared).filter { p -> kind.categories.isEmpty() || InputCategory.of(p.category) in kind.categories }
    val picked = findProduct(all.products, library.items, productId)
    // Spring or autumn: first or second half of the season.
    val soilSide = if (date.isBefore(seasonStart(date, all.settings.latitude).plusMonths(6))) "spring" else "autumn"

    EntryDialog(if (initial == null) "Add to plan" else "Edit planned item", ok, onSave = {
        val cat = category.ifBlank { kind.defaultCategory?.name ?: "" }
        onSave(PlanItem(initial?.id ?: newId(), kind.name, date.toString(), if (kind == PlanKind.PGR) end.toString() else "", zoneId,
            if (kind == PlanKind.PGR) 0 else productId, if (kind == PlanKind.PGR) "" else product.trim(), form,
            if (kind == PlanKind.PGR) "" else cat, dbl(rate) ?: 0.0, unit, if (kind == PlanKind.FERT) npk.trim() else "",
            if (kind == PlanKind.FERT) dbl(nKg) ?: 0.0 else 0.0, if (kind == PlanKind.PRE_EM && soil) soilSide else "",
            notes.trim(), initial?.loggedId ?: 0))
    }, onDismiss = onDismiss) {
        Dropdown("Type", PlanKind.entries.filter { it != PlanKind.INPUT }, kind, { it.label }, {
            kind = it; category = it.defaultCategory?.name ?: ""
            if (it == PlanKind.WETTING) { form = InputForm.LIQUID; if (unit.startsWith("g")) unit = "mL/100 m²" }
        })
        DateField(if (kind == PlanKind.PGR) "Window opens" else "Planned date", date, { date = it })
        if (kind == PlanKind.PGR) {
            DateField("Window closes", end, { end = it })
            Text("Inside the window, the spray dates come from your GDD model and show on Home and the Calendar as usual.",
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        ZoneField(all, zoneId) { zoneId = it }
        if (kind != PlanKind.PGR) {
            if (choices.isNotEmpty()) ProductSearch(choices, picked, { p ->
                productId = p.id; product = p.name; form = p.form; category = p.category; npk = p.npk; unit = p.rateUnit
                val forN = if (kind == PlanKind.FERT) dbl(nKg)?.let { rateForN(it, p.npk) } else null
                rate = when { forN != null -> { unit = "g/m²"; num(forN, 3) }; p.rate > 0 -> num(p.rate, 3); else -> "" }
            }, { productId = 0L })
            OutlinedTextField(product, { product = it; if (picked != null && it != picked.name) productId = 0L },
                label = { Text("Product (optional)") }, singleLine = true, modifier = Modifier.fillMaxWidth())
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                NumberField("Rate", rate, { rate = it }, Modifier.weight(1f))
                Dropdown("Unit", rateUnits, unit, { it }, { unit = it }, Modifier.weight(1f))
            }
            if (kind == PlanKind.FERT) {
                OutlinedTextField(npk, { npk = it }, label = { Text("Analysis / NPK, e.g. 32-0-5") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                NumberField("Planned N", nKg, { nKg = it }, suffix = "kg N/100 m²",
                    supporting = "Used until you pick a product. With a product, its rate sets the N.")
                val fromRate = dbl(rate)?.let { r -> parseN(npk)?.let { n -> productKgPer100(r, unit, all.areaFor(zoneId))?.times(n / 100) } }
                if (fromRate != null) Text("This rate gives ${num(fromRate, 3)} kg N/100 m².", style = MaterialTheme.typography.bodySmall)
                else if (dbl(nKg) != null && parseN(npk) != null) TextButton(onClick = {
                    rateForN(dbl(nKg)!!, npk)?.let { rate = num(it, 3); unit = "g/m²" }
                }) { Text("Work out the rate for this N") }
            }
            if (kind == PlanKind.PRE_EM) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text("Follow soil temperature", style = MaterialTheme.typography.bodyLarge)
                        Text(if (soilSide == "spring") "Moves to when the soil averages 13°C, before summer grass germinates."
                            else "Moves to when the soil drops below 21°C, the winter grass window.",
                            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Switch(soil, { soil = it })
                }
            }
        }
        OutlinedTextField(notes, { notes = it }, label = { Text("Notes") }, modifier = Modifier.fillMaxWidth())
    }
}
