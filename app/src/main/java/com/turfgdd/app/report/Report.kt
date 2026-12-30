package com.turfgdd.app.report

import android.graphics.Bitmap
import android.graphics.Paint
import com.turfgdd.app.data.*
import com.turfgdd.app.gdd.DayVal
import com.turfgdd.app.gdd.Engine
import com.turfgdd.app.gdd.cycle
import com.turfgdd.app.gdd.dues
import com.turfgdd.app.gdd.Src
import com.turfgdd.app.gdd.inputCost
import com.turfgdd.app.gdd.nPer100
import com.turfgdd.app.gdd.parseN
import com.turfgdd.app.gdd.workJob
import com.turfgdd.app.gdd.workText
import com.turfgdd.app.ui.num
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.temporal.ChronoUnit
import java.util.Locale
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

// The lawn report: the same sections, numbers and layout as the web app's report.js. Keep them in step.

private val DMY = DateTimeFormatter.ofPattern("d MMM")
private val PRETTY = DateTimeFormatter.ofPattern("EEE d MMM")
private val MONTH = DateTimeFormatter.ofPattern("MMMM yyyy")
private fun LocalDate.dmy() = format(DMY)
private fun LocalDate.pr() = format(PRETTY)
private fun days(a: LocalDate, b: LocalDate) = ChronoUnit.DAYS.between(a, b)
private fun kg(v: Double) = String.format(Locale.US, "%.2f", v)
private fun money(v: Double) = if (v >= 100) "$${v.roundToInt()}" else String.format(Locale.US, "$%.2f", v)
private fun pct(v: Double) = "${if (v >= 0) "+" else "−"}${num(abs(v), 0)}%"
private fun lastYear(d: LocalDate) = d.minusYears(1)
private val COMPASS = listOf("N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW")
private fun compass(deg: Double?) = if (deg == null) "" else COMPASS[((deg / 22.5).roundToInt() % 16 + 16) % 16]
private fun <T> List<T>.avgOf(f: (T) -> Double?): Double? = mapNotNull(f).filter { !it.isNaN() }.takeIf { it.isNotEmpty() }?.average()
private fun s(n: Int, word: String) = "$n $word${if (n == 1) "" else "s"}"

private val COST_GROUP = mapOf("FERT_GRANULAR" to "Fertiliser", "FERT_LIQUID" to "Fertiliser", "IRON" to "Seaweed and iron", "BIOSTIM" to "Seaweed and iron",
    "WETTING" to "Wetting agent", "PRE_EM" to "Herbicide", "POST_EM" to "Herbicide", "FUNG_INSECT" to "Fungicide / insecticide",
    "AMENDMENT" to "Soil and topdressing", "TOPDRESS" to "Soil and topdressing", "OTHER" to "Other")
private val SHORT_CAT = mapOf("FERT_GRANULAR" to "Fertiliser (granular)", "FERT_LIQUID" to "Fertiliser (liquid)", "IRON" to "Iron", "BIOSTIM" to "Seaweed / biostimulant",
    "WETTING" to "Wetting agent", "PRE_EM" to "Pre-emergent", "POST_EM" to "Post-emergent", "FUNG_INSECT" to "Fungicide / insecticide",
    "AMENDMENT" to "Soil amendment", "TOPDRESS" to "Topdressing", "OTHER" to "Other")

data class ZoneSet(val z: Zone, val color: Int, val d: AppData)
data class MowStats(val n: Int, val height: Double?, val gap: Double?, val clip: Double?)
data class ZoneRow(val set: ZoneSet, val n: Double, val mow: MowStats, val irrMm: Double, val irrRuns: Int, val irrKl: Double)
data class PgrRow(val p: PrimoApp, val prevDays: Long?, val prevGdd: Double?)
data class PhotoItem(val name: String, val date: LocalDate, val zone: Long, val label: String, var bmp: Bitmap? = null)
data class Lookback(val gdd: Double, val rain: Double, val avgMax: Double?, val primo: Int, val mows: Int)

class Wx(val days: List<DayVal>, val actual: List<DayVal>, eng: Engine) {
    val n = days.size
    val gdd = actual.sumOf { it.gdd }
    val rain = actual.sumOf { it.rain ?: 0.0 }
    val et0 = actual.sumOf { it.et0 ?: 0.0 }
    val et0Days = actual.count { it.et0 != null }
    val avgMax = actual.avgOf { it.tMax }
    val hottest = actual.maxByOrNull { it.tMax ?: -99.0 }
    val hot = actual.count { (it.tMax ?: 0.0) >= 35 }
    private val normals = actual.mapNotNull { eng.normalDay(it.date) }
    private val full = normals.size == actual.size && normals.isNotEmpty()
    val nGdd: Double? = if (full) normals.sumOf { it.gdd } else null
    val nRain: Double? = if (full) normals.sumOf { it.rain ?: 0.0 } else null
}

