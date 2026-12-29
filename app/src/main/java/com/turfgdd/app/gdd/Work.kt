package com.turfgdd.app.gdd

import com.turfgdd.app.data.ALL_ZONES
import com.turfgdd.app.data.AppData
import com.turfgdd.app.data.MowEntry
import com.turfgdd.app.data.WorkEntry
import com.turfgdd.app.ui.num
import java.time.LocalDate
import kotlin.math.floor
import kotlin.math.max

// Lawn work: scalping, dethatching, scarifying, coring and top dressing, on their own or as the steps of a renovation.
// Same rules as "lawn work" in web/js/engine.js.

/** [usual] = the depth filled in the first time (scalping follows the cut height). */
data class WorkJob(val id: String, val label: String, val field: String, val usual: Double)

/** The jobs, in the order a renovation does them. */
val WORK_JOBS = listOf(
    WorkJob("SCALP", "Scalping", "Height of cut", 0.0),
    WorkJob("DETHATCH", "Dethatching", "Depth (optional)", 0.0),
    WorkJob("SCARIFY", "Scarifying", "Depth (optional)", 3.0),
    WorkJob("CORE", "Coring", "Depth (optional)", 75.0),
    WorkJob("TOPDRESS", "Top dressing", "Depth", 5.0),
)
fun workJob(id: String): WorkJob = WORK_JOBS.firstOrNull { it.id == id } ?: WorkJob(id, "Lawn work", "Depth (optional)", 0.0)
private val WorkEntry.order: Int get() = WORK_JOBS.indexOfFirst { it.id == job }.let { if (it < 0) WORK_JOBS.size else it }

/** PGR waits this long after a renovation unless changed on the form. */
const val HOLD_DAYS = 14
const val MAX_SAND_MM = 10
/** Days a planned job stays on the Today card. */
private const val WORK_LATE = 14L

val WorkEntry.zoneIds: List<Long> get() = zones.ifEmpty { listOf(zoneId) }
private fun WorkEntry.zonesIn(ids: List<Long>): List<Long> = zoneIds.let { l -> if (zones.isEmpty() && (zoneId == ALL_ZONES || zoneId !in ids)) ids else ids.filter { it in l } }

/** Sets the zones of a job, from the ones ticked. */
fun WorkEntry.withZones(ticked: Collection<Long>, d: AppData): WorkEntry {
    val ids = d.zoneList().map { it.id }.filter { it in ticked }
    return when (ids.size) {
        d.zoneList().size -> copy(zoneId = ALL_ZONES, zones = emptyList())
        1 -> copy(zoneId = ids[0], zones = emptyList())
        else -> copy(zoneId = ALL_ZONES, zones = ids)
    }
}
/** A planned job without a zone that is being deleted, or null when nothing is left of it. */
fun dropWorkZone(w: WorkEntry, id: Long): WorkEntry? {
    if (w.zones.isEmpty()) return w.takeIf { it.zoneId != id }
    val left = w.zones - id
    return when (left.size) { 0 -> null; 1 -> w.copy(zoneId = left[0], zones = emptyList()); else -> w.copy(zones = left) }
}

/** Cubic metres for a depth over an area. */
fun sandM3(mm: Double, areaM2: Double) = mm * areaM2 / 1000
fun m3Text(v: Double): String { val k = if (v < 1) 100 else 10; return "${num(floor(v * k + 0.5 + 1e-9) / k)} m³" } // rounded here, so both apps round 1.65 the same way

/** "75 mm deep", "Cut to 10 mm", "5 mm, 0.6 m³ of sand". "" when no depth was recorded. */
fun workText(d: AppData, w: WorkEntry): String = when {
    !(w.mm > 0) -> ""
    w.job == "SCALP" -> "Cut to ${num(w.mm)} mm"
    w.job == "TOPDRESS" -> "${num(w.mm)} mm, ${m3Text(sandM3(w.mm, d.entryArea(w)))} of sand"
    else -> "${num(w.mm)} mm deep"
}

/** The depth to start with: the last one recorded for that job, or the usual one. */
fun workMm(d: AppData, job: String, targetMm: Double): Double =
    d.works.filter { it.job == job && it.done && it.mm > 0 }.maxWithOrNull(compareBy({ it.date }, { it.id }))?.mm
        ?: if (job == "SCALP") max(5.0, floor(targetMm / 2 + 0.5)) else workJob(job).usual

