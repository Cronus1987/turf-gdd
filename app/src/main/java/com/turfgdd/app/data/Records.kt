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
    private val LIST_KINDS = listOf("zone", "product", "primo", "mow", "input", "water", "plan", "mark", "work")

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
        d.works.forEach { m["work/${it.id}"] = json.encodeToJsonElement(it) }
        return m
    }

    /** What this version syncs. A change here makes the next sync read everything once (see [merge]). */
    val SCHEMA: String by lazy { (LIST_KINDS + defaultShared.keys).sorted().joinToString(",") }

    /** [data] = a downloaded record as this version writes it, or null when it can't be read. */
    private fun asSaved(kind: String, data: JsonElement, settings: JsonObject): JsonElement? = runCatching {
        when (kind) {
            "settings" -> sharedSettings(json.decodeFromJsonElement(JsonObject(settings + (data as JsonObject).filterKeys { it !in DEVICE_SETTINGS && it in settings })))
            "zone" -> json.encodeToJsonElement(json.decodeFromJsonElement<Zone>(data))
            "product" -> json.encodeToJsonElement(json.decodeFromJsonElement<Product>(data))
            "primo" -> json.encodeToJsonElement(json.decodeFromJsonElement<PrimoApp>(data))
            "mow" -> json.encodeToJsonElement(json.decodeFromJsonElement<MowEntry>(data))
            "input" -> json.encodeToJsonElement(json.decodeFromJsonElement<InputEntry>(data))
            "water" -> json.encodeToJsonElement(json.decodeFromJsonElement<WaterEntry>(data))
            "plan" -> json.encodeToJsonElement(json.decodeFromJsonElement<PlanItem>(data))
            "mark" -> json.encodeToJsonElement(json.decodeFromJsonElement<Mark>(data))
            "work" -> json.encodeToJsonElement(json.decodeFromJsonElement<WorkEntry>(data))
            else -> null // from a newer version
        }
    }.getOrNull()

    /** [d] with the lists of the kinds in [changed] rebuilt from the records. One pass, however many came down. */
    private fun withRecords(d: AppData, recs: Map<String, JsonElement>, changed: Set<String>): AppData {
        val by = recs.entries.groupBy({ it.key.substringBefore('/') }, { it.value })
        fun <T> list(kind: String, now: List<T>, read: (JsonElement) -> T) = if (kind in changed) by[kind].orEmpty().map(read) else now
        val settings = if ("settings" !in changed) d.settings
            else json.decodeFromJsonElement(JsonObject(json.encodeToJsonElement(d.settings).jsonObject + recs.getValue("settings/main").jsonObject))
        return d.copy(settings = settings, zones = list("zone", d.zones) { json.decodeFromJsonElement(it) }, products = list("product", d.products) { json.decodeFromJsonElement(it) },
            primo = list("primo", d.primo) { json.decodeFromJsonElement(it) }, mows = list("mow", d.mows) { json.decodeFromJsonElement(it) },
            inputs = list("input", d.inputs) { json.decodeFromJsonElement(it) }, water = list("water", d.water) { json.decodeFromJsonElement(it) },
            plan = list("plan", d.plan) { json.decodeFromJsonElement(it) }, marks = list("mark", d.marks) { json.decodeFromJsonElement(it) },
            works = list("work", d.works) { json.decodeFromJsonElement(it) })
    }

    /** Settings changed on two devices: each keeps what it changed since [base], the settings as last synced. Both changed one = ours. */
    private fun mergeSettings(base: JsonObject, local: JsonObject, remote: JsonObject): JsonObject =
        JsonObject(local + remote + base.keys.filter { it in local && !sameValue(base[it], local[it]) }.associateWith { local.getValue(it) })

    /** [settings] = the settings as last synced, and [sent] = ones uploaded without an answer, for the next merge. */
    class Merged(val data: AppData, val snap: Map<String, String>, val maxTs: String?, val settings: JsonObject?, val sent: JsonObject?)

    /**
     * Applies downloaded rows to [start]. A record edited on this phone since the last sync is left alone (ours wins and
     * is uploaded next); settings keep the changes of both. [first] = first sync of this account here. [upgraded] =
     * everything was read again because the app was updated. [syncedSettings] = the settings as last synced. [sent] = settings
     * that were uploaded without an answer.
     */
    fun merge(start: AppData, rows: List<JsonObject>, oldSnap: Map<String, String>, cursor: String?,
              first: Boolean, upgraded: Boolean = false, syncedSettings: JsonObject? = null, sent: JsonObject? = null): Merged {
        val snap = HashMap(oldSnap)
        var maxTs = cursor
        var base = syncedSettings
        var unsure = sent
        val recs = LinkedHashMap(toRecords(start))
        val full = json.encodeToJsonElement(start.settings).jsonObject
        val changed = HashSet<String>()
        for (row in rows) {
            val kind = row["kind"]!!.jsonPrimitive.content
            val key = "$kind/${row["id"]!!.jsonPrimitive.content}"
            val ts = row["updated_at"]!!.jsonPrimitive.content
            val deleted = (row["deleted"] as? JsonPrimitive)?.booleanOrNull ?: false
            if (maxTs == null || ts > maxTs) maxTs = ts
            if (kind != "settings" && kind !in LIST_KINDS || kind == "settings" && (deleted || key != "settings/main")) continue
            val raw = row["data"] ?: JsonNull
            val local = recs[key]
            val data = if (deleted) null else asSaved(kind, raw, if (kind == "settings") JsonObject(full + local!!.jsonObject) else full) ?: continue
            if (first) {
                if (kind == "settings" && isDefaultSettings(raw.jsonObject) && !isDefaultSettings(local!!.jsonObject)) continue
            } else if (local?.let { hash(it) } != snap[key] || (kind == "settings" && unsure != null)) {
                // Never synced yet = they were still the standard ones, which don't upload.
                val b = if (snap[key] == null) defaultShared else base
                if (kind == "settings" && b != null && (snap[key] == null || hash(b) == snap[key])) {
                    // Ours that got there although no answer came back count as synced, so changing them back works.
                    val was = JsonObject(b + unsure.orEmpty().filter { (k, v) -> sameValue(v, data!!.jsonObject[k]) })
                    unsure = null
                    recs[key] = mergeSettings(was, local!!.jsonObject, data!!.jsonObject); changed += kind
                    snap[key] = hash(data); base = data.jsonObject
                }
                continue
            }
            if (data == null) { if (recs.remove(key) != null) changed += kind; snap.remove(key) }
            else {
                if (data != local) { recs[key] = data; changed += kind }
                snap[key] = hash(data)
                if (kind == "settings") base = data.jsonObject
            }
        }
        return Merged(if (changed.isEmpty()) start else withRecords(start, recs, changed), snap, maxTs, base, unsure)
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