/** Everything the report shows, worked out once. */
class ReportModel(val all: AppData, wx: WeatherCache?, val o: ReportOptions, val today: LocalDate, library: List<Product>) {
    private val multiAll = all.multiZone
    val zid: Long = if (multiAll && all.zoneList().any { it.id == o.zone }) o.zone else ALL_ZONES
    val d: AppData = if (multiAll) all.forView(zid) else all.forZone(all.currentZone())
    val from: LocalDate = o.fromDate
    val to: LocalDate = if (o.toDate.isBefore(from)) from else o.toDate
    val wxTo: LocalDate = if (!to.isBefore(today)) today.minusDays(1) else to
    val eng = Engine(wx, d.settings, today)
    private val dates = com.turfgdd.app.gdd.Today.dates(all, wx, today.atTime(java.time.LocalTime.now()))
    fun cycleOf(data: AppData, zoneId: Long) = dates.cycle(eng.cycle(data), zoneId)
    val dues get() = dates.dues(eng.activeDues(d))
    /** The zone the PGR dates are for when the report isn't split by zone. */
    val pgrZone: Long get() = if (zid == com.turfgdd.app.data.ALL_ZONES) all.currentZone().id else zid
    private fun inR(date: String) = LocalDate.parse(date).let { !it.isBefore(from) && !it.isAfter(to) }
    val zones = all.zoneList()
    val split = multiAll && zid == ALL_ZONES
    val zoneSets: List<ZoneSet>? = if (split) zones.mapIndexed { i, z -> ZoneSet(z, RC.zones[i % RC.zones.size], all.forZone(z)) } else null
    fun zoneColor(id: Long): Int? = zones.indexOfFirst { it.id == id }.takeIf { it >= 0 }?.let { RC.zones[it % RC.zones.size] }
    /** Area column cell, or null with only one zone. */
    fun areaCell(id: Long): Cell? = if (!multiAll) null else if (id == ALL_ZONES) Cell("All areas", ring = true) else Cell(all.zoneName(id), dot = zoneColor(id))
    val hasArea = multiAll
    val area: Double = if (zid == ALL_ZONES) all.totalAreaM2 else all.areaFor(zid)
    /** A log's share of the area in the report (All areas: a zone's entry covers part of the lawn). */
    fun share(zoneId: Long) = if (split && all.isRemovedZone(zoneId)) 0.0 else if (split) all.areaFor(zoneId) / all.totalAreaM2 else 1.0

    val primo = d.primo.filter { inR(it.date) }.sortedBy { it.date }
    val mows = d.mows.filter { inR(it.date) }.sortedBy { it.date }
    val inputs = d.inputs.filter { inR(it.date) }.sortedBy { it.date }
    val water = d.water.filter { inR(it.date) }.sortedBy { it.date }
    val works = d.works.filter { it.done && inR(it.date) }.sortedWith(compareBy({ it.date }, { it.id }))

    val W: Wx = run {
        val ds = if (!wxTo.isBefore(from)) eng.range(from, wxTo) else emptyList()
        Wx(ds, ds.filter { it.src != Src.NORMAL && it.tMax != null }, eng)
    }
    val LY: Lookback? = if (!o.compare || W.actual.isEmpty()) null else run {
        val ld = eng.range(lastYear(from), lastYear(wxTo)).filter { it.src != Src.NORMAL && it.tMax != null }
        val lf = lastYear(from); val lt = lastYear(to)
        fun inL(date: String) = LocalDate.parse(date).let { !it.isBefore(lf) && !it.isAfter(lt) }
        if (ld.size >= W.actual.size * 0.9) Lookback(ld.sumOf { it.gdd }, ld.sumOf { it.rain ?: 0.0 }, ld.avgOf { it.tMax }, d.primo.count { inL(it.date) }, d.mows.filter { inL(it.date) }.distinctBy { it.date }.size) else null
    }

    // PGR intervals: the previous application on the same zone (or a whole-lawn one)
    val pgrRows: List<PgrRow> = primo.map { p ->
        val z = p.zoneId
        val prev = d.primo.filter { it.date < p.date && (z == ALL_ZONES || it.zoneId == ALL_ZONES || it.zoneId == z) }.maxByOrNull { it.date }
        val zs = if (z != ALL_ZONES && split) all.forZone(zones.firstOrNull { it.id == z } ?: zones.first()).settings else d.settings
        val e = eng.forSettings(zs)
        val pd = LocalDate.parse(p.date)
        PgrRow(p, prev?.let { days(LocalDate.parse(it.date), pd) }, prev?.let { e.gddBetween(LocalDate.parse(it.date), pd.minusDays(1)) })
    }
    val gaps = pgrRows.mapNotNull { it.prevGdd }

    private fun nOf(list: List<InputEntry>, sh: (InputEntry) -> Double) = list.sumOf { (nPer100(it, all.entryArea(it)) ?: 0.0) * sh(it) }
    val nApplied = nOf(inputs) { share(it.zoneId) }
    val nTarget = if (d.settings.nTargetKgPer100m2 > 0) d.settings.nTargetKgPer100m2 else DEFAULT_N_TARGET
    val nMissing = inputs.count { InputCategory.of(it.category).let { c -> c == InputCategory.FERT_GRANULAR || c == InputCategory.FERT_LIQUID } && parseN(it.npk) == null }

    /** Several zones mowed on one day are one mow; the days between are counted for each zone. */
    fun mowStats(list: List<MowEntry>, sets: List<List<MowEntry>> = listOf(list)): MowStats {
        val gapsM = com.turfgdd.app.gdd.mowGaps(sets)
        return MowStats(list.distinctBy { it.date }.size, list.avgOf { it.heightMm }, gapsM.takeIf { it.isNotEmpty() }?.average(),
            if (list.isEmpty()) null else list.count { it.clippingsCollected }.toDouble() / list.size)
    }
    val M = zoneSets?.let { zs -> mowStats(mows, zs.map { st -> st.d.mows.filter { inR(it.date) } }) } ?: mowStats(mows)

