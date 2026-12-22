package com.turfgdd.app

import com.turfgdd.app.data.*
import com.turfgdd.app.gdd.*
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import org.junit.Assert.*
import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.File
import java.time.LocalDate
import java.time.LocalDateTime
import java.util.Locale

/**
 * The phone and the iPad must give the same answers. web/test/helpers/parity.mjs writes made-up lawns with the web
 * engine's answers to the PARITY_DIR folder, and this checks the Android engine against them. Skipped without PARITY_DIR.
 */
class ParityTest {
    @Serializable data class Case(val today: String, val data: AppData, val wx: WeatherCache)
    private val json = Json { ignoreUnknownKeys = true; coerceInputValues = true }

    private fun f(v: Double?) = if (v == null) "null" else "%.3f".format(Locale.ROOT, v).let { if (it == "-0.000") "0.000" else it }
    private fun s(v: Any?) = v?.toString() ?: ""

    private fun answers(data: AppData, wx: WeatherCache, today: LocalDate): List<String> {
        val out = ArrayList<String>()
        fun p(k: String, v: List<Any?>) { out += "$k=" + v.joinToString(",") { s(it) } }
        fun p(k: String, v: String) { out += "$k=$v" }
        val e = Engine(wx, data.settings, today)
        for (zn in data.zoneList()) {
            val d = data.forZone(zn)
            val c = e.cycle(d)
            p("cycle", listOf(f(c.gddSince), c.predicted, c.zone.name, c.paused))
            p("proj", e.projection(d, 365).filter { it.reapply }.map { it.date })
            p("reg", f(e.regulationOutlook(d, 90).sumOf { it.second }))
            p("dues", e.activeDues(d).map { "${it.entry.id}:${it.date}:${f(it.progress)}" }.sorted())
            val nb = e.nBudget(d)
            p("n", listOf(nb.seasonStart, f(nb.applied), f(nb.expectedByNow), nb.status))
            val m = e.mowPlan(d, targetHeight(data, zn))
            p("mow", listOf(f(m.heightNowMm), m.next, f(m.intervalDays), m.stress?.name, f(m.raiseToMm)))
            val w = Irrigation.plan(e.forSettings(d.settings), d, zn)!!
            p("water", listOf(f(w.depletion)) + w.days.map { f(it.mm.toDouble()) + (if (it.held != null) "h" else "") + (it.minutes ?: "") })
            p("stress", Stress.forecast(e, d.settings).map { x -> "${x.date}" + x.holds.joinToString("+") { it.name } })
        }
        val view = data.forView(ALL_ZONES)
        val dues = e.activeDues(view)
        p("allDues", dues.map { "${it.entry.id}:${it.date}" }.sorted())
        e.nBudget(view).let { p("allN", listOf(f(it.applied), f(it.expectedByNow))) }
        p("clash", Stress.clashesAll(e, data).map { (c, z) -> "${c.hold.name}/${c.what}/${c.due}/${c.day.date}/${s(c.nextClear)}/${z.joinToString("+")}" }.sorted())
        val (up, rest) = mergeUpcoming(dues, e.planDues(data))
        p("upcoming", up.map { "${it.due.entry.id}>${s(it.plan?.item?.id)}" }.sorted() + rest.map { "p${it.item.id}" }.sorted())
        p("soil", e.soilTiming(-32.25)?.let { "${it.title}|${it.body}" } ?: "null")
        p("disease", Diseases.risk(data, wx, today).map { r -> r.disease.id + r.days.joinToString(",") { it.level.name } })
        p("diseaseAlerts", Diseases.alerts(data, wx, today).map { it.key })
        p("shed", shedList(data).map { (q, i) -> "${q.id}${i.status.name}${f(i.left)}${f(i.warnAt)}" })
        p("low", runningLow(data, dues.map { it.entry }).map { "${it.product.id}${f(it.need)}" }.sorted())
        p("plan", e.planDues(data).map { "${it.item.id}${it.date}" })
        p("planReminders", e.planReminders(data).map { it.first + it.second + it.third })
        p("waterReminders", Irrigation.reminders(data, e).map { it.key + it.title + it.body })
        p("spray", Spray.windows(wx, data.settings, 7, LocalDateTime.parse("${today}T12:00")).map { "${it.date}${it.morning}${it.light.name}${it.passed}" })
        return out
    }

    @Test fun phoneMatchesIpad() {
        val dir = System.getenv("PARITY_DIR")
        assumeTrue("PARITY_DIR not set", !dir.isNullOrBlank())
        val files = File(dir!!).listFiles { x -> x.extension == "json" }!!.sorted()
        assertTrue("no lawns in $dir", files.size >= 50)
        for (file in files) {
            val c = json.decodeFromString<Case>(file.readText())
            val web = File(dir, file.nameWithoutExtension + ".txt").readLines()
            val phone = answers(c.data, c.wx, LocalDate.parse(c.today))
            web.indices.forEach { i -> assertEquals("lawn ${file.nameWithoutExtension} on ${c.today}", web[i], phone.getOrNull(i)) }
            assertEquals(web.size, phone.size)
        }
    }
}
