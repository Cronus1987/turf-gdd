package com.turfgdd.app.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.turfgdd.app.data.AppData
import com.turfgdd.app.data.Product
import com.turfgdd.app.gdd.StockInfo
import com.turfgdd.app.gdd.StockStatus
import com.turfgdd.app.gdd.boughtMore
import com.turfgdd.app.gdd.stockOf
import com.turfgdd.app.gdd.stocktake

/** Amber "Low" or red "Out" pill after a product name. Nothing when stock is fine. */
@Composable
fun StockTag(status: StockStatus?) {
    val (text, bg) = when (status) {
        StockStatus.LOW -> "Low" to Palette.warn
        StockStatus.OUT -> "Out" to Palette.danger
        else -> return
    }
    Surface(shape = RoundedCornerShape(50), color = bg, contentColor = if (status == StockStatus.LOW) Color(0xFF3E2C00) else Color.White) {
        Text(text, style = MaterialTheme.typography.labelSmall, modifier = Modifier.padding(horizontal = 7.dp, vertical = 1.dp))
    }
}

/** "In stock 11 kg" line for a product card. */
fun stockLine(p: Product, s: StockInfo): String = buildString {
    append("In stock ${fmtAmount(maxOf(0.0, s.left), p.packUnit)}")
    if (s.left < -1e-9) append(" (logs add up to ${fmtAmount(-s.left, p.packUnit)} more than you had)")
    if (s.unknown > 0) append(" · ${s.unknown} log${if (s.unknown == 1) "" else "s"} not counted")
}

/**
 * Under the product in a log dialog: how much this log takes off and what's left after it.
 * [before] = data as saved, [after] = the same data with this log saved.
 */
@Composable
fun StockAfterLine(p: Product?, before: AppData, after: AppData, countedIn: String) {
    if (p == null) return
    val b = stockOf(p, before) ?: return
    val a = stockOf(p, after) ?: return
    val unit = p.packUnit
    val uses = b.left - a.left
    val muted = MaterialTheme.colorScheme.onSurfaceVariant
    val (text, color) = when {
        a.unknown > b.unknown -> "Can't take this off stock: ${p.name} is counted in $unit but this rate is in $countedIn." to muted
        kotlin.math.abs(uses) < 1e-9 && a.used == b.used ->
            "Applied before your last stocktake (${p.stockDate.toDate().pretty()}), so it doesn't come off the stock." to muted
        a.left < -1e-9 -> "Uses ${fmtAmount(uses, unit)} · only ${fmtAmount(maxOf(0.0, b.left), unit)} in the shed, " +
            "${fmtAmount(-a.left, unit)} short" to Palette.danger
        else -> "Uses ${fmtAmount(uses, unit)} · ${fmtAmount(a.left, unit)} left after this" to
            (if (a.status != StockStatus.OK) Palette.danger else MaterialTheme.colorScheme.primary)
    }
    Text(text, style = MaterialTheme.typography.bodySmall, color = color)
}

/** Adds packs (or an amount) just bought. */
@Composable
fun BoughtMoreDialog(p: Product, onSave: (Product) -> Unit, onDismiss: () -> Unit) {
    val byPack = p.packSize > 0
    var packs by remember { mutableStateOf("1") }
    var amount by remember { mutableStateOf("") }
    val add = if (byPack) packs.d()?.times(p.packSize) else amount.d()
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Bought more ${p.name}") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                if (byPack) NumberField("Packs", packs, { packs = it }, suffix = "× ${num(p.packSize)} ${p.packUnit}",
                    supporting = add?.let { "Adds ${fmtAmount(it, p.packUnit)}" })
                else NumberField("Amount bought", amount, { amount = it }, suffix = p.packUnit,
                    supporting = "Set a pack size on the product to add whole packs")
            }
        },
        confirmButton = { Button(onClick = { onSave(p.boughtMore(add!!)) }, enabled = add != null && add > 0) { Text("Add") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
        properties = FormDialog,
    )
}

/** Sets the exact amount counted in the shed. */
@Composable
fun StocktakeDialog(p: Product, current: StockInfo?, onSave: (Product) -> Unit, onDismiss: () -> Unit) {
    var amount by remember { mutableStateOf(current?.left?.let { num(maxOf(0.0, it), 3) } ?: "") }
    val v = amount.d()
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Stocktake: ${p.name}") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("How much is in the shed right now? Logs from now on come off this amount.",
                    style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                NumberField("In the shed", amount, { amount = it }, suffix = p.packUnit,
                    supporting = if (p.packSize > 0) "One pack is ${num(p.packSize)} ${p.packUnit}" else null)
            }
        },
        confirmButton = { Button(onClick = { onSave(p.stocktake(v!!)) }, enabled = v != null && v >= 0) { Text("Save") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
        properties = FormDialog,
    )
}
