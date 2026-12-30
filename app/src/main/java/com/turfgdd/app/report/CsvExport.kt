package com.turfgdd.app.report

import com.turfgdd.app.data.ALL_ZONES
import com.turfgdd.app.data.AppData
import com.turfgdd.app.data.InputCategory
import com.turfgdd.app.data.Product
import com.turfgdd.app.data.findProduct
import com.turfgdd.app.data.productOrder
import com.turfgdd.app.gdd.Src
import com.turfgdd.app.gdd.nPer100
import com.turfgdd.app.gdd.productKgPer100
import com.turfgdd.app.gdd.rateMeasure
import com.turfgdd.app.gdd.sandM3
import com.turfgdd.app.gdd.workJob
import com.turfgdd.app.gdd.zoneIds
import java.math.BigDecimal
import java.math.RoundingMode

// CSV export from the Create report screen: logs, daily weather and GDD, and products, for spreadsheets or a contractor.
// Uses the report's date range and area. The web app has the same export in web/js/csv.js; keep them in step.

data class CsvFile(val id: String, val label: String, val sub: String)

val CSV_FILES = listOf(
    CsvFile("logs", "Logs", "Every PGR, mowing, input, irrigation and lawn work entry, one row each"),
    CsvFile("weather", "Daily weather and GDD", "Max, min, rain, evaporation, GDD and the 10-year normal"),
    CsvFile("products", "Products", "Your product list with analysis, rate, pack size and price"),
)
val DEFAULT_CSV = mapOf("logs" to true, "weather" to false, "products" to false)

object Csv {
    /** A number without thousands separators, trailing zeros trimmed. Blank for null. */
    fun n(v: Double?, dp: Int = 2): String {
        if (v == null || v.isNaN() || v.isInfinite()) return ""
        val s = BigDecimal.valueOf(v).setScale(dp, RoundingMode.HALF_UP).toPlainString()
        return if (s.contains('.')) s.trimEnd('0').trimEnd('.') else s
    }

    private fun cell(v: String): String =
        if (v.any { it == '"' || it == ',' || it == '\r' || it == '\n' }) "\"" + v.replace("\"", "\"\"") + "\"" else v

    /** CSV text with a UTF-8 byte order mark so Excel reads °, ² and accents, and CRLF line ends. */
    fun toCsv(head: List<String>, rows: List<List<String>>): String =
        "\uFEFF" + (listOf(head) + rows).joinToString("\r\n") { r -> r.joinToString(",") { cell(it) } } + "\r\n"
}

private val LOG_HEAD = listOf("Date", "Type", "Area", "Area m²", "Product", "Brand", "Category", "Rate", "Rate unit", "Amount used", "Amount unit",
    "N kg/100m²", "Height mm", "Clippings collected", "Water mm", "Days since last PGR", "GDD since last PGR", "Cost $", "Notes", "Catchers")
private val TYPE_ORDER = mapOf("PGR" to 0, "Input" to 1, "Mowing" to 2, "Irrigation" to 3, "Lawn work" to 4)

/** Amount of product used as quantity and unit, in g/mL under 1 kg/L. */
private fun amount(rate: Double, unit: String, area: Double): Pair<String, String> {
    val per = productKgPer100(rate, unit, area)
    if (per == null || area <= 0) return "" to ""
    val q = per * area / 100; val m = rateMeasure(unit)
    return if (q < 1) Csv.n(q * 1000, 1) to (if (m == "L") "mL" else "g") else Csv.n(q, 2) to m
}

