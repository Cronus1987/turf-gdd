package com.turfgdd.app.gdd

import com.turfgdd.app.data.HourWx
import com.turfgdd.app.data.Settings
import com.turfgdd.app.data.WeatherCache
import java.time.LocalDate
import java.time.LocalDateTime
import kotlin.math.atan
import kotlin.math.pow
import kotlin.math.sqrt

enum class Light(val label: String, val rank: Int) { GREEN("Good", 0), AMBER("Marginal", 1), RED("Poor", 2), NONE("No data", -1) }

data class RatedHour(val hour: HourWx, val time: LocalDateTime, val deltaT: Double?, val light: Light, val reasons: List<String>)

data class SprayWindow(
    val date: LocalDate,
    val morning: Boolean,
    val startMin: Int,
    val endMin: Int,
    val light: Light,
    val hours: List<RatedHour>,
    val reasons: List<String>,
    val passed: Boolean,
) {
    val maxWind: Double? get() = hours.mapNotNull { it.hour.wind }.maxOrNull()
    val maxGust: Double? get() = hours.mapNotNull { it.hour.gust }.maxOrNull()
    val label: String get() = "${fmtMin(startMin)}–${fmtMin(endMin)}"
}

fun fmtMin(m: Int): String {
    val h = (m / 60) % 24; val mm = m % 60
    val h12 = if (h % 12 == 0) 12 else h % 12
    return if (mm == 0) "$h12${if (h < 12) "am" else "pm"}" else "$h12:${"%02d".format(mm)}${if (h < 12) "am" else "pm"}"
}

/** Wet-bulb temperature (Stull 2011) and Delta T = dry bulb − wet bulb, the standard Australian spray indicator. */
fun deltaT(t: Double, rh: Double): Double {
    val tw = t * atan(0.151977 * sqrt(rh + 8.313659)) + atan(t + rh) - atan(rh - 1.676331) +
        0.00391838 * rh.pow(1.5) * atan(0.023101 * rh) - 4.686035
    return t - tw
}

object Spray {
    fun rate(h: HourWx, next: List<HourWx>, s: Settings): RatedHour {
        val reasons = ArrayList<String>()
        var level = Light.GREEN
        fun bump(l: Light, why: String) { reasons += why; if (l.rank > level.rank) level = l }
        val dt = if (h.temp != null && h.rh != null) deltaT(h.temp, h.rh) else null
        val maxW = s.maxWindKmh
        h.wind?.let { w ->
            when {
                w > maxW -> bump(Light.RED, "Wind ${w.toInt()} km/h: drift risk")
                w > maxW * 0.75 -> bump(Light.AMBER, "Breezy (${w.toInt()} km/h)")
                w < 3 -> bump(Light.AMBER, "Near calm: possible inversion, spray can hang and drift")
            }
        }
        h.gust?.let { g ->
            when {
                g > maxW * 1.6 -> bump(Light.RED, "Gusts to ${g.toInt()} km/h")
                g > maxW * 1.3 -> bump(Light.AMBER, "Gusty (to ${g.toInt()} km/h)")
            }
        }
        dt?.let { d ->
            when {
                d > 10 -> bump(Light.RED, "Delta T ${"%.1f".format(d)}: droplets evaporate fast")
                d > 8 -> bump(Light.AMBER, "Delta T ${"%.1f".format(d)}: getting dry, use coarser droplets")
                d < 2 && (h.wind ?: 99.0) < 6 -> bump(Light.AMBER, "Delta T ${"%.1f".format(d)} and still air: inversion likely")
            }
        }
        val rain = h.rain ?: 0.0
        val prob = h.rainProb ?: 0.0
        when {
            rain >= 0.5 || prob >= 60 -> bump(Light.RED, "Rain likely (${prob.toInt()}%)")
            prob >= 30 -> bump(Light.AMBER, "Chance of rain ${prob.toInt()}%")
        }
        if (next.any { (it.rain ?: 0.0) >= 1.0 || (it.rainProb ?: 0.0) >= 50 })
            bump(Light.AMBER, "Rain possible within 3 h after: may wash off")
        h.temp?.let { t ->
            when {
                t >= 35 -> bump(Light.RED, "${t.toInt()}°C: too hot for liquids")
                t >= 30 -> bump(Light.AMBER, "${t.toInt()}°C: burn risk with liquid fertiliser")
            }
        }
        if (h.wind == null && dt == null && h.rainProb == null) level = Light.NONE
        return RatedHour(h, LocalDateTime.parse(h.time), dt, level, reasons)
    }

    fun windows(wx: WeatherCache?, s: Settings, days: Int = 7, now: LocalDateTime = LocalDateTime.now()): List<SprayWindow> {
        val hours = wx?.hourly ?: return emptyList()
        if (hours.isEmpty()) return emptyList()
        val byTime = hours.associateBy { it.time }
        val sorted = hours.sortedBy { it.time }
        val idx = sorted.withIndex().associate { it.value.time to it.index }
        val out = ArrayList<SprayWindow>()
        val today = now.toLocalDate()
        for (d in 0 until days) {
            val date = today.plusDays(d.toLong())
            for (am in listOf(true, false)) {
                val st = if (am) s.amStartMin else s.pmStartMin
                val en = if (am) s.amEndMin else s.pmEndMin
                if (en <= st) continue
                val rated = (st / 60..(en - 1) / 60).mapNotNull { hr ->
                    val key = "%sT%02d:00".format(date, hr)
                    val h = byTime[key] ?: return@mapNotNull null
                    val i = idx[key] ?: 0
                    rate(h, sorted.subList(minOf(i + 1, sorted.size), minOf(i + 4, sorted.size)), s)
                }
                val valid = rated.filter { it.light != Light.NONE }
                val light = valid.maxByOrNull { it.light.rank }?.light ?: Light.NONE
                val passed = date.atStartOfDay().plusMinutes(en.toLong()).isBefore(now)
                out += SprayWindow(date, am, st, en, light, rated, valid.flatMap { it.reasons }.distinct(), passed)
            }
        }
        return out
    }

    fun nextGood(ws: List<SprayWindow>): SprayWindow? = ws.firstOrNull { !it.passed && it.light == Light.GREEN }
}
