package com.turfgdd.app.gdd

import com.turfgdd.app.data.ALL_ZONES
import com.turfgdd.app.data.AppData
import com.turfgdd.app.data.DEFAULT_N_TARGET
import com.turfgdd.app.data.InputCategory
import com.turfgdd.app.data.InputEntry
import com.turfgdd.app.data.InputForm
import com.turfgdd.app.data.PlanItem
import com.turfgdd.app.data.ReminderMode
import com.turfgdd.app.data.coolSeason
import com.turfgdd.app.data.newId
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.temporal.ChronoUnit
import kotlin.math.abs

// ---------------- Season planner ----------------

enum class PlanKind(val label: String, val short: String, val categories: List<InputCategory>) {
    PGR("PGR window", "PGR", emptyList()),
    FERT("Fertiliser", "Fertiliser", listOf(InputCategory.FERT_GRANULAR, InputCategory.FERT_LIQUID)),
    PRE_EM("Pre-emergent", "Pre-em", listOf(InputCategory.PRE_EM)),
    WETTING("Wetting agent", "Wetting", listOf(InputCategory.WETTING)),
    /** One product on a picked day (Plan input). */
    INPUT("Planned input", "Inputs", emptyList());

    val defaultCategory: InputCategory? get() = categories.firstOrNull()

    companion object { fun of(name: String) = entries.firstOrNull { it.name == name } ?: FERT }
}

val PlanItem.planKind: PlanKind get() = PlanKind.of(kind)
private val PlanItem.fertInput: Boolean get() = planKind == PlanKind.INPUT && InputCategory.of(category).let { it == InputCategory.FERT_GRANULAR || it == InputCategory.FERT_LIQUID }
val PlanItem.start: LocalDate get() = LocalDate.parse(date)
val PlanItem.end: LocalDate get() = endDate.takeIf { it.isNotBlank() }?.let { LocalDate.parse(it) } ?: start

/** The season runs September to August in the southern hemisphere (March to February in the north). */
fun seasonStartMonth(latitude: Double) = if (latitude < 0) 9 else 3

/** Month the nitrogen year starts. 0 (the default) follows the season planner. */
fun com.turfgdd.app.data.Settings.nSeasonMonth(): Int = nSeasonStartMonth.takeIf { it in 1..12 } ?: seasonStartMonth(latitude)

/** First day of the season that holds [d]. */
fun seasonStart(d: LocalDate, latitude: Double): LocalDate {
    val s = LocalDate.of(d.year, seasonStartMonth(latitude), 1)
    return if (s.isAfter(d)) s.minusYears(1) else s
}

/** "2026–27" */
fun seasonLabel(start: LocalDate): String = if (start.monthValue == 1) "${start.year}" else "%d–%02d".format(start.year, (start.year + 1) % 100)

private fun at(seasonStart: LocalDate, monthOffset: Int, day: Int): LocalDate {
    val m = seasonStart.plusMonths(monthOffset.toLong())
    return m.withDayOfMonth(minOf(day, m.lengthOfMonth()))
}

/**
 * A starter program for one season. Warm-season grass (couch, buffalo, zoysia, kikuyu): PGR from October to April,
 * fertiliser in September, November, January and March (the N budget split four ways), pre-emergent at the start of
 * spring and in March (both following soil temperature) and wetting agent monthly from October to March.
 * Cool-season grass: PGR in spring and autumn, fertiliser weighted to autumn, wetting agent through summer.
 * Month offsets count from the season start, so the same program works in the northern hemisphere.
 */