    val irrMm = water.sumOf { it.mm * share(it.zoneId) }
    val irrKl = water.sumOf { it.mm * all.entryArea(it) } / 1000

    private val lib = library
    fun inputCostOf(e: InputEntry): Double? = inputCost(e, findProduct(all.products, lib, e.productId), all.entryArea(e))
    val costRows = ArrayList<Pair<String, Double>>()
    var unpriced = 0
    init {
        inputs.forEach { e -> val c = inputCostOf(e); if (c == null) unpriced++ else costRows += (COST_GROUP[InputCategory.of(e.category).name] ?: "Other") to c }
        if (d.settings.primoPricePerL > 0) primo.forEach { p -> costRows += "PGR" to p.rateMlPer100m2 * p.areaM2 / 100 / 1000 * d.settings.primoPricePerL }
        else unpriced += primo.size
    }
    val costTotal = costRows.sumOf { it.second }

    val perZone: List<ZoneRow>? = if (split && o.breakdown) zoneSets!!.map { st ->
        val zd = st.d
        val zi = zd.inputs.filter { inR(it.date) }; val zm = zd.mows.filter { inR(it.date) }.sortedBy { it.date }; val zw = zd.water.filter { inR(it.date) }
        // An all-areas run is shared by size, in the lawn as it was watered.
        fun kl(e: WaterEntry) = e.mm * all.entryArea(e) * (if (e.zoneId == ALL_ZONES) st.z.areaM2 / all.totalAreaM2 else 1.0)
        ZoneRow(st, nOf(zi) { 1.0 }, mowStats(zm), zw.sumOf { it.mm }, zw.size, zw.sumOf(::kl) / 1000)
    } else null

    fun photoList(): List<PhotoItem> {
        val out = ArrayList<PhotoItem>()
        primo.forEach { e -> e.photos.forEach { out += PhotoItem(it, LocalDate.parse(e.date), e.zoneId, "PGR") } }
        mows.forEach { e -> e.photos.forEach { out += PhotoItem(it, LocalDate.parse(e.date), e.zoneId, "Mowed ${num(e.heightMm)} mm") } }
        inputs.forEach { e -> e.photos.forEach { out += PhotoItem(it, LocalDate.parse(e.date), e.zoneId, e.product) } }
        water.forEach { e -> e.photos.forEach { out += PhotoItem(it, LocalDate.parse(e.date), e.zoneId, "Irrigation ${num(e.mm)} mm") } }
        works.forEach { e -> e.photos.forEach { out += PhotoItem(it, LocalDate.parse(e.date), e.zoneId, workJob(e.job).label) } }
        out.sortBy { it.date }
        if (out.size <= 6) return out
        return (0..5).map { out[(it * (out.size - 1) / 5.0).roundToInt()] }
    }
}

// ---------------- sections ----------------

private fun Doc.summary(R: ReportModel) {
    val W = R.W; val LY = R.LY; val t = ArrayList<Tile>(); val o = R.o
    fun vs(cur: Double, ly: Double?, nrm: Double?): Pair<String?, Int?> = when {
        LY != null && ly != null && ly > 0 -> "${pct((cur / ly - 1) * 100)} vs last year" to (if (cur >= ly) RC.up else RC.red)
        nrm != null && nrm > 0 -> "${pct((cur / nrm - 1) * 100)} vs 10-yr normal" to (if (cur >= nrm) RC.up else RC.red)
        else -> null to null
    }
    if (o.on("pgr")) t += Tile(R.primo.size.toString(), "PGR applications", d = if (R.gaps.isNotEmpty()) "Avg ${num(R.gaps.average(), 0)} GDD apart" else null, dc = RC.up)
    if (o.on("weather") && W.actual.isNotEmpty()) vs(W.gdd, LY?.gdd, W.nGdd).let { (d, c) -> t += Tile(num(W.gdd, 0), "GDD (base ${num(R.d.settings.baseTempC)}°C)", d = d, dc = c) }
    if (o.on("nitrogen")) t += Tile(kg(R.nApplied), "N per 100 m²", unit = "kg N", d = "${num(R.nApplied / R.nTarget * 100, 0)}% of ${num(R.nTarget)} kg yearly target")
    if (o.on("mowing")) t += Tile(R.M.n.toString(), R.M.gap?.let { "Mows · avg ${num(it, 1)} days apart" } ?: "Mows", d = R.M.height?.let { "${num(it, 0)} mm average height" })
    if (o.on("weather") && W.actual.isNotEmpty()) vs(W.rain, LY?.rain, W.nRain).let { (d, c) -> t += Tile(num(W.rain, 0), "Rainfall", unit = "mm", d = d, dc = c) }
    if (o.on("water")) t += Tile(num(R.irrMm, 0), "Irrigation · ${s(R.water.size, "run")}", unit = "mm",
        d = if (R.irrKl > 0) "About ${num(R.irrKl, if (R.irrKl < 10) 1 else 0)} kL over ${num(R.area, 0)} m²" else null)
    if (o.on("weather") && W.actual.isNotEmpty()) t += Tile("${num(W.avgMax ?: 0.0, 1)}°", "Average max temp", d = W.hottest?.let { "Hottest ${num(it.tMax ?: 0.0, 1)}° on ${it.date.dmy()}" })
    if (o.on("costs")) t += Tile(money(R.costTotal), "Products used", d = if (R.area > 0 && R.costTotal > 0) "${money(R.costTotal / R.area)} per m²" else if (R.unpriced > 0) "Add prices in Products" else null)
    kpis(t)
    highlights(highlightText(R))
}

