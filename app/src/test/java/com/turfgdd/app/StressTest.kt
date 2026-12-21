package com.turfgdd.app

import com.turfgdd.app.data.*
import com.turfgdd.app.gdd.*
import org.junit.Assert.*
import org.junit.Test
import java.time.LocalDate

class StressTest {
    private val today = LocalDate.of(2026, 12, 21)
    private val s = Settings()

    /** 27/13 every day, with a 37°C day 3 days out and a frosty 1°C low 6 days out. */
    private fun wx(): WeatherCache {
        val recent = generateSequence(today.minusDays(30)) { it.plusDays(1) }.takeWhile { !it.isAfter(today.plusDays(13)) }
            .map {
                when (it) {
                    today.plusDays(3) -> WeatherDay(it.toString(), 37.0, 20.0)
                    today.plusDays(6) -> WeatherDay(it.toString(), 15.0, 1.0)
                    else -> WeatherDay(it.toString(), 27.0, 13.0)
                }
            }.toList()
        return WeatherCache(0.0, 0.0, emptyList(), 1, recent, 1, today.toString())
    }

    @Test fun rulesPerProductType() {
        val hot = Stress.rate(today, 36.0, 20.0, s, cool = false)!!
        assertTrue(hot.heat && !hot.frost)
        assertEquals(listOf(Hold.PGR, Hold.HERBICIDE, Hold.LIQUID), hot.holds)
        assertEquals(listOf(Hold.HERBICIDE), Stress.rate(today, 31.0, 18.0, s, false)!!.holds)
        assertNull(Stress.rate(today, 29.0, 10.0, s, false))
        assertEquals(Hold.entries.toList(), Stress.rate(today, 38.0, 22.0, s, false)!!.holds)
        val frost = Stress.rate(today, 14.0, 2.0, s, false)!!
        assertTrue(frost.frost && !frost.heat)
        assertFalse(Hold.GRANULAR in frost.holds)
        // Cool-season grass: 4°C lower heat limits, so 31°C holds PGR too.
        assertTrue(Hold.PGR in Stress.rate(today, 31.0, 15.0, s, cool = true)!!.holds)
    }

    @Test fun forecastClashAndNextClear() {
        val e = Engine(wx(), s, today)
        val days = Stress.forecast(e, s)
        assertEquals(listOf(today.plusDays(3), today.plusDays(6)), days.map { it.date })
        // Applying 1 day before the heat still clashes (the 2 days after count).
        assertEquals(today.plusDays(3), Stress.clash(Hold.PGR, today.plusDays(1), days)?.date)
        assertNull(Stress.clash(Hold.PGR, today, days))
        assertNull(Stress.clash(Hold.GRANULAR, today.plusDays(5), days)) // no frost hold for granular
        // From day 1, PGR is blocked by heat (days 1–3) then frost (days 4–6); day 7 is clear.
        assertEquals(today.plusDays(7), Stress.nextClear(Hold.PGR, today.plusDays(1), days, today.plusDays(11)))
    }

    @Test fun dueApplicationClashes() {
        val e = Engine(wx(), s, today)
        val days = Stress.forecast(e, s)
        val herb = InputEntry(1, today.minusDays(40).toString(), product = "Spearhead", rate = 1.0,
            category = InputCategory.POST_EM.name, reminderMode = ReminderMode.AUTO) // due after 42 days = today + 2
        val c = Stress.clashes(e, AppData(inputs = listOf(herb)), days)
        assertEquals(1, c.size)
        assertEquals("Spearhead", c[0].what)
        assertEquals(today.plusDays(3), c[0].day.date)
        assertEquals(today.plusDays(7), c[0].nextClear)
    }

    @Test fun holdOfCategory() {
        assertEquals(Hold.HERBICIDE, Stress.holdOf(InputCategory.POST_EM.name, InputForm.LIQUID))
        assertEquals(Hold.LIQUID, Stress.holdOf(InputCategory.FERT_GRANULAR.name, InputForm.LIQUID))
        assertEquals(Hold.GRANULAR, Stress.holdOf(InputCategory.FERT_GRANULAR.name, InputForm.GRANULAR))
        assertNull(Stress.holdOf(InputCategory.WETTING.name, InputForm.LIQUID))
        assertEquals("PGR, herbicide and liquid fertiliser", Stress.list(listOf(Hold.PGR, Hold.HERBICIDE, Hold.LIQUID)))
    }
}
