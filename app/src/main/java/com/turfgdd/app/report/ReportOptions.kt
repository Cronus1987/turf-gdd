package com.turfgdd.app.report

import android.content.Context
import com.turfgdd.app.data.ALL_ZONES
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.time.LocalDate

data class Section(val id: String, val label: String, val sub: String)

val SECTIONS = listOf(
    Section("summary", "Summary", "Headline numbers and highlights"),
    Section("pgr", "PGR program", "Applications, GDD between sprays, GDD chart"),
    Section("inputs", "Inputs", "Fertiliser, iron, seaweed, wetting agent, herbicide…"),
    Section("nitrogen", "Nitrogen budget", "kg N applied vs your yearly target"),
    Section("mowing", "Mowing", "Cuts, heights, clippings, days between"),
    Section("work", "Lawn work", "Renovations, coring, scalping, top dressing…"),
    Section("weather", "Weather", "Temps, rain, GDD vs 10-year normal"),
    Section("water", "Irrigation & water balance", "Rain + irrigation vs evaporation"),
    Section("spray", "Spray record", "Wind, temp and rain on each spray day"),
    Section("costs", "Costs", "Spend by product and per m²"),
    Section("photos", "Photos", "Before / after timeline"),
    Section("upcoming", "Coming up", "Next PGR and inputs due"),
    Section("notes", "Notes from logs", "Your notes on each entry"),
)
private val DEFAULT_OFF = setOf("spray", "notes")

val PRESETS = listOf("30d" to "Last 30 days", "month" to "This month", "season" to "This season", "90d" to "Last 90 days", "ytd" to "Year to date", "custom" to "Custom")
val LAYOUTS = listOf("detailed" to "Detailed", "onepage" to "One page", "tables" to "Table only")

/** Growing season start: 1 Sep in the southern hemisphere, 1 Mar in the northern. */
fun seasonStartMonth(lat: Double) = if (lat < 0) 9 else 3

fun presetRange(id: String, today: LocalDate, lat: Double): Pair<LocalDate, LocalDate>? = when (id) {
    "30d" -> today.minusDays(29) to today
    "90d" -> today.minusDays(89) to today
    "month" -> today.withDayOfMonth(1) to today
    "ytd" -> today.withDayOfYear(1) to today
    "season" -> { var s = LocalDate.of(today.year, seasonStartMonth(lat), 1); if (s.isAfter(today)) s = s.minusYears(1); s to today }
    else -> null
}

@Serializable
data class ReportOptions(
    val preset: String = "season",
    val from: String = "",
    val to: String = "",
    val compare: Boolean = false,
    val zone: Long = ALL_ZONES,
    val breakdown: Boolean = true,
    val sections: Map<String, Boolean> = SECTIONS.associate { it.id to (it.id !in DEFAULT_OFF) },
    val layout: String = "detailed",
    val title: String = "Lawn report",
    val preparedBy: String = "",
    val preparedFor: String = "",
    /** CSV files ticked for Export CSV (logs, weather, products). */
    val csv: Map<String, Boolean> = DEFAULT_CSV,
) {
    val fromDate: LocalDate get() = LocalDate.parse(from)
    val toDate: LocalDate get() = LocalDate.parse(to)
    fun on(id: String) = sections[id] ?: (id !in DEFAULT_OFF)
    fun csvOn(id: String) = csv[id] ?: (DEFAULT_CSV[id] == true)
    fun withPreset(id: String, today: LocalDate, lat: Double): ReportOptions =
        presetRange(id, today, lat)?.let { (f, t) -> copy(preset = id, from = f.toString(), to = t.toString()) } ?: copy(preset = id)

    companion object {
        private const val PREFS = "report"
        private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }

        /** Last used options, with dates refreshed from the preset (custom dates are kept). */
        fun load(ctx: Context, today: LocalDate, lat: Double): ReportOptions {
            val saved = runCatching { ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("options", null)?.let { json.decodeFromString<ReportOptions>(it) } }.getOrNull()
            var o = saved ?: ReportOptions()
            o = o.copy(sections = ReportOptions().sections + o.sections, csv = DEFAULT_CSV + o.csv)
            o = presetRange(o.preset, today, lat)?.let { (f, t) -> o.copy(from = f.toString(), to = t.toString()) } ?: o
            if (runCatching { o.fromDate; o.toDate }.isFailure) o = o.withPreset("season", today, lat)
            return o
        }

        fun save(ctx: Context, o: ReportOptions) {
            ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("options", json.encodeToString(o)).apply()
        }
    }
}
