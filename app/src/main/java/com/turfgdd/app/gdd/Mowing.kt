package com.turfgdd.app.gdd

import com.turfgdd.app.data.AppData
import com.turfgdd.app.data.ModelPreset
import com.turfgdd.app.data.MowEntry
import com.turfgdd.app.data.Settings
import com.turfgdd.app.data.Zone as LawnZone
import com.turfgdd.app.data.coolSeason
import java.time.LocalDate
import kotlin.math.max
import kotlin.math.roundToInt

// ---------------- Mowing guide ----------------

/**
 * Home-lawn cut height guide for a grass and an estimate of its top vertical growth rate (mm/day at 100% growth
 * potential, no PGR). Heights are from Australian turf supplier guides; the growth rates are estimates chosen so
 * that, at summer growth potential, couch at 25 mm needs mowing about twice a week without PGR.
 */
data class MowProfile(val grass: String, val minMm: Double, val maxMm: Double, val defaultMm: Double, val maxRateMmDay: Double) {
    val rangeText: String get() = "${minMm.roundToInt()}–${maxMm.roundToInt()} mm"
}

private val COUCH = MowProfile("Couch", 20.0, 30.0, 25.0, 4.5)
private val BUFFALO = MowProfile("Buffalo", 35.0, 50.0, 40.0, 4.0)
private val ZOYSIA = MowProfile("Zoysia", 25.0, 40.0, 30.0, 3.0)
private val KIKUYU = MowProfile("Kikuyu", 30.0, 40.0, 35.0, 6.0)
private val RYE = MowProfile("Ryegrass", 40.0, 50.0, 45.0, 4.0)
private val KBG = MowProfile("Kentucky blue", 45.0, 65.0, 50.0, 3.5)
private val FESCUE = MowProfile("Tall fescue", 50.0, 75.0, 60.0, 4.5)
private val BENT = MowProfile("Bentgrass", 10.0, 20.0, 15.0, 3.0)

fun mowProfile(s: Settings): MowProfile = when (ModelPreset.of(s.modelPreset)) {
    ModelPreset.COUCH_PARKES, ModelPreset.COUCH_TIGHT, ModelPreset.COUCH_RELAXED -> COUCH
    ModelPreset.BUFFALO -> BUFFALO
    ModelPreset.ZOYSIA -> ZOYSIA
    ModelPreset.KIKUYU -> KIKUYU
    ModelPreset.RYEGRASS -> RYE
    ModelPreset.KBG -> KBG
    ModelPreset.TALL_FESCUE -> FESCUE
    ModelPreset.BENTGRASS -> BENT
    ModelPreset.CUSTOM -> if (s.coolSeason()) RYE else COUCH
}

/**
 * Target cut height for a zone: the zone's own height (2+ zones), else the lawn's cut height (only for zones on the
 * lawn's grass), else the grass guide's default.
 */
fun targetHeight(all: AppData, z: LawnZone): Double {
    val s = if (all.multiZone) z.applyTo(all.settings) else all.settings
    if (all.multiZone) z.mowHeightMm?.takeIf { it > 0 }?.let { return it }
    if ((!all.multiZone || !z.ownModel) && all.settings.mowHeightMm > 0) return all.settings.mowHeightMm
    return mowProfile(s).defaultMm
}

enum class MowStress { NONE, HEAT, FROST, COLD }

data class MowPlan(
    val profile: MowProfile,
    val targetMm: Double,
    val last: MowEntry?,
    /** Estimated height now (last cut + growth since). */
    val heightNowMm: Double?,
    /** Height at which a third of the leaf would come off (1.5 × the last cut). */
    val mowAtMm: Double?,
    /** First day the grass reaches [mowAtMm]; today or earlier = mow now. Null = not within 60 days. */
    val next: LocalDate?,
    val nextSrc: Src?,
    /** Days between mows at the target height with the coming week's growth; null = growth too slow to matter. */
    val intervalDays: Double?,
    val stress: MowStress,
    val raiseToMm: Double?,
) {
    fun due(today: LocalDate) = next != null && !next.isAfter(today)
}

