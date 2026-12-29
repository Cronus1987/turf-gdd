package com.turfgdd.app.gdd

import com.turfgdd.app.data.ALL_ZONES
import com.turfgdd.app.data.AppData
import com.turfgdd.app.data.InputCategory
import com.turfgdd.app.data.InputEntry
import com.turfgdd.app.data.InputForm
import com.turfgdd.app.data.PlanItem
import com.turfgdd.app.data.WeatherCache
import com.turfgdd.app.ui.fmtAmount
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.math.max
import kotlin.math.roundToInt

enum class JobKind { WATER, MOW, WORK, PGR, INPUT, PLAN, WARN }
enum class WarnIcon { FROST, HEAT, RAIN, DISEASE }

/** What Log it fills in: the zones the job covers (or the whole lawn), the last log of the product and the planned item. */
data class JobLog(val zoneId: Long = ALL_ZONES, val zones: List<Long> = listOf(ALL_ZONES), val entry: InputEntry? = null, val item: PlanItem? = null)

/** One line on the Today card. [keys] are for [AppData.setMarks]; [held] = heat or frost with no clear day in the forecast. */
data class Job(
    val kind: JobKind,
    val keys: List<String>,
    val date: LocalDate,
    val title: String,
    val detail: String,
    val zones: List<Long> = emptyList(),
    val hold: Hold? = null,
    val spray: Boolean = false,
    val moved: Boolean = false,
    val held: Boolean = false,
    val late: Boolean = false,
    val height: Double? = null,
    val mm: Int = 0,
    val why: String = "",
    val icon: WarnIcon? = null,
    val log: JobLog = JobLog(),
    /** The renovation it is part of (0 = none), and the notes that go above its steps. */
    val group: Long = 0,
    val lead: String = "",
)

/**
 * The day a PGR, product or planner job is on. [date] is null for a planner item that was removed; [due] = the product's
 * reminder after a removal; [planned] = the reminder is covered by a planned input.
 */
data class JobDate(val date: LocalDate?, val moved: Boolean, val skipped: Boolean, val due: Due? = null, val planned: Boolean = false)

/** An open reminder with the date the Today card gives it. [was] = the date before that. */
data class CardDue(val due: Due, val date: LocalDate?, val was: LocalDate?, val moved: Boolean = false, val skipped: Boolean = false)

/** A zone's PGR cycle with the next date the Today card gives it. */
data class CardCycle(val cycle: Cycle, val predicted: LocalDate?, val moved: Boolean = false, val skipped: Boolean = false)

fun Map<String, JobDate>.cycle(c: Cycle, zoneId: Long): CardCycle =
    c.last?.let { this["pgr-${it.id}-z$zoneId"] }?.let { CardCycle(c, it.date, it.moved, it.skipped) } ?: CardCycle(c, c.predicted)

/** The next PGR date of a zone on the Today card, which projections start from. */
fun Map<String, JobDate>.nextSpray(engine: Engine, all: AppData, z: com.turfgdd.app.data.Zone): LocalDate? = cycle(engine.cycle(all.forZone(z)), z.id).predicted

fun Map<String, JobDate>.dues(l: List<Due>): List<CardDue> =
    l.map { d -> this["input-${d.entry.id}"]?.let { j -> (j.due ?: d).let { CardDue(it, j.date, it.date, j.moved, j.skipped) } } ?: CardDue(d, d.date, d.date) }

/** Jobs to do today (warnings last), jobs for the next 7 days, and whether PGR is paused for the season. */
data class Jobs(val today: List<Job>, val next: List<Job>, val paused: Boolean)

data class MoveOption(val date: LocalDate, val note: String, val best: Boolean)

data class Summary(val title: String, val body: String, val keys: List<String>)

/**
 * The Today card and the morning summary: every job on the lawn in one list, with the ones that were moved or removed
 * taken into account. Same rules as web/js/today.js.
 */
