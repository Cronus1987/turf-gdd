package com.turfgdd.app.gdd

import com.turfgdd.app.data.ALL_ZONES
import com.turfgdd.app.data.AppData
import com.turfgdd.app.ui.num
import java.time.LocalDate

// How Logs and the Calendar list things. Same rules as web/js/logview.js.

data class DayGroup<T>(val key: String, val date: String, val items: List<T>)

/** Logs by day, newest first. [name] splits a day further (products). Items stay in the order they were logged. */
fun <T> groupLogs(logs: List<T>, date: (T) -> String, name: (T) -> String = { "" }): List<DayGroup<T>> =
    logs.groupBy { "${date(it)}|${name(it).trim().lowercase()}" }.map { (k, l) -> DayGroup(k, date(l[0]), l) }.sortedByDescending { it.date }

/** The zones a reminder is still open for, in words. null when the lawn has no zones to name. */
fun dueZones(all: AppData, ids: List<Long>): String? {
    if (!all.showZoneNames) return null
    if (ids.isEmpty() || all.zoneList().all { it.id in ids }) return all.zoneName(ALL_ZONES)
    val names = ids.map { all.zoneName(it) }
    return if (names.size == 1) names[0] else names.dropLast(1).joinToString(", ") + " and " + names.last()
}

data class CalendarJob(val kind: JobKind, val date: LocalDate, val text: String, val zones: List<Long>)

/** Mowing and watering days for the Calendar, from the Today card's jobs. [zoneId] = the zone being looked at, null = all of them. */
fun calendarJobs(jobs: Jobs, zoneId: Long?): List<CalendarJob> =
    (jobs.today + jobs.next).filter { (it.kind == JobKind.MOW || it.kind == JobKind.WATER) && (zoneId == null || zoneId in it.zones) }
        .map { CalendarJob(it.kind, it.date, if (it.kind == JobKind.MOW) "Mow due at ${num(it.height ?: 0.0, 0)} mm" else "Water ${it.mm} mm", if (zoneId == null) it.zones else listOf(zoneId)) }
