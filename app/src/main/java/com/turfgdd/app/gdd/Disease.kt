package com.turfgdd.app.gdd

import com.turfgdd.app.data.AppData
import com.turfgdd.app.data.Settings
import com.turfgdd.app.data.WeatherCache
import com.turfgdd.app.data.coolSeason
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import kotlin.math.exp
import kotlin.math.roundToInt

/** Disease risk from humidity and temperature. Port of the web app's engine.js "disease risk" section. */
enum class Risk(val label: String, val rank: Int) { LOW("Low", 0), MODERATE("Moderate", 1), HIGH("High", 2), NONE("No data", -1) }

enum class DiseaseGrass { ALL, WARM, COOL }

data class Disease(val id: String, val name: String, val grass: DiseaseGrass, val about: String, val source: String, val todo: List<String>)

data class DiseaseDay(val date: LocalDate, val level: Risk, val why: String, val pct: Double? = null)

data class DiseaseRisk(val disease: Disease, val days: List<DiseaseDay>)

object Diseases {
    const val DEFAULT_DOLLAR_SPOT_PCT = 20

    val ALL = listOf(
        Disease("dollar", "Dollar spot", DiseaseGrass.ALL,
            "Small straw-coloured spots the size of a coin that can join into larger patches, with cobweb-like growth on dewy mornings.",
            "Smith-Kerns model (Smith et al. 2018, PLoS ONE): the chance of dollar spot from the 5-day average humidity and air temperature, used when that temperature is 10–35°C. High at your alert level (20% is the published action threshold), moderate from half of it. It was built on bentgrass, so on couch and other warm-season grass treat it as a guide.",
            listOf("Consider a preventive fungicide labelled for dollar spot before the risk peaks (check the label).",
                "Keep the lawn fed: dollar spot is worse on nitrogen-hungry turf.",
                "Water early in the morning, not at night, and knock the dew off (mow or drag a hose).")),
        Disease("pythium", "Pythium blight", DiseaseGrass.ALL,
            "Greasy, dark patches that spread fast in hot, humid weather, often along drainage lines or mower tracks.",
            "Nutter, Cole & Schein (1983) weather rule: a high of 30°C or more, a low of 20°C or more and 14+ hours above 90% humidity is high risk. Moderate is close to it (28°C, 18°C and 10 hours). Most common on ryegrass, bentgrass and greens, less so on couch.",
            listOf("Water early in the morning only, and only as much as needed.",
                "Hold off nitrogen during the hot, humid spell.",
                "Mow when the grass is dry so the mower doesn't spread it.",
                "On valuable areas, consider a preventive Pythium fungicide (check the label).")),
        Disease("largepatch", "Large patch", DiseaseGrass.WARM,
            "Rhizoctonia on couch, buffalo, zoysia and kikuyu: orange-edged rings that can be metres wide, mostly in autumn and spring.",
            "Large patch (Rhizoctonia solani AG2-2 LP) is active when the soil at 6 cm is 10–21°C and the turf stays wet. High when the 3-day soil average is in that range and the last two days were wet (10+ hours above 90% humidity or 5+ mm rain), moderate with one wet day or 6+ humid hours.",
            listOf("Water only when needed and early in the morning, so the turf doesn't stay wet for long.",
                "Avoid nitrogen in autumn as the soil cools through 20°C.",
                "Consider a preventive fungicide labelled for large patch in autumn, before the soil drops below 21°C (check the label).",
                "Improve drainage and reduce thatch in problem spots.")),
        Disease("brownpatch", "Brown patch", DiseaseGrass.COOL,
            "Rhizoctonia on ryegrass, fescue, bluegrass and bentgrass: brown circular patches with a smoky ring on humid summer mornings.",
            "Brown patch (Rhizoctonia solani) needs warm, humid nights. High when the low is 20°C or more with 10+ hours above 90% humidity, moderate from a 16°C low with 8+ hours.",
            listOf("Water early in the morning, not in the evening.",
                "Go easy on nitrogen in hot, humid weather.",
                "Consider a preventive fungicide labelled for brown patch (check the label).")),
    )