fun starterPlan(seasonStart: LocalDate, cool: Boolean, nTarget: Double, zoneId: Long): List<PlanItem> {
    val out = ArrayList<PlanItem>()
    var seq = 0
    val base = newId()
    fun id() = base + seq++
    fun pgr(fromM: Int, toM: Int) = out.add(PlanItem(id(), PlanKind.PGR.name, at(seasonStart, fromM, 1).toString(),
        at(seasonStart, toM, 31).toString(), zoneId))
    fun fert(m: Int, d: Int, share: Double) = out.add(PlanItem(id(), PlanKind.FERT.name, at(seasonStart, m, d).toString(), zoneId = zoneId,
        category = InputCategory.FERT_GRANULAR.name, nKg = round3(nTarget * share)))
    fun preEm(m: Int, d: Int, soil: String) = out.add(PlanItem(id(), PlanKind.PRE_EM.name, at(seasonStart, m, d).toString(), zoneId = zoneId,
        category = InputCategory.PRE_EM.name, soil = soil))
    fun wet(m: Int) = out.add(PlanItem(id(), PlanKind.WETTING.name, at(seasonStart, m, 10).toString(), zoneId = zoneId,
        form = InputForm.LIQUID, category = InputCategory.WETTING.name, rateUnit = "mL/100 m²"))
    if (!cool) {
        pgr(1, 7)                                   // Oct – Apr
        fert(0, 15, 0.25); fert(2, 15, 0.25); fert(4, 15, 0.25); fert(6, 15, 0.25) // Sep, Nov, Jan, Mar
        preEm(0, 1, "spring"); preEm(6, 15, "autumn")
        (1..6).forEach { wet(it) }                  // Oct – Mar
    } else {
        pgr(0, 2); pgr(6, 8)                        // Sep – Nov, Mar – May
        fert(0, 15, 0.2); fert(2, 1, 0.2); fert(6, 1, 0.3); fert(7, 15, 0.3)
        preEm(0, 1, "spring"); preEm(6, 1, "autumn")
        (2..5).forEach { wet(it) }                  // Nov – Feb
    }
    return out
}

private fun round3(v: Double) = Math.round(v * 1000) / 1000.0

/** Planned kg N per 100 m²: from the product's analysis and rate when there is one, otherwise the planned N. */
fun PlanItem.plannedN(areaM2: Double): Double? {
    if (planKind != PlanKind.FERT && !fertInput) return null
    val n = parseN(npk)
    if (n != null && rate > 0) productKgPer100(rate, rateUnit, areaM2)?.let { return it * n / 100.0 }
    return nKg.takeIf { it > 0 }
}

/** Rate that delivers [nKg] kg N/100 m² from a product with this analysis, in g/m² (or null). */
fun rateForN(nKg: Double, npk: String): Double? {
    val n = parseN(npk)?.takeIf { it > 0 } ?: return null
    if (nKg <= 0) return null
    return round3(nKg / (n / 100.0) * 10.0) // kg/100 m² -> g/m²
}

data class PlanTotals(val plannedN: Double, val target: Double, val fertItems: Int, val withoutN: Int)

/** Planned N for the season against the yearly target. In All areas each item is weighted by the share of lawn it covers. */
fun planTotals(data: AppData, items: List<PlanItem>): PlanTotals {
    val inputs = items.filter { it.fertInput }
    val ids = data.zoneList().map { it.id }
    var sum = 0.0; var missing = 0; var count = 0
    for (p in items.filter { it.planKind == PlanKind.FERT } + inputs) {
        val area = data.planArea(p)
        var part = if (data.allAreas) area / data.totalAreaM2 else 1.0
        // A feed with a planned input for the same fortnight is one job, so it counts once.
        val same = if (p.planKind == PlanKind.FERT) inputs.filter { abs(ChronoUnit.DAYS.between(p.start, it.start)) <= 14 } else emptyList()
        if (same.isNotEmpty()) part = if (data.allAreas) planZones(p, ids).filter { z -> same.none { it.onZone(z) } }.sumOf { data.areaFor(it) } / data.totalAreaM2 else 0.0
        if (!(part > 0)) continue
        count++
        val n = p.plannedN(area)
        if (n == null) missing++ else sum += n * part
    }
    val s = data.settings
    return PlanTotals(sum, if (s.nTargetKgPer100m2 > 0) s.nTargetKgPer100m2 else DEFAULT_N_TARGET, count, missing)
}