class Today private constructor(private val all: AppData, private val wx: WeatherCache?, now: LocalDateTime, private val sent: Set<String> = emptySet()) {
    companion object {
        private const val AHEAD = 7L
        private val pretty = DateTimeFormatter.ofPattern("EEE d MMM", Locale.ENGLISH)
        private val short = DateTimeFormatter.ofPattern("EEE d", Locale.ENGLISH)

        fun jobs(all: AppData, wx: WeatherCache?, now: LocalDateTime = LocalDateTime.now()): Jobs = Today(all, wx, now).jobs()
        /** The day each PGR, product and planner job is on, by its key, for the other screens. */
        fun dates(all: AppData, wx: WeatherCache?, now: LocalDateTime = LocalDateTime.now()): Map<String, JobDate> = Today(all, wx, now).dates()
        fun moveOptions(all: AppData, wx: WeatherCache?, job: Job, now: LocalDateTime = LocalDateTime.now()): List<MoveOption> = Today(all, wx, now).options(job)

        /**
         * The one notification of the day, or null when there is nothing to do. [notified] = keys already sent, so a warning
         * or stock alert that lasts several days doesn't send a summary by itself every morning.
         */
        fun summary(all: AppData, wx: WeatherCache?, notified: Set<String>, now: LocalDateTime = LocalDateTime.now()): Summary? = Today(all, wx, now, notified).summary(notified)
    }

    private val s = all.settings
    private val today: LocalDate = now.toLocalDate()
    private val e = Engine(wx, s, today)
    private val ids = all.zoneList().map { it.id }
    private val multi = all.multiZone
    private val nowMin = now.hour * 60 + now.minute
    private val stress = all.zoneList().associate { z -> z.id to if (s.stressAlerts) Stress.forecast(e, all.forZone(z).settings) else emptyList() }
    private val windows = Spray.windows(wx, s, 14, now).filter { it.light != Light.NONE }
    private val clearUntil = e.forecastEnd?.minusDays(Stress.AFTER_DAYS)

    private class Raw(
        val kind: JobKind, val keys: List<String>, val due: LocalDate, val zones: List<Long>, val name: String,
        val hold: Hold? = null, val spray: Boolean = false, val showLate: Boolean = false, val stock: String? = null,
        val todayNote: String? = null, val nextNote: String? = null, val height: Double? = null, val mm: Int = 0, val water: WaterOrder? = null,
        val window: Boolean = false, val reminder: Due? = null, val zoneId: Long? = null, val entry: InputEntry? = null, val item: PlanItem? = null,
        val picked: Boolean = false, val pause: Int = 0, val late: Boolean = false, val group: Long = 0, val progress: String = "",
    )

    /** A job on its day, before zones are joined and the title is written. */
    private data class Placed(
        val raw: Raw, val keys: List<String>, val zones: List<Long>, val date: LocalDate, val detail: String,
        val moved: Boolean, val waitDue: LocalDate?, val held: Boolean, val late: Boolean, val lead: String = "",
    )

    private class Wait(val why: String, val date: LocalDate?)

    private fun listOfNames(l: List<String>) = if (l.size <= 1) l.joinToString() else l.dropLast(1).joinToString(", ") + " and " + l.last()
    private fun sentences(parts: List<String?>): String {
        val p = parts.filter { !it.isNullOrEmpty() }
        return if (p.size > 1) p.joinToString(". ") + "." else p.firstOrNull() ?: ""
    }
    private fun covered(id: Long) = if (id == ALL_ZONES || id !in ids) ids else listOf(id)
    private fun date(s: String) = LocalDate.parse(s)
    private fun why(d: StressDay) = if (d.heat) "${Math.round(d.tMax!!)}°C is forecast" else "frost is forecast"
    private fun String.capital() = replaceFirstChar { it.uppercaseChar() }

    private fun clash(h: Hold?, zones: List<Long>, d: LocalDate): StressDay? =
        if (h == null) null else zones.firstNotNullOfOrNull { Stress.clash(h, d, stress.getValue(it)) }

    /** Whether every spray window left on a day is poor (or today's have passed). Days without hourly weather count as fine. */
    private fun noSpray(d: LocalDate): Boolean = windows.filter { it.date == d }.let { w -> w.isNotEmpty() && w.none { !it.passed && it.light != Light.RED } }

