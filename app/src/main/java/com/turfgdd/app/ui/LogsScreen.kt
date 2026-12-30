package com.turfgdd.app.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.compose.ui.unit.dp
import com.turfgdd.app.data.*
import com.turfgdd.app.gdd.Engine
import com.turfgdd.app.gdd.dues
import com.turfgdd.app.gdd.groupLogs
import com.turfgdd.app.gdd.clamp01
import com.turfgdd.app.gdd.nBudget
import com.turfgdd.app.gdd.mowPlan
import com.turfgdd.app.gdd.targetHeight

/** Which dialog is open: tab index + entry id (null id = new entry). */
data class EditTarget(val tab: Int, val id: Long?, val zone: Long? = null)

@Composable
fun LogsScreen(data: AppData, all: AppData, zoneId: Long, engine: Engine, tab: Int, onTab: (Int) -> Unit, onEdit: (EditTarget) -> Unit, onLogPlan: (PlanItem) -> Unit = {}, onPlanInput: (PlanItem?, java.time.LocalDate?) -> Unit = { _, _ -> }, onWork: (WorkForm) -> Unit = {}, onDeleteWork: (List<WorkEntry>, String) -> Unit = { _, _ -> }, onDone: (String, () -> Unit) -> Unit = { _, _ -> }) {
    // logical ids: 0 Primo, 1 Mowing, 2 Inputs, 3 Water, 4 Products, 5 Calendar, 6 Planner, 7 Lawn work
    val tabs = listOf(
        Triple(5, "Calendar", Icons.Filled.CalendarMonth), Triple(6, "Planner", Icons.Filled.Event), Triple(0, "PGR", Icons.Filled.Spa),
        Triple(1, "Mowing", Icons.Filled.ContentCut), Triple(2, "Inputs", Icons.Filled.Science),
        Triple(3, "Water", Icons.Filled.WaterDrop), Triple(7, "Lawn work", Icons.Filled.Layers), Triple(4, "Products", Icons.Filled.Inventory2),
    )
    fun zl(id: Long) = if (all.showZoneNames) all.zoneName(id) else null
    val wide = wideLayout()
    var picked by rememberSaveable(tab) { mutableStateOf<Long?>(null) } // wide screens: the log shown on the right
    fun open(id: Long) { if (wide) picked = id else onEdit(EditTarget(tab, id)) }
    fun deletePrimo(p: PrimoApp) { Repo.update { d -> d.copy(primo = d.primo.filter { it.id != p.id }) }
        onDone("PGR log deleted") { Repo.update { d -> if (d.primo.any { it.id == p.id }) d else d.copy(primo = d.primo + p) } } }
    fun deleteMow(m: MowEntry) { Repo.update { d -> d.copy(mows = d.mows.filter { it.id != m.id }) }
        onDone("Mow deleted") { Repo.update { d -> if (d.mows.any { it.id == m.id }) d else d.copy(mows = d.mows + m) } } }
    fun deleteInput(e: InputEntry) { Repo.update { d -> d.copy(inputs = d.inputs.filter { it.id != e.id }) }
        onDone("${e.product} deleted") { Repo.update { d -> if (d.inputs.any { it.id == e.id }) d else d.copy(inputs = d.inputs + e) } } }
    fun deleteWater(w: WaterEntry) { Repo.update { d -> d.copy(water = d.water.filter { it.id != w.id }) }
        onDone("Irrigation log deleted") { Repo.update { d -> if (d.water.any { it.id == w.id }) d else d.copy(water = d.water + w) } } }
    fun deleteProduct(p: Product) { Repo.update { d -> d.copy(products = d.products.filter { it.id != p.id }) }
        onDone("${p.name} deleted") { Repo.update { d -> if (d.products.any { it.id == p.id }) d else d.copy(products = d.products + p) } } }
    fun rain(date: String) = engine.day(date.toDate()).rain?.takeIf { it >= 0.5 }?.let { "${num(it, 0)} mm rain that day" }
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
        PrimaryScrollableTabRow(selectedTabIndex = tabs.indexOfFirst { it.first == tab }.coerceAtLeast(0), edgePadding = 8.dp, divider = {}) {
            tabs.forEach { (id, t, ic) ->
                Tab(selected = tab == id, onClick = { onTab(id) }, text = { Text(t) }, icon = { Icon(ic, null) })
            }
        }
        HorizontalDivider() // the row's own line stops at the last tab on a wide screen
        if (tab == 5) { CalendarView(data, all, zoneId, engine, onLogPlan, onPlanInput, onWork); return@Column }
        if (tab == 6) { PlannerView(data, all, zoneId, engine, onLogPlan, onPlanInput); return@Column }
        if (tab == 7) {
            val state = rememberLazyListState()
            Box(Modifier.fillMaxSize()) {
                WorkList(data, all, engine.today, state, onWork, onDeleteWork)
                ExtendedFloatingActionButton(expanded = expandedWhileReading(state), onClick = { onWork(WorkForm()) }, icon = { Icon(Icons.Filled.Add, null) },
                    text = { Text("Lawn work") }, modifier = Modifier.align(Alignment.BottomEnd).padding(16.dp))
            }
            return@Column
        }
        val dates = rememberJobDates(all)
        val listState = key(tab) { rememberLazyListState() }
        // The log on the right of a wide screen: the picked one, or the newest.
        val primo = data.primo.sortedByDescending { it.date }; val mows = data.mows.sortedByDescending { it.date }
        val inputs = data.inputs.sortedByDescending { it.date }; val waters = data.water.sortedByDescending { it.date }
        val gaps = remember(data, engine) { com.turfgdd.app.gdd.pgrIntervals(engine, data) }
        val active = dates.dues(engine.activeDues(data)).associateBy { it.due.entry.id }
        val products = if (tab == 4) searchProducts(all.products, pq) else emptyList()
        val ids = when (tab) { 0 -> primo.map { it.id }; 1 -> mows.map { it.id }; 2 -> inputs.map { it.id }; 4 -> products.map { it.id }; else -> waters.map { it.id } }
        val shown = if (!wide) null else picked?.takeIf { it in ids } ?: ids.firstOrNull()
        Row(Modifier.fillMaxSize()) {
        Box(Modifier.weight(1f).fillMaxHeight()) {
            LazyColumn(
                Modifier.fillMaxSize(),
                state = listState,
                contentPadding = PaddingValues(16.dp, 12.dp, if (shown == null) 16.dp else 8.dp, if (sideMenu()) 96.dp else 160.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                when (tab) {
                    0 -> {
                        if (primo.isEmpty()) item { EmptyState(Icons.Filled.Spa, "No applications yet", "Tap + to log your PGR application and rate.") }
                        else {
                            item { PrimoSummary(data, engine, gaps) }
                            items(groupLogs(primo, { it.date }), key = { it.key }) { g ->
                                DayCard(Icons.Filled.Spa, g.date.toDate().pretty(), g.items.map { p ->
                                    DayRow(p.id, zl(p.zoneId), "${num(p.rateMlPer100m2)} mL/100 m² over ${num(p.areaM2)} m² · ${num(p.rateMlPer100m2 * p.areaM2 / 100, 1)} mL product",
                                        listOfNotNull(com.turfgdd.app.gdd.intervalNote(gaps.by[p.id]), p.notes.ifBlank { null }).joinToString("\n"), p.photos, { open(p.id) }, { deletePrimo(p) })
                                }, shown)
                            }
                        }
                    }
                    1 -> {
                        if (mows.isEmpty()) item { EmptyState(Icons.Filled.ContentCut, "No mows logged", "Tap + to record when you mowed and the height of cut.") }
                        else {
                            item {
                                val guide = if (data.allAreas || !engine.hasWeather) null else {
                                    val z = all.zoneList().firstOrNull { it.id == zoneId } ?: all.currentZone()
                                    engine.mowPlan(data, targetHeight(all, z))
                                }
                                MowSummary(com.turfgdd.app.gdd.mowDays(data, engine.today), data.allAreas, guide)
                            }
                            items(groupLogs(mows, { it.date }), key = { it.key }) { g ->
                                DayCard(Icons.Filled.ContentCut, g.date.toDate().pretty(), g.items.map { m ->
                                    DayRow(m.id, zl(m.zoneId), "${num(m.heightMm)} mm · ${clippingsText(m)}", m.notes, m.photos, { open(m.id) }, { deleteMow(m) })
                                }, shown)
                            }
                        }
                    }
                    2 -> {
                        if (inputs.isEmpty()) item { EmptyState(Icons.Filled.Science, "No inputs logged", "Tap + to log fertiliser, wetting agents, herbicides and amendments, with optional reminders.") }
                        else item { InputSummary(data, all, library.items, engine) }
                        items(groupLogs(inputs, { it.date }, { it.product }), key = { it.key }) { g ->
                            DayCard(if (g.items[0].form == InputForm.LIQUID) Icons.Filled.Opacity else Icons.Filled.Grain, g.items[0].product, g.items.map { e ->
                                DayRow(e.id, zl(e.zoneId), "${num(e.rate, 3)} ${e.rateUnit} · ${e.form.lowercase()}", inputFacts(e, all, library.items), e.photos, { open(e.id) }, { deleteInput(e) })
                            }, shown, sub = g.date.toDate().pretty(), bottom = { Reminders(g.items, active, all, engine) })
                        }
                    }
                    4 -> {
                        val shed = com.turfgdd.app.gdd.shedList(all)
                        val only = shedOnly && shed.isNotEmpty()
                        val shared = if (only) emptyList() else visibleLibrary(all.products, library.items)
                        val list = if (only) searchProducts(shed.map { it.first }, pq).sortedBy { p -> shed.indexOfFirst { it.first.id == p.id } }
                            else products
                        val libList = searchProducts(shared, pq)
                        val total = all.products.size + shared.size
                        if (total > 0) item(key = "product-search") {
                            OutlinedTextField(pq, { pq = it }, placeholder = { Text("Search $total product${if (total == 1) "" else "s"}") },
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
                                onClick = { open(p.id) },
                                onDelete = if (wide) null else ({ deleteProduct(p) }),
                                on = shown == p.id,
                                tag = if (p.rateFromWebsite) "Check label" else null,
                                stock = st?.status,
                                bottom = {
                                    StockText(p, st, all)
                                    if (!wide) StockChips(st != null, { stockEdit = p to true }, { stockEdit = p to false })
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
                        if (waters.isEmpty()) item { EmptyState(Icons.Filled.WaterDrop, "No irrigation logged", "Log irrigation in mm so the water balance on the home screen is accurate. Rainfall is added automatically.") }
                        items(groupLogs(waters, { it.date }), key = { it.key }) { g ->
                            DayCard(Icons.Filled.WaterDrop, g.date.toDate().pretty(), g.items.map { w ->
                                DayRow(w.id, zl(w.zoneId), listOfNotNull("${num(w.mm)} mm irrigation", rain(w.date)).joinToString(" · "), w.notes, w.photos, { open(w.id) }, { deleteWater(w) })
                            }, shown)
                        }
                    }
                }
            }
            ExtendedFloatingActionButton(
                expanded = expandedWhileReading(listState), // only the + while scrolling down, so it covers less
                onClick = { onEdit(EditTarget(tab, null)) },
                icon = { Icon(Icons.Filled.Add, null) },
                text = { Text(when (tab) { 0 -> "Log PGR"; 1 -> "Log mow"; 2 -> "Log input"; 4 -> "Add product"; else -> "Log irrigation" }) },
                modifier = Modifier.align(Alignment.BottomEnd).padding(16.dp),
            )
        }
        if (shown != null) Column(Modifier.weight(1f).fillMaxHeight().verticalScroll(rememberScrollState()).padding(start = 8.dp, end = 16.dp, top = 12.dp, bottom = 24.dp)) {
            when (tab) {
                0 -> primo.first { it.id == shown }.let { p ->
                    LogDetail(Icons.Filled.Spa, p.date.toDate().pretty(), "PGR", listOf("Zone" to zl(p.zoneId), "Rate" to "${num(p.rateMlPer100m2)} mL/100 m²", "Area" to "${num(p.areaM2)} m²",
                        "Product used" to "${num(p.rateMlPer100m2 * p.areaM2 / 100, 1)} mL", "Interval" to com.turfgdd.app.gdd.intervalNote(gaps.by[p.id])), p.notes, p.photos, { onEdit(EditTarget(0, p.id)) }, { deletePrimo(p) })
                }
                1 -> mows.first { it.id == shown }.let { m ->
                    LogDetail(Icons.Filled.ContentCut, m.date.toDate().pretty(), "Mow", listOf("Zone" to zl(m.zoneId), "Height of cut" to "${num(m.heightMm)} mm",
                        "Clippings" to clippingsText(m).removePrefix("clippings ").replaceFirstChar { it.uppercase() }), m.notes, m.photos, { onEdit(EditTarget(1, m.id)) }, { deleteMow(m) })
                }
                2 -> inputs.first { it.id == shown }.let { e ->
                    val cost = com.turfgdd.app.gdd.inputCost(e, findProduct(all.products, library.items, e.productId), all.entryArea(e))
                    LogDetail(if (e.form == InputForm.LIQUID) Icons.Filled.Opacity else Icons.Filled.Grain, e.product, e.date.toDate().pretty(), listOf("Zone" to zl(e.zoneId),
                        "Type" to InputCategory.of(e.category).label, "Rate" to "${num(e.rate, 3)} ${e.rateUnit}", "Area" to "${num(all.entryArea(e))} m²", "NPK" to e.npk,
                        "Nitrogen" to com.turfgdd.app.gdd.nPer100(e, all.entryArea(e))?.let { "${num(it, 3)} kg N/100 m²" }, "Cost" to cost?.let { "$${num(it, 2)}" }),
                        e.notes, e.photos, { onEdit(EditTarget(2, e.id)) }, { deleteInput(e) }) { Reminders(listOf(e), active, all, engine) }
                }
                4 -> products.first { it.id == shown }.let { p ->
                    val st = com.turfgdd.app.gdd.stockOf(p, all); val used = all.inputs.count { it.productId == p.id }
                    LogDetail(if (p.form == InputForm.LIQUID) Icons.Filled.Opacity else Icons.Filled.Grain, p.name, p.brand, listOf("Type" to InputCategory.of(p.category).label, "NPK" to p.npk,
                        "Usual rate" to p.rate.takeIf { it > 0 }?.let { "${num(it, 3)} ${p.rateUnit}" }, "Price" to p.price.takeIf { it > 0 && p.packSize > 0 }?.let { "$${num(it, 2)} per ${num(p.packSize)} ${p.packUnit}" },
                        "Used" to if (used == 0) "Not yet" else "$used time${if (used == 1) "" else "s"}"), p.notes, emptyList(), { onEdit(EditTarget(4, p.id)) }, { deleteProduct(p) }) {
                        StockText(p, st, all)
                        StockChips(st != null, { stockEdit = p to true }, { stockEdit = p to false })
                    }
                }
                else -> waters.first { it.id == shown }.let { w ->
                    LogDetail(Icons.Filled.WaterDrop, w.date.toDate().pretty(), "Irrigation", listOf("Zone" to zl(w.zoneId), "Amount" to "${num(w.mm)} mm", "Rain" to rain(w.date)),
                        w.notes, w.photos, { onEdit(EditTarget(3, w.id)) }, { deleteWater(w) })
                }
            }
        }
        }
    }
}

private fun clippingsText(m: MowEntry) = m.catcher?.let { com.turfgdd.app.gdd.Clip.fillText(it) } ?: if (m.clippingsCollected) "clippings collected" else "clippings returned"

private fun inputFacts(e: InputEntry, all: AppData, library: List<Product>): String {
    val area = all.entryArea(e)
    return listOfNotNull(InputCategory.of(e.category).label, e.npk.ifBlank { null }?.let { "NPK $it" }, com.turfgdd.app.gdd.nPer100(e, area)?.let { "${num(it, 3)} kg N/100 m²" },
        com.turfgdd.app.gdd.inputCost(e, findProduct(all.products, library, e.productId), area)?.let { "$${num(it, 2)}" }, e.notes.ifBlank { null }).joinToString(" · ")
}

/** True at the top of a list and while scrolling back up it. */
@Composable
private fun expandedWhileReading(state: LazyListState): Boolean {
    var last by remember(state) { mutableStateOf(0 to 0) }
    var up by remember(state) { mutableStateOf(true) }
    LaunchedEffect(state) {
        snapshotFlow { state.firstVisibleItemIndex to state.firstVisibleItemScrollOffset }.collect { now ->
            if (now != last) { up = now.first < last.first || (now.first == last.first && now.second < last.second); last = now }
        }
    }
    return up || (state.firstVisibleItemIndex == 0 && state.firstVisibleItemScrollOffset < 40)
}

@Composable
private fun StockText(p: Product, st: com.turfgdd.app.gdd.StockInfo?, all: AppData) {
    Text(if (st != null) stockLine(p, st) + (if (all.settings.pgrProductId == p.id) " · PGR" else "") else "Stock not tracked",
        style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 6.dp, end = 12.dp),
        color = when (st?.status) {
            com.turfgdd.app.gdd.StockStatus.OUT, com.turfgdd.app.gdd.StockStatus.LOW -> Palette.danger
            null -> MaterialTheme.colorScheme.onSurfaceVariant
            else -> MaterialTheme.colorScheme.onSurface
        })
}

@Composable
private fun StockChips(tracked: Boolean, onBought: () -> Unit, onCount: () -> Unit) {
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        if (tracked) AssistChip(onClick = onBought, label = { Text("Bought more") }, leadingIcon = { Icon(Icons.Filled.Add, null, Modifier.size(18.dp)) })
        AssistChip(onClick = onCount, label = { Text(if (tracked) "Stocktake" else "Track stock") }, leadingIcon = { Icon(Icons.Filled.Inventory2, null, Modifier.size(18.dp)) })
    }
}

@Composable
private fun PrimoSummary(data: AppData, engine: Engine, gaps: com.turfgdd.app.gdd.PgrIntervals) {
    val list = data.primo.sortedBy { it.date }
    val year = engine.today.year
    val thisSeason = list.filter { it.date.toDate().isAfter(engine.today.minusDays(365)) }
    val totalMl = thisSeason.sumOf { it.rateMlPer100m2 * it.areaM2 / 100 }
    SectionCard(container = MaterialTheme.colorScheme.secondaryContainer) {
        Text("Last 12 months", style = MaterialTheme.typography.labelLarge)
        Text("${thisSeason.size} applications · ${num(totalMl, 0)} mL product used", style = MaterialTheme.typography.titleMedium)
        if (gaps.all.isNotEmpty()) Text("Average interval ${num(gaps.all.average(), 0)} GDD" + (gaps.target?.let { " (target ${num(it)})" } ?: ""),
            style = MaterialTheme.typography.bodySmall)
        @Suppress("UNUSED_VARIABLE") val y = year
    }
}

@Composable
private fun InputSummary(data: AppData, all: AppData, library: List<Product>, engine: Engine) {
    val nb = engine.nBudget(data)
    val yearAgo = engine.today.minusDays(365)
    val spend = data.inputs.filter { it.date.toDate().isAfter(yearAgo) }.sumOf { e ->
        com.turfgdd.app.gdd.inputCost(e, findProduct(all.products, library, e.productId), all.entryArea(e)) ?: 0.0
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
private fun MowSummary(m: com.turfgdd.app.gdd.MowDays, allAreas: Boolean, guide: com.turfgdd.app.gdd.MowPlan?) {
    SectionCard(container = MaterialTheme.colorScheme.secondaryContainer) {
        Text("Last 30 days", style = MaterialTheme.typography.labelLarge)
        Text(if (m.height == null) "No mows" else "Mowed on ${m.days} day${if (m.days == 1) "" else "s"} · avg height ${num(m.height, 1)} mm",
            style = MaterialTheme.typography.titleMedium)
        if (m.gap != null) Text("Typical gap ${num(m.gap, 1)} days between mows" + if (allAreas) " of a zone" else "", style = MaterialTheme.typography.bodySmall)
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
                    photos: List<String> = emptyList(),
                    bottom: (@Composable ColumnScope.() -> Unit)? = null, tag: String? = null, onCopy: (() -> Unit)? = null,
                    stock: com.turfgdd.app.gdd.StockStatus? = null, on: Boolean = false) {
    Card(
        Modifier.fillMaxWidth().clickable(onClick = onClick),
        border = if (on) BorderStroke(2.dp, MaterialTheme.colorScheme.primary) else null,
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = if (on) MaterialTheme.colorScheme.secondaryContainer else MaterialTheme.colorScheme.surfaceContainerLow),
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
                if (onDelete != null) IconButton(onClick = onDelete) { Icon(Icons.Filled.DeleteOutline, "Delete", tint = MaterialTheme.colorScheme.onSurfaceVariant) }
                else if (onCopy != null) IconButton(onClick = onCopy) { Icon(Icons.Filled.ContentCopy, "Copy to my products", tint = MaterialTheme.colorScheme.onSurfaceVariant) }
            }
            if (photos.isNotEmpty()) { Spacer(Modifier.height(8.dp)); PhotoStrip(photos) }
            bottom?.invoke(this)
        }
    }
}

/** One log on a [DayCard]: a tap opens it. */
private class DayRow(val id: Long, val zone: String?, val line: String, val extra: String, val photos: List<String>, val onClick: () -> Unit, val onDelete: () -> Unit)

/** Everything logged on one day in one card. [shown] = the log open on the right of a wide screen, which also has its Delete. */
@Composable
private fun DayCard(icon: ImageVector, title: String, rows: List<DayRow>, shown: Long?, sub: String? = null, bottom: (@Composable ColumnScope.() -> Unit)? = null) {
    val wide = shown != null
    val sep = if (rows.any { '\n' in it.extra }) "\n" else " · "
    if (rows.size == 1) {
        val r = rows[0]
        LogCard(icon, title, listOfNotNull(sub, r.line).joinToString(" · "), listOfNotNull(r.zone, r.extra.ifBlank { null }).joinToString(sep).ifBlank { null },
            r.onClick, if (wide) null else r.onDelete, photos = r.photos, bottom = bottom, on = shown == r.id)
        return
    }
    val same = rows.all { it.line == rows[0].line }
    Card(Modifier.fillMaxWidth(), shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow)) {
        Column(Modifier.padding(start = 16.dp, top = 12.dp, bottom = 8.dp, end = 4.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                LogIcon(icon)
                Spacer(Modifier.width(12.dp))
                Column(Modifier.weight(1f)) {
                    Text(title, style = MaterialTheme.typography.titleSmall)
                    listOfNotNull(sub, rows[0].line.takeIf { same }).takeIf { it.isNotEmpty() }?.let { Text(it.joinToString(" · "), style = MaterialTheme.typography.bodyMedium) }
                }
            }
            if (wide && same && rows.all { it.extra.isBlank() && it.photos.isEmpty() }) FlowRow(Modifier.padding(start = 48.dp, top = 4.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                rows.forEach { r -> FilterChip(selected = shown == r.id, onClick = r.onClick, label = { Text(r.zone ?: title) }) }
            } else {
                Spacer(Modifier.height(6.dp))
                rows.forEach { r ->
                    HorizontalDivider(Modifier.padding(start = 48.dp, end = 12.dp), color = MaterialTheme.colorScheme.outlineVariant)
                    Row(Modifier.fillMaxWidth().padding(end = if (wide) 12.dp else 0.dp).clip(RoundedCornerShape(12.dp))
                        .background(if (shown == r.id) MaterialTheme.colorScheme.secondaryContainer else androidx.compose.ui.graphics.Color.Transparent)
                        .clickable(onClick = r.onClick).heightIn(min = 48.dp).padding(start = 48.dp), verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f).padding(vertical = 8.dp)) {
                            Text(r.zone ?: title, style = MaterialTheme.typography.titleSmall)
                            if (!same) Text(r.line, style = MaterialTheme.typography.bodyMedium)
                            if (r.extra.isNotBlank()) Text(r.extra, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            if (r.photos.isNotEmpty()) PhotoStrip(r.photos, 56.dp)
                        }
                        if (!wide) IconButton(onClick = r.onDelete) { Icon(Icons.Filled.DeleteOutline, "Delete ${r.zone ?: title}", tint = MaterialTheme.colorScheme.onSurfaceVariant) }
                    }
                }
            }
            bottom?.invoke(this)
        }
    }
}