/** Items in the season starting at [seasonStart] (PGR windows that overlap it count). */
fun itemsInSeason(items: List<PlanItem>, seasonStart: LocalDate): List<PlanItem> {
    val seasonEnd = seasonStart.plusYears(1).minusDays(1)
    return items.filter { !it.end.isBefore(seasonStart) && !it.start.isAfter(seasonEnd) }.sortedBy { it.date }
}

private fun zonesMatch(a: Long, b: Long) = a == b || a == ALL_ZONES || b == ALL_ZONES

/** The zones a planned item is for. */
private fun planZones(p: PlanItem, ids: List<Long>) = if (p.zones.isNotEmpty()) ids.filter { it in p.zones } else if (p.zoneId == ALL_ZONES || p.zoneId !in ids) ids else listOf(p.zoneId)

private fun PlanItem.onZone(z: Long) = if (zones.isNotEmpty()) z == ALL_ZONES || z in zones else zonesMatch(z, zoneId)

/** The zones to log a planned item on: ALL_ZONES for the whole lawn. */
val PlanItem.zoneIds: List<Long> get() = zones.ifEmpty { listOf(zoneId) }
fun AppData.planArea(p: PlanItem): Double = p.zoneIds.sumOf { areaFor(it) }

/** Sets the zones of a planned input, from the ones ticked. */
fun PlanItem.withZones(ticked: Collection<Long>, d: AppData): PlanItem {
    val ids = d.zoneList().map { it.id }.filter { it in ticked }
    return when (ids.size) {
        d.zoneList().size -> copy(zoneId = ALL_ZONES, zones = emptyList())
        1 -> copy(zoneId = ids[0], zones = emptyList())
        else -> copy(zoneId = ALL_ZONES, zones = ids)
    }
}

/** A planned item after a zone is deleted: gone when it was only for that zone. */
fun dropPlanZone(p: PlanItem, id: Long): PlanItem? {
    if (p.zones.isEmpty()) return p.takeIf { it.zoneId != id }
    val left = p.zones - id
    return when (left.size) { 0 -> null; 1 -> p.copy(zoneId = left[0], zones = emptyList()); else -> p.copy(zones = left) }
}

/** The zones none of the logs cover ([logged] = the logs' zones). A lawn that is one area is covered by any of them. */
private fun zonesLeft(ids: List<Long>, logged: List<Long>) =
    if (ids.size == 1) (if (logged.isEmpty()) ids else emptyList()) else ids.filter { id -> logged.none { zonesMatch(it, id) } }

private fun nearInputs(p: PlanItem, inputs: List<InputEntry>, date: LocalDate): List<InputEntry> {
    val cats = p.planKind.categories.map { it.name }.toSet()
    return inputs.filter { InputCategory.of(it.category).name in cats && zonesMatch(it.zoneId, p.zoneId) &&
        abs(ChronoUnit.DAYS.between(date, LocalDate.parse(it.date))) <= 14 }
}

private fun sameProduct(id: Long, name: String, id2: Long, name2: String) =
    (id != 0L && id == id2) || (name.isNotBlank() && name.trim().lowercase() == name2.trim().lowercase())

/**
 * The logs that carried out a planned input: the ones made from it, or the same product logged on its zones after it was
 * planned, from 3 days before its day to 14 days after. With the same product planned more than once, a log counts for the nearest day.
 */
