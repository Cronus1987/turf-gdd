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
    /** Extra daily fields for the forecast table (forecast API only). */
    private const val FC_DAILY = "weather_code,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant"

    private fun get(url: String): JsonObject {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 20_000
        c.readTimeout = 60_000
        c.setRequestProperty("User-Agent", "TurfPilot-Android/1.0")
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
        val wc = d.arr("weather_code"); val pp = d.arr("precipitation_probability_max")
        val ws = d.arr("wind_speed_10m_max"); val wg = d.arr("wind_gusts_10m_max"); val wd = d.arr("wind_direction_10m_dominant")
        return time.indices.map { i ->
            WeatherDay(time[i], mx.getOrNull(i), mn.getOrNull(i), pr.getOrNull(i), et.getOrNull(i),
                code = wc.getOrNull(i)?.toInt(), rainProb = pp.getOrNull(i), wind = ws.getOrNull(i), gust = wg.getOrNull(i), windDir = wd.getOrNull(i))
        }.toMutableList()
    }

    private fun f(d: Double) = String.format(Locale.US, "%.4f", d)

    data class Recent(val days: List<WeatherDay>, val currentTemp: Double?, val hours: List<HourWx>)

    /** Past 92 days + 16-day forecast, with daily mean soil temperature at 6 cm. */
    fun fetchRecent(lat: Double, lon: Double): Recent {
        val root = get(
            "https://api.open-meteo.com/v1/forecast?latitude=${f(lat)}&longitude=${f(lon)}" +
                "&daily=$DAILY,$FC_DAILY&hourly=soil_temperature_6cm,temperature_2m,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,precipitation_probability,precipitation&wind_speed_unit=kmh&current=temperature_2m" +
                "&past_days=92&forecast_days=16&timezone=auto"
        )
        val days = parseDaily(root)
        val soilByDay = HashMap<String, MutableList<Double>>()
        val hours = ArrayList<HourWx>()
        val cutoff = java.time.LocalDate.now().minusDays(com.turfgdd.app.gdd.Diseases.HOURLY_BACK.toLong()).toString()
        root["hourly"]?.jsonObject?.let { h ->
            val t = h.strArr("time"); val s = h.arr("soil_temperature_6cm")
            t.indices.forEach { i -> s.getOrNull(i)?.let { v -> soilByDay.getOrPut(t[i].take(10)) { mutableListOf() }.add(v) } }
            val tp = h.arr("temperature_2m"); val rh = h.arr("relative_humidity_2m"); val ws = h.arr("wind_speed_10m")
            val wg = h.arr("wind_gusts_10m"); val pp = h.arr("precipitation_probability"); val pr = h.arr("precipitation")
            t.indices.forEach { i ->
                if (t[i].take(10) >= cutoff && t[i].take(10) <= java.time.LocalDate.now().plusDays(15).toString())
                    hours += HourWx(t[i], tp.getOrNull(i), rh.getOrNull(i), ws.getOrNull(i), wg.getOrNull(i), pp.getOrNull(i), pr.getOrNull(i))
            }
        }
        val withSoil = days.map { d -> soilByDay[d.date]?.takeIf { it.size >= 12 }?.let { d.copy(soil = it.average()) } ?: d }
        val current = root["current"]?.jsonObject?.get("temperature_2m")?.jsonPrimitive?.doubleOrNull
        return Recent(withSoil, current, hours)
    }

    /** Reanalysis history (ERA5 etc.) for climate normals and long history charts. */
    fun fetchArchive(lat: Double, lon: Double, start: LocalDate, end: LocalDate): List<WeatherDay> {
        val root = get(
            "https://archive-api.open-meteo.com/v1/archive?latitude=${f(lat)}&longitude=${f(lon)}" +
                "&start_date=$start&end_date=$end&daily=$DAILY,wind_speed_10m_max,wind_direction_10m_dominant&wind_speed_unit=kmh&timezone=auto"
        )
        return parseDaily(root).filter { it.tMax != null && it.tMin != null }
    }
}
