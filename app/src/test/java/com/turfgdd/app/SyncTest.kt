package com.turfgdd.app

import com.turfgdd.app.data.*
import kotlinx.serialization.json.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File

class SyncTest {
    @get:Rule val tmp = TemporaryFolder()
    private val lawn = AppData(settings = Settings(latitude = -33.0), mows = listOf(MowEntry(1, "2026-12-01", 20.0), MowEntry(2, "2026-12-08", 20.0)),
        zones = listOf(Zone(1, "Front", 50.0)))
    private fun rows(d: AppData, ts: String = "2026-12-20T00:00:00+00:00") = Records.toRecords(d).map { (k, v) -> row(k, v, ts) }
    private fun row(key: String, v: JsonElement, ts: String = "2026-12-21T00:00:00+00:00", deleted: Boolean = false) = buildJsonObject {
        put("kind", key.substringBefore('/')); put("id", key.substringAfter('/')); put("data", v); put("deleted", deleted); put("updated_at", ts)
    }
    private fun snap(d: AppData) = Records.toRecords(d).mapValues { Records.hash(it.value) }

    @Test fun unreadableFileIsKeptAndNothingIsDeletedFromTheAccount() {
        val f = File(tmp.root, "turf_data.json").apply { writeText("{\"mows\":[{\"id\":1,") }
        val saved = Repo.readData(f)
        assertTrue(saved.unreadable); assertNull(saved.data)
        assertEquals(1, tmp.root.listFiles { x -> x.name.startsWith("turf_data-unreadable-") }!!.size)

        val before = CloudState(refreshToken = "t", cursor = "2026-12-20T00:00:00Z", snap = snap(lawn))
        // The danger: with the old sync notes, an empty phone looks like one where everything was deleted.
        assertTrue(Records.changes(AppData(), before.snap, false).values.any { it == null })
        val st = before.startOver()
        assertTrue(st.signedIn)
        val m = Records.merge(AppData(), rows(lawn), st.snap, st.cursor, first = st.cursor == null)
        assertEquals(lawn.mows, m.data.mows); assertEquals(-33.0, m.data.settings.latitude, 0.0)
        assertTrue(Records.changes(m.data, m.snap, true).isEmpty())
    }

    @Test fun savedFileIsRead() {
        val f = File(tmp.root, "turf_data.json")
        assertFalse(Repo.readData(f).unreadable)
        File(tmp.root, "turf_data.json.tmp").writeText(Repo.json.encodeToString(AppData.serializer(), lawn))
        assertEquals(lawn, Repo.readData(f).data) // the save was cut off before the rename
    }

    @Test fun restoreSaysHowManyNewerLogsGo() {
        val now = lawn.copy(mows = lawn.mows + MowEntry(3, "2026-12-15", 20.0))
        val bytes = Repo.json.encodeToString(AppData.serializer(), lawn).toByteArray()
        val backup = Storage.readData(bytes).getOrThrow()
        assertEquals("This replaces all current logs and settings with the backup. 1 log that isn't in the backup will be deleted. The change syncs to your account and your iPad.",
            com.turfgdd.app.ui.restoreText(now, backup, true))
        assertEquals("This replaces all current logs and settings with the backup.", com.turfgdd.app.ui.restoreText(lawn, backup, false))
        assertTrue(Storage.readData("nonsense".toByteArray()).isFailure)
    }

    @Test fun localEditsWinAndOthersArrive() {
        val s = snap(lawn)
        val edited = lawn.copy(mows = listOf(lawn.mows[0].copy(heightMm = 25.0), lawn.mows[1]))
        val m = Records.merge(edited, listOf(row("mow/1", Records.toRecords(lawn.copy(mows = listOf(lawn.mows[0].copy(heightMm = 30.0))))["mow/1"]!!),
            row("mow/2", JsonObject(emptyMap()), deleted = true)), s, "2026-12-20T00:00:00Z", first = false)
        assertEquals(listOf(25.0), m.data.mows.map { it.heightMm })
        assertEquals(setOf("mow/1"), Records.changes(m.data, m.snap, false).keys)
    }

    @Test fun settingsAddedByAnUpdateComeFromTheAccount() {
        val all = Records.sharedSettings(lawn.settings)
        val old = JsonObject(all - "pgrHeatC") // as synced by a version without that setting
        val cloud = JsonObject(all + ("pgrHeatC" to JsonPrimitive(32.0)))
        val s = snap(lawn) + ("settings/main" to Records.hash(old))
        val m = Records.merge(lawn, listOf(row("settings/main", cloud)), s, "2026-12-20T00:00:00Z", first = false, upgraded = true, syncedSettings = old)
        assertEquals(32.0, m.data.settings.pgrHeatC, 0.0)
        assertTrue(Records.changes(m.data, m.snap, false).isEmpty())
        // Edited here since: our change stays and the account's new setting still comes down.
        val mine = lawn.copy(settings = lawn.settings.copy(latitude = -34.0))
        val both = Records.merge(mine, listOf(row("settings/main", cloud)), s, "2026-12-20T00:00:00Z", false, true, old)
        assertEquals(32.0, both.data.settings.pgrHeatC, 0.0); assertEquals(-34.0, both.data.settings.latitude, 0.0)
        assertEquals(setOf("settings/main"), Records.changes(both.data, both.snap, false).keys)
    }