private fun inputLogs(p: PlanItem, inputs: List<InputEntry>, plan: List<PlanItem>): List<InputEntry> {
    fun linkOf(q: PlanItem) = if (q.loggedId != 0L) inputs.firstOrNull { it.id == q.loggedId } else null
    fun near(q: PlanItem, e: InputEntry): Boolean { val d = LocalDate.parse(e.date); return e.id > q.id && !d.isBefore(q.start.minusDays(3)) && !d.isAfter(q.start.plusDays(14)) }
    fun gap(q: PlanItem, e: InputEntry) = abs(ChronoUnit.DAYS.between(q.start, LocalDate.parse(e.date)))
    val mine = linkOf(p)
    val others = plan.filter { it.planKind == PlanKind.INPUT && it.id != p.id && sameProduct(p.productId, p.product, it.productId, it.product) }.map { it to linkOf(it) }
    return inputs.filter { e ->
        if (mine != null && (e.id == mine.id || (e.date == mine.date && sameProduct(e.productId, e.product, mine.productId, mine.product)))) return@filter true
        p.onZone(e.zoneId) && sameProduct(e.productId, e.product, p.productId, p.product) && near(p, e) && others.none { (q, l) ->
            q.onZone(e.zoneId) && (if (l != null) l.date == e.date else near(q, e) && (gap(q, e) < gap(p, e) || (gap(q, e) == gap(p, e) && q.id < p.id))) }
    }
}

/**
 * The log entry that carried out a planned item: the one logged from it, or an input of the same type
 * logged within two weeks of the planned date on the same zone. With [ids] (the zones being looked at) an item for the
 * whole lawn only counts as done when every one of them got it.
 */
fun matchEntry(p: PlanItem, inputs: List<InputEntry>, date: LocalDate = p.start, ids: List<Long>? = null, plan: List<PlanItem> = emptyList()): InputEntry? {
    if (p.planKind == PlanKind.PGR) return null
    if (p.planKind == PlanKind.INPUT) {
        val logs = inputLogs(p, inputs, plan)
        if (logs.isEmpty() || (ids != null && zonesLeft(planZones(p, ids), logs.map { it.zoneId }).isNotEmpty())) return null
        return logs.firstOrNull { it.id == p.loggedId } ?: logs.maxBy { it.id }
    }
    if (p.loggedId != 0L) inputs.firstOrNull { it.id == p.loggedId }?.let { return it }
    val near = nearInputs(p, inputs, date)
    if (ids != null && zonesLeft(planZones(p, ids), near.map { it.zoneId }).isNotEmpty()) return null
    return near.minByOrNull { abs(ChronoUnit.DAYS.between(date, LocalDate.parse(it.date))) }
}

/** When a planned item falls due. [basis] explains a date moved by soil temperature. */
data class PlanDate(val date: LocalDate, val basis: String?)

private val dFmt = DateTimeFormatter.ofPattern("EEE d MMM")

/**
 * The date a planned item is due. A pre-emergent that follows soil temperature moves to the day the soil 5-day
 * average reaches 13°C in spring (summer grass) or drops below 21°C in autumn (winter grass), using measured and
 * forecast soil temperatures from about two months before to two and a half months after the planned date.
 */
fun Engine.planDate(p: PlanItem): PlanDate {
    if (p.soil.isBlank() || p.planKind != PlanKind.PRE_EM) return PlanDate(p.start, null)
    val spring = p.soil == "spring"
    val days = range(p.start.minusDays(60), p.start.plusDays(75)).filter { it.soil != null && it.src != Src.NORMAL }
    if (days.size < 5) return PlanDate(p.start, if (spring) "Follows soil temperature (13°C)" else "Follows soil temperature (21°C)")
    fun mean5(i: Int) = days.subList(maxOf(0, i - 4), i + 1).map { it.soil!! }.average()
    val hit = (4 until days.size).firstOrNull { if (spring) mean5(it) >= 13.0 else mean5(it) <= 21.0 }
    if (hit != null) {
        val d = days[hit].date
        val fc = d.isAfter(today)
        val txt = if (spring) (if (fc) "Soil forecast to reach 13°C" else "Soil reached 13°C") else (if (fc) "Soil forecast to drop below 21°C" else "Soil dropped below 21°C")
        return PlanDate(d, "$txt ${d.format(dFmt)}")
    }
    val last = days.last()
    val cur = mean5(days.size - 1)
    val txt = if (spring) "Waiting for soil to reach 13°C (now ${"%.0f".format(cur)}°C)" else "Waiting for soil to drop below 21°C (now ${"%.0f".format(cur)}°C)"
    // Not there yet: keep the planned date, or the day after the forecast ends if that's already passed.
    return PlanDate(if (!last.date.isBefore(p.start)) last.date.plusDays(1) else p.start, txt)
}