    /** Why a job due on [from] has to wait (a stress day or the spraying weather), and the first day that suits (null = none in the forecast). */
    private fun wait(h: Hold?, spray: Boolean, zones: List<Long>, from: LocalDate): Wait? {
        val c = clash(h, zones, from)
        if (c == null && !(spray && noSpray(from))) return null
        val why = when {
            c != null -> why(c)
            windows.any { it.date == from && !it.passed } -> "it's not spraying weather"
            else -> "today's spray windows have passed"
        }
        var d = from
        while (clearUntil != null && !d.isAfter(clearUntil)) {
            if (clash(h, zones, d) == null && !(spray && noSpray(d))) return Wait(why, d)
            d = d.plusDays(1)
        }
        return Wait(why, null)
    }

    /** Whether today suits spraying a liquid, or when to try instead. */
    private fun sprayNote(): String? {
        val t = windows.filter { it.date == today }
        if (t.isEmpty()) return null
        val left = t.filter { !it.passed }
        left.firstOrNull { it.light == Light.GREEN }?.let { return "Good spray window ${it.label}" }
        left.firstOrNull { it.light == Light.AMBER }?.let { return "Spray with care ${it.label}" }
        val next = Spray.nextGood(windows)
        return (if (left.isNotEmpty()) "Not spraying weather today" else "Today's spray windows have passed") +
            (next?.let { ", so try ${if (it.date == today.plusDays(1)) "tomorrow" else "${it.date.format(short)} in the"} ${if (it.morning) "morning" else "evening"}" } ?: "")
    }

    private fun stockNote(low: LowStock?): String? = when {
        low == null -> null
        low.left <= 1e-9 -> "None left in the shed"
        else -> "Only ${fmtAmount(low.left, low.product.packUnit)} left and this needs ${fmtAmount(low.need, low.product.packUnit)}"
    }

    /** Works out the day a job belongs on from when it is due, a move, the heat and frost forecast and the spraying weather. */
    private fun place(r: Raw): Placed {
        val mark = all.markFor(r.keys.first())
        val moved = mark != null && mark.date.isNotBlank() && r.kind != JobKind.WATER
        val due = if (moved) date(mark!!.date) else r.due
        val from = maxOf(due, today)
        val stay = moved || r.picked // a day that was picked by hand
        val clash = if (stay) clash(r.hold, r.zones, from) else null
        val w = if (stay) null else wait(r.hold, r.spray, r.zones, from)
        val day = w?.date ?: from
        val isToday = day == today
        val notes = ArrayList<String?>()
        if (moved) notes += "Moved from ${date(mark!!.on).format(short)}"
        if (clash != null) notes += why(clash).capital()
        if (w != null) notes += if (w.date != null) "Due ${if (!due.isAfter(today)) "now" else due.format(short)}, but ${w.why}, so wait"
            else "Hold off: ${w.why} and there's no clear day yet"
        else if (!moved && due.isBefore(today) && r.showLate) notes += "Due since ${due.format(pretty)}"
        if (isToday && w == null && r.spray) notes += sprayNote()
        val lead = sentences(notes)
        if (r.pause > 0 && !moved && !isToday) notes += "Held for ${r.pause} days after the renovation"
        notes += if (isToday) r.todayNote else r.nextNote
        notes += r.stock
        return Placed(r, r.keys, r.zones, day, sentences(notes), moved, if (w?.date != null) due else null,
            held = w != null && w.date == null, late = r.late || (w?.date != null && !due.isAfter(today.plusDays(AHEAD))), lead = lead)
    }

    private var paused = false

