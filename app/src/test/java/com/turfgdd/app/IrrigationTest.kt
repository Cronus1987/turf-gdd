package com.turfgdd.app

import com.turfgdd.app.data.*
import com.turfgdd.app.gdd.*
import org.junit.Assert.*
import org.junit.Test
import java.time.LocalDate

/** Same scenario as the web check: hot, dry spell with 12 mm (80%) rain on day +4. */
class IrrigationTest {
    private val today = LocalDate.of(2026, 12, 21)
    private fun wx() = WeatherCache(0.0, 0.0, recent = (-30..15).map { i ->
        val d = today.plusDays(i.toLong())
        WeatherDay(d.toString(), 32.0, 18.0, if (i == 4) 12.0 else 0.0, 6.5, rainProb = if (i == 4) 80.0 else 10.0)
    }, recentFetched = 1, forecastFrom = today.toString())

    private val zone = com.turfgdd.app.data.Zone(1, "Lawn", 100.0, soil = "loam", sprinklerMmHr = 20.0)

    @Test fun plansAroundRain() {
        val e = Engine(wx(), Settings(), today)
        val p = Irrigation.plan(e, AppData(), zone)!!
        assertEquals(22.5, p.bucket.taw, 1e-9)
        assertEquals(listOf(23, 0, 0, 0, 0, 0, 12), p.days.take(7).map { it.mm })
        assertNotNull(p.days[3].held) // rain due on day 4 holds days 3 and 4
        assertNotNull(p.days[4].held)
        assertEquals(69, p.days[0].minutes)
        val sm = Irrigation.summary(p, today)!!
        assertEquals("Water 23 mm today", sm.title)
        assertTrue(sm.today)
        assertEquals(1, Irrigation.reminders(AppData(zones = listOf(zone)), e).size)
    }

    @Test fun loggedWaterCountsAndRestrictedDays() {
        val e = Engine(wx(), Settings(), today)
        val data = AppData(water = listOf(WaterEntry(1, today.toString(), 12.0)))
        val p = Irrigation.plan(e, data, zone)!!
        assertEquals(0, p.days[0].mm)
        assertEquals(15, p.days[1].mm)
        // Only Saturdays (index 5): 2026-12-26 is a Saturday.
        val sat = Irrigation.plan(e, AppData(), zone.copy(waterDays = listOf(5)))!!
        assertTrue(sat.days.filter { it.mm > 0 }.all { it.date.dayOfWeek.value == 6 })
    }
}