/** What a Planner or Calendar view goes by: its logs without those of deleted zones, and its zones. */
class PlanView(val inputs: List<InputEntry>, val ids: List<Long>, val plan: List<PlanItem>)
fun planView(all: AppData, data: AppData, zoneId: Long) =
    PlanView(data.inputs.filter { !all.isRemovedZone(it.zoneId) }, if (data.allAreas) all.zoneList().map { it.id } else listOf(zoneId), all.plan)

/** A planned item that is still to do, with its due date and the zones that haven't had it yet. [reminders] = the logs whose reminder a planned input replaces. */
data class PlanDue(val item: PlanItem, val date: LocalDate, val basis: String?, val zones: List<Long>, val reminders: List<Long> = emptyList())

/**
 * Planned items not yet done that fall due from [backDays] ago to [aheadDays] ahead. PGR windows show when they
 * open, for the zones without a PGR application logged in the window.
 */
fun Engine.planDues(data: AppData, aheadDays: Int = 14, backDays: Int = 14): List<PlanDue> {
    // A deleted zone's logs don't tick off the lawn's plan.
    val inputs = data.inputs.filter { !data.isRemovedZone(it.zoneId) }
    val primo = data.primo.filter { !data.isRemovedZone(it.zoneId) }
    val ids = data.zoneList().map { it.id }
    return data.plan.mapNotNull { p ->
        val pd = planDate(p)
        if (pd.date.isBefore(today.minusDays(backDays.toLong())) || pd.date.isAfter(today.plusDays(aheadDays.toLong()))) return@mapNotNull null
        val pgr = p.planKind == PlanKind.PGR
        val input = p.planKind == PlanKind.INPUT
        if (!pgr && !input && p.loggedId != 0L && inputs.any { it.id == p.loggedId }) return@mapNotNull null
        val logged = if (pgr) primo.filter { zonesMatch(it.zoneId, p.zoneId) && !LocalDate.parse(it.date).isBefore(p.start) && !LocalDate.parse(it.date).isAfter(p.end) }.map { it.zoneId }
            else (if (input) inputLogs(p, inputs, data.plan) else nearInputs(p, inputs, pd.date)).map { it.zoneId }
        zonesLeft(planZones(p, ids), logged).takeIf { it.isNotEmpty() }?.let { PlanDue(p, pd.date, pd.basis, it) }
    }.sortedBy { it.date }
}

/** A reminder in Upcoming, with the planned item for the same job if there is one. */
data class UpcomingDue(val due: Due, val plan: PlanDue?)

/**
 * Upcoming list: a planned item for the same kind of product, zones and fortnight as a reminder is one job, so it joins
 * the reminder. A reminder for only some of its zones leaves the item for the others. A planned input is on the day that
 * was picked, so it takes the place of a reminder for the same product and of a season planner item for the same kind of
 * product that fortnight. Returns the reminders and the planned items that are left.
 */
