package com.turfgdd.app.data

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.encodeToJsonElement
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.security.MessageDigest

/** Maps app data to cloud records and back, and merges downloaded ones. Same rules as web/js/records.js and sync.js. */
object Records {
    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true; coerceInputValues = true; isLenient = true }
    private val DEVICE_SETTINGS = setOf("themeMode", "dynamicColor", "autoBackup", "backupTreeUri", "lastAutoBackup", "selectedZoneId")
    private val LIST_KINDS = listOf("zone", "product", "primo", "mow", "input", "water", "plan", "mark")

    private fun sha(s: String): String =
        MessageDigest.getInstance("SHA-256").digest(s.toByteArray()).take(12).joinToString("") { "%02x".format(it) }

    fun hash(e: JsonElement) = sha(e.toString())

    fun sharedSettings(s: Settings): JsonObject =
        JsonObject(json.encodeToJsonElement(s).jsonObject.filterKeys { it !in DEVICE_SETTINGS })

    private val defaultShared: JsonObject by lazy { sharedSettings(Settings()) }

    private fun sameValue(a: JsonElement?, b: JsonElement?): Boolean {
        if (a is JsonPrimitive && b is JsonPrimitive) {
            val x = a.doubleOrNull; val y = b.doubleOrNull
            if (x != null && y != null && !a.isString && !b.isString) return x == y
            a.booleanOrNull?.let { return it == b.booleanOrNull }
            return a.contentOrNull == b.contentOrNull
        }
        return a == b
    }

    fun isDefaultSettings(o: JsonObject) =
        o.all { (k, v) -> k in DEVICE_SETTINGS || !defaultShared.containsKey(k) || sameValue(v, defaultShared[k]) }

    fun toRecords(d: AppData): Map<String, JsonElement> {
        val m = LinkedHashMap<String, JsonElement>()
        m["settings/main"] = sharedSettings(d.settings)
        d.zones.forEach { m["zone/${it.id}"] = json.encodeToJsonElement(it) }
        d.products.forEach { m["product/${it.id}"] = json.encodeToJsonElement(it) }
        d.primo.forEach { m["primo/${it.id}"] = json.encodeToJsonElement(it) }
        d.mows.forEach { m["mow/${it.id}"] = json.encodeToJsonElement(it) }
        d.inputs.forEach { m["input/${it.id}"] = json.encodeToJsonElement(it) }
        d.water.forEach { m["water/${it.id}"] = json.encodeToJsonElement(it) }
        d.plan.forEach { m["plan/${it.id}"] = json.encodeToJsonElement(it) }
        d.marks.forEach { m["mark/${it.id}"] = json.encodeToJsonElement(it) }
        return m
    }

    private fun idOf(id: String) = id.toLongOrNull() ?: id.toDoubleOrNull()?.toLong() ?: 0L

    fun apply(d: AppData, kind: String, id: String, data: JsonElement, deleted: Boolean): AppData {
        val lid = idOf(id)
        return when (kind) {
            "settings" -> {
                if (deleted || data !is JsonObject) d else {
                    val local = json.encodeToJsonElement(d.settings).jsonObject
                    val merged = JsonObject(local + data.filterKeys { it !in DEVICE_SETTINGS && it in local })
                    d.copy(settings = json.decodeFromJsonElement<Settings>(merged))
                }
            }
            "zone" -> d.copy(zones = d.zones.filter { it.id != lid } + if (deleted) emptyList() else listOf(json.decodeFromJsonElement<Zone>(data)))
            "product" -> d.copy(products = d.products.filter { it.id != lid } + if (deleted) emptyList() else listOf(json.decodeFromJsonElement<Product>(data)))
            "primo" -> d.copy(primo = d.primo.filter { it.id != lid } + if (deleted) emptyList() else listOf(json.decodeFromJsonElement<PrimoApp>(data)))
            "mow" -> d.copy(mows = d.mows.filter { it.id != lid } + if (deleted) emptyList() else listOf(json.decodeFromJsonElement<MowEntry>(data)))
            "input" -> d.copy(inputs = d.inputs.filter { it.id != lid } + if (deleted) emptyList() else listOf(json.decodeFromJsonElement<InputEntry>(data)))
            "water" -> d.copy(water = d.water.filter { it.id != lid } + if (deleted) emptyList() else listOf(json.decodeFromJsonElement<WaterEntry>(data)))
            "plan" -> d.copy(plan = d.plan.filter { it.id != lid } + if (deleted) emptyList() else listOf(json.decodeFromJsonElement<PlanItem>(data)))
            "mark" -> d.copy(marks = d.marks.filter { it.id != lid } + if (deleted) emptyList() else listOf(json.decodeFromJsonElement<Mark>(data)))
            else -> d
        }
    }

    /** What this version syncs. A change here makes the next sync read everything once (see [merge]). */
    val SCHEMA: String by lazy { (LIST_KINDS + defaultShared.keys).sorted().joinToString(",") }

    /** Settings that only differ from the last sync by settings the old version didn't have, so they weren't edited here. */
    private fun sameOldSettings(local: JsonElement?, synced: JsonObject?): Boolean =
        local is JsonObject && synced != null && synced.all { (k, v) -> sameValue(local[k], v) }

    class Merged(val data: AppData, val snap: Map<String, String>, val maxTs: String?)

    /**
     * Applies downloaded rows to [start]. A record edited on this phone since the last sync is left alone (ours wins and
     * is uploaded next). [first] = first sync of this account here. [upgraded] = everything was read again because the app
     * was updated; [syncedSettings] = the settings as last synced.
     */
    fun merge(start: AppData, rows: List<JsonObject>, oldSnap: Map<String, String>, cursor: String?,
              first: Boolean, upgraded: Boolean = false, syncedSettings: JsonObject? = null): Merged {
        var d = start
        val snap = HashMap(oldSnap)
        var maxTs = cursor
        var recs = toRecords(d)
        for (row in rows) {
            val kind = row["kind"]!!.jsonPrimitive.content
            val id = row["id"]!!.jsonPrimitive.content
            val ts = row["updated_at"]!!.jsonPrimitive.content
            val deleted = (row["deleted"] as? JsonPrimitive)?.booleanOrNull ?: false
            val data = row["data"] ?: JsonNull
            if (maxTs == null || ts > maxTs) maxTs = ts
            val key = "$kind/$id"
            val local = recs[key]
            if (first) {
                if (kind == "settings" && !deleted && data is JsonObject && isDefaultSettings(data) &&
                    !isDefaultSettings(sharedSettings(d.settings))) continue
            } else if (local?.let { hash(it) } != snap[key] &&
                !(upgraded && kind == "settings" && sameOldSettings(local, syncedSettings))) continue
            d = runCatching { apply(d, kind, id, data, deleted) }.getOrDefault(d)
            recs = toRecords(d)
            val after = recs[key]
            if (after == null) snap.remove(key) else snap[key] = hash(after)
        }
        return Merged(d, snap, maxTs)
    }

    /** What to upload: changed records with their data, and null for ones deleted on this phone. */
    fun changes(d: AppData, snap: Map<String, String>, first: Boolean): Map<String, JsonElement?> {
        val recs = toRecords(d)
        val out = LinkedHashMap<String, JsonElement?>()
        for ((key, v) in recs) {
            if (key == "settings/main" && first && snap[key] == null && isDefaultSettings(v.jsonObject)) continue
            if (hash(v) != snap[key]) out[key] = v
        }
        for (key in snap.keys) if (key !in recs) out[key] = null
        return out
    }

    /**
     * Photos in the cloud that no log uses any more, with when that was first seen. They go after a week, so a deleted
     * log can come back and the other devices have time to sync.
     */
    fun unusedPhotos(uploaded: Set<String>, was: Map<String, Long>, used: Set<String>, now: Long): Map<String, Long> =
        (uploaded - used).associateWith { was[it] ?: now }
    fun photosToDrop(unused: Map<String, Long>, now: Long): List<String> = unused.filter { now - it.value >= 7 * 86_400_000L }.keys.toList()
}
