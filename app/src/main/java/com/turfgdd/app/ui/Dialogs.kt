package com.turfgdd.app.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Warning
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.turfgdd.app.data.*
import com.turfgdd.app.gdd.stocktake
import java.time.LocalDate

@Composable
fun <T> Dropdown(label: String, options: List<T>, selected: T, display: (T) -> String, onSelect: (T) -> Unit, modifier: Modifier = Modifier) {
    var expanded by remember { mutableStateOf(false) }
    ExposedDropdownMenuBox(expanded = expanded, onExpandedChange = { expanded = it }, modifier = modifier) {
        OutlinedTextField(
            value = display(selected), onValueChange = {}, readOnly = true, label = { Text(label) },
            trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded) },
            modifier = Modifier.menuAnchor(MenuAnchorType.PrimaryNotEditable).fillMaxWidth(),
        )
        ExposedDropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            options.forEach { o ->
                DropdownMenuItem(text = { Text(display(o)) }, onClick = { onSelect(o); expanded = false })
            }
        }
    }
}

@Composable
fun Segments(options: List<String>, selected: String, onSelect: (String) -> Unit, labels: (String) -> String = { it }) {
    SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
        options.forEachIndexed { i, o ->
            SegmentedButton(selected = o == selected, onClick = { onSelect(o) },
                shape = SegmentedButtonDefaults.itemShape(i, options.size)) { Text(labels(o)) }
        }
    }
}

@Composable
fun EntryDialog(title: String, canSave: Boolean, onSave: () -> Unit, onDismiss: () -> Unit, content: @Composable ColumnScope.() -> Unit) {
    var adding by remember { mutableIntStateOf(0) } // photos
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(title) },
        text = {
            CompositionLocalProvider(LocalPhotoBusy provides { adding += it }) {
                Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(10.dp), content = content)
            }
        },
        confirmButton = { Button(onClick = onSave, enabled = canSave && adding == 0) { Text(if (adding > 0) "Adding photo…" else "Save") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
        properties = FormDialog,
    )
}

internal fun String.d() = parseNum(this)

@Composable
fun ZoneField(all: AppData, zoneId: Long, onChange: (Long) -> Unit) {
    if (!all.multiZone) return
    // An old log of a deleted zone keeps that zone in the list.
    Dropdown("Zone", (listOf(ALL_ZONES) + all.zoneList().map { it.id } + zoneId).distinct(), zoneId, { all.zoneName(it) }, onChange)
}

fun defaultZone(all: AppData, zone: Long? = null) = if (!all.multiZone) ALL_ZONES else zone ?: all.currentZone().id