    data class HourDay(val meanT: Double, val meanRh: Double, val wetHrs: Int, val tMax: Double, val tMin: Double)

    /** Daily mean temp, mean humidity, high, low and hours at 90%+ humidity from the hourly weather (full days only). */
    fun hourlyDays(wx: WeatherCache?): Map<LocalDate, HourDay> {
        val by = HashMap<String, MutableList<Pair<Double, Double>>>()
        wx?.hourly?.forEach { h -> if (h.temp != null && h.rh != null) by.getOrPut(h.time.take(10)) { mutableListOf() }.add(h.temp to h.rh) }
        return by.filterValues { it.size >= 20 }.map { (d, l) ->
            LocalDate.parse(d) to HourDay(l.map { it.first }.average(), l.map { it.second }.average(),
                (l.count { it.second >= 90 } * 24.0 / l.size).roundToInt(), l.maxOf { it.first }, l.minOf { it.first })
        }.toMap()
    }

    /** Smith-Kerns dollar spot probability (0–1) from 5-day mean humidity (%) and air temperature (°C). */
    fun smithKerns(rh: Double, t: Double): Double = 1.0 / (1.0 + exp(-(-11.4041 + 0.0894 * rh + 0.1932 * t)))

    private fun r0(v: Double) = v.roundToInt()
    private fun f1(v: Double) = java.math.BigDecimal(v).setScale(1, java.math.RoundingMode.HALF_UP).toPlainString() // rounds like the web app

    private fun rate(id: String, date: LocalDate, hd: Map<LocalDate, HourDay>, daily: Map<LocalDate, com.turfgdd.app.data.WeatherDay>, s: Settings): DiseaseDay {
        val h = hd[date]
        val w = daily[date]
        val no = DiseaseDay(date, Risk.NONE, "No hourly weather for this day")
        when (id) {
            "dollar" -> {
                val win = (0L..4L).mapNotNull { hd[date.minusDays(it)] }
                if (h == null || win.size < 4) return no
                val t = win.map { it.meanT }.average(); val rh = win.map { it.meanRh }.average()
                val avg = "5-day average ${f1(t)}°C and ${r0(rh)}% humidity"
                if (t < 10) return DiseaseDay(date, Risk.LOW, "$avg: too cold for dollar spot")
                if (t > 35) return DiseaseDay(date, Risk.LOW, "$avg: too hot for dollar spot")
                val p = smithKerns(rh, t) * 100
                val thr = if (s.dollarSpotPct > 0) s.dollarSpotPct.toDouble() else DEFAULT_DOLLAR_SPOT_PCT.toDouble()
                val lvl = if (p >= thr) Risk.HIGH else if (p >= thr / 2) Risk.MODERATE else Risk.LOW
                return DiseaseDay(date, lvl, "${r0(p)}% chance ($avg)", p)
            }
        }
        if (h == null) return no
        val tMax = w?.tMax ?: h.tMax
        val tMin = w?.tMin ?: h.tMin
        val wet = h.wetHrs
        return when (id) {
            "pythium" -> {
                val why = "High ${r0(tMax)}°C, low ${r0(tMin)}°C, $wet h above 90% humidity"
                DiseaseDay(date, if (tMax >= 30 && tMin >= 20 && wet >= 14) Risk.HIGH else if (tMax >= 28 && tMin >= 18 && wet >= 10) Risk.MODERATE else Risk.LOW, why)
            }
            "brownpatch" -> {
                val why = "Low ${r0(tMin)}°C, $wet h above 90% humidity"
                DiseaseDay(date, if (tMin >= 20 && wet >= 10) Risk.HIGH else if (tMin >= 16 && wet >= 8) Risk.MODERATE else Risk.LOW, why)
            }
            "largepatch" -> {
                val soils = (0L..2L).mapNotNull { daily[date.minusDays(it)]?.soil }
                if (soils.isEmpty()) return no
                val soil = soils.average()
                fun isWet(d: LocalDate) = (hd[d]?.wetHrs ?: 0) >= 10 || (daily[d]?.rain ?: 0.0) >= 5
                val rain = w?.rain ?: 0.0
                val why = "Soil ${f1(soil)}°C, $wet h above 90% humidity" + if (rain >= 1) ", ${r0(rain)} mm rain" else ""
                if (soil < 10 || soil > 21) return DiseaseDay(date, Risk.LOW, "$why: soil ${if (soil < 10) "too cold" else "too warm"} for large patch")
                val today = isWet(date); val prev = isWet(date.minusDays(1))
                DiseaseDay(date, if (today && prev) Risk.HIGH else if (today || prev || wet >= 6) Risk.MODERATE else Risk.LOW, why)
            }
            else -> no
        }
    }