    @Test fun movedAndRemovedJobsSyncAndUndo() {
        val on = java.time.LocalDate.parse("2026-12-20")
        val moved = lawn.setMarks(listOf("mow-2-z1"), on.plusDays(2), on)
        val m = Records.merge(lawn, rows(moved), snap(lawn), "2026-12-19T00:00:00Z", first = false)
        assertEquals("2026-12-22", m.data.markFor("mow-2-z1")!!.date)
        val removed = m.data.setMarks(listOf("mow-2-z1"), null, on) // the latest choice replaces the earlier one
        assertEquals(listOf(""), removed.marks.map { it.date })
        val undone = m.data.clearMarks(listOf("mow-2-z1"))
        assertNull(undone.markFor("mow-2-z1"))
        assertNull(Records.changes(undone, m.snap, false).values.single()) // undo reaches the other device as a delete
        assertTrue(removed.setMarks(listOf("x"), null, on.plusDays(401)).marks.none { it.key == "mow-2-z1" })
    }

    @Test fun zonesSavedByOlderVersionsDontLookEdited() {
        assertFalse("removed" in Records.toRecords(lawn)["zone/1"]!!.jsonObject)
        assertTrue("removed" in Records.toRecords(lawn.copy(zones = listOf(lawn.zones[0].copy(removed = true))))["zone/1"]!!.jsonObject)
    }

    @Test fun deletingAZoneLeavesTheOthersAlone() {
        val d = lawn.copy(zones = listOf(Zone(1, "Front", 50.0), Zone(2, "Back", 80.0), Zone(3, "Side", 30.0)),
            primo = listOf(PrimoApp(1, "2026-12-01", 4.0, 50.0, zoneId = 1), PrimoApp(2, "2026-12-20", 4.0, 30.0, zoneId = 3)),
            plan = listOf(PlanItem(9, "WETTING", "2027-01-10", zoneId = 3), PlanItem(10, "WETTING", "2027-01-10")))
        val x = d.removeZone(3)
        assertEquals(listOf(1L), x.forZone(x.zoneList()[0]).primo.map { it.id })
        assertEquals(listOf(1L, 2L), x.zoneList().map { it.id })
        assertEquals(30.0, x.areaFor(3), 0.0); assertEquals("Side (removed)", x.zoneName(3))
        assertEquals(2, x.forView(ALL_ZONES).primo.size)
        assertEquals(listOf(10L), x.plan.map { it.id })
        val one = x.removeZone(2)
        assertEquals(one, one.removeZone(1)) // the last zone stays
        assertEquals(listOf(1L), one.forZone(one.currentZone()).primo.map { it.id })
    }

    @Test fun anotherAccountStartsWithoutTheFirstOnesLogs() {
        val mine = lawn.copy(mows = lawn.mows + MowEntry(3, "2026-12-20", 20.0, photos = listOf("p_3.jpg")), settings = lawn.settings.copy(themeMode = 2, selectedZoneId = 1))
        val a = CloudState(userId = "a", cursor = "2026-12-20T00:00:00Z", snap = snap(lawn), uploaded = setOf("p_1.jpg"))
        val b = CloudState(userId = "b", accessToken = "t", refreshToken = "r")
        val toB = Accounts.switch(tmp.root, a, mine, b)
        assertTrue(toB.data.mows.isEmpty()); assertTrue(toB.data.zones.isEmpty())
        assertEquals(2, toB.data.settings.themeMode); assertEquals(Settings().latitude, toB.data.settings.latitude, 0.0)
        assertEquals("b", toB.state.userId); assertNull(toB.state.cursor); assertTrue(toB.state.signedIn)
        assertEquals(setOf("p_3.jpg"), Accounts.photos(tmp.root)) // not cleaned up while they are put aside
        val back = Accounts.switch(tmp.root, toB.state, toB.data, CloudState(userId = "a", refreshToken = "r2"))
        assertEquals(mine.mows, back.data.mows); assertEquals(a.snap, back.state.snap); assertEquals("r2", back.state.refreshToken)
        assertEquals(setOf("mow/3"), Records.changes(back.data, back.state.snap, false).keys) // the one that was waiting uploads
    }

    @Test fun onlyARefusedSignInSignsOut() {
        listOf(400, 401, 403).forEach { assertTrue(Cloud.signedOutBy(it)) }
        listOf(404, 408, 429, 500, 503, 200).forEach { assertFalse(Cloud.signedOutBy(it)) }
    }

    @Test fun unusedPhotosLeaveTheCloudAfterAWeek() {
        val day = 86_400_000L
        val g = Records.unusedPhotos(setOf("a", "b"), emptyMap(), setOf("b"), 100 * day)
        assertEquals(mapOf("a" to 100 * day), g)
        assertTrue(Records.photosToDrop(g, 106 * day).isEmpty())
        assertEquals(listOf("a"), Records.photosToDrop(Records.unusedPhotos(setOf("a", "b"), g, setOf("b"), 107 * day), 107 * day))
        assertTrue(Records.unusedPhotos(setOf("a", "b"), g, setOf("a", "b"), 107 * day).isEmpty()) // the log came back
    }

    @Test fun aFileWithOnlySettingsIsNotABackup() {
        assertTrue(Storage.readData("{\"settings\":{}}".toByteArray()).isFailure)
        assertTrue(Storage.readData("{}".toByteArray()).isFailure)
        assertTrue(Repo.importJson("{\"settings\":{}}").isFailure)
    }
}
