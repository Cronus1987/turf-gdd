package com.turfgdd.app

import com.turfgdd.app.data.*
import com.turfgdd.app.gdd.*
import org.junit.Assert.*
import org.junit.Test
import java.time.LocalDate

class PlanTest {
    private val today = LocalDate.of(2026, 9, 20)

    private fun wx(soil: (LocalDate) -> Double): WeatherCache {
        val recent = generateSequence(today.minusDays(92)) { it.plusDays(1) }.takeWhile { !it.isAfter(today.plusDays(15)) }
            .map { WeatherDay(it.toString(), 25.0, 10.0, soil = soil(it)) }.toList()
        return WeatherCache(0.0, 0.0, emptyList(), 1, recent, 1, today.toString())
    }

    @Test fun seasonRunsSepToAugInTheSouth() {
        assertEquals(LocalDate.of(2026, 9, 1), seasonStart(LocalDate.of(2026, 12, 21), -32.0))
        assertEquals(LocalDate.of(2025, 9, 1), seasonStart(LocalDate.of(2026, 8, 31), -32.0))
        assertEquals(LocalDate.of(2026, 3, 1), seasonStart(LocalDate.of(2026, 12, 21), 40.0))
        assertEquals("2026–27", seasonLabel(LocalDate.of(2026, 9, 1)))
    }

    @Test fun warmStarterKeepsWithinNBudget() {
        val p = starterPlan(LocalDate.of(2026, 9, 1), false, 1.4, ALL_ZONES)
        val ferts = p.filter { it.planKind == PlanKind.FERT }
        assertEquals(4, ferts.size)
        assertEquals(1.4, ferts.sumOf { it.nKg }, 1e-6)
        val pgr = p.single { it.planKind == PlanKind.PGR }
        assertEquals(LocalDate.of(2026, 10, 1), pgr.start)
        assertEquals(LocalDate.of(2027, 4, 30), pgr.end)
        assertEquals(6, p.count { it.planKind == PlanKind.WETTING })
        assertTrue(p.filter { it.planKind == PlanKind.PRE_EM }.all { it.soil.isNotBlank() })
        assertEquals(p.size, p.map { it.id }.toSet().size)
        val t = planTotals(AppData(), p)
        assertEquals(1.4, t.plannedN, 1e-6)
    }

    @Test fun rateForNitrogen() {
        // 0.35 kg N/100 m² from 32% N = 1.09375 kg/100 m² = 10.938 g/m²
        assertEquals(10.938, rateForN(0.35, "32-0-5")!!, 1e-3)
        val item = PlanItem(1, PlanKind.FERT.name, "2026-11-15", rate = 10.0, rateUnit = "g/m²", npk = "32-0-5")
        assertEquals(0.32, item.plannedN(100.0)!!, 1e-9)
    }

    @Test fun springPreEmFollowsSoil() {
        // Soil warms 0.2°C a day, reaching a 13°C 5-day mean on Sep 25.
        val cross = LocalDate.of(2026, 9, 25)
        val e = Engine(wx { 13.0 + 0.2 * java.time.temporal.ChronoUnit.DAYS.between(cross, it) + 0.4 }, 10.0, today)
        val p = PlanItem(1, PlanKind.PRE_EM.name, "2026-09-01", soil = "spring")
        val d = e.planDate(p)
        assertTrue("got ${d.date}", !d.date.isBefore(cross.minusDays(1)) && !d.date.isAfter(cross.plusDays(1)))
        assertNotNull(d.basis)
        // Fixed date when it doesn't follow soil
        assertEquals(LocalDate.of(2026, 9, 1), e.planDate(p.copy(soil = "")).date)
    }

    @Test fun duesAndMatching() {
        val e = Engine(wx { 15.0 }, 10.0, today)
        val fert = PlanItem(1, PlanKind.FERT.name, "2026-09-22", category = InputCategory.FERT_GRANULAR.name, nKg = 0.35)
        val data = AppData(plan = listOf(fert))
        assertEquals(1, e.planDues(data).size)
        assertEquals(1, e.planReminders(data).size) // 2 days ahead
        val logged = data.copy(inputs = listOf(InputEntry(9, "2026-09-18", product = "Fert", rate = 10.0)))
        assertNotNull(matchEntry(fert, logged.inputs))
        assertTrue(e.planDues(logged).isEmpty())
        val entry = fert.toEntry(today)
        assertEquals(ReminderMode.NONE, entry.reminderMode)
        assertEquals(InputCategory.FERT_GRANULAR.name, entry.category)
    }
}