    /** Diseases that suit the lawn's grass (each zone's own grass when there are zones) and aren't turned off. */
    fun forLawn(all: AppData): List<Disease> {
        val s = all.settings
        val models = if (all.multiZone) all.zoneList().map { it.applyTo(s) } else listOf(s)
        val cool = models.any { it.coolSeason() }
        val warm = models.any { !it.coolSeason() }
        val off = s.diseaseOff.split(',').map { it.trim() }
        return ALL.filter { it.id !in off && when (it.grass) { DiseaseGrass.ALL -> true; DiseaseGrass.COOL -> cool; DiseaseGrass.WARM -> warm } }
    }

    /** Risk for each disease from [back] days ago to [ahead] days ahead. */
    fun risk(all: AppData, wx: WeatherCache?, today: LocalDate, ahead: Int = 5, back: Int = 3): List<DiseaseRisk> {
        val hd = hourlyDays(wx)
        val daily = (wx?.recent ?: emptyList()).associateBy { LocalDate.parse(it.date) }
        return forLawn(all).map { d -> DiseaseRisk(d, (-back..ahead).map { k -> rate(d.id, today.plusDays(k.toLong()), hd, daily, all.settings) }) }
    }

    data class Alert(val key: String, val title: String, val why: String, val todo: String)

    /** Days of hourly weather kept, so a long humid spell can be followed back to its start. */
    const val HOURLY_BACK = 30
    private const val SPELL_GAP = 2

    /**
     * Disease alerts: once per spell of high-risk days, when one is on or starts within the next 3 days. A spell keeps the
     * key it was first removed or sent under ([known] = keys already sent), however long it lasts.
     */
    fun alerts(all: AppData, wx: WeatherCache?, today: LocalDate, known: Collection<String> = emptyList()): List<Alert> = risk(all, wx, today, 3, HOURLY_BACK - 4).mapNotNull { r ->
        val i = r.days.indexOfFirst { !it.date.isBefore(today) && it.level == Risk.HIGH }
        if (i < 0) return@mapNotNull null
        // Up to SPELL_GAP calmer days in between still count as the same spell.
        var st = i
        var k = i - 1
        while (k >= 0 && st - k <= SPELL_GAP + 1) { if (r.days[k].level == Risk.HIGH) st = k; k-- }
        val d = r.days[i]
        val whenTxt = when (d.date) { today -> "today"; today.plusDays(1) -> "tomorrow"; else -> "from ${d.date.format(DateTimeFormatter.ofPattern("EEE d MMM"))}" }
        val pre = "disease-${r.disease.id}-"
        val from = r.days[st].date.minusDays(SPELL_GAP + 1L).toString()
        val key = (all.marks.map { it.key } + known).firstOrNull { it.startsWith(pre) && it.removePrefix(pre) >= from } ?: "$pre${d.date}"
        Alert(key, "${r.disease.name} risk high $whenTxt", d.why, r.disease.todo.first())
    }
}
