package com.turfgdd.app.gdd

import com.turfgdd.app.data.*
import com.turfgdd.app.data.Zone
import com.turfgdd.app.ui.num
import java.time.LocalDate
import java.time.temporal.ChronoUnit
import kotlin.math.abs
import kotlin.math.max

/** One mow with a catcher fill. [pct] = its clippings against usual growth, [gdd] = the middle of the growth it caught, in GDD since PGR. */
data class ClipMow(val id: Long, val date: LocalDate, val gdd: Double?, val pct: Double, val current: Boolean)

/** A better fitting reapply interval. [peak] and [back] = GDD at the strongest regulation and when growth was back to usual. */
data class ClipSuggest(val to: Double, val peak: Double, val back: Double, val mows: Int)

/** Clippings of one zone. [interval] and [cut] = the PGR curve drawn through them, [interval0] = the zone's current interval. */
data class Clippings(val mows: List<ClipMow>, val cycles: Int, val interval0: Double, val interval: Double, val cut: Double, val usual: Double?,
                     val measured: Boolean, val suggest: ClipSuggest?)

/** Clipping tracking: how much each mow caught against what the zone would usually grow (same rules as web/js/clippings.js). */
object Clip {
    /** Finished cycles needed before a suggestion, and mows with a catcher fill for a cycle to count. */
    const val CYCLES = 3
    const val MOWS = 2
    /** The most a suggestion moves the interval (GDD). */
    const val STEP = 20.0
    /** Days since the last mow; longer gaps say little about the PGR. */
    const val MAX_GAP = 21L
    /** mm the cut height may change; a lower cut catches old growth too. */
    const val HEIGHT = 2.0
    /** Cycles used. */
    const val LOOKBACK = 6
    /** Growth cut at peak regulation until there is enough to measure it (same as the mowing guide). */
    const val CUT = 0.5
    /** A new interval must leave at most this share of the error the current one leaves. */
    const val FIT = 0.6
    /** The same when enough cycles have this many mows, which show the curve more clearly. */
    const val MANY = 3
    const val MANY_FIT = 0.75
    val FILLS = listOf(Triple(0.0, "0", "Nothing caught"), Triple(0.25, "¼", "Quarter full"), Triple(0.5, "½", "Half full"),
        Triple(0.75, "¾", "Three quarters full"), Triple(1.0, "Full", "Full"))

    /** "catcher ½ full", "2.5 catchers". */
    fun fillText(c: Double): String = when {
        c == 0.0 -> "nothing caught"
        c == 1.0 -> "full catcher"
        c > 1 -> "${num(c)} catchers"
        else -> "catcher ${FILLS.firstOrNull { it.first == c }?.second ?: num(c)} full"
    }

    private class Day(val w: Double, val g: List<Double>)
    private class Raw(val id: Long, val date: LocalDate, val app: LocalDate?, val days: List<Day>, val gdd: Double?, val rate: Double)
    private class Fit(val interval: Double, val usual: Double, val cut: Double, val err: Double)

    /** Least squares for rate = usual × (1 − cut × regulation) on the app's PGR curve for [interval]. With [cut], only usual is measured. */
    private fun fit(mows: List<Raw>, interval: Double, cut: Double?): Fit? {
        val reg = mows.map { m -> m.days.sumOf { d -> d.w * max(0.0, d.g.maxOfOrNull { regulationAt(it, interval) } ?: 0.0) } / m.days.sumOf { it.w } }
        val y = mows.map { it.rate }
        val usual: Double; val c: Double
        if (cut != null) {
            usual = y.sum() / reg.sumOf { 1 - cut * it }; c = cut
        } else {
            val mr = reg.sum() / reg.size; val my = y.sum() / y.size
            val srr = reg.sumOf { (it - mr) * (it - mr) }
            if (srr < 1e-9) return null
            val slope = reg.indices.sumOf { (reg[it] - mr) * (y[it] - my) } / srr
            usual = my - slope * mr; c = -slope / usual
        }
        if (!(usual > 0)) return null
        return Fit(interval, usual, c, reg.indices.sumOf { val e = y[it] - usual * (1 - c * reg[it]); e * e })
    }

