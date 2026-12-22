package com.turfgdd.app.gdd

import com.turfgdd.app.data.AppData
import com.turfgdd.app.data.InputCategory
import com.turfgdd.app.data.InputEntry
import com.turfgdd.app.data.PrimoApp
import com.turfgdd.app.data.ReminderMode
import com.turfgdd.app.data.Settings
import com.turfgdd.app.data.coolSeason
import com.turfgdd.app.data.WeatherCache
import com.turfgdd.app.data.WeatherDay
import java.time.LocalDate
import java.time.temporal.ChronoUnit
import kotlin.math.max
import kotlin.math.min

enum class Src { ACTUAL, FORECAST, NORMAL }

data class DayVal(
    val date: LocalDate,
    val tMax: Double?,
    val tMin: Double?,
    val gdd: Double,
    val src: Src,
    val rain: Double? = null,
    val et0: Double? = null,
    val soil: Double? = null,
    /** Cool-season grass model (picks the growth potential curve). */
    val cool: Boolean = false,
)

enum class Zone(val label: String, val detail: String) {
    NONE("No application logged", "Log your first PGR application to start tracking."),
    BUILDING("Taking effect", "Regulation is building after the application."),
    PEAK("Peak suppression", "Growth regulation is at or near its strongest."),
    SOON("Reapply soon", "Suppression is starting to wane. Plan your next application."),
    PAUSED("Paused: not growing", "The grass is barely growing, so PGR can wait. Reminders start again when growth returns."),
    DUE("Reapply now", "You've reached the reapplication interval."),
    OVERDUE("Overdue: rebound risk", "Past the interval. Growth can rebound above untreated levels."),
}

data class Cycle(
    val last: PrimoApp?,
    val gddSince: Double,
    val threshold: Double,
    val predicted: LocalDate?,
    val predictedSrc: Src?,
    val zone: Zone,
    /** Near or past the interval, but the grass is barely growing, so there's nothing to regulate yet. */
    val paused: Boolean = false,
) {
    val fraction: Double get() = if (threshold <= 0) 0.0 else gddSince / threshold
}

data class ProjPoint(val date: LocalDate, val cum: Double, val src: Src, val reapply: Boolean)

/** [zones] = in All areas, the zones the entry is still the latest log for (empty in a zone's own view). */
data class Due(val entry: InputEntry, val date: LocalDate?, val progress: Double, val basis: String, val zones: List<Long> = emptyList())

/** PGR is paused while the 14-day average growth potential is below this (%), the app's "Dormant" level. */
const val PGR_MIN_GP = 10.0

/** GDD = max(0, (Tmax + Tmin) / 2 - base). Simple averaging method used in the turf PGR research. */
fun dailyGdd(tMax: Double, tMin: Double, base: Double) = max(0.0, (tMax + tMin) / 2.0 - base)

/**
 * GDD maths for one base temperature. [cool] = cool-season grass (growth potential curve). Zones can use different
 * grass models: [forSettings] returns a sibling engine for another base, sharing the same weather, and the cycle /
 * projection / history functions switch to the right sibling automatically from the data's settings.
 */