    private fun pgrJobs(): List<Raw> {
        val low = runningLow(all, emptyList()).firstOrNull() // the PGR product
        return all.zoneList().mapNotNull { z ->
            val data = all.forZone(z)
            var c = e.cycle(data)
            val last = c.last ?: return@mapNotNull null
            val key = "pgr-${last.id}-z${z.id}"
            all.markFor(key)?.takeIf { it.date.isBlank() }?.let { c = e.cycle(data.copy(primo = listOf(last.copy(date = it.on)))) }
            if (c.paused) { paused = true; return@mapNotNull null }
            c.predicted?.let {
                val h = afterWork(workHolds(all, today, z.id), it, today)
                Raw(JobKind.PGR, listOf(key), h?.first ?: it, listOf(z.id), "PGR", Hold.PGR, spray = true, showLate = true, stock = stockNote(low), water = WaterOrder.BEFORE,
                    pause = h?.second ?: 0, late = h != null && !it.isAfter(today.plusDays(AHEAD)))
            }
        }
    }

    private fun inputJobs(pgr: List<Raw>): List<Raw> {
        val out = ArrayList<Raw>()
        fun stockFor(entry: InputEntry, zones: List<Long>) = stockNote(runningLow(all, listOf(reapply(all, entry, zones))).firstOrNull { it.product.id == entry.productId })
        val dues = e.activeDues(all.forView(ALL_ZONES)).map { if (it.zones.isEmpty()) it.copy(zones = ids) else it }.map { d ->
            val m = all.markFor("input-${d.entry.id}")
            if (m != null && m.date.isBlank()) e.due(d.entry.copy(date = m.on), d.entry)!!.copy(zones = d.zones) else d
        }
        val oldest = today.minusDays(14)
        val planned = e.planDues(all, 14, 400).filter { p ->
            val m = all.markFor("plan-${p.item.id}")
            !(m != null && m.date.isBlank()) && (!p.date.isBefore(oldest) || (m != null && !date(m.date).isBefore(oldest)))
        }
        val (up, rest) = mergeUpcoming(dues, planned)
        for ((d, plan) in up) {
            val due = d.date ?: continue
            out += Raw(JobKind.INPUT, listOfNotNull("input-${d.entry.id}", plan?.let { "plan-${it.item.id}" }), due, d.zones, d.entry.product,
                Stress.holdOf(d.entry.category, d.entry.form), d.entry.form == InputForm.LIQUID, showLate = true, stock = stockFor(d.entry, d.zones), water = waterOrder(d.entry),
                reminder = d, zoneId = if (d.zones.size == ids.size) d.entry.zoneId else d.zones.first(), entry = d.entry, item = plan?.item)
        }
        for (p in rest) {
            val it = p.item
            val isPgr = it.planKind == PlanKind.PGR
            // Once the GDD model is running, it says when to spray inside the window.
            val zones = if (isPgr) p.zones.filter { z -> pgr.none { j -> z in j.zones } } else p.zones
            if (zones.isEmpty()) continue
            val own = it.planKind == PlanKind.INPUT
            val note = if (own) planNeedText(all, it, zones) else null
            val entry = planLog(all, it, today)
            val h = if (isPgr) afterWork(zones.flatMap { z -> workHolds(all, today, z) }, p.date, today) else null
            val due = all.markFor("plan-${it.id}")?.let { m -> date(m.date) } ?: h?.first ?: p.date
            out += Raw(JobKind.PLAN, listOf("plan-${it.id}") + p.reminders.map { id -> "input-$id" }, due, zones, if (isPgr) "PGR window" else it.product.ifBlank { it.planKind.label },
                if (isPgr) Hold.PGR else Stress.holdOf(entry.category, entry.form), isPgr || entry.form == InputForm.LIQUID, showLate = !isPgr,
                stock = if (isPgr) null else stockFor(entry, zones), water = if (isPgr) WaterOrder.BEFORE else waterOrder(entry), window = isPgr, zoneId = if (zones.size == covered(it.zoneId).size) it.zoneId else zones[0], item = it,
                todayNote = note, nextNote = note, picked = own, pause = h?.second ?: 0)
        }
        return out
    }

