package com.turfgdd.app

import com.turfgdd.app.data.*
import com.turfgdd.app.gdd.backupOverdue
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import org.junit.Assert.*
import org.junit.Test

class LogStatsTest {
    private val day = 86_400_000L

    @Test fun backupWarningAfterTenDays() {
        val now = 100 * day
        assertFalse(backupOverdue(true, now - 9 * day, now))
        assertTrue(backupOverdue(true, now - 11 * day, now))
        assertTrue("never worked", backupOverdue(true, 0, now))
        assertFalse("switched off", backupOverdue(false, 0, now))
    }

    @Test fun savedAreaIsLeftOutOfOldLogs() {
        val json = Json { encodeDefaults = true }
        assertFalse("sync would see every old log as edited", json.encodeToString(InputEntry(1, "2026-01-01", product = "Feed", rate = 1.0)).contains("areaM2"))
        assertFalse(json.encodeToString(WaterEntry(1, "2026-01-01", 5.0)).contains("areaM2"))
        assertTrue(json.encodeToString(WaterEntry(1, "2026-01-01", 5.0, areaM2 = 20.0)).contains("\"areaM2\":20.0"))
    }

    @Test fun deletingAZoneKeepsTheAreaOfWholeLawnLogs() {
        val d = AppData(zones = listOf(Zone(1, "Front", 50.0), Zone(2, "Back", 80.0)), inputs = listOf(InputEntry(1, "2026-01-01", product = "Feed", rate = 1.0)))
        val after = d.removeZone(2)
        assertEquals(50.0, after.totalAreaM2, 1e-9)
        assertEquals(130.0, after.entryArea(after.inputs[0]), 1e-9)
    }
}