fun logRows(R: ReportModel, library: List<Product>): List<List<String>> {
    val all = R.all; val rows = ArrayList<List<String>>()
    fun name(id: Long) = if (all.showZoneNames) all.zoneName(id) else all.zoneList().first().name
    fun area(id: Long) = all.areaFor(id)
    val price = R.d.settings.primoPricePerL
    val pgr = all.products.firstOrNull { it.id == all.settings.pgrProductId }
    R.pgrRows.forEach { (p, prevDays, prevGdd) ->
        val ml = p.rateMlPer100m2 * p.areaM2 / 100
        rows += listOf(p.date, "PGR", name(p.zoneId), Csv.n(p.areaM2, 1), pgr?.name ?: "PGR", pgr?.brand ?: "", "PGR", Csv.n(p.rateMlPer100m2, 3), "mL/100 m²", Csv.n(ml, 1), "mL",
            "", "", "", "", prevDays?.toString() ?: "", prevGdd?.let { Csv.n(it, 0) } ?: "", if (price > 0) Csv.n(ml / 1000 * price, 2) else "", p.notes, "")
    }
    R.inputs.forEach { e ->
        val a = all.entryArea(e); val (q, qu) = amount(e.rate, e.rateUnit, a)
        val prod = findProduct(all.products, library, e.productId)
        rows += listOf(e.date, "Input", name(e.zoneId), Csv.n(a, 1), e.product, prod?.brand ?: "", InputCategory.of(e.category).label,
            Csv.n(e.rate, 3), e.rateUnit, q, qu, Csv.n(nPer100(e, a), 3), "", "", "", "", "", Csv.n(R.inputCostOf(e), 2), e.notes, "")
    }
    R.mows.forEach { m ->
        rows += listOf(m.date, "Mowing", name(m.zoneId), Csv.n(area(m.zoneId), 1), "", "", "", "", "", "", "", "",
            Csv.n(m.heightMm, 1), if (m.clippingsCollected) "Yes" else "No", "", "", "", "", m.notes, Csv.n(m.catcher))
    }
    R.water.forEach { w ->
        rows += listOf(w.date, "Irrigation", name(w.zoneId), Csv.n(all.entryArea(w), 1), "", "", "", "", "", "", "", "", "", "",
            Csv.n(w.mm, 1), "", "", "", w.notes, "")
    }
    R.works.forEach { w ->
        val a = all.entryArea(w); val scalp = w.job == "SCALP"; val mm = if (w.mm > 0) Csv.n(w.mm, 1) else ""; val sand = w.job == "TOPDRESS" && w.mm > 0
        rows += listOf(w.date, "Lawn work", w.zoneIds.joinToString(", ") { name(it) }, Csv.n(a, 1), "", "", workJob(w.job).label, if (scalp) "" else mm, if (scalp || mm.isEmpty()) "" else "mm",
            if (sand) Csv.n(sandM3(w.mm, a), 2) else "", if (sand) "m³" else "", "", if (scalp) mm else "", "", "", "", "", "", w.notes, "")
    }
    return rows.sortedWith(compareBy({ it[0] }, { TYPE_ORDER[it[1]] ?: 9 }))
}

private val WX_HEAD = listOf("Date", "Max °C", "Min °C", "Rain mm", "Evaporation (ET0) mm", "GDD", "GDD running total", "10-yr normal GDD", "10-yr normal rain mm")
fun weatherRows(R: ReportModel): List<List<String>> {
    var cum = 0.0
    return R.W.days.filter { it.src != Src.NORMAL && it.tMax != null }.map { v ->
        cum += v.gdd
        val nd = R.eng.normalDay(v.date)
        listOf(v.date.toString(), Csv.n(v.tMax, 1), Csv.n(v.tMin, 1), Csv.n(v.rain, 1), Csv.n(v.et0, 1), Csv.n(v.gdd, 1), Csv.n(cum, 1),
            nd?.let { Csv.n(it.gdd, 1) } ?: "", nd?.let { Csv.n(it.rain, 1) } ?: "")
    }
}

private val PROD_HEAD = listOf("Brand", "Product", "Category", "Form", "NPK / analysis", "Rate", "Rate unit", "Pack size", "Pack unit", "Price $", "Price per kg or L $", "Notes")
fun productRows(all: AppData): List<List<String>> = all.products.sortedWith(productOrder).map { p ->
    listOf(p.brand, p.name, InputCategory.of(p.category).label, p.form, p.npk, Csv.n(p.rate, 3), p.rateUnit, Csv.n(p.packSize, 2), p.packUnit,
        Csv.n(p.price, 2), if (p.price > 0 && p.packSize > 0) Csv.n(p.price / p.packSize, 2) else "", p.notes)
}

/** The ticked CSV files as file name to text. */
fun buildCsv(R: ReportModel, files: Map<String, Boolean>, library: List<Product>): List<Pair<String, String>> {
    val range = "${R.from} to ${R.to}"
    val tag = if (R.zid == ALL_ZONES) "" else " - " + R.all.zoneName(R.zid).replace(Regex("[\\\\/:*?\"<>|]"), "")
    val out = ArrayList<Pair<String, String>>()
    if (files["logs"] == true) out += "Turf Pilot logs $range$tag.csv" to Csv.toCsv(LOG_HEAD, logRows(R, library))
    if (files["weather"] == true) out += "Turf Pilot weather $range$tag.csv" to Csv.toCsv(WX_HEAD, weatherRows(R))
    if (files["products"] == true) out += "Turf Pilot products.csv" to Csv.toCsv(PROD_HEAD, productRows(all = R.all))
    return out
}