class Engine(
    private val wx: WeatherCache?,
    val base: Double,
    val today: LocalDate = LocalDate.now(),
    val cool: Boolean = base < 5.0,
    private val siblings: HashMap<Pair<Double, Boolean>, Engine> = HashMap(),
) {
    constructor(wx: WeatherCache?, s: Settings, today: LocalDate = LocalDate.now()) : this(wx, s.baseTempC, today, s.coolSeason())

    init { siblings[base to cool] = this }

    /** Engine for another grass model (same weather). */
    fun forModel(b: Double, c: Boolean): Engine =
        if (b == base && c == cool) this else siblings.getOrPut(b to c) { Engine(wx, b, today, c, siblings) }

    fun forSettings(s: Settings): Engine = forModel(s.baseTempC, s.coolSeason())

    private val byDate = HashMap<LocalDate, WeatherDay>()
    val forecastEnd: LocalDate?
    val earliest: LocalDate?
    val hasWeather: Boolean
    val hasNormals: Boolean

    // Climate normals indexed by day of a leap year (1..366)
    private val nGdd = DoubleArray(367)
    private val nMax = DoubleArray(367)
    private val nMin = DoubleArray(367)
    private val nRain = DoubleArray(367)

    init {
        wx?.archive?.forEach { d -> runCatching { byDate[LocalDate.parse(d.date)] = d } }
        wx?.recent?.forEach { d ->
            if (d.tMax != null && d.tMin != null) runCatching {
                val ld = LocalDate.parse(d.date)
                // keep archive soil-less entries but prefer recent data
                byDate[ld] = d
            }
        }
        forecastEnd = wx?.recent?.lastOrNull { it.tMax != null }?.let { LocalDate.parse(it.date) }
        earliest = byDate.keys.minOrNull()
        hasWeather = byDate.isNotEmpty()

        val sG = DoubleArray(367); val sX = DoubleArray(367); val sN = DoubleArray(367); val sR = DoubleArray(367); val cnt = IntArray(367)
        wx?.archive?.forEach { d ->
            val mx = d.tMax ?: return@forEach; val mn = d.tMin ?: return@forEach
            val ld = runCatching { LocalDate.parse(d.date) }.getOrNull() ?: return@forEach
            val i = idx(ld)
            sG[i] += dailyGdd(mx, mn, base); sX[i] += mx; sN[i] += mn; sR[i] += d.rain ?: 0.0; cnt[i]++
        }
        hasNormals = cnt.count { it > 0 } > 300
        if (hasNormals) {
            // 15-day circular moving average for smooth normals
            for (i in 1..366) {
                var g = 0.0; var x = 0.0; var n = 0.0; var r = 0.0; var c = 0
                for (k in -7..7) {
                    var j = i + k; if (j < 1) j += 366; if (j > 366) j -= 366
                    if (cnt[j] > 0) { g += sG[j] / cnt[j]; x += sX[j] / cnt[j]; n += sN[j] / cnt[j]; r += sR[j] / cnt[j]; c++ }
                }
                if (c > 0) { nGdd[i] = g / c; nMax[i] = x / c; nMin[i] = n / c; nRain[i] = r / c }
            }
        }
    }

    private fun idx(d: LocalDate) = LocalDate.of(2000, d.monthValue, d.dayOfMonth).dayOfYear

    fun day(d: LocalDate): DayVal {
        val w = byDate[d]
        if (w?.tMax != null && w.tMin != null) {
            val src = if (d.isBefore(today)) Src.ACTUAL else Src.FORECAST
            return DayVal(d, w.tMax, w.tMin, dailyGdd(w.tMax, w.tMin, base), src, w.rain, w.et0, w.soil, cool)
        }
        val i = idx(d)
        return if (hasNormals) DayVal(d, nMax[i], nMin[i], nGdd[i], Src.NORMAL, nRain[i], cool = cool)
        else DayVal(d, null, null, 0.0, Src.NORMAL, cool = cool)
    }

    /** 10-year average for a calendar day, or null without normals. */
    fun normalDay(d: LocalDate): DayVal? {
        if (!hasNormals) return null
        val i = idx(d)
        return DayVal(d, nMax[i], nMin[i], nGdd[i], Src.NORMAL, nRain[i], cool = cool)
    }

    /** The stored weather for a day (wind etc.), or null. */
    fun raw(d: LocalDate): WeatherDay? = byDate[d]

    fun range(from: LocalDate, toIncl: LocalDate): List<DayVal> {
        val out = ArrayList<DayVal>()
        var d = from
        while (!d.isAfter(toIncl)) { out += day(d); d = d.plusDays(1) }
        return out
    }

    fun gddBetween(fromIncl: LocalDate, toIncl: LocalDate): Double =
        if (toIncl.isBefore(fromIncl)) 0.0 else range(fromIncl, toIncl).sumOf { it.gdd }

    /** First date where GDD summed from [start] (inclusive) reaches [target]. */
    fun dateReaching(start: LocalDate, target: Double, limitDays: Int = 730): Pair<LocalDate, Src>? {
        if (!hasWeather) return null
        var cum = 0.0
        var d = start
        repeat(limitDays) {
            val v = day(d)
            cum += v.gdd
            if (cum >= target) return d to v.src
            d = d.plusDays(1)
        }
        return null
    }

    private val slow = HashMap<LocalDate, Boolean>()

    /** True when the grass is barely growing on a day (average growth potential of that day and the 13 before it). */
    fun slowGrowth(d: LocalDate): Boolean = slow.getOrPut(d) {
        val g = range(d.minusDays(13), d).mapNotNull { it.gp() }
        g.isNotEmpty() && g.average() < PGR_MIN_GP
    }

    private val dormant = HashMap<LocalDate, Boolean>()

    /** True when cold has stopped growth (two weeks of heat can stop a cool-season grass too, but it still needs water). */
    fun dormant(d: LocalDate): Boolean = dormant.getOrPut(d) {
        val t = range(d.minusDays(13), d).mapNotNull { v -> if (v.tMax != null && v.tMin != null) (v.tMax + v.tMin) / 2 else null }
        slowGrowth(d) && t.isNotEmpty() && t.average() < GP_COOL_OPT
    }

    fun cycle(data: AppData): Cycle {
        forSettings(data.settings).let { if (it !== this) return it.cycle(data) }
        val s = data.settings
        val last = data.primo.maxByOrNull { it.date }
        if (last == null) return Cycle(null, 0.0, s.reapplyGdd, null, null, Zone.NONE)
        val appDate = LocalDate.parse(last.date)
        val since = gddBetween(appDate, today)
        var pred = dateReaching(appDate, s.reapplyGdd)
        val f = if (s.reapplyGdd > 0) since / s.reapplyGdd else 0.0
        val warn = s.warnPercent / 100.0
        // Near or past the interval while the grass is barely growing: wait until growth returns.
        val paused = f >= warn && slowGrowth(today)
        pred?.let { p ->
            if (paused || p.first.isAfter(today)) {
                if (hasNormals) {
                    var d = if (p.first.isAfter(today)) p.first else today
                    var i = 0
                    while (i++ < 300 && slowGrowth(d)) d = d.plusDays(1)
                    pred = d to day(d).src
                } else if (paused) pred = null
            }
        }
        val zone = when {
            paused -> Zone.PAUSED
            f >= 1.15 -> Zone.OVERDUE
            f >= 1.0 -> Zone.DUE
            f >= warn -> Zone.SOON
            f >= 0.45 -> Zone.PEAK
            else -> Zone.BUILDING
        }
        return Cycle(last, since, s.reapplyGdd, pred?.first, pred?.second, zone, paused)
    }

    /** Projection of "GDD since application" for the next [days], assuming you reapply each time the interval is reached. [first] = the date the Today card gives the next spray. */
    fun projection(data: AppData, days: Int, first: LocalDate? = null): List<ProjPoint> {
        forSettings(data.settings).let { if (it !== this) return it.projection(data, days, first) }
        val s = data.settings
        val last = data.primo.maxByOrNull { it.date }
        var cum = if (last == null) 0.0 else gddBetween(LocalDate.parse(last.date), today.minusDays(1))
        val out = ArrayList<ProjPoint>()
        var wait = first?.let { maxOf(it, today) }
        for (v in range(today, today.plusDays(days.toLong()))) {
            if (wait == null && cum >= s.reapplyGdd && out.isEmpty() && !slowGrowth(v.date)) cum = 0.0 // already overdue: assume applied today
            cum += v.gdd
            val re = if (wait != null) v.date == wait else s.reapplyGdd > 0 && cum >= s.reapplyGdd && !slowGrowth(v.date)
            if (re) wait = null
            out += ProjPoint(v.date, cum, v.src, re)
            if (re) cum = 0.0
        }
        return out
    }

    /** Actual "GDD since last application" for each past day (null before the first application). */
    fun history(data: AppData, from: LocalDate, toIncl: LocalDate): List<Pair<DayVal, Double?>> {
        forSettings(data.settings).let { if (it !== this) return it.history(data, from, toIncl) }
        val apps = data.primo.map { LocalDate.parse(it.date) }.sorted()
        val firstNeeded = apps.lastOrNull { !it.isAfter(from) }
        var cum: Double? = if (firstNeeded != null) gddBetween(firstNeeded, from.minusDays(1)) else null
        val appSet = apps.toSet()
        return range(from, toIncl).map { v ->
            if (v.date in appSet) cum = 0.0
            cum = cum?.plus(v.gdd)
            v to cum
        }
    }

    /** When a logged product is due again. [entry] = the log to report it for, when [e] is a copy with another start date. */
    fun due(e: InputEntry, entry: InputEntry = e): Due? {
        val start = LocalDate.parse(e.date)
        val elapsed = ChronoUnit.DAYS.between(start, today).toDouble()
        return when (e.reminderMode) {
            ReminderMode.MANUAL -> {
                if (e.intervalDays <= 0) null
                else Due(entry, start.plusDays(e.intervalDays.toLong()), elapsed / e.intervalDays, "Every ${e.intervalDays} days")
            }
            ReminderMode.AUTO -> {
                val cat = InputCategory.of(e.category)
                val cap = if (e.intervalDays > 0) e.intervalDays else cat.autoMaxDays
                val capDate = start.plusDays(cap.toLong())
                if (cat.autoGdd > 0 && hasWeather) {
                    val since = gddBetween(start, today)
                    val gDate = dateReaching(start, cat.autoGdd)?.first
                    val date = if (gDate == null || gDate.isAfter(capDate)) capDate else gDate
                    Due(entry, date, max(since / cat.autoGdd, elapsed / cap),
                        "Auto: ${since.toInt()} of ${cat.autoGdd.toInt()} GDD (max $cap days)")
                } else Due(entry, capDate, elapsed / cap, "Auto: every $cap days")
            }
            else -> null
        }
    }

    /** Latest entry per product that still has an open reminder. In All areas, every zone's own. */
    fun activeDues(data: AppData): List<Due> =
        if (data.allAreas) data.zoneList().flatMap { z -> activeDues(data.copy(allAreas = false).forZone(z)).map { it.copy(zones = listOf(z.id)) } }
            .groupBy { it.entry.id }.values.map { l -> l.first().copy(zones = l.flatMap { it.zones }) }.sortedBy { it.date }
        else data.inputs.groupBy { it.product.trim().lowercase() }
            .mapNotNull { (_, list) -> list.maxByOrNull { it.date } }
            .filter { it.reminderMode != ReminderMode.NONE && !it.reminderDone }
            .mapNotNull { due(it) }
            .sortedBy { it.date }

    /**
     * Estimated growth regulation (0–100% of peak) for each of the next [days] days, assuming you reapply at the
     * interval. Overlapping applications: the stronger effect wins.
     */
    fun regulationOutlook(data: AppData, days: Int, first: LocalDate? = null): List<Pair<DayVal, Double>> {
        forSettings(data.settings).let { if (it !== this) return it.regulationOutlook(data, days, first) }
        val s = data.settings
        val proj = projection(data, days, first)
        val last = data.primo.maxByOrNull { it.date }?.let { LocalDate.parse(it.date) }
        val dayVals = range(today, today.plusDays(days.toLong()))
        val starts = ArrayList<Double>() // cumulative GDD (from today) at the start of each application
        if (last != null) {
            val before = gddBetween(last, today.minusDays(1))
            starts += -before
            if (first == null && before >= s.reapplyGdd && !slowGrowth(today)) starts += 0.0 // already overdue: projection assumes you apply today
        }
        var cum = 0.0
        val out = ArrayList<Pair<DayVal, Double>>()
        dayVals.forEachIndexed { i, v ->
            cum += v.gdd
            val reg = if (starts.isEmpty()) 0.0 else starts.maxOf { regulationAt(cum - it, s.reapplyGdd) }
            out += v to reg * 100
            if (proj.getOrNull(i)?.reapply == true) starts += cum
        }
        return out
    }

    fun avgDailyGdd(lastDays: Int): Double =
        range(today.minusDays(lastDays.toLong()), today.minusDays(1)).map { it.gdd }.average().takeIf { !it.isNaN() } ?: 0.0
}