@Composable
fun PrimoDialog(initial: PrimoApp?, all: AppData, zone: Long?, settings: Settings, lastRate: Double?, onSave: (PrimoApp) -> Unit, onDismiss: () -> Unit) {
    var date by remember { mutableStateOf(initial?.date?.toDate() ?: LocalDate.now()) }
    var zoneId by remember { mutableStateOf(initial?.zoneId ?: defaultZone(all, zone)) }
    val defRate = initial?.rateMlPer100m2 ?: lastRate ?: settings.defaultRateMl.takeIf { it > 0 }
    var rate by remember { mutableStateOf(defRate?.let { num(it, 3) } ?: "") }
    var area by remember { mutableStateOf(num(initial?.areaM2 ?: all.areaFor(zoneId))) }
    var notes by remember { mutableStateOf(initial?.notes ?: "") }
    var photos by remember { mutableStateOf(initial?.photos ?: emptyList()) }
    val r = rate.d(); val a = area.d()
    val entryId = remember { initial?.id ?: newId() }
    EntryDialog(if (initial == null) "Log PGR" else "Edit application", r != null && r > 0 && a != null && a > 0,
        onSave = { onSave(PrimoApp(entryId, date.toString(), r!!, a!!, notes.trim(), zoneId, photos)) }, onDismiss = onDismiss) {
        DateField("Date applied", date, { date = it })
        if (initial == null) StressLogWarning(all, zoneId, date, com.turfgdd.app.gdd.Hold.PGR)
        ZoneField(all, zoneId) { zoneId = it; area = num(all.areaFor(it)) }
        NumberField("Rate", rate, { rate = it }, suffix = "mL / 100 m²")
        NumberField("Area treated", area, { area = it }, suffix = "m²")
        if (r != null && a != null && r > 0 && a > 0) {
            Surface(color = MaterialTheme.colorScheme.secondaryContainer, shape = MaterialTheme.shapes.medium) {
                Column(Modifier.padding(12.dp).fillMaxWidth()) {
                    val ml = r * a / 100.0
                    Text("Product needed: ${num(ml, 2)} mL", style = MaterialTheme.typography.titleSmall)
                    Text("= ${num(r / 10.0, 3)} L/ha · ${num(r / 10.0 * settings.primoConcGPerL, 1)} g a.i./ha (at ${num(settings.primoConcGPerL)} g/L)",
                        style = MaterialTheme.typography.bodySmall)
                    if (settings.primoPricePerL > 0) Text("Cost ≈ $${num(ml / 1000 * settings.primoPricePerL, 2)}", style = MaterialTheme.typography.bodySmall)
                }
            }
            val pgr = all.products.firstOrNull { it.id == all.settings.pgrProductId }
            if (pgr != null) {
                val entry = PrimoApp(entryId, date.toString(), r, a, zoneId = zoneId)
                StockAfterLine(pgr, all, all.copy(primo = all.primo.filter { it.id != entryId } + entry), "mL")
            }
        }
        OutlinedTextField(notes, { notes = it }, label = { Text("Notes (water volume, tank mix…)") }, modifier = Modifier.fillMaxWidth())
        PhotoEditor(photos) { photos = it }
        Text("Always check the product label for the registered rate for your turf and situation.",
            style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

/** [zones] = the zones a job on the Today card covers; it logs a mow for each unless the zone is changed. */
@Composable
fun MowDialog(initial: MowEntry?, all: AppData, zone: Long?, defaultHeight: Double, zones: List<Long> = emptyList(), onSave: (List<MowEntry>) -> Unit, onDismiss: () -> Unit) {
    var date by remember { mutableStateOf(initial?.date?.toDate() ?: LocalDate.now()) }
    var zoneId by remember { mutableStateOf(initial?.zoneId ?: defaultZone(all, zone)) }
    var height by remember { mutableStateOf(num(initial?.heightMm ?: defaultHeight)) }
    var clippings by remember { mutableStateOf(initial?.clippingsCollected ?: true) }
    var notes by remember { mutableStateOf(initial?.notes ?: "") }
    var photos by remember { mutableStateOf(initial?.photos ?: emptyList()) }
    var fills by remember { mutableStateOf<Map<Long, Double?>>(if (initial?.catcher != null) mapOf(initial.zoneId to initial.catcher) else emptyMap()) }
    val h = height.d()
    val job = initial == null && zones.size > 1 && zoneId == zone // a job on the Today card for several zones
    val each = if (job) zones else if (zoneId == ALL_ZONES && all.multiZone) all.zoneList().map { it.id } else listOf(zoneId)
    val ask = clippings && (all.settings.askCatcher || initial?.catcher != null)
    val filled = ask && each.any { fills[it] != null }
    EntryDialog(if (initial == null) "Log mow" else "Edit mow", h != null && h > 0,
        onSave = {
            // One log per zone when the zones have their own catcher fill.
            onSave(com.turfgdd.app.gdd.Clip.mowsFrom(MowEntry(initial?.id ?: newId(), date.toString(), h!!, clippings, notes.trim(), zoneId, photos),
                if (job || filled) each else listOf(zoneId), if (ask) fills else emptyMap(), initial?.catcherL ?: all.settings.catcherL, newId()))
        }, onDismiss = onDismiss) {
        DateField("Date mowed", date, { date = it })
        if (zones.size > 1 && zoneId == zone) JobZones(all, zones) { zoneId = ALL_ZONES }
        else ZoneField(all, zoneId) { zoneId = it }
        NumberField("Height of cut", height, { height = it }, suffix = "mm")
        run {
            val z = all.zoneList().firstOrNull { it.id == zoneId } ?: all.currentZone()
            val zs = if (all.multiZone) z.applyTo(all.settings) else all.settings
            val p = com.turfgdd.app.gdd.mowProfile(zs)
            Text("Suggested ${num(com.turfgdd.app.gdd.targetHeight(all, z), 0)} mm (${p.grass.lowercase()} guide ${p.rangeText}). " +
                "Take off no more than a third of the leaf at once.",
                style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Clippings collected", Modifier.weight(1f))
            Switch(clippings, { clippings = it })
        }
        if (ask) FillFields(all, each, fills) { fills = it }
        OutlinedTextField(notes, { notes = it }, label = { Text("Notes") }, modifier = Modifier.fillMaxWidth())
        PhotoEditor(photos) { photos = it }
    }
}

/** Bright amber banner shown whenever a rate comes from a brand's website (shared library products). [saved] = for a planned input: always shown. */
@Composable
fun LabelWarning(saved: Boolean = false) {
    Surface(
        Modifier.fillMaxWidth(), shape = RoundedCornerShape(12.dp), color = Color(0xFFFFE082), contentColor = Color(0xFF3E2700),
        border = BorderStroke(2.dp, Color(0xFFF9A825)),
    ) {
        Row(Modifier.padding(12.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Icon(Icons.Filled.Warning, null, tint = Color(0xFFB26A00), modifier = Modifier.size(24.dp))
            Column {
                Text(if (saved) "Check the rate on the product label before applying." else "Check the product label before applying.", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                Text(if (saved) "The rate here comes from your product list. The one on the product itself is the one to follow."
                    else "This rate is from the brand's website. The label rate is the one that applies to your turf and situation.",
                    style = MaterialTheme.typography.bodyMedium)
            }
        }
    }
}

/** Small coloured tag after a product name, e.g. "Library". */
@Composable
fun ProductTag(text: String) {
    Surface(shape = RoundedCornerShape(50), color = MaterialTheme.colorScheme.tertiaryContainer, contentColor = MaterialTheme.colorScheme.onTertiaryContainer) {
        Text(text, style = MaterialTheme.typography.labelSmall, modifier = Modifier.padding(horizontal = 7.dp, vertical = 1.dp))
    }
}

val rateUnits = listOf("g/m²", "kg/100 m²", "kg total", "mL/100 m²", "L/100 m²", "L total", "kg/ha", "L/ha")

/** An amount in kg or L, shown in g or mL under 1. The tiny bit extra makes a half round up on both apps. */
fun fmtAmount(qty: Double, measure: String): String =
    if (qty < 1) "${num(qty * 1000 + 1e-9, if (qty < 0.01) 1 else 0)} ${if (measure == "L") "mL" else "g"}"
    else "${num(qty + 1e-9, if (qty < 10) 2 else 1)} $measure"

/** Product needed per zone and in total, from the rate and zone areas. */
@Composable
fun NeededBox(need: com.turfgdd.app.gdd.ProductNeed) {
    Surface(color = MaterialTheme.colorScheme.secondaryContainer, shape = MaterialTheme.shapes.medium) {
        Column(Modifier.padding(12.dp).fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            if (need.rows.size == 1) {
                val z = need.rows[0]
                Text("Product needed for ${z.name} (${num(z.areaM2, 0)} m²): ${fmtAmount(z.qty, need.measure)}", style = MaterialTheme.typography.titleSmall)
            } else {
                Text("Product needed", style = MaterialTheme.typography.titleSmall)
                val costs = need.total.cost != null
                (need.rows + need.total).forEachIndexed { i, z ->
                    val total = i == need.rows.size
                    if (total) HorizontalDivider(color = MaterialTheme.colorScheme.outline)
                    val st = if (total) MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold) else MaterialTheme.typography.bodyMedium
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(z.name, style = st, modifier = Modifier.weight(1f))
                        Text("${num(z.areaM2, 0)} m²", style = st)
                        Text(fmtAmount(z.qty, need.measure), style = st, modifier = Modifier.widthIn(min = 64.dp), textAlign = TextAlign.End)
                        if (costs) Text("$${"%.2f".format(z.cost ?: 0.0)}", style = st, modifier = Modifier.widthIn(min = 56.dp), textAlign = TextAlign.End)
                    }
                }
            }
            need.packs?.let { p ->
                val size = num(need.packSize ?: 0.0)
                Text(if (p < 1) "≈ ${num(p, 2)} of a $size ${need.measure} pack" else "≈ ${num(p, 1)} packs of $size ${need.measure}",
                    style = MaterialTheme.typography.bodySmall)
            }
        }
    }
}

@Composable
private fun JobZones(all: AppData, zones: List<Long>, onChange: () -> Unit) = Row(verticalAlignment = Alignment.CenterVertically) {
    Text("Logs " + zones.joinToString(" and ") { all.zoneName(it) }, Modifier.weight(1f), style = MaterialTheme.typography.bodyMedium)
    TextButton(onClick = onChange) { Text("Change") }
}

/** [zones] = the zones a job on the Today card covers, when that is part of the lawn; it logs one entry for each unless the zone is changed. */
@Composable
fun InputDialog(initial: InputEntry?, all: AppData, zone: Long?, library: List<Product>, recentProducts: List<InputEntry>, onSave: (List<InputEntry>, Product?) -> Unit, onDismiss: () -> Unit, title: String? = null,
                zones: List<Long> = emptyList(), planned: Boolean = false) {
    var date by remember { mutableStateOf(initial?.date?.toDate() ?: LocalDate.now()) }
    var zoneId by remember { mutableStateOf(initial?.zoneId ?: defaultZone(all, zone)) }
    var productId by remember { mutableStateOf(initial?.productId ?: 0L) }
    var form by remember { mutableStateOf(initial?.form ?: InputForm.GRANULAR) }
    var category by remember { mutableStateOf(InputCategory.of(initial?.category ?: InputCategory.FERT_GRANULAR.name)) }
    var product by remember { mutableStateOf(initial?.product ?: "") }
    var rate by remember { mutableStateOf(initial?.rate?.takeIf { title == null || it > 0 }?.let { num(it, 3) } ?: "") }
    var unit by remember { mutableStateOf(initial?.rateUnit ?: "g/m²") }
    var npk by remember { mutableStateOf(initial?.npk ?: "") }
    var notes by remember { mutableStateOf(initial?.notes ?: "") }
    var mode by remember { mutableStateOf(initial?.reminderMode ?: ReminderMode.AUTO) }
    var interval by remember { mutableStateOf(initial?.intervalDays?.takeIf { it > 0 }?.toString() ?: "") }
    var photos by remember { mutableStateOf(initial?.photos ?: emptyList()) }
    var saveToLibrary by remember { mutableStateOf(false) }
    val entryId = remember { initial?.id ?: newId() }
    val r = rate.d()
    val iv = interval.toIntOrNull()
    val ok = product.isNotBlank() && r != null && r >= 0 && (mode != ReminderMode.MANUAL || (iv != null && iv > 0))
    val shared = remember(all.products, library) { visibleLibrary(all.products, library) }
    val choices = all.products + shared
    val libProduct = findProduct(all.products, library, productId)
    val isShared = libProduct != null && all.products.none { it.id == libProduct.id }
    val job = zones.size > 1 && zoneId == zone
    // An edited log keeps the area it was made with, unless it moves to another zone.
    val kept = initial?.areaM2?.takeIf { a -> a > 0 && !job && zoneId == initial.zoneId && all.inputs.any { it.id == initial.id } }
    val area = kept ?: (if (job) zones else listOf(zoneId)).sumOf { all.areaFor(it) }
    val sharedIds = remember(all.products, library) { library.map { it.id }.toSet() - all.products.map { it.id }.toSet() }
    EntryDialog(title ?: if (initial == null) "Log fertiliser / amendment" else "Edit entry", ok,
        onSave = {
            val newProd = if (saveToLibrary && libProduct == null)
                Product(newId(), product.trim(), form, category.name, npk.trim(), r!!, unit, reminderMode = mode, intervalDays = iv ?: 0)
            else null
            val e = InputEntry(entryId, date.toString(), form, category.name, product.trim(), r!!, unit,
                npk.trim(), notes.trim(), mode, iv ?: 0, initial?.reminderDone ?: false, zoneId, photos,
                newProd?.id ?: productId, area)
            onSave(if (job) com.turfgdd.app.gdd.inputsFrom(all, e, zones) else listOf(e), newProd)
        }, onDismiss = onDismiss) {
        fun fillFrom(p: Product) {
            productId = p.id; product = p.name; form = p.form; category = InputCategory.of(p.category)
            rate = if (p.rate > 0) num(p.rate, 3) else "" // never the last product's rate
            unit = p.rateUnit; npk = p.npk; mode = p.reminderMode; interval = p.intervalDays.takeIf { it > 0 }?.toString() ?: ""
        }
        if (choices.isNotEmpty()) {
            ProductSearch(choices, libProduct, { fillFrom(it) }, { productId = 0L }, sharedIds)
            if (!planned && libProduct != null && (isShared || libProduct.rateFromWebsite)) LabelWarning()
        } else {
            Text("Your product library is empty. Add products in Logs > Products to pick them here.",
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        if (planned) LabelWarning(saved = true)
        if (choices.isEmpty() && initial == null && recentProducts.isNotEmpty()) {
            Text("Repeat a previous product", style = MaterialTheme.typography.labelMedium)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                recentProducts.take(6).forEach { p ->
                    AssistChip(onClick = {
                        product = p.product; form = p.form; category = InputCategory.of(p.category); rate = num(p.rate, 3)
                        unit = p.rateUnit; npk = p.npk; mode = p.reminderMode; interval = p.intervalDays.takeIf { it > 0 }?.toString() ?: ""
                    }, label = { Text(p.product) })
                }
            }
        }
        DateField("Date applied", date, { date = it })
        if (initial == null) StressLogWarning(all, zoneId, date, com.turfgdd.app.gdd.Stress.holdOf(category.name, form))
        if (job) JobZones(all, zones) { zoneId = ALL_ZONES } else ZoneField(all, zoneId) { zoneId = it }
        Segments(InputForm.all, form, { form = it; if (it == InputForm.LIQUID && unit.startsWith("g")) unit = "mL/100 m²" })
        Dropdown("Type", InputCategory.entries.toList(), category, { it.label }, { category = it })
        OutlinedTextField(product, { product = it; if (libProduct != null && it != libProduct.name) productId = 0L },
            label = { Text("Product name") }, singleLine = true, modifier = Modifier.fillMaxWidth())
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            NumberField("Rate", rate, { rate = it }, Modifier.weight(1f))
            Dropdown("Unit", rateUnits, unit, { it }, { unit = it }, Modifier.weight(1f))
        }
        OutlinedTextField(npk, { npk = it }, label = { Text("Analysis / NPK, e.g. 32-0-5") }, singleLine = true, modifier = Modifier.fillMaxWidth(),
            supportingText = {
                val n = com.turfgdd.app.gdd.parseN(npk)
                val per = if (r != null) com.turfgdd.app.gdd.productKgPer100(r, unit, area) else null
                if (n != null && per != null) Text("≈ ${num(per * n / 100, 3)} kg N per 100 m²" + if (form == InputForm.LIQUID) " (assumes ~1 kg/L)" else "")
                else if (category == InputCategory.FERT_GRANULAR || category == InputCategory.FERT_LIQUID) Text("Add the N figure to count it in your nitrogen budget")
            })
        if (r != null) {
            val need = when {
                kept != null -> listOf(Zone(zoneId, all.zoneName(zoneId), kept))
                zoneId == ALL_ZONES && !job -> all.zoneList()
                else -> (if (job) zones else listOf(zoneId)).map { Zone(it, all.zoneName(it), all.areaFor(it)) }
            }
            com.turfgdd.app.gdd.productNeeded(r, unit, need, libProduct)?.let { NeededBox(it) }
            val own = all.products.firstOrNull { it.id == productId }
            if (own != null) {
                val e = InputEntry(entryId, date.toString(), form, category.name, product, r, unit, zoneId = zoneId, productId = own.id, areaM2 = area)
                StockAfterLine(own, all, all.copy(inputs = all.inputs.filter { it.id != entryId } + e), unit)
            }
        }
        if (libProduct != null && r != null) {
            val e = InputEntry(0, "", form, category.name, product, r, unit)
            com.turfgdd.app.gdd.inputCost(e, libProduct, area)?.let {
                Text("Cost ≈ $${num(it, 2)}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary)
            }
        }
        OutlinedTextField(notes, { notes = it }, label = { Text("Notes") }, modifier = Modifier.fillMaxWidth())
        PhotoEditor(photos) { photos = it }
        HorizontalDivider()
        Text("Reminder to reapply", style = MaterialTheme.typography.titleSmall)
        Segments(listOf(ReminderMode.NONE, ReminderMode.MANUAL, ReminderMode.AUTO), mode, { mode = it }) {
            when (it) { ReminderMode.NONE -> "None"; ReminderMode.MANUAL -> "Manual"; else -> "Auto" }
        }
        when (mode) {
            ReminderMode.MANUAL -> NumberField("Remind me after", interval, { interval = it.filter { c -> c.isDigit() } }, suffix = "days", decimal = false)
            ReminderMode.AUTO -> {
                Text(category.why, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text("Auto mode uses your local temperatures: in hot weather the reminder comes sooner, in cool weather later.",
                    style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                NumberField("Max days (optional override)", interval, { interval = it.filter { c -> c.isDigit() } },
                    suffix = "days", decimal = false, supporting = "Leave blank for ${category.autoMaxDays} days")
            }
        }
        if (libProduct == null && initial == null) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Checkbox(saveToLibrary, { saveToLibrary = it })
                Text("Save to my products", style = MaterialTheme.typography.bodyMedium)
            }
        }
    }
}

@Composable
fun WaterDialog(initial: WaterEntry?, all: AppData, zone: Long?, onSave: (WaterEntry) -> Unit, onDismiss: () -> Unit) {
    var date by remember { mutableStateOf(initial?.date?.toDate() ?: LocalDate.now()) }
    var zoneId by remember { mutableStateOf(initial?.zoneId ?: defaultZone(all, zone)) }
    var mm by remember { mutableStateOf(initial?.mm?.let { num(it) } ?: "") }
    var notes by remember { mutableStateOf(initial?.notes ?: "") }
    var photos by remember { mutableStateOf(initial?.photos ?: emptyList()) }
    val v = mm.d()
    EntryDialog(if (initial == null) "Log irrigation" else "Edit irrigation", v != null && v > 0,
        onSave = { onSave(WaterEntry(initial?.id ?: newId(), date.toString(), v!!, notes.trim(), zoneId, photos,
            initial?.areaM2?.takeIf { it > 0 && zoneId == initial.zoneId } ?: all.areaFor(zoneId))) }, onDismiss = onDismiss) {
        DateField("Date", date, { date = it })
        ZoneField(all, zoneId) { zoneId = it }
        NumberField("Amount applied", mm, { mm = it }, suffix = "mm",
            supporting = "Tip: put a few tuna cans out while watering to measure mm")
        OutlinedTextField(notes, { notes = it }, label = { Text("Notes") }, modifier = Modifier.fillMaxWidth())
        PhotoEditor(photos) { photos = it }
    }
}

@Composable
fun ProductDialog(initial: Product?, all: AppData, onSave: (Product, Boolean) -> Unit, onDismiss: () -> Unit) {
    var name by remember { mutableStateOf(initial?.name ?: "") }
    var brand by remember { mutableStateOf(initial?.brand ?: "") }
    var form by remember { mutableStateOf(initial?.form ?: InputForm.GRANULAR) }
    var category by remember { mutableStateOf(InputCategory.of(initial?.category ?: InputCategory.FERT_GRANULAR.name)) }
    var npk by remember { mutableStateOf(initial?.npk ?: "") }
    var rate by remember { mutableStateOf(initial?.rate?.takeIf { it > 0 }?.let { num(it, 3) } ?: "") }
    var unit by remember { mutableStateOf(initial?.rateUnit ?: "g/m²") }
    var price by remember { mutableStateOf(initial?.price?.takeIf { it > 0 }?.let { num(it, 2) } ?: "") }
    var pack by remember { mutableStateOf(initial?.packSize?.takeIf { it > 0 }?.let { num(it, 3) } ?: "") }
    var packUnit by remember { mutableStateOf(initial?.packUnit ?: "kg") }
    var mode by remember { mutableStateOf(initial?.reminderMode ?: ReminderMode.AUTO) }
    var interval by remember { mutableStateOf(initial?.intervalDays?.takeIf { it > 0 }?.toString() ?: "") }
    var notes by remember { mutableStateOf(initial?.notes ?: "") }
    val stockNow = remember { initial?.let { com.turfgdd.app.gdd.stockOf(it, all) } }
    var tracked by remember { mutableStateOf(initial?.stockTracked ?: false) }
    val stockStart = remember { stockNow?.left?.let { num(maxOf(0.0, it), 3) } ?: "" }
    var stock by remember { mutableStateOf(stockStart) }
    var warnAt by remember { mutableStateOf(initial?.lowStockAt?.takeIf { it > 0 }?.let { num(it, 3) } ?: "") }
    var isPgr by remember { mutableStateOf(initial != null && all.settings.pgrProductId == initial.id) }
    // Something typed that isn't a number would save as nothing.
    val numbersOk = (listOf(rate, price, pack) + if (tracked) listOf(warnAt) else emptyList()).all { it.isBlank() || it.d() != null }
    val stockOk = !tracked || (stock.d()?.let { it >= 0 } ?: false)
    EntryDialog(if (initial == null) "Add product" else "Edit product", name.isNotBlank() && stockOk && numbersOk,
        onSave = {
            var p = Product(initial?.id ?: newId(), name.trim(), form, category.name, npk.trim(), rate.d() ?: 0.0, unit,
                price.d() ?: 0.0, pack.d() ?: 0.0, packUnit, mode, interval.toIntOrNull() ?: 0, notes.trim(), brand.trim(),
                initial?.libraryId ?: 0, initial?.libraryRate ?: 0.0, initial?.libraryRateUnit ?: "",
                stockTracked = tracked, stockQty = initial?.stockQty ?: 0.0, stockDate = initial?.stockDate ?: "",
                stockAt = initial?.stockAt ?: 0, lowStockAt = warnAt.d()?.takeIf { it > 0 } ?: 0.0)
            // A new amount (or a unit change) is a stocktake: logs from now on come off it.
            if (tracked && (stock != stockStart || initial?.stockTracked != true || initial.packUnit != packUnit))
                p = p.stocktake(stock.d() ?: 0.0)
            onSave(p, isPgr && tracked)
        }, onDismiss = onDismiss) {
        if (initial != null && initial.copy(rate = rate.d() ?: 0.0, rateUnit = unit).rateFromWebsite) {
            LabelWarning()
            Text("Copied from the shared library. The warning goes away once you change the usual rate to the one on your label.",
                style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        OutlinedTextField(name, { name = it }, label = { Text("Product name") }, singleLine = true, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(brand, { brand = it }, label = { Text("Brand / maker (optional)") }, singleLine = true, modifier = Modifier.fillMaxWidth())
        Segments(InputForm.all, form, { form = it; packUnit = if (it == InputForm.LIQUID) "L" else "kg"
            if (it == InputForm.LIQUID && unit.startsWith("g")) unit = "mL/100 m²" })
        Dropdown("Type", InputCategory.entries.toList(), category, { it.label }, { category = it })
        OutlinedTextField(npk, { npk = it }, label = { Text("Analysis / NPK, e.g. 32-0-5") }, singleLine = true, modifier = Modifier.fillMaxWidth())
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            NumberField("Usual rate", rate, { rate = it }, Modifier.weight(1f))
            Dropdown("Unit", rateUnits, unit, { it }, { unit = it }, Modifier.weight(1f))
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            NumberField("Price", price, { price = it }, Modifier.weight(1f), suffix = "$")
            NumberField("Pack size", pack, { pack = it }, Modifier.weight(1f), suffix = packUnit)
        }
        Text("Default reminder", style = MaterialTheme.typography.titleSmall)
        Segments(listOf(ReminderMode.NONE, ReminderMode.MANUAL, ReminderMode.AUTO), mode, { mode = it }) {
            when (it) { ReminderMode.NONE -> "None"; ReminderMode.MANUAL -> "Manual"; else -> "Auto" }
        }
        if (mode != ReminderMode.NONE) NumberField(if (mode == ReminderMode.MANUAL) "Every" else "Max days (optional)", interval,
            { interval = it.filter { c -> c.isDigit() } }, suffix = "days", decimal = false)
        HorizontalDivider()
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text("Stock in the shed", style = MaterialTheme.typography.titleSmall)
                Text("Each log takes off what it used, and you're warned when it runs low.",
                    style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Switch(tracked, { tracked = it })
        }
        if (tracked) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                NumberField("In stock", stock, { stock = it }, Modifier.weight(1f), suffix = packUnit)
                NumberField("Warn me below", warnAt, { warnAt = it }, Modifier.weight(1f), suffix = packUnit)
            }
            val draft = Product(0, name, form, category.name, npk, rate.d() ?: 0.0, unit, packSize = pack.d() ?: 0.0, packUnit = packUnit,
                stockTracked = true)
            val one = com.turfgdd.app.gdd.oneApplication(draft.copy(id = initial?.id ?: 0),
                if (isPgr) all.copy(settings = all.settings.copy(pgrProductId = initial?.id ?: -1L)) else all)
            Text(
                listOfNotNull(
                    if (warnAt.isBlank()) (one?.let { "Leave \"Warn me below\" blank to be warned when there's less than one application (${fmtAmount(it, packUnit)})." }
                        ?: "Leave \"Warn me below\" blank to be warned only when it runs out. Set a usual rate to warn at one application.") else null,
                    if (initial?.stockTracked == true && initial.stockDate.isNotBlank()) "Last stocktake ${initial.stockDate.toDate().pretty()}. Changing the amount starts a new stocktake." else null,
                ).joinToString(" "),
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Row(verticalAlignment = Alignment.CenterVertically) {
                Checkbox(isPgr, { isPgr = it })
                Text("This is my plant growth regulator (PGR logs take it off)", style = MaterialTheme.typography.bodyMedium)
            }
            if (isPgr && packUnit != "L") Text("PGR logs are in mL, so set the form to Liquid to count it in L.",
                style = MaterialTheme.typography.bodySmall, color = Palette.danger)
        }
        OutlinedTextField(notes, { notes = it }, label = { Text("Notes") }, modifier = Modifier.fillMaxWidth())
    }
}

/** Type-to-search picker for the product library. */
@Composable
fun ProductSearch(products: List<Product>, selected: Product?, onPick: (Product) -> Unit, onClear: () -> Unit, sharedIds: Set<Long> = emptySet(),
                  noMatch: String = "No match. Type the product details below instead.") {
    var q by remember { mutableStateOf("") }
    val muted = MaterialTheme.colorScheme.onSurfaceVariant
    if (selected != null) {
        OutlinedCard(Modifier.fillMaxWidth()) {
            Row(Modifier.padding(start = 12.dp, end = 4.dp, top = 6.dp, bottom = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(if (selected.id in sharedIds) "From the shared library" else "From your products", style = MaterialTheme.typography.labelSmall, color = muted)
                    Text(selected.label(), style = MaterialTheme.typography.bodyLarge)
                }
                TextButton(onClick = { q = ""; onClear() }) { Text("Change") }
            }
        }
        return
    }
    OutlinedTextField(q, { q = it }, label = { Text("Search products") },
        placeholder = { Text("Name, brand or analysis (${products.size})") },
        leadingIcon = { Icon(Icons.Filled.Search, null) }, singleLine = true, modifier = Modifier.fillMaxWidth())
    if (q.isNotBlank()) {
        val hits = searchProducts(products, q)
        if (hits.isEmpty()) Text(noMatch, style = MaterialTheme.typography.bodySmall, color = muted)
        hits.take(8).forEach { p ->
            OutlinedCard(onClick = { onPick(p); q = "" }, modifier = Modifier.fillMaxWidth()) {
                Column(Modifier.padding(horizontal = 12.dp, vertical = 8.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(p.label(), style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f, fill = false))
                        if (p.id in sharedIds) ProductTag("Library")
                    }
                    Text(listOfNotNull(InputCategory.of(p.category).label, p.npk.ifBlank { null },
                        p.rate.takeIf { it > 0 }?.let { "${num(it, 3)} ${p.rateUnit}" }).joinToString(" · "),
                        style = MaterialTheme.typography.bodySmall, color = muted)
                }
            }
        }
        if (hits.size > 8) Text("${hits.size - 8} more, keep typing to narrow it down", style = MaterialTheme.typography.bodySmall, color = muted)
    }
}

/** Read-only view of a shared library product, with the label warning and a button to make a private copy. */
@Composable
fun LibraryProductDialog(p: Product, onCopy: () -> Unit, onDismiss: () -> Unit) {
    val muted = MaterialTheme.colorScheme.onSurfaceVariant
    val rows = listOfNotNull(
        p.brand.ifBlank { null }?.let { "Brand" to it },
        "Type" to InputCategory.of(p.category).label,
        "Form" to p.form.lowercase(),
        p.npk.ifBlank { null }?.let { "Analysis / NPK" to it },
        p.rate.takeIf { it > 0 }?.let { "Website rate" to "${num(it, 3)} ${p.rateUnit}" },
        p.price.takeIf { it > 0 && p.packSize > 0 }?.let { "Price" to "$${num(it, 2)} per ${num(p.packSize)} ${p.packUnit}" },
        "Reminder" to when (p.reminderMode) { ReminderMode.NONE -> "None"; ReminderMode.MANUAL -> "Every ${p.intervalDays} days"; else -> "Auto" },
        p.notes.ifBlank { null }?.let { "Notes" to it },
    )
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(p.name) },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                LabelWarning()
                rows.forEach { (k, v) ->
                    Row {
                        Text(k, style = MaterialTheme.typography.bodySmall, color = muted, modifier = Modifier.width(110.dp))
                        Text(v, style = MaterialTheme.typography.bodyMedium)
                    }
                }
                Text("This is a shared library product. Copy it to your products to change the rate, price or pack size.",
                    style = MaterialTheme.typography.labelSmall, color = muted)
            }
        },
        confirmButton = { TextButton(onClick = onCopy) { Text("Copy to my products") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Close") } },
    )
}