private fun highlightText(R: ReportModel): List<String> {
    val W = R.W; val LY = R.LY; val st = R.d.settings; val o = R.o; val out = ArrayList<String>()
    if (o.on("pgr") && R.gaps.isNotEmpty()) {
        val lo = R.gaps.min(); val hi = R.gaps.max()
        out += if (R.gaps.size == 1) "The PGR was reapplied ${num(lo, 0)} GDD after the previous spray (the model reapplies at ${num(st.reapplyGdd)} GDD)."
        else "PGR reapplications came ${num(lo, 0)}–${num(hi, 0)} GDD apart (the model reapplies at ${num(st.reapplyGdd)} GDD)."
    }
    if (o.on("weather") && W.actual.isNotEmpty()) {
        val ref = LY?.gdd ?: W.nGdd; val refName = if (LY != null) "the same dates last year" else "the 10-year normal"
        var t = if (ref != null && ref > 0) "GDD ran ${num(abs(W.gdd / ref - 1) * 100, 0)}% ${if (W.gdd >= ref) "above" else "below"} $refName" else "${num(W.gdd, 0)} GDD built up"
        if (W.hot > 0) t += ", with ${s(W.hot, "day")} of 35°C or more"
        out += "$t."
    }
    if (o.on("water") && W.et0Days > W.actual.size * 0.8 && W.et0 > 0) {
        val cover = (W.rain + R.irrMm) / W.et0 * 100
        out += "Rain and irrigation covered ${num(cover, 0)}% of evaporation (ET0)" + when { cover < 60 -> ", so the lawn was likely short of water"; cover > 120 -> ", so water was plentiful"; else -> "" } + "."
    }
    if (o.on("nitrogen") && R.nApplied > 0) out += "${kg(R.nApplied)} kg N per 100 m² went on, ${num(R.nApplied / R.nTarget * 100, 0)}% of the ${num(R.nTarget)} kg yearly target."
    if ((o.on("upcoming") || o.on("pgr")) && !R.split) {
        val c = R.cycleOf(R.d, R.pgrZone)
        if (c.cycle.last != null && c.predicted != null && !c.predicted.isBefore(R.today)) out += "Next PGR is due about ${c.predicted.pr()} (${num(c.cycle.gddSince, 0)} of ${num(c.cycle.threshold)} GDD now)."
    }
    return out.take(5)
}

private class Series(val color: Int, val h: List<Double?>, val names: MutableList<String>, val thr: Double, val apps: List<Int>)

private fun Doc.pgrSection(R: ReportModel, charts: Boolean) {
    heading("PGR program")
    if (R.primo.isEmpty()) { para("No PGR applications logged in these dates."); return }
    if (charts && R.W.n > 1) {
        val sets = R.zoneSets?.map { Triple(it.color, it.d, it.z.name) } ?: listOf(Triple(RC.green, R.d, ""))
        val series = ArrayList<Series>()
        sets.forEach { (color, sd, name) ->
            val h = R.eng.history(sd, R.from, R.wxTo).map { it.second }
            val same = series.firstOrNull { it.thr == sd.settings.reapplyGdd && it.h == h }
            if (same != null) same.names += name // zones with the same history share one line
            else series += Series(color, h, mutableListOf(name), sd.settings.reapplyGdd,
                sd.primo.map { LocalDate.parse(it.date) }.filter { !it.isBefore(R.from) && !it.isAfter(R.wxTo) }.map { days(R.from, it).toInt() })
        }
        val top = niceMax(max(series.maxOf { it.thr }, series.flatMap { it.h.filterNotNull() }.maxOrNull() ?: 0.0) * 1.08)
        val f = frame(130f, R.W.n, R.from, top, listOf(0.0, (top / 2).roundToInt().toDouble(), top), { num(it, 0) })
        series.map { it.thr }.distinct().forEach { thr ->
            line(f.x0, f.Y(thr), f.x1, f.Y(thr), RC.thresh, 0.8f, dash = true)
            text(f.x1, f.Y(thr) - 3, "Reapply at ${num(thr)} GDD", 6.8f, color = RC.thresh, anchor = Paint.Align.RIGHT)
        }
        series.forEach { s ->
            var seg = ArrayList<Pair<Float, Float>>()
            s.h.forEachIndexed { i, v ->
                if (v == null) { poly(seg, s.color, 1.4f); seg = ArrayList(); return@forEachIndexed }
                if (i in s.apps && seg.isNotEmpty()) { seg += f.X(i) to f.Y(0.0); poly(seg, s.color, 1.4f); seg = arrayListOf(f.X(i) to f.Y(0.0)) }
                seg += f.X(i) to f.Y(min(v, top))
            }
            poly(seg, s.color, 1.4f)
            s.apps.forEach { circle(f.X(it), f.Y(0.0), 2.6f, fill = s.color) }
        }
        f.done()
        legend(if (R.split) series.map { Legend(it.color, it.names.joinToString(", "), true) }
        else listOf(Legend(RC.green, "GDD since last PGR", true), Legend(RC.thresh, "Reapply threshold", true), Legend(RC.green, "Application")))
    }
    val ac = R.hasArea
    val cols = listOfNotNull(Col("Date", 82f), if (ac) Col("Area", 82f) else null, Col("Rate (mL/100 m²)", 80f, true), Col("Product used", 74f, true),
        Col("Days since last", 70f, true), Col("GDD since last", 0f, true))
    table(cols, R.pgrRows.map { r -> listOfNotNull(LocalDate.parse(r.p.date).pr(), if (ac) R.areaCell(r.p.zoneId) else null, num(r.p.rateMlPer100m2),
        "${num(r.p.rateMlPer100m2 * r.p.areaM2 / 100, 1)} mL", r.prevDays?.toString() ?: "–", r.prevGdd?.let { num(it, 0) } ?: "–") })
}

