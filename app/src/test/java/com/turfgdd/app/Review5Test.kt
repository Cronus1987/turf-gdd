package com.turfgdd.app

import com.turfgdd.app.data.*
import com.turfgdd.app.data.Zone
import com.turfgdd.app.gdd.*
import com.turfgdd.app.ui.num
import com.turfgdd.app.ui.parseNum
import kotlinx.serialization.json.*
import org.junit.Assert.*
import org.junit.Test
import java.time.LocalDate
import java.util.Locale

/** The faults found in the fifth review. The same checks as web/test/review5.test.mjs and sync.test.mjs. */
class Review5Test {
    private val today = LocalDate.of(2026, 12, 23)
    private val zones = listOf(Zone(1, "Front", 50.0), Zone(2, "Back", 50.0), Zone(3, "Side", 50.0))
    private val feed = PlanItem(900, PlanKind.FERT.name, "2026-12-22", product = "Feed", category = InputCategory.FERT_GRANULAR.name, rate = 20.0, rateUnit = "g/m²", npk = "20-0-0")
    private fun input(id: Long, zone: Long, date: String = "2026-12-22", mode: String = ReminderMode.NONE, every: Int = 0) =
        InputEntry(id, date, category = InputCategory.FERT_GRANULAR.name, product = "Feed", rate = 20.0, rateUnit = "g/m²", npk = "20-0-0", reminderMode = mode, intervalDays = every, zoneId = zone)
    private fun engine(d: AppData) = Engine(null, d.settings, today)
    private fun jobs(d: AppData) = Today.jobs(d, null, today.atTime(6, 30)).let { it.today + it.next }

    @Test fun aPlannedFeedStaysDueOnZonesThatHaventHadIt() {
        val d = AppData(zones = zones, plan = listOf(feed), inputs = listOf(input(1, 1)))
        assertEquals(listOf(listOf(2L, 3L)), engine(d).planDues(d).map { it.zones })
        val j = jobs(d).single { it.kind == JobKind.PLAN }
        assertEquals(listOf(2L, 3L), j.zones); assertEquals(listOf(2L, 3L), j.log.zones); assertEquals(2L, j.log.zoneId)
        assertNull(matchEntry(feed, d.inputs, feed.start, listOf(1, 2, 3)))
        assertEquals(1L, matchEntry(feed, d.inputs, feed.start, listOf(1))!!.id)
        val done = d.copy(inputs = zones.map { input(it.id, it.id) })
        assertTrue(engine(done).planDues(done).isEmpty())
        val logged = d.copy(plan = listOf(feed.copy(loggedId = 1)))
        assertTrue(engine(logged).planDues(logged).isEmpty())
    }

    @Test fun aPgrWindowStaysOpenForZonesThatHaventHadAny() {
        val d = AppData(zones = zones, plan = listOf(PlanItem(901, PlanKind.PGR.name, "2026-12-01", "2027-04-30")), primo = listOf(PrimoApp(5, "2026-12-10", 4.0, 50.0, zoneId = 1)))
        assertEquals(listOf(listOf(2L, 3L)), engine(d).planDues(d, 14, 400).map { it.zones })
    }

    @Test fun aReminderForOneZoneLeavesThePlannedFeedForTheOthers() {
        val d = AppData(zones = zones, plan = listOf(feed.copy(date = "2027-01-02")), inputs = listOf(input(1, 1, "2026-12-05", ReminderMode.MANUAL, 28)))
        val e = engine(d)
        val (up, rest) = mergeUpcoming(e.activeDues(d.forView(ALL_ZONES)), e.planDues(d))
        assertNull(up[0].plan); assertEquals(listOf(listOf(2L, 3L)), rest.map { it.zones })
        assertTrue(jobs(d).all { "plan-900" !in it.keys || it.kind == JobKind.PLAN })
    }

    @Test fun splittingAnEditedMowNeverReusesANeighboursId() {
        val l = Clip.mowsFrom(MowEntry(1000, "2026-12-23", 20.0), listOf(1, 2, 3), emptyMap(), 50.0, 5000)
        assertEquals(listOf(1000L, 5000L, 5001L), l.map { it.id })
    }