/**
 * Shape of trinexapac-ethyl growth regulation vs GDD since application, normalised to its peak (1.0; negative =
 * rebound). Peak at interval ÷ 1.3 (Kreuser & Soldat 1.3× rule), fading to zero at 1.8× the peak, then a mild
 * rebound that ends by 2.5× the peak. An estimate of the pattern, not a measured % clipping reduction.
 */
fun regulationAt(gdd: Double, interval: Double): Double {
    if (gdd < 0 || interval <= 0) return 0.0
    val p = interval / 1.3
    val e = 1.8 * p
    val r = 2.5 * p
    return when {
        // fast onset (regulation is visible within days), peaking at p
        gdd <= p -> kotlin.math.sin(Math.PI / 2 * kotlin.math.sqrt(gdd / p))
        gdd <= e -> kotlin.math.cos(Math.PI / 2 * (gdd - p) / (e - p))
        gdd <= r -> -0.2 * kotlin.math.sin(Math.PI * (gdd - e) / (r - e))
        else -> 0.0
    }
}

fun growthLabel(avgGdd: Double): String = when {
    avgGdd < 1 -> "Dormant / no growth"
    avgGdd < 4 -> "Slow growth"
    avgGdd < 10 -> "Active growth"
    else -> "Rapid growth"
}

fun daysBetween(a: LocalDate, b: LocalDate) = ChronoUnit.DAYS.between(a, b)

fun clamp01(v: Double) = min(1.0, max(0.0, v))
