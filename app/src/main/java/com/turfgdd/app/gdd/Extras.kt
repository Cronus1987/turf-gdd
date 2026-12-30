package com.turfgdd.app.gdd

import com.turfgdd.app.data.AppData
import com.turfgdd.app.data.DEFAULT_N_TARGET
import com.turfgdd.app.data.InputCategory
import com.turfgdd.app.data.InputEntry
import com.turfgdd.app.data.Product
import com.turfgdd.app.data.Zone
import java.time.LocalDate
import kotlin.math.exp
import kotlin.math.pow

// ---------------- Growth potential ----------------

/**
 * Growth potential (Gelernter & Stowell 2005): GP = exp(-0.5 * ((T - opt) / var)^2), T = daily mean air temp °C.
 * Warm-season grasses: opt 31°C, var 7. Cool-season grasses: opt 20°C, var 5.5.
 * 100% = ideal growing temperature. Unlike GDD it falls again on very hot days.
 */
fun growthPotential(tMean: Double, cool: Boolean = false): Double =
    if (cool) exp(-0.5 * ((tMean - GP_COOL_OPT) / 5.5).pow(2)) * 100.0
    else exp(-0.5 * ((tMean - GP_WARM_OPT) / 7.0).pow(2)) * 100.0

const val GP_WARM_OPT = 31.0
const val GP_COOL_OPT = 20.0

fun DayVal.gp(): Double? = if (tMax != null && tMin != null) growthPotential((tMax + tMin) / 2, cool) else null

fun gpLabel(gp: Double): String = when {
    gp < 10 -> "Dormant"
    gp < 30 -> "Slow growth"
    gp < 60 -> "Moderate growth"
    gp < 85 -> "Strong growth"
    else -> "Optimal growth"
}

fun Engine.avgGp(lastDays: Int): Double =
    range(today.minusDays(lastDays.toLong()), today.minusDays(1)).mapNotNull { it.gp() }.average().takeIf { !it.isNaN() } ?: 0.0

// ---------------- Nitrogen ----------------

/** Nitrogen % from an analysis: "32-0-5" -> 32, "6% Fe + 7.2% N" -> 7.2, "46" -> 46. Other text (e.g. "6.3% Fe", "MCPA 150 g/L") -> null. */
fun parseN(npk: String): Double? {
    val t = npk.trim()
    Regex("""^~?\s*(\d+(?:\.\d+)?)\s*-\s*\d""").find(t)?.let { return it.groupValues[1].toDouble() }
    Regex("""(\d+(?:\.\d+)?)\s*%\s*N\b""").find(t)?.let { return it.groupValues[1].toDouble() }
    Regex("""\bN\s*:?\s*(\d+(?:\.\d+)?)\s*%""").find(t)?.let { return it.groupValues[1].toDouble() }
    return Regex("""^(\d+(?:\.\d+)?)\s*%?$""").find(t)?.groupValues?.get(1)?.toDouble()
}

/** Product applied, in kg (or L, assumed ~1 kg/L) per 100 m². */
fun productKgPer100(rate: Double, unit: String, areaM2: Double): Double? = when (unit) {
    "g/m²" -> rate * 0.1
    "kg/100 m²" -> rate
    "kg total" -> if (areaM2 > 0) rate / areaM2 * 100 else null
    "mL/100 m²" -> rate / 1000.0
    "L/100 m²" -> rate
    "L total" -> if (areaM2 > 0) rate / areaM2 * 100 else null
    "kg/ha", "L/ha" -> rate / 100.0
    else -> null
}

fun nPer100(e: InputEntry, areaM2: Double): Double? {
    val n = parseN(e.npk) ?: return null
    return productKgPer100(e.rate, e.rateUnit, areaM2)?.times(n / 100.0)
}

fun isFertiliser(e: InputEntry) = InputCategory.of(e.category).let {
    it == InputCategory.FERT_GRANULAR || it == InputCategory.FERT_LIQUID
}

data class NBudget(
    val seasonStart: LocalDate,
    val applied: Double,
    val target: Double,
    val defaultTarget: Boolean,
    val expectedByNow: Double,
    val missingNpk: Int,
) {
    val fraction get() = if (target > 0) applied / target else 0.0
    val status: String get() = when {
        applied > target -> "Over the yearly target"
        applied < expectedByNow - 0.15 * target -> "Behind pace"
        applied > expectedByNow + 0.15 * target -> "Ahead of pace"
        else -> "On track"
    }
}

fun Engine.nBudget(data: AppData): NBudget {
    val s = data.settings
    var start = LocalDate.of(today.year, s.nSeasonMonth(), 1)
    if (start.isAfter(today)) start = start.minusYears(1)
    val end = start.plusYears(1).minusDays(1)
    val season = data.inputs.filter { val d = LocalDate.parse(it.date); !d.isBefore(start) && !d.isAfter(today) && !data.isRemovedZone(it.zoneId) }
    // All areas: weight each entry by the share of the lawn it covered, so the figure is per 100 m² of the whole lawn.
    val applied = season.sumOf { e ->
        (nPer100(e, data.entryArea(e)) ?: 0.0) * (if (data.allAreas) data.areaFor(e.zoneId) / data.totalAreaM2 else 1.0)
    }
    val missing = season.count { isFertiliser(it) && parseN(it.npk) == null }
    val target = if (s.nTargetKgPer100m2 > 0) s.nTargetKgPer100m2 else DEFAULT_N_TARGET
    // Pace follows growth: share of the season's growth potential that has happened so far.
    val gpSoFar = range(start, today).sumOf { it.gp() ?: 0.0 }
    val gpRest = range(today.plusDays(1), end).sumOf { it.gp() ?: 0.0 }
    val frac = if (gpSoFar + gpRest > 0) gpSoFar / (gpSoFar + gpRest) else 0.0
    return NBudget(start, applied, target, s.nTargetKgPer100m2 <= 0, target * frac, missing)
}