private fun Doc.inputsSection(R: ReportModel) {
    heading("Inputs")
    if (R.inputs.isEmpty()) { para("No inputs logged in these dates."); return }
    val ac = R.hasArea
    val cols = listOfNotNull(Col("Date", 44f), if (ac) Col("Area", 70f) else null, Col("Product"), Col("Type", 86f), Col("Rate", 62f, true), Col("kg N/100 m²", 50f, true), Col("Cost", 42f, true))
    var nT = 0.0; var cT = 0.0
    val rows = R.inputs.map { e ->
        val n = nPer100(e, R.all.entryArea(e)); val c = R.inputCostOf(e)
        nT += (n ?: 0.0) * R.share(e.zoneId); cT += c ?: 0.0
        val cat = InputCategory.of(e.category)
        listOfNotNull(LocalDate.parse(e.date).dmy(), if (ac) R.areaCell(e.zoneId) else null, Cell(e.product.ifBlank { "–" }, bold = true), SHORT_CAT[cat.name] ?: cat.label,
            "${num(e.rate, 3)} ${e.rateUnit}", n?.let { kg(it) } ?: "–", c?.let { money(it) } ?: "–")
    }
    table(cols, rows, total = listOfNotNull(s(R.inputs.size, "application"), if (ac) "" else null, "", "", "", kg(nT), if (cT > 0) money(cT) else "–"))
}

private fun Doc.nitrogenSection(R: ReportModel) {
    heading("Nitrogen budget", 60f)
    val rows = ArrayList<Triple<String, Int, Double>>()
    if (R.perZone != null) { R.perZone.forEach { rows += Triple(it.set.z.name, it.set.color, it.n) }; rows += Triple("Whole lawn", RC.green, R.nApplied) }
    else rows += Triple(if (R.zid == ALL_ZONES) "Lawn" else R.all.zoneName(R.zid), RC.green, R.nApplied)
    rows.forEach { (name, color, v) ->
        ensure(16f)
        val b = name == "Whole lawn"
        text(MG, y + 8, name, 8.5f, b)
        val bx = MG + 90; val bw = CW - 90 - 120
        rect(bx, y + 2, bw, 7f, fill = RC.track, r = 3.5f)
        rect(bx, y + 2, max(7f, (bw * min(1.0, v / R.nTarget)).toFloat()), 7f, fill = color, r = 3.5f)
        text(PW - MG, y + 8, "${kg(v)} kg · ${num(v / R.nTarget * 100, 0)}%", 8.5f, b, anchor = Paint.Align.RIGHT)
        y += 15
    }
    para("kg of nitrogen per 100 m² applied in these dates, against a ${num(R.nTarget)} kg yearly target" +
        (if (R.d.settings.nTargetKgPer100m2 > 0) "" else " (Lawn Solutions TifTuf maximum, change it in Settings)") + "." +
        (if (R.split) " The whole-lawn figure weights each area by its size." else "") +
        (if (R.nMissing > 0) " ${R.nMissing} fertiliser entr${if (R.nMissing == 1) "y has" else "ies have"} no NPK and aren't counted." else ""))
}

private fun Doc.mowingSection(R: ReportModel) {
    heading("Mowing")
    if (R.mows.isEmpty()) { para("No mows logged in these dates."); return }
    fun row(c: Any, st: MowStats) = listOf(c, st.n.toString(), st.height?.let { "${num(it, 0)} mm" } ?: "–", st.gap?.let { num(it, 1) } ?: "–", st.clip?.let { "${num(it * 100, 0)}%" } ?: "–")
    val cols = listOf(Col("Area"), Col("Mows", 60f, true), Col("Avg height", 80f, true), Col("Avg days apart", 90f, true), Col("Clippings collected", 100f, true))
    if (R.perZone != null) table(cols, R.perZone.filter { it.mow.n > 0 }.map { row(Cell(it.set.z.name, dot = it.set.color), it.mow) }, total = row("All areas", R.M))
    else table(cols, listOf(row(if (R.zid == ALL_ZONES) "Lawn" else R.all.zoneName(R.zid), R.M)))
    val hs = R.mows.map { it.heightMm }
    if (hs.min() != hs.max()) para("Height of cut ranged from ${num(hs.min())} to ${num(hs.max())} mm.")
}

private fun Doc.workSection(R: ReportModel) {
    if (R.works.isEmpty()) return // most reports have none
    heading("Lawn work", 60f)
    val ac = R.hasArea
    table(listOfNotNull(Col("Date", 70f), Col("Job", 100f), if (ac) Col("Area", 110f) else null, Col("Details")), R.works.map { w ->
        listOfNotNull(LocalDate.parse(w.date).pr(), Cell(workJob(w.job).label, bold = true),
            if (!ac) null else if (w.zones.isNotEmpty()) Cell(w.zones.joinToString(", ") { R.all.zoneName(it) }) else R.areaCell(w.zoneId),
            listOf(if (w.group != 0L) "Renovation" else "", workText(R.all, w)).filter { it.isNotEmpty() }.joinToString(" · ").ifEmpty { "–" })
    })
}

