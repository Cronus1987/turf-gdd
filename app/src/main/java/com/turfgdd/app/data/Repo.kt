package com.turfgdd.app.data

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.io.File
import java.time.LocalDate
import kotlin.math.abs

/** Single source of truth. Everything is stored as JSON in the app's private storage. */
object Repo {
    val json = Json { ignoreUnknownKeys = true; encodeDefaults = true; prettyPrint = true; coerceInputValues = true }
    private val compact = Json { ignoreUnknownKeys = true; encodeDefaults = true }

    private lateinit var dataFile: File
    private lateinit var wxFile: File
    private var ready = false
    private val wxMutex = Mutex()

    private val _data = MutableStateFlow(AppData())
    val data: StateFlow<AppData> = _data
    private val _weather = MutableStateFlow<WeatherCache?>(null)
    val weather: StateFlow<WeatherCache?> = _weather
    private val _loading = MutableStateFlow(false)
    val loading: StateFlow<Boolean> = _loading
    private val _error = MutableStateFlow<String?>(null)
    val error: StateFlow<String?> = _error

    /** The app opened without any saved logs: a new install, or a file that was missing or couldn't be read. */
    var startedBlank = false
        private set
    /** The saved logs couldn't be read, so this isn't a new lawn even though it looks like one. */
    var unreadable = false
        private set

    class Saved(val data: AppData?, val unreadable: Boolean)

    /** Reads the saved logs. A file that can't be read is copied aside first, because the next save replaces it. */
    fun readData(f: File): Saved {
        // A save that was cut off between its two steps leaves only the new file.
        val from = if (f.exists()) f else File(f.parentFile, f.name + ".tmp")
        if (!from.exists()) return Saved(null, false)
        return try {
            Saved(json.decodeFromString<AppData>(from.readText()), false)
        } catch (e: Exception) {
            runCatching { from.copyTo(File(f.parentFile, "turf_data-unreadable-${System.currentTimeMillis()}.json")) }
            Saved(null, true)
        }
    }

    @Synchronized
    fun init(ctx: Context) {
        if (ready) return
        dataFile = File(ctx.filesDir, "turf_data.json")
        wxFile = File(ctx.filesDir, "weather_cache.json")
        val saved = readData(dataFile)
        saved.data?.let { _data.value = it }
        startedBlank = saved.data == null
        unreadable = saved.unreadable
        if (saved.unreadable) _error.value = "The logs saved on this phone couldn't be read. A copy was kept. " +
            "If you sync, they download again from your account. If not, restore a backup in Settings."
        runCatching { if (wxFile.exists()) _weather.value = compact.decodeFromString<WeatherCache>(wxFile.readText()) }
        ready = true
    }

    private fun writeAtomic(f: File, text: String) {
        val tmp = File(f.parentFile, f.name + ".tmp")
        tmp.writeText(text)
        if (!tmp.renameTo(f)) { f.delete(); tmp.renameTo(f) }
    }

    @Synchronized
    fun update(transform: (AppData) -> AppData) {
        val next = transform(_data.value)
        _data.value = next
        try { writeAtomic(dataFile, json.encodeToString(next)) } catch (e: java.io.IOException) {
            _error.value = "That change couldn't be saved on this phone. Free up some space, then change something again to save it all."
        }
        Cloud.onLocalChange()
    }

    val settings get() = _data.value.settings

    fun exportJson(): String = json.encodeToString(_data.value)

    /** Reads a saved or exported copy of the data. */
    fun parse(text: String): AppData {
        // Settings alone would replace every log with nothing.
        val o = json.parseToJsonElement(text) as? kotlinx.serialization.json.JsonObject
        require(o != null && "settings" in o && "mows" in o && "primo" in o) { "Not a Turf Pilot backup" }
        return json.decodeFromString<AppData>(text)
    }

    fun importJson(text: String): Result<Unit> = runCatching {
        val imported = parse(text)
        update { imported }
    }

    fun clearError() { _error.value = null }

    /**
     * Refreshes forecast data (if older than [maxAgeMin]) and the 10-year archive used for climate averages
     * (if older than 5 days or the location changed).
     */
    suspend fun refreshWeather(force: Boolean = false, maxAgeMin: Long = 60): Result<Unit> = withContext(Dispatchers.IO) {
        wxMutex.withLock {
            val s = settings
            val now = System.currentTimeMillis()
            var cache = _weather.value
            val sameLoc = cache != null && abs(cache.latitude - s.latitude) < 0.01 && abs(cache.longitude - s.longitude) < 0.01
            if (!sameLoc) cache = WeatherCache(s.latitude, s.longitude)
            cache!!
            val today = LocalDate.now()
            val needRecent = force || cache.recent.isEmpty() || now - cache.recentFetched > maxAgeMin * 60_000 ||
                cache.forecastFrom != today.toString()
            val needArchive = cache.archive.isEmpty() || now - cache.archiveFetched > 5L * 24 * 3600_000 || cache.archiveVersion != ARCHIVE_VERSION
            if (!needRecent && !needArchive) return@withLock Result.success(Unit)
            _loading.value = true
            try {
                var next: WeatherCache = cache
                if (needRecent) {
                    val r = OpenMeteo.fetchRecent(s.latitude, s.longitude)
                    next = next.copy(recent = r.days, recentFetched = now, forecastFrom = today.toString(), currentTemp = r.currentTemp, hourly = r.hours)
                }
                if (needArchive) {
                    runCatching {
                        val a = OpenMeteo.fetchArchive(s.latitude, s.longitude, today.minusYears(10).withDayOfMonth(1), today.minusDays(6))
                        if (a.isNotEmpty()) next = next.copy(archive = a, archiveFetched = now, archiveVersion = ARCHIVE_VERSION)
                    }
                }
                _weather.value = next
                runCatching { writeAtomic(wxFile, compact.encodeToString(next)) }
                _error.value = null
                Result.success(Unit)
            } catch (e: Exception) {
                _error.value = "Couldn't update weather: ${e.message ?: e.javaClass.simpleName}"
                Result.failure(e)
            } finally {
                _loading.value = false
            }
        }
    }
}