    private val scalping = openWorks(all, today).filter { it.w.job == "SCALP" }
    private fun mowJobs(): List<Raw> = all.zoneList().mapNotNull { z ->
        val p = e.mowPlan(all.forZone(z), targetHeight(all, z))
        val last = p.last ?: return@mapNotNull null
        val key = "mow-${last.id}-z${z.id}"
        val fixed = if (!s.mowReminderSmart && s.mowReminderDays > 0) s.mowReminderDays else null // the fixed interval from Settings wins over the guide
        val removed = all.markFor(key)?.takeIf { it.date.isBlank() }
        val due = when {
            removed != null -> date(removed.on).plusDays((fixed ?: max(1, (p.intervalDays ?: 7.0).roundToInt())).toLong())
            fixed != null -> date(last.date).plusDays(fixed.toLong())
            else -> p.next
        } ?: return@mapNotNull null
        // Scalping that day is the mow.
        if (scalping.any { it.on == maxOf(due, today) && z.id in workZones(all, it.w) }) return@mapNotNull null
        val height = p.raiseToMm ?: p.targetMm
        val raised = when (p.stress) { MowStress.HEAT -> "the heat"; MowStress.FROST -> "frost"; else -> "slow growth" }
        Raw(JobKind.MOW, listOf(key), due, listOf(z.id), "Mow", height = height,
            todayNote = "Cut at ${height.roundToInt()} mm" + if (p.raiseToMm != null) ", higher than usual for $raised" else "")
    }

    private fun String.lower() = replaceFirstChar { it.lowercaseChar() }

    /** Lawn work that is planned: one job for each day of a renovation, and one for each one-off job. */
    private fun workJobs(): List<Raw> = openWorks(all, today).groupBy { (if (it.w.group != 0L) it.w.group else it.w.id) to it.on }.values.map { l ->
        val days = l.associate { it.w.id to it.day }
        val steps = sortWorks(l.map { it.w }).sortedBy { days.getValue(it.id) }
        val w = steps[0]
        val note = if (w.group == 0L) workText(all, w) else listOfNames(steps.mapIndexed { i, x ->
            val n = workJob(x.job).label; val t = workText(all, x)
            (if (i > 0) n.lower() else n) + if (t.isEmpty()) "" else " (${t.lower()})"
        })
        val every = if (w.group == 0L) emptyList() else renoSteps(all, w.group)
        Raw(JobKind.WORK, steps.map { "work-${it.id}" }, days.getValue(w.id), workZones(all, w), workJob(w.job).label, showLate = true, picked = true, todayNote = note, nextNote = note,
            group = w.group, progress = "${every.count { it.done }} of ${every.size} step${if (every.size == 1) "" else "s"} done")
    }

    private fun waterJobs(): List<Raw> = all.zoneList().mapNotNull { z ->
        val data = all.forZone(z)
        val p = Irrigation.plan(e.forSettings(data.settings), data, z) ?: return@mapNotNull null
        val d = p.days.firstOrNull { it.mm > 0 } ?: return@mapNotNull null
        val key = "water-z${z.id}"
        val from = all.markFor(key)?.takeIf { it.date == d.date.toString() && it.on < it.date }?.let { "Moved from ${date(it.on).format(short)}" }
        val about = d.minutes?.let { "About ${Irrigation.minLabel(it)}" }
        Raw(JobKind.WATER, listOf(key), d.date, listOf(z.id), "Water", mm = d.mm,
            todayNote = sentences(listOf(from, about?.let { "$it at ${Irrigation.n1(p.rate)} mm/h" })), nextNote = sentences(listOf(from, about)))
    }

    /**
     * Joins the same job on several zones into one line. PGR held back to the same clear day joins up under the earliest due
     * date. PGR due today stays one line per zone unless it is the whole lawn.
     */
    private fun group(list: List<Placed>): List<Placed> {
        val out = ArrayList<Placed>()
        val at = HashMap<List<Any?>, Int>()
        for (j in list) {
            if (j.raw.kind != JobKind.PGR && j.raw.kind != JobKind.MOW && j.raw.kind != JobKind.WATER) { out += j; continue }
            val k = listOf(j.raw.kind, j.date, if (j.waitDue != null) "wait" else j.detail, j.raw.height, j.raw.mm)
            val i = at[k]
            if (i == null) { at[k] = out.size; out += j; continue }
            val g = out[i]
            val first = if (j.waitDue != null && j.waitDue.isBefore(g.waitDue)) j else g
            out[i] = g.copy(keys = g.keys + j.keys, zones = g.zones + j.zones, late = g.late || j.late, waitDue = first.waitDue,
                detail = if (j.waitDue != g.waitDue) first.detail.replace(Regex("^Due (?!now|from)"), "Due from ") else g.detail)
        }
        return out.flatMap { j ->
            if (j.raw.kind == JobKind.PGR && j.date == today && j.zones.size > 1 && j.zones.size < ids.size)
                j.zones.mapIndexed { i, z -> j.copy(zones = listOf(z), keys = listOf(j.keys[i])) }
            else listOf(j)
        }
    }