    /**
     * Clippings of one zone's [data] (from forZone). Each mow with a catcher fill becomes litres per 100 m² for each day of ideal
     * growth since the mow before it. null = no weather. [since] = the day a suggestion was last answered.
     */
    fun of(engine: Engine, data: AppData, since: String = ""): Clippings? {
        val e = engine.forSettings(data.settings); val s = data.settings; val area = s.lawnAreaM2
        if (!e.hasWeather || !(area > 0)) return null
        val apps = data.primo.map { LocalDate.parse(it.date) }.distinct().sorted()
        val all = (data.mows + data.scalps()).map { it to LocalDate.parse(it.date) }.filter { !it.second.isAfter(e.today) }.sortedWith(compareBy({ it.second }, { it.first.id }))
        val from = apps.getOrNull(max(0, apps.size - LOOKBACK - 1))
        val mows = all.zipWithNext().mapNotNull { (p, cur) ->
            val (prev, prevDate) = p; val (m, date) = cur
            val catcher = m.catcher ?: return@mapNotNull null
            if (from != null && date.isBefore(from)) return@mapNotNull null
            val gap = ChronoUnit.DAYS.between(prevDate, date)
            if (gap < 1 || gap > MAX_GAP || abs(prev.heightMm - m.heightMm) > HEIGHT) return@mapNotNull null
            val first = prevDate.plusDays(1)
            val days = e.range(first, date).map { v -> Day((v.gp() ?: 0.0) / 100, apps.filter { !it.isAfter(v.date) }.takeLast(2).map { e.gddBetween(it, v.date) }) }
            val grow = days.sumOf { it.w }
            if (grow < 0.5) return@mapNotNull null // barely growing
            val app = apps.lastOrNull { it.isBefore(date) }
            // Where the dot sits: the middle of the growth it caught since that application.
            val own = app?.let { a -> e.range(if (first.isAfter(a)) first else a, date).map { v -> (v.gp() ?: 0.0) / 100 to e.gddBetween(a, v.date) } } ?: emptyList()
            val ow = own.sumOf { it.first }
            Raw(m.id, date, app, days, if (ow > 0) own.sumOf { it.first * it.second } / ow else null,
                catcher * ((m.catcherL ?: 0.0).takeIf { it > 0 } ?: s.catcherL) / area * 100 / grow)
        }
        val lastApp = apps.lastOrNull()
        fun cyclesWith(n: Int) = apps.filterIndexed { i, a -> (i < apps.size - 1 || e.gddBetween(a, e.today.minusDays(1)) >= s.reapplyGdd) && mows.count { it.app == a } >= n }
        val counted = cyclesWith(MOWS)
        val share = if (cyclesWith(MANY).size >= CYCLES) MANY_FIT else FIT
        val base = (if (mows.isEmpty()) null else fit(mows, s.reapplyGdd, CUT))
            ?: return Clippings(emptyList(), counted.size, s.reapplyGdd, s.reapplyGdd, CUT, null, false, null)
        var best: Fit? = null
        if (counted.size >= CYCLES) for (i in 0 until 43) {
            val t = 80.0 + i * 10
            if (t < s.reapplyGdd / 2 || t > s.reapplyGdd * 2) continue // too far off to believe
            val f = fit(mows, t, null) ?: continue
            if (f.cut in 0.15..0.95 && (best == null || f.err < best.err)) best = f
        }
        val off = if (best != null) best.interval - s.reapplyGdd else 0.0
        val now = if (best != null) fit(mows, s.reapplyGdd, null) else null
        val better = best != null && abs(off) >= 15 && (now == null || best.err <= share * now.err)
        // The drawn line: the zone's own interval once it clearly fits better, else the current one.
        val curve = if (better) best!! else if (now != null && now.cut in 0.15..0.95) now else base
        val out = mows.map { ClipMow(it.id, it.date, it.gdd, it.rate / curve.usual * 100, it.app == lastApp) }
        val fresh = counted.count { it.toString() > since }
        val suggest = if (better && fresh >= CYCLES) best!!.let {
            ClipSuggest(s.reapplyGdd + off.coerceIn(-STEP, STEP), it.interval / 1.3, it.interval / 1.3 * 1.8, mows.size)
        } else null
        return Clippings(out, counted.size, s.reapplyGdd, curve.interval, curve.cut, curve.usual, curve !== base, suggest)
    }

