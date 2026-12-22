package com.turfgdd.app.gdd

import com.turfgdd.app.data.InputCategory
import com.turfgdd.app.data.InputForm
import com.turfgdd.app.data.Settings
import java.time.LocalDate

/** Kinds of application to hold off on before hot or frosty days. */
enum class Hold(val label: String, val frost: Boolean) {
    PGR("PGR", true),
    HERBICIDE("herbicide", true),
    LIQUID("liquid fertiliser", true),
    GRANULAR("granular fertiliser", false),
}

/** A forecast day with heat or frost stress, and what to hold off on. */
data class StressDay(
    val date: LocalDate,
    val tMax: Double?,
    val tMin: Double?,
    val heat: Boolean,
    val frost: Boolean,
    val holds: List<Hold>,
)

/** A due application that clashes with a stress day, and the first clear day to apply instead (null = none in the forecast). */
data class StressClash(val hold: Hold, val what: String, val due: LocalDate, val day: StressDay, val nextClear: LocalDate?)

/**
 * Heat and frost stress rules. Herbicide labels warn against spraying stressed turf in hot weather, the PGR label against
 * stressed or dormant turf, and foliar N and iron burn in the heat. Stress on the day of application or the
 * [AFTER_DAYS] days after counts. Cool-season grasses get heat limits [COOL_OFFSET] °C lower.
 */
object Stress {
    const val AFTER_DAYS = 2L
    const val COOL_OFFSET = 4.0

    fun heatLimit(h: Hold, s: Settings, cool: Boolean): Double = when (h) {
        Hold.PGR -> s.pgrHeatC
        Hold.HERBICIDE -> s.herbHeatC
        Hold.LIQUID -> s.liquidHeatC
        Hold.GRANULAR -> s.granularHeatC
    } - if (cool) COOL_OFFSET else 0.0

    fun rate(date: LocalDate, tMax: Double?, tMin: Double?, s: Settings, cool: Boolean): StressDay? {
        val hot = Hold.entries.filter { tMax != null && tMax >= heatLimit(it, s, cool) }
        val frosty = tMin != null && tMin <= s.frostC
        val holds = Hold.entries.filter { it in hot || (frosty && it.frost) }
        if (holds.isEmpty()) return null
        return StressDay(date, tMax, tMin, hot.isNotEmpty(), frosty, holds)
    }

    /** Stress days from today to the end of the forecast (at most [days] days). */
    fun forecast(engine: Engine, s: Settings, days: Int = 14): List<StressDay> {
        if (!engine.hasWeather) return emptyList()
        val e = engine.forSettings(s)
        val end = e.forecastEnd ?: return emptyList()
        val last = minOf(end, e.today.plusDays(days - 1L))
        if (last.isBefore(e.today)) return emptyList()
        return e.range(e.today, last).filter { it.src != Src.NORMAL }
            .mapNotNull { rate(it.date, it.tMax, it.tMin, s, e.cool) }
    }

    /** The first stress day that holds [h] on [date] or the days after, if any. */
    fun clash(h: Hold, date: LocalDate, days: List<StressDay>): StressDay? =
        days.firstOrNull { h in it.holds && !it.date.isBefore(date) && !it.date.isAfter(date.plusDays(AFTER_DAYS)) }

    /** First day from [from] whose application window is clear, within the forecast ending [end]. */
    fun nextClear(h: Hold, from: LocalDate, days: List<StressDay>, end: LocalDate?): LocalDate? {
        if (end == null) return null
        var d = from
        while (!d.isAfter(end)) {
            if (clash(h, d, days) == null) return d
            d = d.plusDays(1)
        }
        return null
    }

    /** Which hold applies to an input log, or null when it isn't affected (e.g. wetting agent). */
    fun holdOf(category: String, form: String): Hold? = when (InputCategory.of(category)) {
        InputCategory.POST_EM -> Hold.HERBICIDE
        InputCategory.IRON -> Hold.LIQUID
        InputCategory.FERT_LIQUID -> Hold.LIQUID
        InputCategory.FERT_GRANULAR -> if (form == InputForm.LIQUID) Hold.LIQUID else Hold.GRANULAR
        else -> null
    }

    /** "PGR, herbicide and liquid fertiliser". */
    fun list(holds: List<Hold>): String {
        val l = holds.map { it.label }
        return if (l.size <= 1) l.joinToString() else l.dropLast(1).joinToString(", ") + " and " + l.last()
    }

    /** Why a day is a stress day, e.g. "37°C high" or "1°C frost". */
    fun why(d: StressDay): String = buildList {
        if (d.heat && d.tMax != null) add("${Math.round(d.tMax)}°C high")
        if (d.frost && d.tMin != null) add("${Math.round(d.tMin)}°C low (frost)")
    }.joinToString(", ")

    /** PGR and input due dates (from the next 14 days) that clash with a stress day. */
    fun clashes(engine: Engine, data: com.turfgdd.app.data.AppData, days: List<StressDay>): List<StressClash> {
        if (days.isEmpty()) return emptyList()
        val e = engine.forSettings(data.settings)
        val today = e.today
        val horizon = today.plusDays(13)
        val end = e.forecastEnd?.minusDays(AFTER_DAYS)
        val out = mutableListOf<StressClash>()
        fun check(h: Hold, what: String, date: LocalDate?) {
            if (date == null || date.isAfter(horizon)) return
            val due = if (date.isBefore(today)) today else date
            val c = clash(h, due, days) ?: return
            out += StressClash(h, what, due, c, nextClear(h, due, days, end))
        }
        val cycle = e.cycle(data)
        if (cycle.last != null) check(Hold.PGR, "PGR", cycle.predicted)
        e.activeDues(data).forEach { d ->
            holdOf(d.entry.category, d.entry.form)?.let { check(it, d.entry.product, d.date) }
        }
        return out.sortedBy { it.due }
    }

    /** [clashes] for every zone, with zones that share one merged. Empty zone names = the whole lawn. */
    fun clashesAll(engine: Engine, all: com.turfgdd.app.data.AppData): List<Pair<StressClash, List<String>>> {
        val zs = all.zoneList()
        val by = LinkedHashMap<StressClash, LinkedHashSet<String>>()
        for (z in zs) {
            val data = all.forZone(z)
            // A warm and a cool-season zone hold different things on the same day, so only the day is compared.
            clashes(engine, data, forecast(engine, data.settings)).forEach { c ->
                val k = by.keys.firstOrNull { it.hold == c.hold && it.what == c.what && it.due == c.due && it.day.date == c.day.date && it.nextClear == c.nextClear } ?: c
                by.getOrPut(k) { LinkedHashSet() } += z.name
            }
        }
        return by.map { (c, names) -> c to (if (names.size == zs.size) emptyList() else names.toList()) }.sortedBy { it.first.due }
    }
}
