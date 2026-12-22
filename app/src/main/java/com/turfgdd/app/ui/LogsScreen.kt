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
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.compose.ui.unit.dp
import com.turfgdd.app.data.*
import com.turfgdd.app.gdd.Engine
import com.turfgdd.app.gdd.dues
import com.turfgdd.app.gdd.clamp01
import com.turfgdd.app.gdd.nBudget
import com.turfgdd.app.gdd.mowPlan
import com.turfgdd.app.gdd.targetHeight

/** Which dialog is open: tab index + entry id (null id = new entry). */
data class EditTarget(val tab: Int, val id: Long?, val zone: Long? = null)

@Composable
fun LogsScreen(data: AppData, all: AppData, zoneId: Long, engine: Engine, tab: Int, onTab: (Int) -> Unit, onEdit: (EditTarget) -> Unit, onReport: () -> Unit = {}, onLogPlan: (PlanItem) -> Unit = {}) {
    // logical ids: 0 Primo, 1 Mowing, 2 Inputs, 3 Water, 4 Products, 5 Calendar, 6 Planner
    val tabs = listOf(
        Triple(5, "Calendar", Icons.Filled.CalendarMonth), Triple(6, "Planner", Icons.Filled.Event), Triple(0, "PGR", Icons.Filled.Spa),
        Triple(1, "Mowing", Icons.Filled.ContentCut), Triple(2, "Inputs", Icons.Filled.Science),
        Triple(3, "Water", Icons.Filled.WaterDrop), Triple(4, "Products", Icons.Filled.Inventory2),
    )
    fun zl(id: Long) = if (all.showZoneNames) all.zoneName(id) else null
    var toDelete by remember { mutableStateOf<Pair<String, () -> Unit>?>(null) }
    var pq by remember { mutableStateOf("") }
    val library by Cloud.library.collectAsStateWithLifecycle()
    var libView by remember { mutableStateOf<Product?>(null) }
    val ctx = LocalContext.current
    fun copyToMine(p: Product) {
        Repo.update { d -> d.copy(products = d.products + p.copyOfLibrary()) }
        libView = null
        android.widget.Toast.makeText(ctx, "${p.name} copied to your products. Tap it there to change the rate or price.", android.widget.Toast.LENGTH_LONG).show()
    }
    libView?.let { p -> LibraryProductDialog(p, onCopy = { copyToMine(p) }, onDismiss = { libView = null }) }
    var shedOnly by remember { mutableStateOf(false) }
    // Product + true for "Bought more", false for "Stocktake".
    var stockEdit by remember { mutableStateOf<Pair<Product, Boolean>?>(null) }
    stockEdit?.let { (p, bought) ->
        val save: (Product) -> Unit = { np -> Repo.update { d -> d.copy(products = d.products.map { if (it.id == np.id) np else it }) }; stockEdit = null }
        if (bought) BoughtMoreDialog(p, save) { stockEdit = null }
        else StocktakeDialog(p, com.turfgdd.app.gdd.stockOf(p, all), save) { stockEdit = null }
    }
    Column(Modifier.fillMaxSize()) {
        ReportButton(onReport)
        PrimaryScrollableTabRow(selectedTabIndex = tabs.indexOfFirst { it.first == tab }.coerceAtLeast(0), edgePadding = 8.dp) {
            tabs.forEach { (id, t, ic) ->
                Tab(selected = tab == id, onClick = { onTab(id) }, text = { Text(t) }, icon = { Icon(ic, null) })
            }
        }
        if (tab == 5) { CalendarView(data, all, zoneId, engine, onLogPlan); return@Column }
        if (tab == 6) { PlannerView(data, all, zoneId, engine, onLogPlan); return@Column }
        val dates = rememberJobDates(all)
        Box(Modifier.fillMaxSize()) {
            LazyColumn(
                Modifier.fillMaxSize(),
                contentPadding = PaddingValues(16.dp, 12.dp, 16.dp, 160.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                when (tab) {
                    0 -> {
                        val list = data.primo.sortedByDescending { it.date }
                        if (list.isEmpty()) item { EmptyState(Icons.Filled.Spa, "No applications yet", "Tap + to log your PGR application and rate.") }
                        else {
                            item { PrimoSummary(data, engine) }
                            items(list, key = { it.id }) { p ->
                                val idx = list.indexOf(p)
                                val prev = list.getOrNull(idx + 1)
                                val interval = prev?.let { engine.forSettings(data.settings).gddBetween(it.date.toDate(), p.date.toDate().minusDays(1)) }
                                LogCard(
                                    Icons.Filled.Spa, p.date.toDate().pretty(),
                                    "${num(p.rateMlPer100m2)} mL/100 m² over ${num(p.areaM2)} m² · ${num(p.rateMlPer100m2 * p.areaM2 / 100, 1)} mL product",
                                    listOfNotNull(zl(p.zoneId), interval?.let { "${num(it, 0)} GDD after previous application" }, p.notes.ifBlank { null }).joinToString("\n").ifBlank { null },
                                    photos = p.photos,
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
                            item {
                                val guide = if (data.allAreas || !engine.hasWeather) null else {
                                    val z = all.zoneList().firstOrNull { it.id == zoneId } ?: all.currentZone()
                                    engine.mowPlan(data, targetHeight(all, z))
                                }
                                MowSummary(list, guide)
                            }
                            items(list, key = { it.id }) { m ->
                                LogCard(
                                    Icons.Filled.ContentCut, m.date.toDate().pretty(),
                                    "${num(m.heightMm)} mm" + if (m.catcher != null) " · " + com.turfgdd.app.gdd.Clip.fillText(m.catcher) else if (m.clippingsCollected) " · clippings collected" else " · clippings returned",
                                    listOfNotNull(zl(m.zoneId), m.notes.ifBlank { null }).joinToString(" · ").ifBlank { null },
                                    photos = m.photos,
                                    onClick = { onEdit(EditTarget(1, m.id)) },
                                    onDelete = { toDelete = "this mow" to { Repo.update { d -> d.copy(mows = d.mows.filter { it.id != m.id }) } } },
                                )
                            }
                        }
                    }
                    2 -> {
                        val list = data.inputs.sortedByDescending { it.date }
                        if (list.isEmpty()) item { EmptyState(Icons.Filled.Science, "No inputs logged", "Tap + to log fertiliser, wetting agents, herbicides and amendments, with optional reminders.") }
                        val active = dates.dues(engine.activeDues(data)).associateBy { it.due.entry.id }
                        if (list.isNotEmpty()) item { InputSummary(data, all, library.items, engine) }
                        items(list, key = { it.id }) { e ->
                            val due = active[e.id]
                            InputCard(e, due, engine, zl(e.zoneId), all, library.items,
                                onClick = { onEdit(EditTarget(2, e.id)) },
                                onDelete = { toDelete = "this entry" to { Repo.update { d -> d.copy(inputs = d.inputs.filter { it.id != e.id }) } } },
                                onToggleDone = { Repo.update { d -> d.copy(inputs = d.inputs.map { if (it.id == e.id) it.copy(reminderDone = !it.reminderDone) else it }) } },
                            )
                        }
                    }
                    4 -> {
                        val shed = com.turfgdd.app.gdd.shedList(all)
                        val only = shedOnly && shed.isNotEmpty()
                        val shared = if (only) emptyList() else visibleLibrary(all.products, library.items)
                        val list = if (only) searchProducts(shed.map { it.first }, pq).sortedBy { p -> shed.indexOfFirst { it.first.id == p.id } }
                            else searchProducts(all.products, pq)
                        val libList = searchProducts(shared, pq)
                        val total = all.products.size + shared.size
                        if (total > 0) item(key = "product-search") {
                            OutlinedTextField(pq, { pq = it }, placeholder = { Text("Search $total products") },
                                leadingIcon = { Icon(Icons.Filled.Search, null) }, singleLine = true, modifier = Modifier.fillMaxWidth())
                        }
                        if (shed.isNotEmpty()) item(key = "shed-filter") {
                            val low = shed.count { it.second.status != com.turfgdd.app.gdd.StockStatus.OK }
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                FilterChip(!only, { shedOnly = false }, label = { Text("All products") })
                                FilterChip(only, { shedOnly = true }, label = { Text("In the shed (${shed.size})") },
                                    leadingIcon = { Icon(Icons.Filled.Inventory2, null, Modifier.size(18.dp)) })
                                if (low > 0) Text("$low low", style = MaterialTheme.typography.labelMedium, color = Palette.danger)
                            }
                        }
                        if (total > 0 && list.isEmpty() && libList.isEmpty()) item { Text("No products match \"$pq\".", style = MaterialTheme.typography.bodyMedium) }
                        if (shared.isNotEmpty()) item(key = "mine-head") {
                            Text("My products (${all.products.size})", style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 4.dp))
                            if (all.products.isEmpty()) Text("You haven't added any of your own yet. Tap + to add one, or copy one from the shared library below.",
                                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        if (total == 0) item { EmptyState(Icons.Filled.Inventory2, "No products saved", "Save each product once with its NPK, usual rate and price. Then pick it when logging and the details fill in for you.") }
                        val showBrands = !only && list.any { it.brand.isNotBlank() }
                        (if (only) mapOf("" to list) else list.groupBy { it.brand.trim().ifBlank { "" } }).entries.forEach { (brandName, group) ->
                        if (showBrands) item(key = "brand-$brandName") {
                            Text(brandName.ifBlank { "No brand" }, style = MaterialTheme.typography.titleSmall,
                                color = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(start = 4.dp, top = 12.dp, bottom = 2.dp))
                        }
                        items(group, key = { it.id }) { p ->
                            val st = com.turfgdd.app.gdd.stockOf(p, all)
                            LogCard(
                                if (p.form == InputForm.LIQUID) Icons.Filled.Opacity else Icons.Filled.Grain, p.name,
                                listOfNotNull(InputCategory.of(p.category).label, p.npk.ifBlank { null }?.let { "NPK $it" }).joinToString(" · "),
                                listOfNotNull(
                                    p.rate.takeIf { it > 0 }?.let { "Usual rate ${num(it, 3)} ${p.rateUnit}" },
                                    p.price.takeIf { it > 0 && p.packSize > 0 }?.let { "$${num(it, 2)} per ${num(p.packSize)} ${p.packUnit}" },
                                    data.inputs.count { it.productId == p.id }.takeIf { it > 0 }?.let { "Used $it time${if (it == 1) "" else "s"}" },
                                ).joinToString(" · ").ifBlank { null },
                                onClick = { onEdit(EditTarget(4, p.id)) },
                                onDelete = { toDelete = "this product" to { Repo.update { d -> d.copy(products = d.products.filter { it.id != p.id }) } } },
                                tag = if (p.rateFromWebsite) "Check label" else null,
                                stock = st?.status,
                                bottom = {
                                    Row(Modifier.padding(top = 6.dp, end = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                                        Text(
                                            if (st != null) stockLine(p, st) + if (all.settings.pgrProductId == p.id) " · PGR" else "" else "Stock not tracked",
                                            style = MaterialTheme.typography.bodySmall, modifier = Modifier.weight(1f),
                                            color = when (st?.status) {
                                                com.turfgdd.app.gdd.StockStatus.OUT, com.turfgdd.app.gdd.StockStatus.LOW -> Palette.danger
                                                null -> MaterialTheme.colorScheme.onSurfaceVariant
                                                else -> MaterialTheme.colorScheme.onSurface
                                            },
                                        )
                                    }
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        if (st != null) AssistChip(onClick = { stockEdit = p to true }, label = { Text("Bought more") },
                                            leadingIcon = { Icon(Icons.Filled.Add, null, Modifier.size(18.dp)) })
                                        AssistChip(onClick = { stockEdit = p to false }, label = { Text(if (st != null) "Stocktake" else "Track stock") },
                                            leadingIcon = { Icon(Icons.Filled.Inventory2, null, Modifier.size(18.dp)) })
                                    }
                                },
                            )
                        }
                        }
                        if (libList.isNotEmpty()) item(key = "lib-head") {
                            Column(Modifier.padding(top = 12.dp)) {
                                Text("Shared library (${shared.size})", style = MaterialTheme.typography.titleMedium)
                                Text("Everyone using Turf Pilot sees these. Rates are from the brands' websites, so check the label. Copy one to change it.",
                                    style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                        val libBrands = libList.any { it.brand.isNotBlank() }
                        libList.groupBy { it.brand.trim() }.entries.forEach { (brandName, group) ->
                            if (libBrands) item(key = "lib-brand-$brandName") {
                                Text(brandName.ifBlank { "No brand" }, style = MaterialTheme.typography.titleSmall,
                                    color = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(start = 4.dp, top = 12.dp, bottom = 2.dp))
                            }
                            items(group, key = { "lib-${it.id}" }) { p ->
                                LogCard(
                                    if (p.form == InputForm.LIQUID) Icons.Filled.Opacity else Icons.Filled.Grain, p.name,
                                    listOfNotNull(InputCategory.of(p.category).label, p.npk.ifBlank { null }?.let { "NPK $it" }).joinToString(" · "),
                                    listOfNotNull(
                                        p.rate.takeIf { it > 0 }?.let { "Website rate ${num(it, 3)} ${p.rateUnit}" },
                                        p.price.takeIf { it > 0 && p.packSize > 0 }?.let { "$${num(it, 2)} per ${num(p.packSize)} ${p.packUnit}" },
                                    ).joinToString(" · ").ifBlank { null },
                                    onClick = { libView = p },
                                    onDelete = null,
                                    tag = "Library",
                                    onCopy = { copyToMine(p) },
                                )
                            }
                        }
                    }
                    else -> {
                        val list = data.water.sortedByDescending { it.date }
                        if (list.isEmpty()) item { EmptyState(Icons.Filled.WaterDrop, "No irrigation logged", "Log irrigation in mm so the water balance on the home screen is accurate. Rainfall is added automatically.") }
                        items(list, key = { it.id }) { w ->
                            val rain = engine.day(w.date.toDate()).rain
                            LogCard(Icons.Filled.WaterDrop, w.date.toDate().pretty(), "${num(w.mm)} mm irrigation" + (rain?.takeIf { it >= 0.5 }?.let { " · ${num(it, 0)} mm rain that day" } ?: ""),
                                listOfNotNull(zl(w.zoneId), w.notes.ifBlank { null }).joinToString(" · ").ifBlank { null },
                                photos = w.photos,
                                onClick = { onEdit(EditTarget(3, w.id)) },
                                onDelete = { toDelete = "this entry" to { Repo.update { d -> d.copy(water = d.water.filter { it.id != w.id }) } } })
                        }
                    }
                }
            }
            ExtendedFloatingActionButton(
                onClick = { onEdit(EditTarget(tab, null)) },
                icon = { Icon(Icons.Filled.Add, null) },
                text = { Text(when (tab) { 0 -> "Log PGR"; 1 -> "Log mow"; 2 -> "Log input"; 4 -> "Add product"; else -> "Log irrigation" }) },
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
    val ze = engine.forSettings(data.settings)
    val intervals = list.zipWithNext { a, b -> ze.gddBetween(a.date.toDate(), b.date.toDate().minusDays(1)) }
    SectionCard(container = MaterialTheme.colorScheme.secondaryContainer) {
        Text("Last 12 months", style = MaterialTheme.typography.labelLarge)
        Text("${thisSeason.size} applications · ${num(totalMl, 0)} mL product used", style = MaterialTheme.typography.titleMedium)
        if (intervals.isNotEmpty()) Text("Average interval ${num(intervals.average(), 0)} GDD (target ${num(data.settings.reapplyGdd)})",
            style = MaterialTheme.typography.bodySmall)
        @Suppress("UNUSED_VARIABLE") val y = year
    }
}

@Composable
private fun InputSummary(data: AppData, all: AppData, library: List<Product>, engine: Engine) {
    val nb = engine.nBudget(data)
    val yearAgo = engine.today.minusDays(365)
    val spend = data.inputs.filter { it.date.toDate().isAfter(yearAgo) }.sumOf { e ->
        com.turfgdd.app.gdd.inputCost(e, findProduct(all.products, library, e.productId), all.areaFor(e.zoneId)) ?: 0.0
    } + if (data.settings.primoPricePerL > 0) data.primo.filter { it.date.toDate().isAfter(yearAgo) }
        .sumOf { it.rateMlPer100m2 * it.areaM2 / 100 / 1000 * data.settings.primoPricePerL } else 0.0
    SectionCard(container = MaterialTheme.colorScheme.secondaryContainer) {
        Text("This season", style = MaterialTheme.typography.labelLarge)
        Text("${num(nb.applied, 2)} of ${num(nb.target, 2)} kg N/100 m² · ${nb.status}", style = MaterialTheme.typography.titleMedium)
        if (spend > 0) Text("Spend in the last 12 months: $${num(spend, 2)}", style = MaterialTheme.typography.bodySmall)
        if (nb.missingNpk > 0) Text("${nb.missingNpk} fertiliser entr${if (nb.missingNpk == 1) "y has" else "ies have"} no NPK, so ${if (nb.missingNpk == 1) "it isn't" else "they aren't"} counted",
            style = MaterialTheme.typography.bodySmall)
    }
}

@Composable
private fun MowSummary(list: List<MowEntry>, guide: com.turfgdd.app.gdd.MowPlan?) {
    val last30 = list.filter { it.date.toDate().isAfter(java.time.LocalDate.now().minusDays(30)) }
    SectionCard(container = MaterialTheme.colorScheme.secondaryContainer) {
        Text("Last 30 days", style = MaterialTheme.typography.labelLarge)
        Text("${last30.size} mows" + (last30.takeIf { it.isNotEmpty() }?.let { " · avg height ${num(it.map { m -> m.heightMm }.average(), 1)} mm" } ?: ""),
            style = MaterialTheme.typography.titleMedium)
        if (list.size >= 2) {
            val gaps = list.zipWithNext { a, b -> java.time.temporal.ChronoUnit.DAYS.between(b.date.toDate(), a.date.toDate()) }.take(10)
            Text("Typical gap ${num(gaps.average(), 1)} days between mows", style = MaterialTheme.typography.bodySmall)
        }
        if (guide != null) {
            val freq = com.turfgdd.app.gdd.mowFrequencyText(guide.intervalDays)
            Text("Guide right now: $freq at ${num(guide.targetMm, 0)} mm" +
                (guide.intervalDays?.takeIf { it <= 21 }?.let { " (a gap of about ${num(it, 0)} days)" } ?: ""),
                style = MaterialTheme.typography.bodySmall)
        }
    }
}

@Composable
private fun LogCard(icon: ImageVector, title: String, line: String, extra: String?, onClick: () -> Unit, onDelete: (() -> Unit)?,
                    trailing: (@Composable () -> Unit)? = null, photos: List<String> = emptyList(),
                    bottom: (@Composable ColumnScope.() -> Unit)? = null, tag: String? = null, onCopy: (() -> Unit)? = null,
                    stock: com.turfgdd.app.gdd.StockStatus? = null) {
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
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(title, style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f, fill = false))
                        if (tag != null) ProductTag(tag)
                        StockTag(stock)
                    }
                    Text(line, style = MaterialTheme.typography.bodyMedium)
                    if (extra != null) Text(extra, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                trailing?.invoke()
                if (onDelete != null) IconButton(onClick = onDelete) { Icon(Icons.Filled.DeleteOutline, "Delete", tint = MaterialTheme.colorScheme.onSurfaceVariant) }
                else if (onCopy != null) IconButton(onClick = onCopy) { Icon(Icons.Filled.ContentCopy, "Copy to my products", tint = MaterialTheme.colorScheme.onSurfaceVariant) }
            }
            if (photos.isNotEmpty()) { Spacer(Modifier.height(8.dp)); PhotoStrip(photos) }
            bottom?.invoke(this)
        }
    }
}

@Composable
private fun InputCard(e: InputEntry, onCard: com.turfgdd.app.gdd.CardDue?, engine: Engine, zoneLabel: String?, all: AppData, library: List<Product>,
                      onClick: () -> Unit, onDelete: () -> Unit, onToggleDone: () -> Unit) {
    val cat = InputCategory.of(e.category)
    val n = com.turfgdd.app.gdd.nPer100(e, all.areaFor(e.zoneId))
    val cost = com.turfgdd.app.gdd.inputCost(e, findProduct(all.products, library, e.productId), all.areaFor(e.zoneId))
    LogCard(
        if (e.form == InputForm.LIQUID) Icons.Filled.Opacity else Icons.Filled.Grain,
        e.product,
        "${e.date.toDate().pretty()} · ${num(e.rate, 3)} ${e.rateUnit} · ${e.form.lowercase()}",
        listOfNotNull(zoneLabel, cat.label, e.npk.ifBlank { null }?.let { "NPK $it" }, n?.let { "${num(it, 3)} kg N/100 m²" },
            cost?.let { "$${num(it, 2)}" }, e.notes.ifBlank { null }).joinToString(" · "),
        onClick, onDelete, photos = e.photos,
        bottom = {
            if (onCard != null) {
                Spacer(Modifier.height(8.dp))
                val due = onCard.due
                val date = onCard.date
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
                            (if (date == null) "" else if (overdue) "Due now · " else "${if (onCard.moved) "Moved to" else if (onCard.skipped) "Skipped this time, next" else "Next:"} ${date.pretty()} (${relDays(date, engine.today)}) · ") + due.basis,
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