    private fun finish(j: Placed): Job {
        val r = j.raw
        val isToday = j.date == today
        val part = multi && j.zones.size != ids.size
        val names = listOfNames(j.zones.map { all.zoneName(it) })
        val title = if (r.group != 0L) "${if (part) names else "Lawn"} renovation" + (if (isToday) ": ${r.progress}" else "") else when (r.kind) {
            JobKind.WATER -> "Water ${if (part) "$names " else ""}${r.mm} mm"
            JobKind.MOW -> "Mow ${if (multi) names else "the lawn"}" + if (isToday) "" else " at ${r.height!!.roundToInt()} mm"
            JobKind.PGR -> if (isToday) (if (part) "PGR on $names" else "PGR is due") else "PGR" + if (multi) " on $names" else ""
            else -> {
                val on = if (part) " on $names" else ""
                if (isToday) "${r.name}$on is ${if (r.window) "open" else "due"}"
                else "${r.name}$on" + if (r.window) " opens" else if (multi && !part) ", all zones" else ""
            }
        }
        return Job(r.kind, j.keys, j.date, title, j.detail, j.zones, r.hold, r.spray, j.moved, j.held, j.late, r.height, r.mm,
            log = JobLog(r.zoneId ?: if (part) j.zones.first() else ALL_ZONES, if (part) j.zones else listOf(ALL_ZONES), r.entry, r.item), group = r.group, lead = if (r.kind == JobKind.WORK) j.lead else "")
    }

    private enum class WaterOrder { BEFORE, AFTER }
    private val washIn = setOf(InputCategory.FERT_GRANULAR, InputCategory.FERT_LIQUID, InputCategory.IRON, InputCategory.BIOSTIM, InputCategory.WETTING,
        InputCategory.PRE_EM, InputCategory.AMENDMENT, InputCategory.TOPDRESS)
    private val onLeaf = setOf(InputCategory.FERT_LIQUID, InputCategory.IRON, InputCategory.BIOSTIM, InputCategory.POST_EM)

    /** Whether a product goes on after watering, because it works through the leaf (BEFORE), or needs watering in (AFTER). */
    private fun waterOrder(e: InputEntry): WaterOrder? {
        val cat = InputCategory.of(e.category); val liquid = e.form == InputForm.LIQUID
        return when {
            cat == InputCategory.WETTING || cat == InputCategory.PRE_EM || (!liquid && cat in washIn) -> WaterOrder.AFTER
            liquid && cat in onLeaf -> WaterOrder.BEFORE
            else -> null
        }
    }

    /** Which way round to mow and spray PGR on one day: the label asks for 6 hours between them. */
    private fun mowOrder(): String {
        val left = windows.filter { it.date == today && !it.passed }
        val w = left.firstOrNull { it.light == Light.GREEN } ?: left.firstOrNull { it.light == Light.AMBER }
        return when {
            w == null -> "Leave 6 hours between mowing and spraying"
            w.morning -> "Spray first, then wait 6 hours before you mow"
            w.startMin - nowMin >= 360 -> "Mow first, at least 6 hours before you spray"
            else -> "Spray first and leave the mow until tomorrow"
        }
    }