    @Test fun libraryProductsDontCarryStock() {
        val p = Product(1, "Feed", rate = 20.0, stockTracked = true, stockQty = 12.0, stockDate = "2026-12-23", stockAt = 5, lowStockAt = 3.0)
        for (x in listOf(p.shared(), p.copyOfLibrary())) {
            assertFalse(x.stockTracked); assertEquals(0.0, x.stockQty, 0.0); assertEquals("", x.stockDate); assertEquals(0L, x.stockAt); assertEquals(0.0, x.lowStockAt, 0.0)
        }
        assertEquals(20.0, p.shared().rate, 0.0); assertEquals(1L, p.copyOfLibrary().libraryId)
    }

    @Test fun numbersAsPeopleTypeThem() {
        for ((s, v) in listOf("1,200" to 1200.0, "12,500.5" to 12500.5, "2,5" to 2.5, "0,125" to 0.125, "1,25" to 1.25, "1.5" to 1.5, "" to null, "abc" to null, " 40 " to 40.0, "1,234,567" to 1234567.0, "NaN" to null, "Infinity" to null))
            assertEquals(s, v, parseNum(s))
        assertEquals("0", num(-0.004)); assertEquals("0", num(-0.3, 0)); assertEquals("0", num(-0.0))
        val was = Locale.getDefault()
        try { Locale.setDefault(Locale.GERMANY); assertEquals("1.234", num(1.234, 3)) } finally { Locale.setDefault(was) }
    }

    private fun row(key: String, v: JsonElement) = buildJsonObject {
        put("kind", key.substringBefore('/')); put("id", key.substringAfter('/')); put("data", v); put("deleted", false); put("updated_at", "2026-12-21T00:00:00+00:00")
    }

    @Test fun settingsChangedOnBothDevicesKeepBothChanges() {
        val was = AppData(settings = Settings(latitude = -33.0))
        val base = Records.sharedSettings(was.settings)
        val snap = Records.toRecords(was).mapValues { Records.hash(it.value) }
        val mine = was.copy(settings = was.settings.copy(notifyHour = 9))
        val cloud = Records.sharedSettings(was.settings.copy(mowReminderDays = 5))
        val m = Records.merge(mine, listOf(row("settings/main", cloud)), snap, "2026-12-20T00:00:00Z", false, false, base)
        assertEquals(9, m.data.settings.notifyHour); assertEquals(5, m.data.settings.mowReminderDays)
        assertEquals(setOf("settings/main"), Records.changes(m.data, m.snap, false).keys)
        // The same rows again, after an upload that failed: nothing is lost.
        val again = Records.merge(m.data, listOf(row("settings/main", cloud)), m.snap, m.maxTs, false, false, m.settings)
        assertEquals(m.data.settings, again.data.settings)
    }

    /** A phone or iPad syncing the way Cloud.syncOnce does. */
    private class Device(var data: AppData = AppData(), var st: CloudState = CloudState()) {
        fun sync(cloud: MutableMap<String, JsonObject>, now: String, saved: Boolean = true, answered: Boolean = true) {
            val first = st.cursor == null
            val m = Records.merge(data, cloud.values.filter { first || it["updated_at"]!!.jsonPrimitive.content >= st.cursor!! }.sortedBy { it["updated_at"]!!.jsonPrimitive.content },
                st.snap, st.cursor, first, false, st.syncedSettings, st.sent)
            data = m.data
            if (m.maxTs != null) st = st.copy(cursor = m.maxTs, snap = m.snap, syncedSettings = m.settings, sent = m.sent)
            val changes = Records.changes(data, m.snap, first)
            if (changes.isNotEmpty()) st = st.sending(m.snap, changes)
            if (saved) changes.forEach { (k, v) -> cloud[k] = buildJsonObject {
                put("kind", k.substringBefore('/')); put("id", k.substringAfter('/')); put("data", v ?: JsonObject(emptyMap())); put("deleted", v == null); put("updated_at", now) } }
            if (answered) st = st.answered(m.snap, changes, m.settings, m.maxTs)
        }
    }

