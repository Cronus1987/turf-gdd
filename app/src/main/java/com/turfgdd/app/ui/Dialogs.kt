package com.turfgdd.app.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.turfgdd.app.data.*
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
private fun EntryDialog(title: String, canSave: Boolean, onSave: () -> Unit, onDismiss: () -> Unit, content: @Composable ColumnScope.() -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(title) },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(10.dp), content = content)
        },
        confirmButton = { TextButton(onClick = onSave, enabled = canSave) { Text("Save") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
    )
}

private fun String.d() = replace(',', '.').toDoubleOrNull()

@Composable
fun PrimoDialog(initial: PrimoApp?, settings: Settings, lastRate: Double?, onSave: (PrimoApp) -> Unit, onDismiss: () -> Unit) {
    var date by remember { mutableStateOf(initial?.date?.toDate() ?: LocalDate.now()) }
    val defRate = initial?.rateMlPer100m2 ?: lastRate ?: settings.defaultRateMl.takeIf { it > 0 }
    var rate by remember { mutableStateOf(defRate?.let { num(it, 3) } ?: "") }
    var area by remember { mutableStateOf(num(initial?.areaM2 ?: settings.lawnAreaM2)) }
    var notes by remember { mutableStateOf(initial?.notes ?: "") }
    val r = rate.d(); val a = area.d()
    EntryDialog(if (initial == null) "Log Primo Maxx" else "Edit application", r != null && r > 0 && a != null && a > 0,
        onSave = { onSave(PrimoApp(initial?.id ?: newId(), date.toString(), r!!, a!!, notes.trim())) }, onDismiss = onDismiss) {
        DateField("Date applied", date, { date = it })
        NumberField("Rate", rate, { rate = it }, suffix = "mL / 100 m²")
        NumberField("Area treated", area, { area = it }, suffix = "m²")
        if (r != null && a != null && r > 0 && a > 0) {
            Surface(color = MaterialTheme.colorScheme.secondaryContainer, shape = MaterialTheme.shapes.medium) {
                Column(Modifier.padding(12.dp).fillMaxWidth()) {
                    Text("Product needed: ${num(r * a / 100.0, 2)} mL", style = MaterialTheme.typography.titleSmall)
                    Text("= ${num(r / 10.0, 3)} L/ha · ${num(r / 10.0 * settings.primoConcGPerL, 1)} g a.i./ha (at ${num(settings.primoConcGPerL)} g/L)",
                        style = MaterialTheme.typography.bodySmall)
                }
            }
        }
        OutlinedTextField(notes, { notes = it }, label = { Text("Notes (water volume, tank mix…)") }, modifier = Modifier.fillMaxWidth())
        Text("Always check the product label for the registered rate for your turf and situation.",
            style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
fun MowDialog(initial: MowEntry?, defaultHeight: Double, onSave: (MowEntry) -> Unit, onDismiss: () -> Unit) {
    var date by remember { mutableStateOf(initial?.date?.toDate() ?: LocalDate.now()) }
    var height by remember { mutableStateOf(num(initial?.heightMm ?: defaultHeight)) }
    var clippings by remember { mutableStateOf(initial?.clippingsCollected ?: true) }
    var notes by remember { mutableStateOf(initial?.notes ?: "") }
    val h = height.d()
    EntryDialog(if (initial == null) "Log mow" else "Edit mow", h != null && h > 0,
        onSave = { onSave(MowEntry(initial?.id ?: newId(), date.toString(), h!!, clippings, notes.trim())) }, onDismiss = onDismiss) {
        DateField("Date mowed", date, { date = it })
        NumberField("Height of cut", height, { height = it }, suffix = "mm")
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Clippings collected", Modifier.weight(1f))
            Switch(clippings, { clippings = it })
        }
        OutlinedTextField(notes, { notes = it }, label = { Text("Notes") }, modifier = Modifier.fillMaxWidth())
    }
}

val rateUnits = listOf("g/m²", "kg/100 m²", "kg total", "mL/100 m²", "L/100 m²", "L total", "kg/ha", "L/ha")

@Composable
fun InputDialog(initial: InputEntry?, recentProducts: List<InputEntry>, onSave: (InputEntry) -> Unit, onDismiss: () -> Unit) {
    var date by remember { mutableStateOf(initial?.date?.toDate() ?: LocalDate.now()) }
    var form by remember { mutableStateOf(initial?.form ?: InputForm.GRANULAR) }
    var category by remember { mutableStateOf(InputCategory.of(initial?.category ?: InputCategory.FERT_GRANULAR.name)) }
    var product by remember { mutableStateOf(initial?.product ?: "") }
    var rate by remember { mutableStateOf(initial?.rate?.let { num(it, 3) } ?: "") }
    var unit by remember { mutableStateOf(initial?.rateUnit ?: "g/m²") }
    var npk by remember { mutableStateOf(initial?.npk ?: "") }
    var notes by remember { mutableStateOf(initial?.notes ?: "") }
    var mode by remember { mutableStateOf(initial?.reminderMode ?: ReminderMode.AUTO) }
    var interval by remember { mutableStateOf(initial?.intervalDays?.takeIf { it > 0 }?.toString() ?: "") }
    val r = rate.d()
    val iv = interval.toIntOrNull()
    val ok = product.isNotBlank() && r != null && r >= 0 && (mode != ReminderMode.MANUAL || (iv != null && iv > 0))
    EntryDialog(if (initial == null) "Log fertiliser / amendment" else "Edit entry", ok,
        onSave = {
            onSave(InputEntry(initial?.id ?: newId(), date.toString(), form, category.name, product.trim(), r!!, unit,
                npk.trim(), notes.trim(), mode, iv ?: 0, initial?.reminderDone ?: false))
        }, onDismiss = onDismiss) {
        if (initial == null && recentProducts.isNotEmpty()) {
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
        Segments(InputForm.all, form, { form = it; if (it == InputForm.LIQUID && unit.startsWith("g")) unit = "mL/100 m²" })
        Dropdown("Type", InputCategory.entries.toList(), category, { it.label }, { category = it })
        OutlinedTextField(product, { product = it }, label = { Text("Product name") }, singleLine = true, modifier = Modifier.fillMaxWidth())
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            NumberField("Rate", rate, { rate = it }, Modifier.weight(1f))
            Dropdown("Unit", rateUnits, unit, { it }, { unit = it }, Modifier.weight(1f))
        }
        OutlinedTextField(npk, { npk = it }, label = { Text("Analysis / NPK (optional)") }, singleLine = true, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(notes, { notes = it }, label = { Text("Notes") }, modifier = Modifier.fillMaxWidth())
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
    }
}

@Composable
fun WaterDialog(initial: WaterEntry?, onSave: (WaterEntry) -> Unit, onDismiss: () -> Unit) {
    var date by remember { mutableStateOf(initial?.date?.toDate() ?: LocalDate.now()) }
    var mm by remember { mutableStateOf(initial?.mm?.let { num(it) } ?: "") }
    var notes by remember { mutableStateOf(initial?.notes ?: "") }
    val v = mm.d()
    EntryDialog(if (initial == null) "Log irrigation" else "Edit irrigation", v != null && v > 0,
        onSave = { onSave(WaterEntry(initial?.id ?: newId(), date.toString(), v!!, notes.trim())) }, onDismiss = onDismiss) {
        DateField("Date", date, { date = it })
        NumberField("Amount applied", mm, { mm = it }, suffix = "mm",
            supporting = "Tip: put a few tuna cans out while watering to measure mm")
        OutlinedTextField(notes, { notes = it }, label = { Text("Notes") }, modifier = Modifier.fillMaxWidth())
    }
}
