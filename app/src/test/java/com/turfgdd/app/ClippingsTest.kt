package com.turfgdd.app

import com.turfgdd.app.data.*
import com.turfgdd.app.gdd.Clip
import com.turfgdd.app.gdd.targetHeight
import org.junit.Assert.*
import org.junit.Test
import java.time.LocalDate

/** Answering a suggestion and saving fills. ParityTest checks the clippings themselves against the web app. */
class ClippingsTest {
    private val day = LocalDate.parse("2026-12-22")
    private val all = AppData(settings = Settings(mowHeightMm = 18.0), zones = listOf(Zone(1, "Front", 50.0), Zone(2, "Back", 80.0)))
    private fun interval(d: AppData, i: Int) = d.forZone(d.zoneList()[i]).settings.reapplyGdd

    @Test fun useChangesOneZoneAndKeepsItsCutHeight() {
        val d = Clip.answer(all, all.zones[0], 200.0, day)
        assertEquals(200.0, interval(d, 0), 0.0); assertEquals(220.0, interval(d, 1), 0.0)
        assertEquals(18.0, targetHeight(d, d.zones[0]), 0.0)
        assertEquals("2026-12-22", Clip.since(d, d.zones[0]))
        assertEquals(220.0, interval(Clip.answer(all, all.zones[0], null, day), 0), 0.0)
        for (zones in listOf(emptyList(), listOf(Zone(1, "Lawn", 50.0)))) {
            val one = all.copy(zones = zones); val r = Clip.answer(one, one.zoneList()[0], 200.0, day)
            assertEquals(200.0, interval(r, 0), 0.0); assertEquals("couch_220", r.settings.modelPreset)
            assertEquals("2026-12-22", Clip.since(r, r.zoneList()[0]))
        }
    }

    @Test fun oneLogPerZoneWithItsOwnFill() {
        val m = MowEntry(10, "2026-12-22", 20.0, clippingsCollected = true)
        val l = Clip.mowsFrom(m, listOf(1, 2), mapOf(1L to 0.0, 2L to 0.5), 50.0)
        assertEquals(listOf(m.copy(zoneId = 1, catcher = 0.0, catcherL = 50.0, clippingsCollected = false), m.copy(id = 11, zoneId = 2, catcher = 0.5, catcherL = 50.0)), l)
    }

    @Test fun oldMowsAndZonesDoNotLookEditedToSync() {
        val r = Records.toRecords(all.copy(mows = listOf(MowEntry(1, "2026-12-01", 20.0))))
        assertFalse(r["mow/1"].toString().contains("catcher")); assertFalse(r["zone/1"].toString().contains("clipDate"))
    }
}