private fun Doc.weatherSection(R: ReportModel, charts: Boolean) {
    val W = R.W
    heading("Weather")
    if (W.actual.isEmpty()) { para("No weather history for these dates yet."); return }
    if (charts && W.n > 1) {
        val hi = W.days.maxOf { it.tMax ?: 0.0 }; val top = max(40.0, Math.ceil(hi / 10) * 10)
        val f = frame(130f, W.n, R.from, top, listOf(0.0, 10.0, 20.0, 30.0, 40.0).filter { it <= top }, { "${num(it, 0)}°" }, right = true)
        val rainTop = max(20.0, Math.ceil(W.days.maxOf { it.rain ?: 0.0 } / 10) * 10)
        val rh = (f.y1 - f.y0) * 0.45f
        val ok = W.days.withIndex().filter { it.value.tMax != null && it.value.tMin != null }
        poly(ok.map { f.X(it.index) to f.Y(it.value.tMax!!) } + ok.reversed().map { f.X(it.index) to f.Y(it.value.tMin!!) }, fill = RC.band)
        val bw = max(0.8f, min(4f, (f.x1 - f.x0) / W.n * 0.6f))
        W.days.forEachIndexed { i, v -> val r = v.rain ?: 0.0; if (r >= 0.2) { val h = (min(1.0, r / rainTop) * rh).toFloat(); rect(f.X(i) - bw / 2, f.y1 - h, bw, h, fill = RC.rain) } }
        poly(ok.map { f.X(it.index) to f.Y(it.value.tMax!!) }, RC.hot, 1f)
        poly(ok.map { f.X(it.index) to f.Y(it.value.tMin!!) }, RC.cold, 1f)
        text(f.x1 + 4, f.y1 - rh + 3, "${num(rainTop, 0)} mm", 6.8f, color = RC.rain)
        f.done()
        legend(listOf(Legend(RC.hot, "Max °C", true), Legend(RC.cold, "Min °C", true), Legend(RC.rain, "Rain (mm)")))
    }
    val rows = W.days.groupBy { it.date.withDayOfMonth(1) }.map { (m, v) ->
        val a = v.filter { it.src != Src.NORMAL && it.tMax != null }; val nr = a.mapNotNull { R.eng.normalDay(it.date) }
        val rain = a.sumOf { it.rain ?: 0.0 }; val gdd = a.sumOf { it.gdd }
        val nRain = if (nr.size == a.size && a.isNotEmpty()) nr.sumOf { it.rain ?: 0.0 } else null
        val nG = if (nr.size == a.size && a.isNotEmpty()) nr.sumOf { it.gdd } else null
        val soil = a.avgOf { it.soil }
        val partial = v.size < m.lengthOfMonth()
        listOf(m.format(MONTH) + (if (partial) " (${v.size} d)" else ""), "${num(a.avgOf { it.tMax } ?: 0.0, 1)}°", "${num(a.avgOf { it.tMin } ?: 0.0, 1)}°",
            a.count { (it.tMax ?: 0.0) >= 35 }.toString(), "${num(rain, 0)} mm",
            nRain?.let { Cell("${if (rain - it >= 0) "+" else "−"}${num(abs(rain - it), 0)}", color = if (rain >= it) RC.up else RC.red) } ?: "–",
            num(gdd, 0), nG?.takeIf { it > 0 }?.let { Cell(pct((gdd / it - 1) * 100), color = if (gdd >= it) RC.up else RC.red) } ?: "–",
            soil?.let { "${num(it, 1)}°" } ?: "–")
    }
    table(listOf(Col("Month"), Col("Avg max", 48f, true), Col("Avg min", 48f, true), Col("Days 35°+", 46f, true), Col("Rain", 50f, true),
        Col("vs normal", 48f, true), Col("GDD", 40f, true), Col("vs normal", 48f, true), Col("Soil 6 cm", 48f, true)), rows)
    R.LY?.let { para("Same dates last year: ${num(it.gdd, 0)} GDD, ${num(it.rain, 0)} mm rain, average max ${num(it.avgMax ?: 0.0, 1)}°C, ${it.primo} PGR applications and ${it.mows} mows.") }
    if (!R.to.isBefore(R.today)) para("Weather covers whole days up to yesterday. Soil temperature is only kept for the last 3 months.")
}

