package com.turfgdd.app.gdd

import com.turfgdd.app.data.AppData
import com.turfgdd.app.data.InputEntry
import com.turfgdd.app.data.PrimoApp
import com.turfgdd.app.data.Product

// ---------------- Product stock in the shed ----------------
// Same rules as the web app (web/js/engine.js, "product stock").
//
// A product's stock is the amount counted at its last stocktake ([Product.stockQty] on [Product.stockDate]) less what
// every later log used. "Bought more" adds to stockQty without moving the date. Because it is worked out each time,
// editing or deleting a log puts the product back by itself.

enum class StockStatus { OK, LOW, OUT }

data class StockInfo(
    val left: Double,
    val used: Double,
    /** Logs after the stocktake whose amount couldn't be worked out (e.g. a mL rate on a product counted in kg). */
    val unknown: Int,
    /** Warning level: the product's own, or one application. 0 = only warn when out. */
    val warnAt: Double,
    val autoWarn: Boolean,
    val status: StockStatus,
)

/** True when a log made on [date] with [id] came after the product's last stocktake. */
fun Product.countsLog(date: String, id: Long): Boolean =
    date > stockDate || (date == stockDate && id / 1000 > stockAt)

/** Product an input log used, in the product's pack unit (kg or L), or null if the units don't match. */
fun inputUse(e: InputEntry, p: Product, data: AppData): Double? {
    val area = data.areaFor(e.zoneId)
    val per = productKgPer100(e.rate, e.rateUnit, area) ?: return null
    if (rateMeasure(e.rateUnit) != p.packUnit) return null
    return per * area / 100.0
}

/** Plant growth regulator a PGR log used, in L (or null if the PGR product isn't counted in L). */
fun pgrUse(a: PrimoApp, p: Product): Double? =
    if (p.packUnit != "L") null else a.rateMlPer100m2 * a.areaM2 / 100.0 / 1000.0

fun AppData.isPgrProduct(p: Product) = settings.pgrProductId != 0L && settings.pgrProductId == p.id

/** Amount one application normally takes: the usual rate over the whole lawn, else the last log's amount. */
fun oneApplication(p: Product, data: AppData): Double? {
    if (data.isPgrProduct(p)) {
        data.primo.maxWithOrNull(compareBy({ it.date }, { it.id }))?.let { pgrUse(it, p) }?.takeIf { it > 0 }?.let { return it }
        val rate = data.settings.defaultRateMl
        return if (rate > 0 && p.packUnit == "L") rate * data.totalAreaM2 / 100.0 / 1000.0 else null
    }
    if (p.rate > 0 && rateMeasure(p.rateUnit) == p.packUnit) {
        productKgPer100(p.rate, p.rateUnit, data.totalAreaM2)?.let { return it * data.totalAreaM2 / 100.0 }
    }
    return data.inputs.filter { it.productId == p.id }.maxWithOrNull(compareBy({ it.date }, { it.id }))
        ?.let { inputUse(it, p, data) }?.takeIf { it > 0 }
}

/** Stock on hand for a tracked product (null when stock isn't tracked). [data] = all logs, not one zone's view. */
fun stockOf(p: Product, data: AppData): StockInfo? {
    if (!p.stockTracked) return null
    var used = 0.0
    var unknown = 0
    data.inputs.filter { it.productId == p.id && p.countsLog(it.date, it.id) }.forEach { e ->
        val q = inputUse(e, p, data); if (q == null) unknown++ else used += q
    }
    if (data.isPgrProduct(p)) data.primo.filter { p.countsLog(it.date, it.id) }.forEach { a ->
        val q = pgrUse(a, p); if (q == null) unknown++ else used += q
    }
    val left = p.stockQty - used
    val auto = p.lowStockAt <= 0
    val warnAt = if (auto) oneApplication(p, data) ?: 0.0 else p.lowStockAt
    val status = when {
        left <= 1e-9 -> StockStatus.OUT
        left < warnAt -> StockStatus.LOW
        else -> StockStatus.OK
    }
    return StockInfo(left, used, unknown, warnAt, auto, status)
}

/** Tracked products with low ones first (out, then low, then the rest by name). */
fun shedList(data: AppData): List<Pair<Product, StockInfo>> =
    data.products.mapNotNull { p -> stockOf(p, data)?.let { p to it } }
        .sortedWith(compareBy({ -it.second.status.ordinal }, { it.first.name.lowercase() }))

/** Notification key: once per product per stock level reached (changes when stock is bought or counted again). */
fun stockAlertKey(p: Product, s: StockInfo): String =
    "stock-${p.id}-${s.status.name.lowercase()}-${p.stockDate}-${"%.3f".format(java.util.Locale.ROOT, p.stockQty)}"

/** Sets the stock to what was counted in the shed just now. */
fun Product.stocktake(qty: Double, now: java.time.LocalDateTime = java.time.LocalDateTime.now()): Product =
    copy(stockTracked = true, stockQty = maxOf(0.0, qty), stockDate = now.toLocalDate().toString(),
        stockAt = now.atZone(java.time.ZoneId.systemDefault()).toInstant().toEpochMilli())

/** Adds stock that was just bought (the stocktake date stays, so earlier logs still count). */
fun Product.boughtMore(qty: Double): Product =
    if (!stockTracked || stockDate.isBlank()) stocktake(qty) else copy(stockQty = stockQty + qty)

data class LowStock(val product: Product, val left: Double, val need: Double)

/**
 * Products coming due that can't cover their next application: the products of [dueEntries] (input logs with a
 * reminder coming up) and the PGR product. [data] = all logs.
 */
fun runningLow(data: AppData, dueEntries: List<InputEntry>): List<LowStock> {
    val out = mutableListOf<LowStock>()
    for (e in dueEntries) {
        val p = data.products.firstOrNull { it.id == e.productId } ?: continue
        if (out.any { it.product.id == p.id }) continue
        val s = stockOf(p, data) ?: continue
        val need = inputUse(e, p, data) ?: continue
        if (s.left < need - 1e-9) out += LowStock(p, maxOf(0.0, s.left), need)
    }
    data.products.firstOrNull { data.isPgrProduct(it) }?.let { p ->
        val s = stockOf(p, data) ?: return@let
        val need = oneApplication(p, data) ?: return@let
        if (out.none { it.product.id == p.id } && s.left < need - 1e-9) out += LowStock(p, maxOf(0.0, s.left), need)
    }
    return out
}