/** "about 2× a week", "every 5 days", "every 2 weeks" or "rarely, growth is slow". */
fun mowFrequencyText(intervalDays: Double?): String {
    val d = intervalDays ?: return "rarely, growth is slow"
    return when {
        d <= 1.5 -> "every day or two"
        d <= 4.6 -> "about ${(7.0 / d).roundToInt()}× a week"
        d <= 10.5 -> "every ${d.roundToInt()} days"
        d <= 21 -> "every ${(d / 7).roundToInt().coerceAtLeast(2)} weeks"
        else -> "rarely, growth is slow"
    }
}

fun stressText(s: MowStress): String = when (s) {
    MowStress.HEAT -> "Hot days ahead: a taller cut shades the soil and saves water"
    MowStress.FROST -> "Frost ahead: leave more leaf and keep off frosted grass"
    MowStress.COLD -> "Slow growth: leave more leaf through the cool months"
    MowStress.NONE -> ""
}

/**
 * Mowing guide for one zone's data (from [AppData.forZone]). Daily vertical growth = the grass's top rate ×
 * growth potential × PGR factor, where the PGR factor is 1 − 0.5 × regulation (about half the growth at peak
 * suppression, a little more than normal during rebound). Mow before the grass reaches 1.5× the last cut
 * (the one-third rule). Assumes no further PGR application after today.
 */
fun Engine.mowPlan(data: AppData, targetMm: Double): MowPlan {
    val e = forSettings(data.settings)
    val s = data.settings
    val profile = mowProfile(s)
    val apps = data.primo.map { LocalDate.parse(it.date) }.sorted()

    fun regFactor(d: LocalDate, cumSinceApp: Double?): Double =
        if (cumSinceApp == null) 1.0 else 1.0 - 0.5 * regulationAt(cumSinceApp, s.reapplyGdd)

    // Walks days from [from], tracking GDD since the latest PGR application, and returns daily growth in mm.
    fun growth(from: LocalDate, days: Int): List<Pair<DayVal, Double>> {
        var lastApp = apps.lastOrNull { !it.isAfter(from) }
        var cum: Double? = lastApp?.let { e.gddBetween(it, from.minusDays(1)) }
        val out = ArrayList<Pair<DayVal, Double>>()
        var d = from
        repeat(days) {
            if (apps.contains(d)) { lastApp = d; cum = 0.0 }
            val v = e.day(d)
            cum = cum?.plus(v.gdd)
            val g = (v.gp() ?: 0.0) / 100.0
            out += v to profile.maxRateMmDay * g * regFactor(d, cum)
            d = d.plusDays(1)
        }
        return out
    }

    // Coming week's growth for the frequency and stress checks.
    val week = growth(today, 7)
    val avgRate = week.map { it.second }.average()
    val interval = if (avgRate < 0.4) null else targetMm * 0.5 / avgRate
    val heatAt = if (e.cool) 30.0 else 35.0
    val stress = when {
        week.count { (v, _) -> v.src != Src.NORMAL && (v.tMax ?: 0.0) >= heatAt } >= 2 -> MowStress.HEAT
        week.any { (v, _) -> v.src != Src.NORMAL && (v.tMin ?: 99.0) <= 0.0 } -> MowStress.FROST
        week.mapNotNull { it.first.gp() }.average().let { !it.isNaN() && it < 20 } -> MowStress.COLD
        else -> MowStress.NONE
    }
    val raise = if (stress == MowStress.NONE) null else (targetMm * 1.2).roundToInt().toDouble()

    val last = data.mows.maxByOrNull { it.date }
    if (last == null || !hasWeather) return MowPlan(profile, targetMm, last, null, null, null, null, interval, stress, raise)

    val cut = last.heightMm
    val mowAt = cut * 1.5
    val start = LocalDate.parse(last.date).plusDays(1)
    val span = max(0, daysBetween(start, today).toInt() + 1) + 60
    var grown = 0.0
    var nowH = cut
    var next: LocalDate? = null
    var nextSrc: Src? = null
    for ((v, mm) in growth(start, span)) {
        grown += mm
        if (!v.date.isAfter(today)) nowH = cut + grown
        if (next == null && cut + grown >= mowAt) { next = v.date; nextSrc = v.src }
        if (next != null && v.date.isAfter(today)) break
    }
    return MowPlan(profile, targetMm, last, nowH, mowAt, next, nextSrc, interval, stress, raise)
}

/** Mowing plan for every zone (or the single lawn). */
fun Engine.mowPlans(all: AppData): List<Pair<LawnZone, MowPlan>> =
    all.zoneList().map { z -> z to mowPlan(all.forZone(z), targetHeight(all, z)) }