private fun Doc.waterSection(R: ReportModel, charts: Boolean) {
    val W = R.W
    heading("Irrigation & water balance")
    val irrByDay = HashMap<LocalDate, Double>()
    R.water.forEach { e -> val k = LocalDate.parse(e.date); irrByDay[k] = (irrByDay[k] ?: 0.0) + e.mm * R.share(e.zoneId) }
    if (charts && W.n > 6) {
        data class Week(val i: Int, val rain: Double, val irr: Double, val et: Double, val n: Int)
        val weeks = (0 until W.n step 7).map { i -> val sl = W.days.subList(i, min(W.n, i + 7))
            Week(i, sl.sumOf { it.rain ?: 0.0 }, sl.sumOf { irrByDay[it.date] ?: 0.0 }, sl.sumOf { it.et0 ?: 0.0 }, sl.size) }
        val top = niceMax(max(10.0, weeks.maxOf { max(it.rain + it.irr, it.et) }) * 1.1)
        val f = frame(120f, W.n, R.from, top, listOf(0.0, (top / 2).roundToInt().toDouble(), top), { num(it, 0) })
        val bw = (f.x1 - f.x0) / W.n * 7 * 0.6f
        fun cx(w: Week) = f.X(min(W.n - 1.0, w.i + (w.n - 1) / 2.0))
        weeks.forEach { w ->
            val x = cx(w) - bw / 2
            if (w.rain > 0) rect(x, f.Y(w.rain), bw, f.y1 - f.Y(w.rain), fill = RC.rain)
            if (w.irr > 0) rect(x, f.Y(w.rain + w.irr), bw, f.Y(w.rain) - f.Y(w.rain + w.irr), fill = RC.irr)
        }
        poly(weeks.map { cx(it) to f.Y(it.et) }, RC.et, 1.6f)
        f.done()
        legend(listOf(Legend(RC.rain, "Rain (mm/week)"), Legend(RC.irr, "Irrigation"), Legend(RC.et, "Evaporation (ET0)", true)))
    }
    val bal = W.rain + R.irrMm - W.et0
    kpis(listOf(Tile(num(W.rain, 0), "Rain", "mm"), Tile(num(R.irrMm, 0), "Irrigation (${s(R.water.size, "run")})", "mm"), Tile(num(W.et0, 0), "Evaporation (ET0)", "mm"),
        Tile("${if (bal >= 0) "+" else "−"}${num(abs(bal), 0)}", if (bal >= 0) "Water surplus" else "Water deficit", "mm")))
    R.perZone?.let { pz ->
        table(listOf(Col("Area"), Col("Runs", 60f, true), Col("Irrigation", 80f, true), Col("Water used", 90f, true)),
            pz.map { listOf(Cell(it.set.z.name, dot = it.set.color), it.irrRuns.toString(), "${num(it.irrMm, 0)} mm", "${num(it.irrKl, 1)} kL") },
            total = listOf("Whole lawn (weighted by area)", R.water.size.toString(), "${num(R.irrMm, 0)} mm", "${num(R.irrKl, 1)} kL"))
    }
    para("Warm-season grass needs about 60–70% of ET0 to stay green (cool-season about 80%). ET0 is the evaporation from a reference lawn, from Open-Meteo." +
        if (R.split) " All-areas irrigation is weighted by each area's size." else "")
}

private data class Spray(val date: LocalDate, val product: String, val zone: Long, val rate: String)

private fun Doc.spraySection(R: ReportModel) {
    heading("Spray record")
    val list = (R.primo.map { Spray(LocalDate.parse(it.date), "PGR", it.zoneId, "${num(it.rateMlPer100m2)} mL/100 m²") } +
        R.inputs.filter { it.form == InputForm.LIQUID }.map { Spray(LocalDate.parse(it.date), it.product, it.zoneId, "${num(it.rate, 3)} ${it.rateUnit}") }).sortedBy { it.date }
    if (list.isEmpty()) { para("No PGR or liquid applications logged in these dates."); return }
    val ac = R.hasArea
    table(listOfNotNull(Col("Date", 72f), Col("Product"), if (ac) Col("Area", 70f) else null, Col("Rate", 78f, true), Col("Max wind", 62f, true),
        Col("Temp", 52f, true), Col("Rain day + next", 58f, true)), list.map { sp ->
        val w = R.eng.raw(sp.date); val n = R.eng.raw(sp.date.plusDays(1))
        val rain = w?.rain?.let { it + (n?.rain ?: 0.0) }
        listOfNotNull(sp.date.pr(), Cell(sp.product, bold = true), if (ac) R.areaCell(sp.zone) else null, sp.rate,
            w?.wind?.let { "${num(it, 0)} km/h ${compass(w.windDir)}" } ?: "–",
            if (w?.tMax != null && w.tMin != null) "${num(w.tMin, 0)}–${num(w.tMax, 0)}°" else "–", rain?.let { "${num(it, 0)} mm" } ?: "–")
    })
    para("Daily weather for each spray date from Open-Meteo: maximum wind at 10 m, low and high temperature, and rain on the day and the day after. Logs don't record the time of day, so check your own notes for exact conditions.")
}

private fun Doc.costsSection(R: ReportModel) {
    heading("Costs", 60f)
    if (R.costRows.isEmpty()) { para("No costs yet. Add a price and pack size to your products (and the PGR price in Settings) to see spend here."); return }
    val g = R.costRows.groupBy({ it.first }, { it.second }).mapValues { it.value.sum() }
    table(listOf(Col("Group"), Col("Spend", 90f, true), Col("Share", 90f, true)),
        g.entries.sortedByDescending { it.value }.map { listOf(it.key, money(it.value), "${num(it.value / R.costTotal * 100, 0)}%") },
        total = listOf("Total", money(R.costTotal), if (R.area > 0) "${money(R.costTotal / R.area)}/m²" else ""))
    if (R.unpriced > 0) para("${R.unpriced} entr${if (R.unpriced == 1) "y has" else "ies have"} no price and aren't counted.")
}

private fun Doc.photosSection(R: ReportModel, photos: List<PhotoItem>) {
    heading("Photos", 140f)
    val list = photos.filter { it.bmp != null }
    if (list.isEmpty()) { para("No photos on entries in these dates."); return }
    val g = 8f; val w = (CW - 2 * g) / 3; val h = w * 0.72f
    list.chunked(3).forEach { row ->
        ensure(h + 30)
        row.forEachIndexed { k, p ->
            val x = MG + k * (w + g)
            image(x, y, w, h, p.bmp!!, 6f)
            val cap = listOfNotNull(p.date.dmy(), if (R.all.multiZone) R.all.zoneName(p.zone).replace("All zones", "All areas") else null, p.label).joinToString(" · ")
            wrap(cap, w - 4, 7.5f).take(2).forEachIndexed { j, l -> text(x + 2, y + h + 11 + j * 9.5f, l, 7.5f, color = RC.muted) }
        }
        y += h + 30
    }
}

