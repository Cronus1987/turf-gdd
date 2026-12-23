package com.turfgdd.app

import com.turfgdd.app.data.*
import com.turfgdd.app.data.Zone
import com.turfgdd.app.gdd.*
import org.junit.Assert.*
import org.junit.Test
import java.time.LocalDate

/** Logs by day, and the due lines and jobs on the Calendar. Same cases as web/test/review4.test.mjs. */
class LogViewTest {
    private val lawn = AppData(zones = listOf(Zone(1, "Front", 50.0), Zone(2, "Back", 50.0), Zone(3, "Side", 50.0)))

    @Test fun oneGroupPerDay() {
        val l = listOf(MowEntry(1, "2026-12-01", 20.0), MowEntry(2, "2026-12-08", 20.0), MowEntry(3, "2026-12-08", 20.0))
        assertEquals(listOf("2026-12-08" to listOf(2L, 3L), "2026-12-01" to listOf(1L)), groupLogs(l, { it.date }).map { g -> g.date to g.items.map { it.id } })
        val i = listOf("Iron", " iron", "Urea").mapIndexed { n, p -> InputEntry(n + 1L, "2026-12-08", product = p, rate = 1.0) }
        assertEquals(listOf(listOf(1L, 2L), listOf(3L)), groupLogs(i, { it.date }, { it.product }).map { g -> g.items.map { it.id } })
    }

    @Test fun dueLineNamesTheZonesStillDue() {
        assertEquals("Back and Side", dueZones(lawn, listOf(2, 3)))
        assertEquals("All zones", dueZones(lawn, listOf(1, 2, 3)))
        assertEquals("Back", dueZones(lawn, listOf(2)))
        assertNull(dueZones(lawn.copy(zones = lawn.zones.take(1)), listOf(1)))
    }

    @Test fun mowingAndWateringOnTheCalendar() {
        val d = LocalDate.parse("2026-12-23")
        fun job(k: JobKind, on: LocalDate, zones: List<Long>, h: Double? = null, mm: Int = 0) = Job(k, listOf("k"), on, "", "", zones, height = h, mm = mm)
        val jobs = Jobs(listOf(job(JobKind.MOW, d, listOf(1, 2), 20.0), job(JobKind.WARN, d, emptyList())),
            listOf(job(JobKind.WATER, d.plusDays(2), listOf(3), mm = 12), job(JobKind.PGR, d.plusDays(2), listOf(3))), false)
        assertEquals(listOf(CalendarJob(JobKind.MOW, d, "Mow due at 20 mm", listOf(1, 2)), CalendarJob(JobKind.WATER, d.plusDays(2), "Water 12 mm", listOf(3))), calendarJobs(jobs, null))
        assertEquals(listOf(JobKind.MOW to listOf(2L)), calendarJobs(jobs, 2).map { it.kind to it.zones })
    }
}
