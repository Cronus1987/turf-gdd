package com.turfgdd.app

import com.turfgdd.app.data.*
import com.turfgdd.app.data.Zone
import com.turfgdd.app.gdd.*
import org.junit.Assert.*
import org.junit.Test

/** Guided setup. The same cases as web/test/setup.test.mjs that ParityTest doesn't cover. */
class SetupTest {
    private val orange = SetupPlace("Orange, NSW", -33.28, 149.1)
    private fun area(i: Int, m: String, g: String) = Setup.newArea(i).copy(m = m, g = g)
    private fun answers(vararg a: SetupArea) = Setup.draft(AppData()).copy(loc = orange, pgr = "no", areas = a.toList())

    @Test fun onlyANewLawnNeedsIt() {
        assertTrue(Setup.needed(AppData()))
        assertTrue(Setup.needed(AppData(settings = Settings(themeMode = 2, selectedZoneId = 9))))
        assertFalse(Setup.needed(AppData(settings = Settings(latitude = -33.0))))
        assertFalse(Setup.needed(AppData(zones = listOf(Zone(1, "Lawn", 100.0)))))
        assertFalse(Setup.needed(AppData(mows = listOf(MowEntry(1, "2026-12-01", 25.0)))))
        assertFalse(Setup.needed(AppData(products = listOf(Product(1, "x")))))
    }

    @Test fun aNewLawnGetsItsAnswers() {
        val r = Setup.apply(AppData(), answers(area(0, "120", "buffalo_220"), area(1, "60,5", "cool")).copy(soil = "clay", days = listOf(2), pgr = "yes", last = "2026-12-10", ml = "4"))
        assertEquals(listOf("Front lawn", "Back lawn"), r.zones.map { it.name })
        assertEquals(1L, r.zones[0].id)
        assertEquals(listOf(40.0, 50.0), r.zones.map { targetHeight(r, it) })
        assertTrue(r.zones[1].applyTo(r.settings).coolSeason())
        assertEquals(1.0, r.settings.nTargetKgPer100m2, 0.0)
        assertEquals(180.5, r.primo.single().areaM2, 0.0)
        assertFalse(Setup.needed(r))
    }

    @Test fun runningItAgainUnchangedChangesNothing() {
        val used = AppData(settings = Settings(reapplyGdd = 200.0, mowHeightMm = 18.0, pgrProductId = 9),
            zones = listOf(Zone(1, "Front", 120.5, soil = "clay", waterDays = listOf(2, 5), clipDate = "2026-11-01"), Zone(5, "Back", 80.0, "kikuyu_220", 10.0, 240.0, mowHeightMm = 30.0), Zone(7, "Old", 40.0, removed = true)),
            primo = listOf(PrimoApp(3, "2026-12-01", 4.0, 200.0)), inputs = listOf(InputEntry(4, "2026-12-02", product = "Urea", rate = 1.0)))
        for (d in listOf(used, used.copy(zones = used.zones.take(1)), Setup.apply(AppData(), answers(area(0, "100", "warm"), area(1, "9", "rye_200")))))
            assertEquals(d, Setup.apply(d, Setup.draft(d)))
    }
}
