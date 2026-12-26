package com.turfgdd.app.ui

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.turfgdd.app.data.*
import com.turfgdd.app.gdd.PlanKind
import com.turfgdd.app.gdd.inputsFrom
import com.turfgdd.app.gdd.productNeeded
import com.turfgdd.app.gdd.withZones
import com.turfgdd.app.gdd.zoneIds
import java.time.LocalDate

/**
 * Plan input: one product on a picked day for the zones ticked, with how much it takes. It is a season planner item of
 * kind INPUT, so it shows on the Today card, the Calendar and in Logs > Planner. Same as web/js/planinput.js.
 * [initial] = the item being changed; [day] = the day picked on the calendar.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PlanInputDialog(initial: PlanItem?, day: LocalDate, today: LocalDate, all: AppData, library: List<Product>, onSave: (PlanItem) -> Unit, onDelete: (() -> Unit)?, onDismiss: () -> Unit) {
    val zones = all.zoneList()
    val ids = zones.map { it.id }
    val start = remember { initial?.let { i -> (all.markFor("plan-${i.id}")?.date?.ifBlank { null } ?: i.date).toDate() } ?: day }
    var product by remember { mutableStateOf(initial?.let { i ->
        findProduct(all.products, library, i.productId) ?: Product(i.productId, i.product, i.form, i.category, i.npk, i.rate, i.rateUnit) }) }
    var date by remember { mutableStateOf(start) }
    var ticked by remember { mutableStateOf<Set<Long>>(when {
        !all.multiZone -> ids.toSet()
        initial == null -> emptySet()
        ALL_ZONES in initial.zoneIds -> ids.toSet()
        else -> initial.zoneIds.toSet()
    }) }
    var rate by remember { mutableStateOf(initial?.rate?.takeIf { it > 0 }?.let { num(it, 3) } ?: "") }
    var unit by remember { mutableStateOf(initial?.rateUnit ?: "g/m²") }
    var notes by remember { mutableStateOf(initial?.notes ?: "") }
    val id = remember { initial?.id ?: newId() }
    val choices = remember(all.products, library) { all.products + visibleLibrary(all.products, library) }
    val sharedIds = remember(all.products, library) { library.map { it.id }.toSet() - all.products.map { it.id }.toSet() }
    val p = product
    val r = rate.d()
    val whole = ids.all { it in ticked }
    val picked = zones.filter { it.id in ticked }
    val pgr = p != null && p.id != 0L && p.id == all.settings.pgrProductId
    val late = date.isBefore(today) && date != start
    val muted = MaterialTheme.colorScheme.onSurfaceVariant
    val small = MaterialTheme.typography.bodySmall
    EntryDialog(if (initial == null) "Plan input" else "Edit planned input", p != null && !pgr && picked.isNotEmpty() && r != null && r > 0 && !late, onSave = {
        onSave(PlanItem(id, PlanKind.INPUT.name, date.toString(), productId = p!!.id, product = p.name, form = p.form, category = p.category,
            rate = r!!, rateUnit = unit, npk = p.npk, notes = notes.trim(), loggedId = initial?.loggedId ?: 0).withZones(ticked, all))
    }, onDismiss = onDismiss) {
        if (choices.isNotEmpty() || p != null) ProductSearch(choices, p, { product = it; rate = if (it.rate > 0) num(it.rate, 3) else ""; unit = it.rateUnit }, { product = null }, sharedIds,
            noMatch = "No match. Add the product in Logs > Products first.")
        else Text("Your product library is empty. Add products in Logs > Products to plan them here.", style = small, color = muted)
        if (pgr) Text("${p!!.name} is your PGR, and its dates come from your GDD model. To change the day, tap Reschedule when it shows on the Today card.",
            style = small, color = MaterialTheme.colorScheme.error)
        LabelWarning(saved = true)
        DateField("Date to apply", date, { date = it })
        if (late) Text("Pick today or a later day.", style = small, color = MaterialTheme.colorScheme.error)
        if (all.multiZone) {
            Text("Areas", style = MaterialTheme.typography.labelMedium, color = muted)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(whole, { ticked = if (whole) emptySet() else ids.toSet() }, label = { Text("All areas") })
                zones.forEach { z -> FilterChip(z.id in ticked, { ticked = if (z.id in ticked) ticked - z.id else ticked + z.id }, label = { Text("${z.name} (${num(z.areaM2, 0)} m²)") }) }
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            NumberField("Rate", rate, { rate = it }, Modifier.weight(1f))
            Dropdown("Unit", rateUnits, unit, { it }, { unit = it }, Modifier.weight(1f))
        }
        if (p != null && r != null && r > 0) {
            if (picked.isEmpty()) Text("Pick the areas to see how much you need.", style = small, color = muted)
            else {
                productNeeded(r, unit, picked, p)?.let { NeededBox(it) }
                // What it leaves in the shed, counted as if it went on now.
                all.products.firstOrNull { it.id == p.id }?.let { own ->
                    val e = InputEntry(newId(), today.toString(), own.form, own.category, own.name, r, unit, productId = own.id)
                    StockAfterLine(own, all, all.copy(inputs = all.inputs + inputsFrom(all, e, if (all.multiZone) picked.map { it.id } else listOf(ALL_ZONES))), unit)
                }
            }
        } else if (p != null && !pgr) Text((if (p.rate > 0) "Enter a rate" else "${p.name} has no rate saved. Enter the one on the label") + " to see how much you need.", style = small, color = muted)
        OutlinedTextField(notes, { notes = it }, label = { Text("Notes") }, modifier = Modifier.fillMaxWidth())
        Text("It goes on the calendar now, and on the Today card from 7 days before.", style = MaterialTheme.typography.labelSmall, color = muted)
        if (onDelete != null) TextButton(onClick = onDelete) { Text("Delete this planned input", color = MaterialTheme.colorScheme.error) }
    }
}