    /** The day a zone's last suggestion was answered. A lawn without zones keeps it in the settings. */
    fun since(all: AppData, z: Zone): String = if (all.zones.any { it.id == z.id }) z.clipDate else all.settings.clipDate

    fun zone(engine: Engine, all: AppData, z: Zone): Clippings? = of(engine, all.forZone(z), since(all, z))

    /** Zones with a suggestion to answer, with the clippings behind it. */
    fun suggestions(engine: Engine, all: AppData): List<Pair<Zone, Clippings>> {
        if (!all.settings.askCatcher || all.mows.none { it.catcher != null }) return emptyList()
        return all.zoneList().mapNotNull { z -> zone(engine, all, z)?.takeIf { it.suggest != null }?.let { z to it } }
    }

    /** Answers a suggestion: [to] = the new interval for this zone only, null = keep the current one. */
    fun answer(all: AppData, z: Zone, to: Double?, today: LocalDate): AppData {
        val day = today.toString(); val s = all.settings
        if (all.zones.none { it.id == z.id }) return all.copy(settings = s.copy(clipDate = day, reapplyGdd = to ?: s.reapplyGdd))
        fun mark(f: (Zone) -> Zone) = all.copy(zones = all.zones.map { if (it.id == z.id) f(it).copy(clipDate = day) else it })
        if (to == null) return mark { it }
        if (!all.multiZone) return mark { it }.copy(settings = s.copy(reapplyGdd = to)) // one lawn uses the model in Settings
        if (z.ownModel) return mark { it.copy(reapplyGdd = to) }
        // Was on the lawn's model: give it its own copy, and keep its cut height.
        return mark { it.copy(modelPreset = s.modelPreset, baseTempC = s.baseTempC, reapplyGdd = to,
            mowHeightMm = if ((it.mowHeightMm ?: 0.0) <= 0 && s.mowHeightMm > 0) s.mowHeightMm else it.mowHeightMm) }
    }

    /** Why a suggestion is made, in words. */
    fun suggestText(from: Double, x: ClipSuggest): String = when {
        x.to > from -> "The PGR was still at its strongest about ${num(x.peak, 0)} GDD after spraying, later than expected, so you can wait a bit longer than ${num(from)}."
        x.back < from -> "Growth was back to usual about ${num(x.back, 0)} GDD after spraying. Your reminder is at ${num(from)}, a little late."
        else -> "The PGR was strongest about ${num(x.peak, 0)} GDD after spraying and growth picked up after that, sooner than expected."
    } + " Based on ${x.mows} mows."

    /**
     * Splits a mow into one log per zone when each zone has its own catcher fill. The first keeps the id; the others count
     * up from [more], because the ids after an edited log can belong to its neighbours.
     */
    fun mowsFrom(m: MowEntry, ids: List<Long>, fills: Map<Long, Double?>, catcherL: Double, more: Long = m.id + 1): List<MowEntry> = ids.mapIndexed { i, zoneId ->
        val c = fills[zoneId]
        m.copy(id = if (i == 0) m.id else more + i - 1, zoneId = zoneId, catcher = c, catcherL = if (c == null) null else catcherL, clippingsCollected = if (c == null) m.clippingsCollected else c > 0)
    }
}