@Composable
internal fun LogIcon(icon: ImageVector) {
    Surface(shape = RoundedCornerShape(12.dp), color = MaterialTheme.colorScheme.primaryContainer) {
        Icon(icon, null, Modifier.padding(8.dp).size(20.dp), tint = MaterialTheme.colorScheme.onPrimaryContainer)
    }
}

/** The right side of Logs on a wide screen: one log in full. Rows without a value are left out. */
@Composable
private fun LogDetail(icon: ImageVector, title: String, sub: String, rows: List<Pair<String, String?>>, notes: String, photos: List<String>,
                      onEdit: () -> Unit, onDelete: () -> Unit, extra: (@Composable ColumnScope.() -> Unit)? = null) {
    val muted = MaterialTheme.colorScheme.onSurfaceVariant
    Card(Modifier.fillMaxWidth(), shape = RoundedCornerShape(24.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow)) {
        Column(Modifier.padding(20.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                LogIcon(icon)
                Spacer(Modifier.width(12.dp))
                Column {
                    Text(title, style = MaterialTheme.typography.titleLarge)
                    if (sub.isNotBlank()) Text(sub, style = MaterialTheme.typography.bodyMedium, color = muted)
                }
            }
            Spacer(Modifier.height(12.dp))
            rows.filter { !it.second.isNullOrBlank() }.forEach { (k, v) ->
                HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                Row(Modifier.padding(vertical = 10.dp)) {
                    Text(k, Modifier.width(130.dp), style = MaterialTheme.typography.bodyMedium, color = muted)
                    Text(v!!, style = MaterialTheme.typography.bodyMedium, fontWeight = androidx.compose.ui.text.font.FontWeight.Medium)
                }
            }
            if (notes.isNotBlank()) {
                Text("Notes", style = MaterialTheme.typography.labelLarge, color = muted, modifier = Modifier.padding(top = 8.dp))
                Text(notes, style = MaterialTheme.typography.bodyMedium)
            }
            if (photos.isNotEmpty()) { Spacer(Modifier.height(8.dp)); PhotoStrip(photos, 140.dp) }
            extra?.invoke(this)
            Row(Modifier.padding(top = 16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(onClick = onEdit) { Icon(Icons.Filled.Edit, null, Modifier.size(18.dp)); Spacer(Modifier.width(6.dp)); Text("Edit") }
                TextButton(onClick = onDelete, colors = ButtonDefaults.textButtonColors(contentColor = MaterialTheme.colorScheme.error)) {
                    Icon(Icons.Filled.DeleteOutline, null, Modifier.size(18.dp)); Spacer(Modifier.width(6.dp)); Text("Delete")
                }
            }
        }
    }
}

/** The reminders of one card. Zones due on the same day share a line. */
@Composable
private fun Reminders(items: List<InputEntry>, active: Map<Long, com.turfgdd.app.gdd.CardDue>, all: AppData, engine: Engine) {
    fun setDone(ids: List<Long>, done: Boolean) = Repo.update { d -> d.copy(inputs = d.inputs.map { if (it.id in ids) it.copy(reminderDone = done) else it }) }
    val muted = MaterialTheme.colorScheme.onSurfaceVariant
    items.mapNotNull { active[it.id] }.groupBy { listOf(it.date, it.moved, it.skipped, it.due.basis) }.values.forEach { l ->
        val on = l[0]; val due = on.due; val date = on.date
        val overdue = date != null && !date.isAfter(engine.today)
        // The zones still due, unless the card already says so.
        val zones = l.flatMap { it.due.zones }.takeIf { it.isNotEmpty() }?.let { com.turfgdd.app.gdd.dueZones(all, it) }
            ?.takeIf { items.size > 1 || it != all.zoneName(items[0].zoneId) }
        Row(Modifier.padding(top = 8.dp, end = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                LinearProgressIndicator(progress = { clamp01(due.progress).toFloat() }, modifier = Modifier.fillMaxWidth(),
                    color = if (overdue) Palette.danger else MaterialTheme.colorScheme.primary)
                Spacer(Modifier.height(4.dp))
                Text((if (zones != null) "$zones · " else "") +
                    (if (date == null) "" else if (overdue) "Due now · " else "${if (on.moved) "Moved to" else if (on.skipped) "Skipped this time, next" else "Next:"} ${date.pretty()} (${relDays(date, engine.today)}) · ") + due.basis,
                    style = MaterialTheme.typography.labelSmall, color = if (overdue) Palette.danger else muted)
            }
            TextButton(onClick = { setDone(l.map { it.due.entry.id }, true) }) { Text("Dismiss") }
        }
    }
    val off = items.filter { it.reminderDone && it.id !in active }.map { it.id }
    if (off.isNotEmpty()) Row(Modifier.padding(end = 12.dp), verticalAlignment = Alignment.CenterVertically) {
        Text("Reminder dismissed", style = MaterialTheme.typography.labelSmall, modifier = Modifier.weight(1f), color = muted)
        TextButton(onClick = { setDone(off, false) }) { Text("Restore") }
    }
}