fun mergeUpcoming(dues: List<Due>, planned: List<PlanDue>): Pair<List<UpcomingDue>, List<PlanDue>> {
    val own = planned.filter { it.item.planKind == PlanKind.INPUT }.toMutableList()
    val out = dues.mapNotNull { d ->
        var zones = d.zones
        val due = d.date
        if (due != null) for ((i, p) in own.withIndex()) {
            if (!sameProduct(d.entry.productId, d.entry.product, p.item.productId, p.item.product) || due.isAfter(p.date.plusDays(14)) || zones.none { it in p.zones }) continue
            zones = zones - p.zones.toSet()
            if (zones.isEmpty()) { own[i] = p.copy(reminders = p.reminders + d.entry.id); return@mapNotNull null }
        }
        UpcomingDue(d.copy(zones = zones), null)
    }.toMutableList()
    val rest = planned.mapNotNull { planItem ->
        if (planItem.item.planKind == PlanKind.INPUT) return@mapNotNull own.first { it.item.id == planItem.item.id }
        val taken = own.filter { InputCategory.of(it.item.category) in planItem.item.planKind.categories && abs(ChronoUnit.DAYS.between(it.date, planItem.date)) <= 14 }
        val p = if (taken.isEmpty()) planItem else planItem.copy(zones = planItem.zones.filter { z -> taken.none { z in it.zones } })
        if (p.zones.isEmpty()) return@mapNotNull null
        val same = out.indices.filter { i ->
            val u = out[i]; val date = u.due.date
            u.plan == null && date != null && InputCategory.of(u.due.entry.category) in p.item.planKind.categories && abs(ChronoUnit.DAYS.between(date, p.date)) <= 14
        }
        fun has(i: Int, z: Long) = out[i].due.run { if (zones.isNotEmpty()) z in zones else zonesMatch(entry.zoneId, z) }
        val hit = same.firstOrNull { i -> p.zones.all { has(i, it) } }
        if (hit != null) { out[hit] = out[hit].copy(plan = p); return@mapNotNull null }
        p.zones.filter { z -> same.none { has(it, z) } }.takeIf { it.isNotEmpty() }?.let { p.copy(zones = it) }
    }
    return out to rest
}

/** A new input entry for logging a planned item today (its own reminder is off, because the plan has the next one). */
fun PlanItem.toEntry(today: LocalDate): InputEntry {
    val k = planKind
    val cat = InputCategory.of(category.ifBlank { k.defaultCategory?.name ?: InputCategory.OTHER.name })
    val r = if (rate > 0) rate else if (nKg > 0) rateForN(nKg, npk) ?: 0.0 else 0.0
    return InputEntry(newId(), today.toString(), form, cat.name, product, r, if (rate > 0) rateUnit else if (r > 0) "g/m²" else rateUnit,
        npk, notes, ReminderMode.NONE, 0, false, zoneId, emptyList(), productId)
}

/** The log for a planned item on some of its zones, with their area. */
fun planLog(d: AppData, p: PlanItem, today: LocalDate, ids: List<Long> = p.zoneIds): InputEntry = reapply(d, p.toEntry(today).copy(areaM2 = d.planArea(p)), ids)

/** What a planned input takes for some of its zones: "You need 5.4 kg (Front 3.2 kg, Back 2.2 kg)". null without a rate. */
fun planNeedText(d: AppData, p: PlanItem, ids: List<Long>): String? {
    val zones = if (ALL_ZONES in ids) d.zoneList() else ids.map { com.turfgdd.app.data.Zone(it, d.zoneName(it), d.areaFor(it)) }
    val e = planLog(d, p, p.start, ids)
    val need = productNeeded(e.rate, e.rateUnit, zones) ?: return null
    fun amt(q: Double) = com.turfgdd.app.ui.fmtAmount(q, need.measure)
    return "You need ${amt(need.total.qty)}" + if (need.rows.size > 1) need.rows.joinToString(", ", " (", ")") { "${it.name} ${amt(it.qty)}" } else ""
}

/** Cool-season grass for a zone of the plan (a zone's own grass only counts with 2+ zones). */
fun AppData.coolFor(zoneId: Long): Boolean {
    val z = zoneList().firstOrNull { it.id == zoneId }
    return if (z != null && multiZone) z.applyTo(settings).coolSeason() else settings.coolSeason()
}