/** The day a job was done or is planned for, after Reschedule. null = taken off the Today card. */
fun workDay(d: AppData, w: WorkEntry): LocalDate? =
    (if (w.done) null else d.markFor("work-${w.id}")).let { m -> if (m == null) LocalDate.parse(w.date) else m.date.ifBlank { null }?.let(LocalDate::parse) }

/** Whether a saved job counts as done. [was] = the job before this change; [tick] = the "already done" switch, for today. */
fun workDone(was: WorkEntry?, date: LocalDate, today: LocalDate, tick: Boolean): Boolean = when {
    date.isAfter(today) -> false
    date == today -> tick
    else -> if (was != null && was.date == date.toString()) was.done else true
}

fun sortWorks(l: List<WorkEntry>): List<WorkEntry> = l.sortedWith(compareBy({ it.order }, { it.id }))

/** A renovation ([group] is its id) or a one-off job (0), for Logs > Lawn work. */
data class WorkGroup(val key: String, val group: Long, val items: List<WorkEntry>, val from: LocalDate, val to: LocalDate, val open: Boolean)

/** Newest first. */
fun groupWorks(d: AppData, works: List<WorkEntry>): List<WorkGroup> =
    works.groupBy { if (it.group != 0L) "g${it.group}" else "w${it.id}" }.map { (key, l) ->
        val items = sortWorks(l)
        val days = items.map { workDay(d, it) ?: LocalDate.parse(it.date) }
        WorkGroup(key, items[0].group, items, days.min(), days.max(), items.any { !it.done })
    }.sortedWith(compareByDescending<WorkGroup> { it.to }.thenByDescending { it.key })

/** The steps of the renovation a Today job belongs to, without the ones taken off it. */
fun renoSteps(d: AppData, group: Long): List<WorkEntry> = sortWorks(d.works.filter { it.group == group && (it.done || workDay(d, it) != null) })

/** Scalps as mows: the grass was cut to that height, but it says nothing about the usual clippings. */
fun AppData.scalps(): List<MowEntry> = works.filter { it.job == "SCALP" && it.done && it.mm > 0 }.map { MowEntry(it.id, it.date, it.mm, clippingsCollected = true, zoneId = it.zoneId) }

/** A planned job, the [day] it is planned for and the day it is [on] (today when that has passed). */
class OpenWork(val w: WorkEntry, val day: LocalDate, val on: LocalDate)

/** Planned jobs that still belong on the Today card. */
fun openWorks(d: AppData, today: LocalDate): List<OpenWork> = d.works.filter { !it.done }.mapNotNull { w ->
    workDay(d, w)?.takeIf { !it.isBefore(today.minusDays(WORK_LATE)) }?.let { OpenWork(w, it, maxOf(it, today)) }
}

/** The zones a job is for, of the ones in use. */
fun workZones(d: AppData, w: WorkEntry): List<Long> = d.zoneList().map { it.id }.let { ids -> w.zonesIn(ids).ifEmpty { ids } }

/** The days PGR waits for a renovation on a zone, from the first step to [days] after the last. */
data class WorkHold(val from: LocalDate, val until: LocalDate, val days: Int)
fun workHolds(d: AppData, today: LocalDate, zoneId: Long): List<WorkHold> {
    val ids = d.zoneList().map { it.id }
    val steps = d.works.filter { it.done && !d.isRemovedZone(it.zoneId) }.map { it to LocalDate.parse(it.date) } + openWorks(d, today).map { it.w to it.on }
    return steps.filter { (w, _) -> w.group != 0L && w.holdDays > 0 && zoneId in w.zonesIn(ids) }.groupBy { it.first.group }.values.map { l ->
        val days = l.maxOf { it.first.holdDays }
        WorkHold(l.minOf { it.second }, l.maxOf { it.second }.plusDays(days.toLong()), days)
    }.sortedWith(compareBy({ it.from }, { it.until }))
}
/** The first day PGR can go on from [due], and the days of the wait behind it (null = no renovation in the way). */
fun afterWork(holds: List<WorkHold>, due: LocalDate, today: LocalDate): Pair<LocalDate, Int>? {
    var day = maxOf(due, today)
    var hold: WorkHold? = null
    for (h in holds) if (!day.isBefore(h.from) && day.isBefore(h.until)) { day = h.until; hold = h }
    return hold?.let { day to it.days }
}
