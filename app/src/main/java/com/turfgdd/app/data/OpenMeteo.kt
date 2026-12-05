package com.turfgdd.app.data

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.net.HttpURLConnection
import java.net.URL
import java.time.LocalDate
import java.util.Locale

/** Free Open-Meteo APIs (no key). https://open-meteo.com */
object OpenMeteo {
    private val json = Json { ignoreUnknownKeys = true }
    private const val DAILY = "temperature_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspiration"

    private fun get(url: String): JsonObject {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 20_000
        c.readTimeout = 60_000
        c.setRequestProperty("User-Agent", "TurfGDD-Android/1.0")
        try {
            val code = c.responseCode
            val body = (if (code in 200..299) c.inputStream else c.errorStream)?.bufferedReader()?.use { it.readText() } ?: ""
            if (code !in 200..299) throw RuntimeException("Weather service error $code: ${body.take(200)}")
            return json.parseToJsonElement(body).jsonObject
        } finally {
            c.disconnect()
        }
    }

    private fun JsonObject.arr(key: String): List<Double?> =
        (this[key] as? JsonArray)?.map { (it as? JsonPrimitive)?.takeIf { p -> p !is JsonNull }?.doubleOrNull } ?: emptyList()

    private fun JsonObject.strArr(key: String): List<String> =
        (this[key] as? JsonArray)?.map { it.jsonPrimitive.content } ?: emptyList()

    private fun parseDaily(root: JsonObject): MutableList<WeatherDay> {
        val d = root["daily"]?.jsonObject ?: return mutableListOf()
        val time = d.strArr("time")
        val mx = d.arr("temperature_2m_max"); val mn = d.arr("temperature_2m_min")
        val pr = d.arr("precipitation_sum"); val et = d.arr("et0_fao_evapotranspiration")
        return time.indices.map { i ->
            WeatherDay(time[i], mx.getOrNull(i), mn.getOrNull(i), pr.getOrNull(i), et.getOrNull(i))
        }.toMutableList()
    }

    private fun f(d: Double) = String.format(Locale.US, "%.4f", d)

    data class Recent(val days: List<WeatherDay>, val currentTemp: Double?)

    /** Past 92 days + 16-day forecast, with daily mean soil temperature at 6 cm. */
    fun fetchRecent(lat: Double, lon: Double): Recent {
        val root = get(
            "https://api.open-meteo.com/v1/forecast?latitude=${f(lat)}&longitude=${f(lon)}" +
                "&daily=$DAILY&hourly=soil_temperature_6cm&current=temperature_2m" +
                "&past_days=92&forecast_days=16&timezone=auto"
        )
        val days = parseDaily(root)
        val soilByDay = HashMap<String, MutableList<Double>>()
        root["hourly"]?.jsonObject?.let { h ->
            val t = h.strArr("time"); val s = h.arr("soil_temperature_6cm")
            t.indices.forEach { i -> s.getOrNull(i)?.let { v -> soilByDay.getOrPut(t[i].take(10)) { mutableListOf() }.add(v) } }
        }
        val withSoil = days.map { d -> soilByDay[d.date]?.takeIf { it.size >= 12 }?.let { d.copy(soil = it.average()) } ?: d }
        val current = root["current"]?.jsonObject?.get("temperature_2m")?.jsonPrimitive?.doubleOrNull
        return Recent(withSoil, current)
    }

    /** Reanalysis history (ERA5 etc.) for climate normals and long history charts. */
    fun fetchArchive(lat: Double, lon: Double, start: LocalDate, end: LocalDate): List<WeatherDay> {
        val root = get(
            "https://archive-api.open-meteo.com/v1/archive?latitude=${f(lat)}&longitude=${f(lon)}" +
                "&start_date=$start&end_date=$end&daily=$DAILY&timezone=auto"
        )
        return parseDaily(root).filter { it.tMax != null && it.tMin != null }
    }
}
