package com.turfgdd.app

import com.turfgdd.app.data.*
import com.turfgdd.app.gdd.*
import org.junit.Assert.*
import org.junit.Test
import java.time.LocalDate

class EngineTest {
    private val today = LocalDate.of(2026, 12, 5)

    private fun wx(mean: Double): WeatherCache {
        val archive = generateSequence(today.minusYears(2)) { it.plusDays(1) }.takeWhile { it.isBefore(today.minusDays(6)) }
            .map { WeatherDay(it.toString(), mean + 7, mean - 7, 1.0, 5.0) }.toList()
        val recent = generateSequence(today.minusDays(92)) { it.plusDays(1) }.takeWhile { !it.isAfter(today.plusDays(15)) }
            .map { WeatherDay(it.toString(), mean + 7, mean - 7) }.toList()
        return WeatherCache(0.0, 0.0, archive, 1, recent, 1, today.toString())
    }

    @Test fun dailyGddFormula() {
        assertEquals(10.0, dailyGdd(30.0, 10.0, 10.0), 1e-9)
        assertEquals(0.0, dailyGdd(12.0, 2.0, 10.0), 1e-9)
    }

    @Test fun cycleAndPrediction() {
        val e = Engine(wx(20.0), 10.0, today) // 10 GDD/day
        val data = AppData(primo = listOf(PrimoApp(1, today.minusDays(9).toString(), 1.0, 100.0)))
        val c = e.cycle(data)
        assertEquals(100.0, c.gddSince, 1e-6) // 10 days incl. today
        assertEquals(today.minusDays(9).plusDays(21), c.predicted) // 22 days to reach 220
        val p = e.projection(data, 60)
        assertTrue(p.count { it.reapply } >= 2)
    }

    @Test fun autoReminderUsesGdd() {
        val e = Engine(wx(25.0), 10.0, today) // 15 GDD/day
        val entry = InputEntry(1, today.toString(), product = "Fert", rate = 1.0, category = InputCategory.FERT_LIQUID.name)
        val d = e.due(entry)!!
        assertEquals(today.plusDays(13), d.date) // 200 GDD / 15 per day
    }
}
