package com.turfgdd.app.gdd

import com.turfgdd.app.data.AppData
import com.turfgdd.app.data.InputEntry
import com.turfgdd.app.data.MowEntry
import com.turfgdd.app.ui.num
import java.time.LocalDate

// Logging part of the lawn, and the figures at the top of Logs. Same rules as web/js/engine.js.

private fun isTotal(unit: String) = unit == "kg total" || unit == "L total"

/** A log as it would be repeated today on some zones: their area, and the same amount per m² when the rate is a total. */
fun reapply(all: AppData, e: InputEntry, zones: List<Long>): InputEntry {
    val area = zones.sumOf { all.areaFor(it) }; val was = all.entryArea(e)
    return e.copy(areaM2 = area, rate = if (isTotal(e.rateUnit) && was > 0) e.rate * area / was else e.rate)
}

/** One log per zone with its area. A total amount is shared out by area. */
fun inputsFrom(all: AppData, e: InputEntry, zones: List<Long>): List<InputEntry> {
    val sum = zones.sumOf { all.areaFor(it) }
    return zones.mapIndexed { i, z ->
        val area = all.areaFor(z)
        e.copy(id = e.id + i, zoneId = z, areaM2 = area, rate = if (zones.size > 1 && isTotal(e.rateUnit) && sum > 0) e.rate * area / sum else e.rate)
    }
}

private fun zoneViews(data: AppData): List<Pair<String, AppData>> =
    if (data.allAreas) data.zoneList().map { it.name to data.copy(allAreas = false).forZone(it) } else listOf("" to data)

data class ZoneGap(val zone: String, val gdd: Double)

/** GDD between PGR applications, zone by zone. [by] = for a log's id, [target] = null when the zones differ. */
data class PgrIntervals(val by: Map<Long, List<ZoneGap>>, val all: List<Double>, val target: Double?)

fun pgrIntervals(engine: Engine, data: AppData): PgrIntervals {
    val by = HashMap<Long, MutableList<ZoneGap>>(); val all = ArrayList<Double>(); val views = zoneViews(data)
    for ((name, d) in views) {
        val e = engine.forSettings(d.settings); val dates = d.primo.map { it.date }.distinct().sorted()
        for (p in d.primo) {
            val i = dates.indexOf(p.date)
            if (i < 1) continue
            val gdd = e.gddBetween(LocalDate.parse(dates[i - 1]), LocalDate.parse(p.date).minusDays(1))
            by.getOrPut(p.id) { ArrayList() } += ZoneGap(name, gdd); all += gdd
        }
    }
    return PgrIntervals(by, all, views.map { it.second.settings.reapplyGdd }.distinct().singleOrNull())
}

/** "231 GDD after previous application", with the zones named when they differ. */
fun intervalNote(list: List<ZoneGap>?): String? {
    if (list.isNullOrEmpty()) return null
    val same = list.map { num(it.gdd, 0) }.distinct().size == 1
    return (if (same) num(list[0].gdd, 0) else list.joinToString(", ") { "${it.zone} ${num(it.gdd, 0)}" }) + " GDD after previous application"
}

/** Days between mows, zone by zone. [sets] = one list of mows per zone; [max] = how many of the latest gaps to use. */
fun mowGaps(sets: List<List<MowEntry>>, max: Int = Int.MAX_VALUE): List<Double> = sets.flatMap { l ->
    l.map { LocalDate.parse(it.date) }.distinct().sortedDescending().zipWithNext { a, b -> daysBetween(b, a).toDouble() }.take(max)
}

/** Mowing over the last 30 days. [gap] = the usual days between mows of a zone. */
data class MowDays(val days: Int, val height: Double?, val gap: Double?)

fun mowDays(data: AppData, today: LocalDate): MowDays {
    val recent = data.mows.filter { LocalDate.parse(it.date).isAfter(today.minusDays(30)) }
    val gaps = mowGaps(zoneViews(data).map { it.second.mows }, 10)
    return MowDays(recent.map { it.date }.distinct().size, recent.map { it.heightMm }.takeIf { it.isNotEmpty() }?.average(), gaps.takeIf { it.isNotEmpty() }?.average())
}

/** Whether the weekly phone backup has stopped working: it is on, and the last one is over 10 days old (or there never was one). */
fun backupOverdue(on: Boolean, last: Long, now: Long): Boolean = on && now - last > 10L * 86_400_000