private fun Doc.upcomingSection(R: ReportModel) {
    heading("Coming up", 60f)
    val rows = ArrayList<Pair<LocalDate, List<Any?>>>()
    val sets = R.zoneSets?.map { Triple(it.d, it.z.id, Cell(it.z.name, dot = it.color)) } ?: listOf(Triple(R.d, R.pgrZone, R.areaCell(R.zid)))
    sets.forEach { (sd, id, cell) ->
        val on = R.cycleOf(sd, id)
        val c = on.cycle
        if (c.last != null && on.predicted != null) rows += on.predicted to listOf(if (!on.predicted.isAfter(R.today)) "Now" else "~${on.predicted.pr()}", Cell("PGR", bold = true), cell,
            "${num(c.gddSince, 0)} of ${num(c.threshold)} GDD since ${LocalDate.parse(c.last.date).dmy()}")
    }
    R.dues.take(8).forEach { du -> rows += (du.date ?: LocalDate.MAX) to listOf(
        du.date?.let { if (it.isBefore(R.today) || (it == R.today && du.was!!.isBefore(it))) "Overdue" else it.pr() } ?: "–",
        du.due.entry.product, R.areaCell(du.due.entry.zoneId), du.due.basis) }
    if (rows.isEmpty()) { para("Nothing due. Log a PGR application or turn on reminders for your inputs."); return }
    rows.sortBy { it.first }
    val ac = R.hasArea
    table(listOfNotNull(Col("Due", 78f), Col("What", 130f), if (ac) Col("Area", 80f) else null, Col("Why")), rows.map { (_, c) -> if (ac) c else c.filterIndexed { i, _ -> i != 2 } })
    para("As of ${R.today.pr()}, from the forecast and climate averages.")
}

private fun Doc.notesSection(R: ReportModel) {
    heading("Notes from logs", 50f)
    val rows = ArrayList<List<Any?>>()
    val ac = R.hasArea
    fun add(date: String, what: String, z: Long, note: String) { if (note.isNotBlank()) rows += listOfNotNull(date, what, if (ac) R.areaCell(z) else null, note) }
    R.primo.forEach { add(it.date, "PGR", it.zoneId, it.notes) }
    R.mows.forEach { add(it.date, "Mow", it.zoneId, it.notes) }
    R.inputs.forEach { add(it.date, it.product, it.zoneId, it.notes) }
    R.water.forEach { add(it.date, "Irrigation", it.zoneId, it.notes) }
    R.works.forEach { add(it.date, workJob(it.job).label, it.zoneId, it.notes) }
    if (rows.isEmpty()) { para("No notes on entries in these dates."); return }
    rows.sortBy { it[0] as String }
    table(listOfNotNull(Col("Date", 50f), Col("Entry", 110f), if (ac) Col("Area", 78f) else null, Col("Note")),
        rows.map { r -> listOf(LocalDate.parse(r[0] as String).dmy()) + r.drop(1) })
}

/** Lays the report out on A4 pages. */
fun layoutReport(R: ReportModel, logo: Bitmap?, photos: List<PhotoItem>): Doc {
    val o = R.o; val st = R.all.settings
    val zoneLabel = if (R.zid == ALL_ZONES) (if (R.all.multiZone) "${R.all.zoneList().size} areas" else R.d.settings.grassName()) else R.all.zoneName(R.zid)
    val rangeText = "${R.from.dmy()} ${if (R.from.year != R.to.year) "${R.from.year} " else ""}– ${R.to.dmy()} ${R.to.year}"
    val metaLines = listOf("$rangeText (${days(R.from, R.to) + 1} days)", "${st.locationName} · $zoneLabel · ${num(R.area, 0)} m²",
        listOfNotNull(o.preparedBy.trim().ifBlank { null }?.let { "Prepared by $it" }, o.preparedFor.trim().ifBlank { null }?.let { "for $it" }, "${R.today.dmy()} ${R.today.year}").joinToString(" · "))
    val doc = Doc(ReportMeta(o.title.trim().ifBlank { "Lawn report" }, metaLines, rangeText, logo))
    val charts = o.layout == "detailed"
    if (o.on("summary") || o.layout == "onepage") doc.summary(R)
    if (o.layout == "onepage") { if (o.on("upcoming")) doc.upcomingSection(R); return doc.finish() }
    if (o.on("pgr")) doc.pgrSection(R, charts)
    if (o.on("inputs")) doc.inputsSection(R)
    if (o.on("nitrogen")) doc.nitrogenSection(R)
    if (o.on("mowing")) doc.mowingSection(R)
    if (o.on("work")) doc.workSection(R)
    if (o.on("weather")) doc.weatherSection(R, charts)
    if (o.on("water")) doc.waterSection(R, charts)
    if (o.on("spray")) doc.spraySection(R)
    if (o.on("costs")) doc.costsSection(R)
    if (o.on("photos")) doc.photosSection(R, photos)
    if (o.on("upcoming")) doc.upcomingSection(R)
    if (o.on("notes")) doc.notesSection(R)
    return doc.finish()
}