    @Test fun anUploadThatWasSavedButNeverAnsweredCanStillBeUndone() {
        val cloud = HashMap<String, JsonObject>(); val a = Device()
        a.sync(cloud, "2026-12-20T00:00:00Z")
        a.data = a.data.copy(mows = listOf(MowEntry(5, "2026-12-20", 20.0)), settings = a.data.settings.copy(notifyHour = 9))
        a.sync(cloud, "2026-12-20T01:00:00Z", answered = false)
        assertEquals(2, cloud.size)
        a.data = a.data.copy(mows = emptyList(), settings = a.data.settings.copy(notifyHour = 7))
        a.sync(cloud, "2026-12-20T02:00:00Z")
        assertTrue(a.data.mows.isEmpty()); assertTrue(cloud["mow/5"]!!["deleted"]!!.jsonPrimitive.boolean)
        assertEquals(7, a.data.settings.notifyHour); assertEquals(7, cloud["settings/main"]!!["data"]!!.jsonObject["notifyHour"]!!.jsonPrimitive.int)
    }

    /** Three devices change things at random with a bad connection. In the end they all match and nobody's own change is lost. */
    @Test fun devicesAlwaysEndUpTheSame() {
        val rnd = kotlin.random.Random(5)
        repeat(300) { round ->
            val cloud = HashMap<String, JsonObject>(); val dev = List(3) { Device() }
            var time = java.time.Instant.parse("2026-12-20T00:00:00Z"); fun now(): String { time = time.plusMillis(1 + rnd.nextLong(20_000)); return time.toString().let { if ('.' in it) it else it.dropLast(1) + ".000Z" } }
            dev.forEach { it.sync(cloud, now()) }
            var id = 100L; val own = HashMap<String, Double?>(); val by = HashMap<String, MutableSet<Int>>()
            repeat(80) {
                val i = rnd.nextInt(3); val d = dev[i]; val v = rnd.nextInt(1, 24).toDouble()
                when (rnd.nextInt(10)) {
                    0, 1 -> { own["set/$i"] = v; d.data = d.data.copy(settings = d.data.settings.run { when (i) { 0 -> copy(notifyHour = v.toInt()); 1 -> copy(mowReminderDays = v.toInt()); else -> copy(pgrHeatC = v) } }) }
                    2, 3 -> { val m = MowEntry(id++, "2026-12-20", v); own["mow/${m.id}"] = v; by["mow/${m.id}"] = mutableSetOf(i); d.data = d.data.copy(mows = d.data.mows + m) }
                    4, 5 -> d.data.mows.randomOrNull(rnd)?.let { m -> val del = rnd.nextBoolean(); own["mow/${m.id}"] = if (del) null else v; by.getValue("mow/${m.id}") += i
                        d.data = d.data.copy(mows = if (del) d.data.mows - m else d.data.mows.map { if (it.id == m.id) it.copy(heightMm = v) else it }) }
                    6 -> d.sync(cloud, now(), saved = false, answered = false)
                    7 -> d.sync(cloud, now(), saved = true, answered = false)
                    else -> d.sync(cloud, now())
                }
            }
            repeat(2) { dev.forEach { it.sync(cloud, now()) } }
            assertEquals("round $round", 1, dev.map { it.data.mows.sortedBy { m -> m.id } to it.data.settings }.toSet().size)
            for ((k, v) in own) if (k.startsWith("set/")) assertEquals("round $round $k", v!!, dev[0].data.settings.run { when (k) { "set/0" -> notifyHour.toDouble(); "set/1" -> mowReminderDays.toDouble(); else -> pgrHeatC } }, 0.0)
                else if (by[k]!!.size == 1) assertEquals("round $round $k", v, dev[0].data.mows.firstOrNull { "mow/${it.id}" == k }?.heightMm)
        }
    }

    @Test fun thousandsOfRowsMergeQuickly() {
        val d = AppData(mows = (1..4000L).map { MowEntry(it, "2026-01-01", 20.0) }, zones = zones)
        val rows = Records.toRecords(d).map { (k, v) -> row(k, v) }
        val t = System.nanoTime()
        val m = Records.merge(AppData(), rows, emptyMap(), null, true)
        assertTrue("took ${(System.nanoTime() - t) / 1_000_000} ms", System.nanoTime() - t < 5_000_000_000)
        assertEquals(4000, m.data.mows.size); assertTrue(Records.changes(m.data, m.snap, true).isEmpty())
    }
}