    /** Adds what to do first when today's jobs share a zone. */
    private fun ordered(list: List<Pair<Job, WaterOrder?>>): List<Job> {
        val now = list.map { it.first }.filter { it.date == today && !it.held }
        fun also(j: Job, k: JobKind) = now.any { o -> o.kind == k && o.zones.any { it in j.zones } }
        return list.map { (j, water) ->
            if (j.date != today || j.held) return@map j
            val notes = ArrayList<String?>()
            if (j.hold == Hold.PGR && also(j, JobKind.MOW)) notes += mowOrder()
            if (water != null && also(j, JobKind.WATER)) notes += if (water == WaterOrder.BEFORE) "Water before you spray" else "Put it out before you water, so it washes in"
            if (notes.isEmpty()) j else j.copy(detail = sentences(listOf<String?>(j.detail.removeSuffix(".")) + notes))
        }
    }

    /** Weather and disease warnings for the Today card. */
    private fun warnings(jobs: List<Job>): List<Job> {
        if (!e.hasWeather) return emptyList()
        val out = ArrayList<Job>()
        fun add(key: String, title: String, detail: String, icon: WarnIcon, why: String = "") {
            out += Job(JobKind.WARN, listOf(key), today, title, detail, why = why, icon = icon)
        }
        val t = e.day(today.plusDays(1))
        if (s.weatherAlerts && t.src != Src.NORMAL) {
            val lo = t.tMin; val hi = t.tMax; val rain = t.rain
            if (lo != null && lo <= (if (s.stressAlerts) s.frostC else 1.0))
                add("frost-${t.date}", "Frost likely tomorrow", "Low of ${Math.round(lo)}°C. Keep off the lawn until it thaws.", WarnIcon.FROST)
            if (hi != null && hi >= 38) add("heat-${t.date}", "Very hot tomorrow", "High of ${Math.round(hi)}°C. Water early and don't spray in the heat.", WarnIcon.HEAT)
            if (rain != null && rain >= 10 && jobs.any { it.kind == JobKind.PGR && !it.date.isAfter(today.plusDays(3)) })
                add("rain-${t.date}", "Heavy rain tomorrow", "${Math.round(rain)} mm is forecast. PGR is due, so time it around the rain.", WarnIcon.RAIN)
        }
        if (s.diseaseAlerts) for (a in Diseases.alerts(all, wx, today, sent))
            if (all.markFor(a.key) == null) add(a.key, a.title, a.todo, WarnIcon.DISEASE, a.why)
        return out
    }

    private fun jobs(): Jobs {
        val pgr = pgrJobs()
        val list = ordered(group((waterJobs() + mowJobs() + workJobs() + pgr + inputJobs(pgr)).map { place(it) }).map { finish(it) to it.raw.water })
            .sortedWith(compareBy({ it.date }, { it.kind.ordinal }))
        val next = list.filter { it.date.isAfter(today) && (!it.date.isAfter(today.plusDays(AHEAD)) || it.moved || it.late) }
        return Jobs(list.filter { it.date == today } + warnings(list), next, paused)
    }

    private fun dates(): Map<String, JobDate> {
        val out = HashMap<String, JobDate>()
        all.marks.filter { it.date.isBlank() && it.key.startsWith("plan-") }.forEach { out[it.key] = JobDate(null, moved = false, skipped = true) }
        val pgr = pgrJobs()
        for (r in pgr + inputJobs(pgr) + workJobs()) {
            val j = place(r)
            val d = JobDate(j.date, j.moved, all.markFor(r.keys.first())?.date?.isBlank() == true, r.reminder)
            r.keys.forEach { out[it] = if (r.kind == JobKind.PLAN && it.startsWith("input-")) d.copy(planned = true) else d }
        }
        return out
    }

