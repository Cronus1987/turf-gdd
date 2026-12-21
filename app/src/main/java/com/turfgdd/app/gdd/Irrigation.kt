package com.turfgdd.app.gdd

import com.turfgdd.app.data.AppData
import com.turfgdd.app.data.Settings
import com.turfgdd.app.data.Zone
import com.turfgdd.app.data.coolSeason
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Irrigation scheduler: a daily soil-water "bucket" for each zone (the FAO-56 checkbook method).
 * Each day the root zone loses the lawn's water use (ET0 x crop coefficient) and gains rain and logged irrigation.
 * When it has dried to the refill point, water enough to fill it again. Same maths as web/js/irrigation.js.
 */
enum class Soil(val id: String, val label: String, val awc: Double, val note: String) {
    SANDY("sandy", "Sandy", 0.08, "Drains fast and holds little, so it needs smaller, more frequent waterings."),
    LOAM("loam", "Loam", 0.15, "Holds a medium amount of water. The usual garden soil."),
    CLAY("clay", "Clay", 0.18, "Holds the most water. Water slowly or in two goes so it soaks in rather than running off.");

    companion object { fun of(id: String?) = entries.firstOrNull { it.id == id } ?: LOAM }
}

val WATER_DOW = listOf("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")

data class Bucket(val cool: Boolean, val soil: Soil, val kc: Double, val rootMm: Double, val taw: Double, val raw: Double)

data class Held(val rain: Double, val date: LocalDate)

data class PlanDay(
    val date: LocalDate,
    val mm: Int = 0,
    val minutes: Int? = null,
    val logged: Double = 0.0,
    val held: Held? = null,
    val rain: Double = 0.0,
    val depletion: Double = 0.0,
)

data class WaterPlan(val bucket: Bucket, val depletion: Double, val days: List<PlanDay>, val rate: Double, val allowed: List<Int>) {
    val fullPct: Int get() = if (bucket.taw > 0) ((1 - depletion / bucket.taw) * 100).roundToInt() else 100
}

data class PlanSummary(
    val title: String, val sub: String?, val next: PlanDay?, val today: Boolean, val loggedToday: Double,
    val week: List<PlanDay>, val totalMm: Int, val waterings: Int,
)

object Irrigation {
    /** Rain under this (mm) wets the leaves but doesn't reach the roots. */
    const val MIN_RAIN = 2.0
    /** Forecast rain only counts when its chance is at least this (%). */
    const val RAIN_PROB = 60.0

    fun bucket(s: Settings, z: Zone?): Bucket {
        val cool = s.coolSeason()
        val soil = Soil.of(z?.soil)
        val root = if (cool) 100.0 else 150.0
        val taw = soil.awc * root
        return Bucket(cool, soil, if (cool) 0.8 else 0.6, root, taw, taw * 0.5)
    }

    private fun counted(e: Engine, v: DayVal): Double {
        val r = v.rain ?: return 0.0
        if (r < MIN_RAIN) return 0.0
        val p = e.raw(v.date)?.rainProb
        return if (v.src != Src.FORECAST || p == null || p >= RAIN_PROB) r else 0.0
    }

