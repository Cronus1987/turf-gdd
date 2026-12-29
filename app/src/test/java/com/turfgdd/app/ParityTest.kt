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

/**
 * The phone and the iPad must give the same answers. web/test/helpers/parity.mjs writes made-up lawns with the web
 * engine's answers to the PARITY_DIR folder, and this checks the Android engine against them. Skipped without PARITY_DIR.
 */
class ParityTest {
    @Serializable data class Case(val today: String, val data: AppData, val wx: WeatherCache)
    private val json = Json { ignoreUnknownKeys = true; coerceInputValues = true }

    private fun f(v: Double?) = if (v == null) "null" else if (!v.isFinite()) "$v" else java.math.BigDecimal(v).setScale(3, java.math.RoundingMode.HALF_UP).toPlainString().let { if (it == "-0.000") "0.000" else it }
    private fun s(v: Any?) = v?.toString() ?: ""

    private fun answers(data: AppData, wx: WeatherCache, today: LocalDate, n: Int): List<String> {
        val out = ArrayList<String>()
        fun p(k: String, v: List<Any?>) { out += "$k=" + v.joinToString(",") { s(it) } }
        fun p(k: String, v: String) { out += "$k=$v" }
        val e = Engine(wx, data.settings, today)
        val now = LocalDateTime.parse(today.toString() + if (n % 3 != 0) "T06:30" else "T15:00")
        val on = Today.dates(data, wx, now)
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
            val w = Irrigation.plan(e.forSettings(d.settings), d, zn)
            p("water", if (w == null) listOf("none") else listOf(f(w.depletion)) + w.days.map { f(it.mm.toDouble()) + (if (it.held != null) "h" else "") + (it.minutes ?: "") })
            val cl = Clip.zone(e, data, zn)
            p("clip", if (cl == null) listOf("none") else listOf(cl.cycles, f(cl.interval), f(cl.cut), f(cl.usual), cl.measured) + cl.mows.map { "${it.id}:${f(it.gdd)}:${f(it.pct)}:${it.current}" })
            p("clipSuggest", cl?.suggest?.let { "${f(it.to)}|${Clip.suggestText(cl.interval0, it)}" } ?: "none")
            val next = on.nextSpray(e, data, zn)
            p("next", listOf(next) + e.projection(d, 200, next).filter { it.reapply }.map { it.date } + f(e.regulationOutlook(d, 90, next).sumOf { it.second }))
            p("stress", Stress.forecast(e, d.settings).map { x -> "${x.date}" + x.holds.joinToString("+") { it.name } })
        }
        val view = data.forView(ALL_ZONES)
        val dues = e.activeDues(view)
        p("allDues", dues.map { "${it.entry.id}:${it.date}:${it.zones.joinToString("+")}" }.sorted())
        e.nBudget(view).let { p("allN", listOf(f(it.applied), f(it.expectedByNow))) }
        val (up, rest) = mergeUpcoming(dues, e.planDues(data))
        p("upcoming", up.map { "${it.due.entry.id}>${s(it.plan?.item?.id)}" }.sorted() + rest.map { "p${it.item.id}:${it.zones.joinToString("+")}" }.sorted())
        p("soil", e.soilTiming(-32.25)?.let { "${it.title}|${it.body}" } ?: "null")
        p("disease", Diseases.risk(data, wx, today).map { r -> r.disease.id + r.days.joinToString(",") { it.level.name } })
        p("diseaseAlerts", Diseases.alerts(data, wx, today).map { it.key })
        p("shed", shedList(data).map { (q, i) -> "${q.id}${i.status.name}${f(i.left)}${f(i.warnAt)}" })
        p("low", runningLow(data, dues.map { it.entry }).map { "${it.product.id}${f(it.need)}" }.sorted())
        p("plan", e.planDues(data).map { "${it.item.id}${it.date}:${it.zones.joinToString("+")}" } + data.plan.map { x -> "${x.id}>" + s(planView(data, view, ALL_ZONES).let { v -> matchEntry(x, v.inputs, e.planDate(x).date, v.ids, v.plan) }?.id) })
        for (v in listOf(view, data.forZone(data.zoneList()[0]))) planTotals(v, v.plan).let { t -> p("planN", listOf(f(t.plannedN), t.fertItems, t.withoutN) + v.plan.map { it.id }) }
        p("need", data.plan.filter { it.planKind == PlanKind.INPUT }.map { "${it.id}:${f(data.planArea(it))}:${planNeedText(data, it, it.zoneIds)}" })
        p("zoneGone", if (data.zones.isEmpty()) emptyList() else data.removeZone(data.zones[0].id).plan.map { "${it.id}:${it.zoneIds.joinToString("+")}" })
        p("works", groupWorks(data, data.works).map { g -> "${g.key}:${g.group}:${g.from}:${g.to}:${g.open}:${g.items.joinToString("+") { it.id.toString() }}" })
        p("workText", data.works.map { "${it.id}:${workText(data, it)}" })
        p("workMm", WORK_JOBS.map { f(workMm(data, it.id, targetHeight(data, data.zoneList()[0]))) })
        for (z in data.zoneList()) p("holds", workHolds(data, today, z.id).map { "${it.from}:${it.until}:${it.days}" })
        if (data.zones.isNotEmpty()) p("worksLeft", data.removeZone(data.zones[0].id).works.map { "${it.id}:${it.zoneIds.joinToString("+")}:${f(it.areaM2)}" })
        val jobs = Today.jobs(data, wx, now)
        fun line(j: Job) = listOf(j.kind.name.lowercase(), j.keys.joinToString("+"), j.date, j.title, j.detail, j.zones.joinToString("+"), j.moved, j.held, j.why,
            if (j.kind == JobKind.WARN) "" else j.log.run { "$zoneId:${zones.joinToString("+")}:${s(entry?.id)}:${s(item?.id)}" }, if (j.group != 0L) j.group else "", j.lead).joinToString("|")
        for (j in jobs.today) p("today", line(j))
        for (j in jobs.next) p("next", line(j))
        p("paused", "${jobs.paused}")
        for (id in listOf(null, data.zoneList()[0].id)) for (j in calendarJobs(jobs, id)) p("calendar", listOf(j.kind.name.lowercase(), j.date, j.text, dueZones(data, j.zones)))
        p("byDay", groupLogs(data.inputs, { it.date }, { it.product }).map { g -> "${g.date}:${g.items.joinToString("+") { it.id.toString() }}" })
        for (j in jobs.today.filter { it.kind != JobKind.WARN }.take(3)) p("move", Today.moveOptions(data, wx, j, now).joinToString(";") { "${it.date}/${it.note}/${it.best}" })
        for (seen in listOf(emptySet(), setOf("heat-${today.plusDays(1)}"))) p("summary", Today.summary(data, wx, seen, now)?.let { "${it.title}|${it.body}|${it.keys.joinToString("+")}" } ?: "none")
        p("dates", on.map { (k, x) -> "$k:${x.date}:${x.moved}:${x.skipped}:${x.due?.date ?: ""}:${x.planned}" }.sorted())
        val gaps = pgrIntervals(e, view)
        p("gaps", listOf(f(gaps.target)) + view.primo.map { "${it.id}:${intervalNote(gaps.by[it.id])}" })
        mowDays(view, today).let { p("mowDays", listOf(it.days, f(it.height), f(it.gap))) }
        val zs = data.zoneList()
        for (x in data.inputs.take(4)) p("split", listOf(f(reapply(data, x, listOf(zs[0].id)).rate)) + inputsFrom(data, x, zs.map { it.id }).map { "${it.id}:${it.zoneId}:${f(it.rate)}:${f(it.areaM2)}" })
        for (past in listOf(false, true)) data.setZoneArea(zs[0].id, zs[0].areaM2 + 40, past).let { x ->
            p("resized", listOf(f(x.totalAreaM2)) + x.inputs.map { f(x.entryArea(it)) } + x.water.map { f(x.entryArea(it)) } + x.works.map { f(x.entryArea(it)) } + shedList(x).map { (q, i) -> "${q.id}${f(i.left)}" })
        }
        p("spray", Spray.windows(wx, data.settings, 7, LocalDateTime.parse("${today}T12:00")).map { "${it.date}${it.morning}${it.light.name}${it.passed}" })
        out += setupLines(data, today, n)
        if (n < 5) out += setupLines(AppData(mows = data.mows, settings = Settings(mowHeightMm = 18.0)), today, n)
        return out
    }

    /** The guided setup run again on lawn n with a few answers changed, and what the lawn looks like after. */
    private fun setupLines(data: AppData, today: LocalDate, n: Int): List<String> {
        var x = Setup.draft(data)
        val a = x.areas[0]
        when (n % 5) {
            1 -> x = x.copy(areas = listOf(a.copy(g = listOf("cool", "kikuyu_220", "warm")[n % 3], h = 0.0, m = "77.5")) + x.areas.drop(1))
            2 -> x = x.copy(areas = x.areas + Setup.newArea(x.areas.size, a).copy(m = "33") + Setup.newArea(x.areas.size + 1).copy(m = "12", g = "fescue_200", h = 55.0))
            3 -> x = x.copy(days = listOf(1), soil = "clay", rate = "9", pgr = "no", size = "35", mow = true, hour = 9)
            4 -> x = x.copy(areas = x.areas.dropLast(1) + x.areas.last().copy(h = 31.0, name = " Renamed "))
        }
        val r = Setup.apply(data, x)
        val c = r.settings
        val ids = data.zones.map { it.id }.toSet()
        return listOf("setup=${Setup.needed(data)}|" + listOf(2, 3, 4).joinToString("/") { Setup.needs(it, x, today.toString()) },
            "setupSettings=" + listOf(c.locationName, c.modelPreset, f(c.baseTempC), f(c.reapplyGdd), f(c.nTargetKgPer100m2), f(c.mowHeightMm), f(c.lawnAreaM2), c.askCatcher, f(c.catcherL), c.mowReminderSmart, c.notifyHour, c.primoNotify).joinToString("|")) +
            r.zones.map { z -> "setupZone=" + listOf(if (z.id in ids || z.id == 1L) z.id else "new", z.name, f(z.areaM2), z.modelPreset, f(z.baseTempC), f(z.reapplyGdd), z.soil, z.waterDays.joinToString("+"), f(z.sprinklerMmHr), f(z.mowHeightMm), f(targetHeight(r, z)), z.removed).joinToString("|") } +
            ("setupLogs=" + (listOf<Any>(r.primo.size) + r.inputs.map { f(r.entryArea(it)) }).joinToString("|"))
    }

    @Test fun phoneMatchesIpad() {
        val dir = System.getenv("PARITY_DIR")
        assumeTrue("PARITY_DIR not set", !dir.isNullOrBlank())
        val files = File(dir!!).listFiles { x -> x.extension == "json" }!!.sorted()
        assertTrue("no lawns in $dir", files.size >= 50)
        val wrong = ArrayList<String>() // the first difference on each lawn
        for (file in files) {
            val c = json.decodeFromString<Case>(file.readText())
            val web = File(dir, file.nameWithoutExtension + ".txt").readLines()
            val phone = try { answers(c.data, c.wx, LocalDate.parse(c.today), file.nameWithoutExtension.toInt()) } catch (e: Exception) { listOf("$e at ${e.stackTrace.take(4)}") }
            val i = (0 until maxOf(web.size, phone.size)).firstOrNull { web.getOrNull(it) != phone.getOrNull(it) } ?: continue
            wrong += "lawn ${file.nameWithoutExtension} on ${c.today}\n  iPad:  ${web.getOrNull(i)}\n  phone: ${phone.getOrNull(i)}"
        }
        assertTrue("${wrong.size} of ${files.size} lawns differ:\n${wrong.take(30).joinToString("\n")}", wrong.isEmpty())
    }
}