    /** Up to three later days for a job, with the weather that matters for it. */
    private fun options(job: Job): List<MoveOption> {
        class Look(val date: LocalDate, val note: String, val good: Boolean)
        fun look(d: LocalDate): Look {
            clash(job.hold, job.zones, d)?.let { return Look(d, "${why(it).capital()}, so not ideal", false) }
            if (job.spray) {
                val w = windows.filter { it.date == d }
                w.firstOrNull { it.light == Light.GREEN }?.let { return Look(d, "Good spray window ${it.label}", true) }
                w.firstOrNull { it.light == Light.AMBER }?.let { return Look(d, "Spray with care ${it.label}", false) }
                if (w.isNotEmpty()) return Look(d, "Poor spraying weather", false)
            }
            val v = e.day(d)
            val hi = v.tMax
            if (!e.hasWeather || v.src == Src.NORMAL || hi == null) return Look(d, "", true)
            val rain = v.rain ?: 0.0
            return Look(d, "${Math.round(hi)}°C, ${if (rain >= 2) "${Math.round(rain)} mm of rain" else "dry"}", rain < 2)
        }
        val out = ArrayList<Look>()
        for (i in 1..10L) {
            if (out.size >= 3) break
            val o = look(today.plusDays(i))
            if (out.size < 2 || o.good || out.any { it.good }) out += o
        }
        val best = out.firstOrNull { it.good } ?: out.first()
        return out.map { MoveOption(it.date, it.note, it === best) }
    }

    private class News(val key: String, val title: String, val detail: String)

    /** One-off news that only goes in the summary: stock running out and pre-emergent timing. */
    private fun news(): List<News> {
        val out = ArrayList<News>()
        if (s.inputNotify) for ((p, st) in shedList(all)) when (st.status) {
            StockStatus.OUT -> out += News(stockAlertKey(p, st), "Out of ${p.name}", "Tap Bought more on the product once you have restocked")
            StockStatus.LOW -> out += News(stockAlertKey(p, st), "Running low: ${p.name}", "${fmtAmount(max(0.0, st.left), p.packUnit)} left in the shed")
            else -> {}
        }
        if (s.soilAlerts && e.hasWeather) e.soilTiming(s.latitude)?.let { t -> if (t.active && t.alertKey != null) out += News(t.alertKey, t.title, t.body) }
        return out
    }

    private fun summary(notified: Set<String>): Summary? {
        val (now, next) = jobs()
        fun wanted(j: Job) = when (j.kind) {
            JobKind.PGR -> s.primoNotify
            JobKind.WATER -> s.waterNotify
            JobKind.MOW -> s.mowReminderSmart || s.mowReminderDays > 0
            JobKind.WARN -> true
            else -> s.inputNotify
        }
        fun short(j: Job) = j.title.replace(Regex(" is due$|, all zones$|: \\d+ of \\d+ steps? done$"), "")
        fun line(j: Job) = if (j.detail.isNotEmpty()) "${short(j)}: ${j.detail.replaceFirstChar { it.lowercaseChar() }}" else j.title
        val jobs = now.filter { wanted(it) }
        val warns = jobs.filter { it.kind == JobKind.WARN }
        val todo = jobs.filter { it.kind != JobKind.WARN && !it.held }
        val warnNews = warns.map { News(it.keys.first(), it.title, it.detail) }
        val extra = news().filter { it.key !in notified }
        val fresh = warnNews.filter { it.key !in notified } + extra
        if (todo.isEmpty() && fresh.isEmpty()) return null
        val body = ArrayList<String>()
        val title: String
        var lead: News? = null
        if (todo.isNotEmpty()) {
            title = if (todo.size > 2) "${todo.size} lawn jobs today" else "Today: " + if (todo.size == 1) todo[0].title else todo.joinToString(", ") { short(it) }
            if (todo.size == 1) body += todo[0].detail else body += todo.map { line(it) }
        } else { lead = fresh.first(); title = lead.title; body += lead.detail }
        body += jobs.filter { it.held }.map { line(it) }
        body += (warnNews + extra).filter { it !== lead }.map { it.title }
        val tomorrow = next.filter { it.date == today.plusDays(1) && wanted(it) }
        if (tomorrow.isNotEmpty()) body += "Tomorrow: " + tomorrow.joinToString(", ") { short(it) }
        return Summary(title, body.filter { it.isNotEmpty() }.joinToString(" ") { it.removeSuffix(".") + "." },
            listOf("today-$today") + warnNews.map { it.key } + extra.map { it.key })
    }
}