    /** Watering plan for one zone. data = the zone's view (forZone). Null without weather. */
    fun plan(e: Engine, data: AppData, z: Zone?, horizon: Int = 14): WaterPlan? {
        if (!e.hasWeather) return null
        val b = bucket(data.settings, z)
        val today = e.today
        val allowed = z?.waterDays.orEmpty()
        val rate = z?.sprinklerMmHr?.takeIf { it > 0 } ?: 0.0
        val logs = HashMap<LocalDate, Double>()
        data.water.forEach { w -> val d = LocalDate.parse(w.date); logs[d] = (logs[d] ?: 0.0) + w.mm }
        fun clamp(v: Double) = max(0.0, min(b.taw, v))
        var dep = b.raw * 0.5
        var d = today.minusDays(28)
        while (d.isBefore(today)) {
            val v = e.day(d)
            dep = clamp(dep - (logs[d] ?: 0.0) + (v.et0 ?: 0.0) * b.kc - counted(e, v))
            d = d.plusDays(1)
        }
        val now = dep
        val out = mutableListOf<PlanDay>()
        val last = today.plusDays(horizon - 1L).let { h -> e.forecastEnd?.takeIf { it.isBefore(h) } ?: h }
        d = today
        while (!d.isAfter(last)) {
            val v = e.day(d)
            if (v.src == Src.NORMAL) break
            val logged = logs[d] ?: 0.0
            val rain = counted(e, v)
            var row = PlanDay(d, logged = logged, rain = rain, depletion = dep)
            if (logged > 0) dep = clamp(dep - logged)
            else if (dep >= b.raw && (allowed.isEmpty() || (d.dayOfWeek.value - 1) in allowed)) {
                // Rain likely today or in the next two days: hold off if it brings the soil back above the refill
                // point, otherwise water only what the rain won't cover.
                var due = 0.0; var rainDate: LocalDate? = null
                for (k in 0..2L) {
                    val r = e.day(d.plusDays(k))
                    if (r.src == Src.NORMAL) continue
                    val c = counted(e, r)
                    if (c > 0) { due += c; if (rainDate == null) rainDate = r.date }
                }
                if (due > 0 && dep - due < b.raw) row = row.copy(held = Held(due, rainDate!!))
                else {
                    val mm = max(1, ceil(dep - due).toInt())
                    row = row.copy(mm = mm, minutes = if (rate > 0) (mm / rate * 60).roundToInt() else null)
                    dep = 0.0
                }
            }
            dep = clamp(dep + (v.et0 ?: 0.0) * b.kc - rain)
            out += row
            d = d.plusDays(1)
        }
        return WaterPlan(b, now, out, rate, allowed)
    }

    private val dow = DateTimeFormatter.ofPattern("EEE")
    private fun whenLabel(d: LocalDate, today: LocalDate, on: Boolean = true) = when (d) {
        today -> "today"; today.plusDays(1) -> "tomorrow"; else -> (if (on) "on " else "") + d.format(dow)
    }
    fun minLabel(m: Int) = if (m >= 90) "${m / 60} h${if (m % 60 != 0) " ${m % 60} min" else ""}" else "$m min"
    private fun n0(v: Double) = v.roundToInt().toString()
    private fun n1(v: Double) = if (v == Math.floor(v)) v.toLong().toString() else "%.1f".format(v)

    fun summary(p: WaterPlan?, today: LocalDate): PlanSummary? {
        if (p == null) return null
        val week = p.days.filter { !it.date.isAfter(today.plusDays(6)) }
        val next = week.firstOrNull { it.mm > 0 }
        val loggedToday = p.days.firstOrNull()?.takeIf { it.date == today }?.logged ?: 0.0
        val held = week.firstOrNull { it.held != null && (next == null || it.date.isBefore(next.date)) }
        val rainDay = week.filter { it.rain >= MIN_RAIN }.maxByOrNull { it.rain }
        var sub: String? = null
        val title = if (next != null) {
            next.minutes?.let { sub = "About ${minLabel(it)} at ${n1(p.rate)} mm/h" }
            "Water ${next.mm} mm ${whenLabel(next.date, today)}"
        } else "No watering needed this week"
        if (held != null) sub = listOfNotNull(sub, "${n0(held.held!!.rain)} mm rain due ${whenLabel(held.held.date, today, false)}").joinToString(" · ")
        else if (next == null && rainDay != null) sub = "${n0(rainDay.rain)} mm rain due ${whenLabel(rainDay.date, today, false)}"
        if (loggedToday > 0 && next?.date != today) sub = listOfNotNull("Watered ${n0(loggedToday)} mm today", sub).joinToString(" · ")
        val w = week.filter { it.mm > 0 }
        return PlanSummary(title, sub, next, next?.date == today, loggedToday, week, w.sumOf { it.mm }, w.size)
    }

    data class Reminder(val key: String, val title: String, val body: String)

    /** Watering reminders for the morning of a watering day, one per zone. */
    fun reminders(all: AppData, e: Engine): List<Reminder> {
        val today = e.today
        return all.zoneList().mapNotNull { z ->
            val data = all.forZone(z)
            val p = plan(e, data, z, 3) ?: return@mapNotNull null
            val d = p.days.firstOrNull()?.takeIf { it.date == today && it.mm > 0 } ?: return@mapNotNull null
            Reminder("water-$today${if (all.multiZone) "-z${z.id}" else ""}",
                "${if (all.multiZone) "${z.name}: w" else "W"}ater ${d.mm} mm today",
                "The soil has dried to the refill point and no useful rain is due." +
                    (d.minutes?.let { " That's about ${minLabel(it)} at ${n1(p.rate)} mm/h." } ?: "") +
                    " Tap Done on Home once you've watered.")
        }
    }
}
