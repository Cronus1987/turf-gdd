package com.turfgdd.app.data

import android.annotation.SuppressLint
import android.content.Context
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Bundle
import android.os.CancellationSignal
import android.os.Handler
import android.os.Looper
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withTimeoutOrNull
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.util.Locale
import java.util.concurrent.Executors
import kotlin.coroutines.resume
import kotlin.math.roundToLong

/** A town or suburb from the search. [label] is what goes in the location name. */
data class Place(val label: String, val detail: String, val latitude: Double, val longitude: Double)

/** Town search (Open-Meteo geocoding, free, no key), nearest-town lookup and the phone's GPS. */
object Places {
    private val json = Json { ignoreUnknownKeys = true }
    private val AU_STATES = mapOf(
        "New South Wales" to "NSW", "Victoria" to "VIC", "Queensland" to "QLD", "South Australia" to "SA",
        "Western Australia" to "WA", "Tasmania" to "TAS", "Northern Territory" to "NT", "Australian Capital Territory" to "ACT",
    )

    fun round4(v: Double) = (v * 1e4).roundToLong() / 1e4

    /** "Dubbo, NSW" in Australia, "Auckland, New Zealand" or "Fresno, California, United States" elsewhere. */
    fun label(name: String, region: String?, country: String?, countryCode: String?): String =
        if (countryCode == "AU") listOfNotNull(name, region?.let { AU_STATES[it] ?: it }).joinToString(", ")
        else listOfNotNull(name, region?.takeIf { it != name }, country).joinToString(", ")

    private fun get(url: String): JsonObject {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 15_000
        c.readTimeout = 20_000
        c.setRequestProperty("User-Agent", "TurfPilot-Android/1.0")
        try {
            if (c.responseCode !in 200..299) throw RuntimeException("Search error ${c.responseCode}")
            return json.parseToJsonElement(c.inputStream.bufferedReader().use { it.readText() }).jsonObject
        } finally {
            c.disconnect()
        }
    }

    private fun JsonObject.str(k: String) = this[k]?.jsonPrimitive?.contentOrNull?.takeIf { it.isNotBlank() }

    /** Search by town, suburb or postcode. Call off the main thread. */
    fun search(query: String): List<Place> {
        val q = query.trim()
        if (q.length < 2) return emptyList()
        val root = get("https://geocoding-api.open-meteo.com/v1/search?name=${URLEncoder.encode(q, "UTF-8")}&count=10&language=en&format=json")
        val results = root["results"]?.jsonArray ?: return emptyList()
        return results.mapNotNull { e ->
            val p = e.jsonObject
            val name = p.str("name") ?: return@mapNotNull null
            val lat = p["latitude"]?.jsonPrimitive?.doubleOrNull ?: return@mapNotNull null
            val lon = p["longitude"]?.jsonPrimitive?.doubleOrNull ?: return@mapNotNull null
            Place(label(name, p.str("admin1"), p.str("country"), p.str("country_code")),
                listOfNotNull(p.str("admin2"), p.str("country")).joinToString(" · "), round4(lat), round4(lon))
        }
    }

    /** Nearest town for a coordinate (BigDataCloud's free client-side lookup). "My location" if it can't tell. Off the main thread. */
    fun nameFor(lat: Double, lon: Double): String = runCatching {
        val j = get(String.format(Locale.US,
            "https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=%.4f&longitude=%.4f&localityLanguage=en", lat, lon))
        val town = j.str("locality") ?: j.str("city") ?: error("no town")
        label(town, j.str("principalSubdivision"), j.str("countryName"), j.str("countryCode"))
    }.getOrDefault("My location")

    /**
     * One fresh location fix from GPS or the network, or null if location is off or nothing comes within [timeoutMs].
     * Caller must hold ACCESS_COARSE_LOCATION or ACCESS_FINE_LOCATION.
     */
    @SuppressLint("MissingPermission")
    suspend fun currentLocation(ctx: Context, timeoutMs: Long = 20_000): Location? {
        val lm = ctx.getSystemService(Context.LOCATION_SERVICE) as LocationManager
        val providers = listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)
            .filter { runCatching { lm.isProviderEnabled(it) }.getOrDefault(false) && lm.allProviders.contains(it) }
        if (providers.isEmpty()) return null
        // A fix from the last two minutes is good enough for a weather location.
        val recent = providers.mapNotNull { runCatching { lm.getLastKnownLocation(it) }.getOrNull() }
            .filter { System.currentTimeMillis() - it.time < 120_000 }.minByOrNull { it.accuracy }
        if (recent != null) return recent
        val fix = withTimeoutOrNull(timeoutMs) {
            suspendCancellableCoroutine<Location?> { cont ->
                val main = Handler(Looper.getMainLooper())
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    val cancel = CancellationSignal()
                    val exec = Executors.newSingleThreadExecutor()
                    var done = false
                    val finish: (Location?) -> Unit = { loc ->
                        synchronized(cancel) { if (!done && (loc != null || providers.size == 1)) {
                            done = true; cancel.cancel(); exec.shutdown(); if (cont.isActive) cont.resume(loc)
                        } }
                    }
                    providers.forEach { pr -> lm.getCurrentLocation(pr, cancel, exec) { loc -> finish(loc) } }
                    cont.invokeOnCancellation { cancel.cancel(); exec.shutdown() }
                } else {
                    val listener = object : LocationListener {
                        override fun onLocationChanged(location: Location) {
                            lm.removeUpdates(this); if (cont.isActive) cont.resume(location)
                        }
                        @Deprecated("Deprecated in Java")
                        override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
                        override fun onProviderEnabled(provider: String) {}
                        override fun onProviderDisabled(provider: String) {}
                    }
                    providers.forEach { pr -> lm.requestLocationUpdates(pr, 0L, 0f, listener, main.looper) }
                    cont.invokeOnCancellation { lm.removeUpdates(listener) }
                }
            }
        }
        return fix ?: providers.mapNotNull { runCatching { lm.getLastKnownLocation(it) }.getOrNull() }.maxByOrNull { it.time }
    }
}