// ---------------- Cost ----------------

/** Cost of one input application, from the product library price. */
fun inputCost(e: InputEntry, p: Product?, areaM2: Double): Double? {
    if (p == null || p.price <= 0 || p.packSize <= 0) return null
    val per100 = productKgPer100(e.rate, e.rateUnit, areaM2) ?: return null
    val qty = per100 * areaM2 / 100.0
    return qty * p.price / p.packSize
}

// ---------------- Product needed per zone ----------------

data class ZoneNeed(val name: String, val areaM2: Double, val qty: Double, val cost: Double?)

/** Amounts in kg (or L for liquid rate units), per zone and in total. */
data class ProductNeed(val measure: String, val rows: List<ZoneNeed>, val total: ZoneNeed, val packs: Double?, val packSize: Double?)

/** "kg" or "L": what a rate unit measures. */
fun rateMeasure(unit: String): String = if (unit.startsWith("L") || unit.startsWith("mL")) "L" else "kg"

/**
 * Product needed for each zone at a rate, plus the total. "kg total" / "L total" is split across the zones by area.
 * The product (optional) adds cost and packs from its price and pack size.
 */
fun productNeeded(rate: Double, unit: String, zones: List<Zone>, product: Product? = null): ProductNeed? {
    val area = zones.sumOf { it.areaM2 }
    if (rate <= 0 || area <= 0) return null
    val per = productKgPer100(rate, unit, area) ?: return null
    val measure = rateMeasure(unit)
    val unitCost = if (product != null && product.price > 0 && product.packSize > 0) product.price / product.packSize else null
    val rows = zones.map { z -> val q = per * z.areaM2 / 100.0; ZoneNeed(z.name, z.areaM2, q, unitCost?.times(q)) }
    val qty = per * area / 100.0
    val packs = if (product != null && product.packSize > 0 && product.packUnit == measure) qty / product.packSize else null
    return ProductNeed(measure, rows, ZoneNeed("Total", area, qty, unitCost?.times(qty)), packs, packs?.let { product!!.packSize })
}

// ---------------- Seasonal soil timing ----------------

data class SoilTiming(val title: String, val body: String, val alertKey: String?, val active: Boolean)

/**
 * Spring: summer grass (crabgrass) germinates once soil holds above ~13°C, so pre-emergent goes down just before.
 * Autumn: as soil cools from ~21°C to ~15°C is the window for spring dead spot preventatives and winter grass
 * (Poa annua) pre-emergent.
 */
fun Engine.soilTiming(latitude: Double): SoilTiming? {
    val south = latitude < 0
    val m = today.monthValue
    val springMonths = if (south) 7..11 else 1..5
    val autumnMonths = if (south) 2..5 else 8..11
    val days = range(today.minusDays(60), today.plusDays(14)).filter { it.soil != null }
    if (days.size < 5) return null
    fun mean5(i: Int) = days.subList(maxOf(0, i - 4), i + 1).map { it.soil!! }.average()
    val now = days.indexOfLast { !it.date.isAfter(today) }.takeIf { it >= 0 } ?: return null
    val cur = mean5(now)
    val yr = today.year
    return when (m) {
        in springMonths -> {
            val cross = (4 until days.size).firstOrNull { mean5(it) >= 13.0 }
            when {
                cross == null -> SoilTiming("Spring pre-emergent", "Soil is ${com.turfgdd.app.ui.num(cur, 0)}°C (5-day avg). Summer grass starts " +
                    "germinating once soil holds above 13°C, so get pre-emergent down before then.", null, false)
                days[cross].date.isAfter(today) -> SoilTiming("Spring pre-emergent: apply soon",
                    "Soil is forecast to reach a 13°C average around ${days[cross].date.format(java.time.format.DateTimeFormatter.ofPattern("EEE d MMM"))}. " +
                        "Apply summer grass pre-emergent in the next few days.", "preem-spring-$yr", true)
                cur < 18 -> SoilTiming("Spring pre-emergent window open",
                    "Soil has averaged above 13°C since ${days[cross].date.format(java.time.format.DateTimeFormatter.ofPattern("d MMM"))}. " +
                        "Summer grass is germinating: apply pre-emergent now if you haven't.", "preem-spring-$yr", true)
                else -> SoilTiming("Spring pre-emergent window closing", "Soil is ${com.turfgdd.app.ui.num(cur, 0)}°C. Pre-emergent applied now " +
                    "will miss early germination; consider post-emergent control instead.", null, false)
            }
        }
        in autumnMonths -> when {
            cur > 21 -> SoilTiming("Autumn window approaching", "Soil is ${com.turfgdd.app.ui.num(cur, 0)}°C. When it drops below 21°C it's " +
                "time for spring dead spot preventative fungicide and winter grass (Poa) pre-emergent.", null, false)
            cur >= 15 -> SoilTiming("Autumn window open", "Soil is ${com.turfgdd.app.ui.num(cur, 0)}°C (21→15°C window). Apply spring dead " +
                "spot preventative and winter grass pre-emergent now.", "autumn-$yr", true)
            else -> SoilTiming("Autumn window closing", "Soil is ${com.turfgdd.app.ui.num(cur, 0)}°C. Couch is heading into dormancy.", null, false)
        }
        else -> null
    }
}
