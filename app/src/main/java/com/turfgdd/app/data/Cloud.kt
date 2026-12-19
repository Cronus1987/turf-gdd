package com.turfgdd.app.data

import android.content.Context
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.decodeFromString
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.encodeToJsonElement
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.longOrNull
import kotlinx.serialization.json.put
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.security.MessageDigest

/**
 * Supabase project shared with the iPad web app (web/js/config.js). Both values are public by design:
 * data is protected by login and row-level security (supabase/setup.sql).
 */
object CloudConfig {
    const val URL = "https://hrzlvzqbbakltzvexzlu.supabase.co"
    const val KEY = "sb_publishable_jcWJQTljJZSruf4wX7_-ew_CKyfLj1_"
    /** The iPad web app. Password reset and email change links open here (it must be in Supabase's redirect URLs). */
    const val WEB_APP_URL = "https://turf-pilot-dlg.netlify.app/"
    val configured: Boolean get() = !URL.startsWith("__") && !KEY.startsWith("__")
}

@Serializable
data class CloudState(
    val email: String = "",
    val userId: String = "",
    val accessToken: String = "",
    val refreshToken: String = "",
    val expiresAt: Long = 0,
    /** Newest server updated_at seen (ISO). Null = never synced on this phone. */
    val cursor: String? = null,
    /** kind/id -> hash of the record as last synced. */
    val snap: Map<String, String> = emptyMap(),
    val uploaded: Set<String> = emptySet(),
    val lastSync: Long = 0,
    val lastError: String? = null,
) {
    val signedIn: Boolean get() = refreshToken.isNotEmpty()
}

/**
 * Login and two-way sync with Supabase. Each log entry, product, zone and the shared settings is one row in the
 * "records" table (kind, id, data). Same format as the web app (web/js/records.js and sync.js).
 */
object Cloud {
    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true; coerceInputValues = true; isLenient = true }
    private val DEVICE_SETTINGS = setOf("themeMode", "dynamicColor", "autoBackup", "backupTreeUri", "lastAutoBackup", "selectedZoneId")
    private val LIST_KINDS = listOf("zone", "product", "primo", "mow", "input", "water")

    private lateinit var file: File
    private lateinit var appCtx: Context
    private var ready = false
    private val _state = MutableStateFlow(CloudState())
    val state: StateFlow<CloudState> = _state
    private val _busy = MutableStateFlow(false)
    val busy: StateFlow<Boolean> = _busy
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val mutex = Mutex()
    private var pending: Job? = null
    @Volatile private var applying = false

    @Synchronized
    fun init(ctx: Context) {
        if (ready) return
        appCtx = ctx.applicationContext
        file = File(appCtx.filesDir, "cloud.json")
        runCatching { if (file.exists()) _state.value = json.decodeFromString<CloudState>(file.readText()) }
        ready = true
    }

    private fun save(s: CloudState) {
        _state.value = s
        runCatching {
            val tmp = File(file.parentFile, file.name + ".tmp")
            tmp.writeText(json.encodeToString(s))
            if (!tmp.renameTo(file)) { file.delete(); tmp.renameTo(file) }
        }
    }

    /** Called by Repo after every local edit. */
    fun onLocalChange() { if (!applying) syncSoon() }

    fun syncSoon(delayMs: Long = 2000) {
        if (!ready || !CloudConfig.configured || !_state.value.signedIn) return
        pending?.cancel()
        pending = scope.launch { delay(delayMs); sync() }
    }

    // ---------------- HTTP ----------------

    private class HttpResult(val code: Int, val body: ByteArray) { val text get() = String(body) }

    private fun http(
        method: String, path: String, body: ByteArray? = null, token: String? = null,
        contentType: String = "application/json", headers: Map<String, String> = emptyMap(),
    ): HttpResult {
        val c = URL(CloudConfig.URL.trimEnd('/') + path).openConnection() as HttpURLConnection
        c.requestMethod = method
        c.connectTimeout = 20_000
        c.readTimeout = 60_000
        c.setRequestProperty("apikey", CloudConfig.KEY)
        if (token != null) c.setRequestProperty("Authorization", "Bearer $token")
        headers.forEach { (k, v) -> c.setRequestProperty(k, v) }
        try {
            if (body != null) {
                c.doOutput = true
                c.setRequestProperty("Content-Type", contentType)
                c.outputStream.use { it.write(body) }
            }
            val code = c.responseCode
            val bytes = (if (code in 200..299) c.inputStream else c.errorStream)?.use { it.readBytes() } ?: ByteArray(0)
            return HttpResult(code, bytes)
        } finally {
            c.disconnect()
        }
    }

    private fun errorText(r: HttpResult): String {
        val o = runCatching { json.parseToJsonElement(r.text).jsonObject }.getOrNull()
        val msg = listOf("msg", "error_description", "message", "error").firstNotNullOfOrNull { k ->
            (o?.get(k) as? JsonPrimitive)?.contentOrNull
        }
        return msg ?: "Server error ${r.code}"
    }

    // ---------------- auth ----------------

    private fun sessionFrom(o: JsonObject, email: String): CloudState? {
        val access = (o["access_token"] as? JsonPrimitive)?.contentOrNull ?: return null
        val refresh = (o["refresh_token"] as? JsonPrimitive)?.contentOrNull ?: return null
        val expiresIn = (o["expires_in"] as? JsonPrimitive)?.longOrNull ?: 3600
        val user = o["user"] as? JsonObject
        val uid = (user?.get("id") as? JsonPrimitive)?.contentOrNull ?: return null
        val mail = (user?.get("email") as? JsonPrimitive)?.contentOrNull ?: email
        return CloudState(email = mail, userId = uid, accessToken = access, refreshToken = refresh,
            expiresAt = System.currentTimeMillis() + expiresIn * 1000)
    }

    private fun startSession(s: CloudState) {
        val old = _state.value
        // Same account as before on this phone: keep sync progress. New account: start fresh.
        save(if (old.userId == s.userId) old.copy(email = s.email, accessToken = s.accessToken, refreshToken = s.refreshToken,
            expiresAt = s.expiresAt, lastError = null) else s)
    }

    suspend fun signIn(email: String, password: String): Result<Unit> = withContext(Dispatchers.IO) {
        runCatching {
            val body = buildJsonObject { put("email", email); put("password", password) }.toString().toByteArray()
            val r = http("POST", "/auth/v1/token?grant_type=password", body)
            if (r.code !in 200..299) error(errorText(r))
            startSession(sessionFrom(json.parseToJsonElement(r.text).jsonObject, email) ?: error("Unexpected sign-in reply"))
        }.onSuccess { syncSoon(0) }
    }

    /** Returns true when signed in straight away, false when Supabase sent a confirmation email first. */
    suspend fun signUp(email: String, password: String): Result<Boolean> = withContext(Dispatchers.IO) {
        runCatching {
            val body = buildJsonObject { put("email", email); put("password", password) }.toString().toByteArray()
            val r = http("POST", "/auth/v1/signup", body)
            if (r.code !in 200..299) error(errorText(r))
            val s = sessionFrom(json.parseToJsonElement(r.text).jsonObject, email)
            if (s != null) { startSession(s); syncSoon(0); true } else false
        }
    }

    fun signOut() {
        pending?.cancel()
        // Keep userId/snapshot so signing back in to the same account doesn't re-upload everything.
        save(_state.value.copy(accessToken = "", refreshToken = "", expiresAt = 0, lastError = null))
    }

    /** Emails a reset link. The link opens the web app, where the new password is chosen; then sign in here. */
    suspend fun sendPasswordReset(email: String): Result<Unit> = withContext(Dispatchers.IO) {
        runCatching {
            val body = buildJsonObject { put("email", email) }.toString().toByteArray()
            val r = http("POST", "/auth/v1/recover?redirect_to=" + URLEncoder.encode(CloudConfig.WEB_APP_URL, "UTF-8"), body)
            if (r.code !in 200..299) error(errorText(r))
        }
    }

    /** Checks the current password by signing in again, and refreshes the session with the result. */
    private fun confirmPassword(password: String) {
        val email = _state.value.email
        val body = buildJsonObject { put("email", email); put("password", password) }.toString().toByteArray()
        val r = http("POST", "/auth/v1/token?grant_type=password", body)
        if (r.code == 400) error("That password is not right.")
        if (r.code !in 200..299) error(errorText(r))
        startSession(sessionFrom(json.parseToJsonElement(r.text).jsonObject, email) ?: error("Unexpected sign-in reply"))
    }

    suspend fun changePassword(current: String, newPassword: String): Result<Unit> = withContext(Dispatchers.IO) {
        runCatching {
            confirmPassword(current)
            val body = buildJsonObject { put("password", newPassword) }.toString().toByteArray()
            val r = http("PUT", "/auth/v1/user", body, token = token())
            if (r.code !in 200..299) error(errorText(r))
        }
    }

    /** Sends a confirmation link to the new address. The change applies once that link is opened. */
    suspend fun changeEmail(current: String, newEmail: String): Result<Unit> = withContext(Dispatchers.IO) {
        runCatching {
            confirmPassword(current)
            val body = buildJsonObject { put("email", newEmail) }.toString().toByteArray()
            val r = http("PUT", "/auth/v1/user?redirect_to=" + URLEncoder.encode(CloudConfig.WEB_APP_URL, "UTF-8"), body, token = token())
            if (r.code !in 200..299) error(errorText(r))
        }
    }

    /**
     * Deletes the cloud account: photos first (Supabase won't delete a user who still owns files), then the user,
     * which removes their synced records and iPad reminder settings. Logs on this phone are kept.
     */
    suspend fun deleteAccount(current: String): Result<Unit> = withContext(Dispatchers.IO) {
        runCatching {
            pending?.cancel()
            mutex.withLock {
                confirmPassword(current)
                val uid = _state.value.userId
                var rounds = 0
                while (rounds++ < 50) {
                    val list = buildJsonObject { put("prefix", uid); put("limit", 1000); put("offset", 0) }.toString().toByteArray()
                    val r = http("POST", "/storage/v1/object/list/photos", list, token = token())
                    if (r.code !in 200..299) error(errorText(r))
                    val names = (json.parseToJsonElement(r.text) as? JsonArray).orEmpty()
                        .mapNotNull { ((it as? JsonObject)?.get("name") as? JsonPrimitive)?.contentOrNull }
                    if (names.isEmpty()) break
                    for (n in names) {
                        val d = http("DELETE", "/storage/v1/object/photos/$uid/${URLEncoder.encode(n, "UTF-8")}", token = token())
                        if (d.code !in 200..299 && d.code != 404) error(errorText(d))
                    }
                }
                val r = http("POST", "/rest/v1/rpc/delete_my_account", "{}".toByteArray(), token = token())
                if (r.code !in 200..299) error(errorText(r))
                save(CloudState())
            }
        }
    }

    private fun token(): String {
        var s = _state.value
        if (System.currentTimeMillis() > s.expiresAt - 60_000) {
            val body = buildJsonObject { put("refresh_token", s.refreshToken) }.toString().toByteArray()
            val r = http("POST", "/auth/v1/token?grant_type=refresh_token", body)
            if (r.code in 400..499) { signOut(); error("Signed out: please sign in again") }
            if (r.code !in 200..299) error(errorText(r))
            val n = sessionFrom(json.parseToJsonElement(r.text).jsonObject, s.email) ?: error("Unexpected refresh reply")
            s = _state.value.copy(accessToken = n.accessToken, refreshToken = n.refreshToken, expiresAt = n.expiresAt)
            save(s)
        }
        return s.accessToken
    }

    // ---------------- records ----------------

    private fun sha(s: String): String =
        MessageDigest.getInstance("SHA-256").digest(s.toByteArray()).take(12).joinToString("") { "%02x".format(it) }

    private fun hash(e: JsonElement) = sha(e.toString())

    private fun sharedSettings(s: Settings): JsonObject =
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

    private fun isDefaultSettings(o: JsonObject) =
        o.all { (k, v) -> k in DEVICE_SETTINGS || !defaultShared.containsKey(k) || sameValue(v, defaultShared[k]) }

    private fun toRecords(d: AppData): Map<String, JsonElement> {
        val m = LinkedHashMap<String, JsonElement>()
        m["settings/main"] = sharedSettings(d.settings)
        d.zones.forEach { m["zone/${it.id}"] = json.encodeToJsonElement(it) }
        d.products.forEach { m["product/${it.id}"] = json.encodeToJsonElement(it) }
        d.primo.forEach { m["primo/${it.id}"] = json.encodeToJsonElement(it) }
        d.mows.forEach { m["mow/${it.id}"] = json.encodeToJsonElement(it) }
        d.inputs.forEach { m["input/${it.id}"] = json.encodeToJsonElement(it) }
        d.water.forEach { m["water/${it.id}"] = json.encodeToJsonElement(it) }
        return m
    }

    private fun idOf(id: String) = id.toLongOrNull() ?: id.toDoubleOrNull()?.toLong() ?: 0L

    private fun apply(d: AppData, kind: String, id: String, data: JsonElement, deleted: Boolean): AppData {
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
            else -> d
        }
    }

    // ---------------- sync ----------------

    suspend fun sync(): Result<Unit> = withContext(Dispatchers.IO) {
        if (!ready || !CloudConfig.configured || !_state.value.signedIn) return@withContext Result.success(Unit)
        mutex.withLock {
            _busy.value = true
            try {
                syncOnce()
                save(_state.value.copy(lastSync = System.currentTimeMillis(), lastError = null))
                Result.success(Unit)
            } catch (e: Exception) {
                save(_state.value.copy(lastError = e.message ?: e.javaClass.simpleName))
                Result.failure(e)
            } finally {
                _busy.value = false
            }
        }
    }

    private fun syncOnce() {
        val tok = token()
        val st = _state.value
        val uid = st.userId
        val first = st.cursor == null
        val snap = HashMap(st.snap)
        var maxTs = st.cursor

        // 1. pull
        val since = st.cursor?.let { java.time.Instant.parse(normaliseTs(it)).minusSeconds(5).toString() }
        var offset = 0
        val pulled = ArrayList<JsonObject>()
        while (true) {
            var q = "/rest/v1/records?select=kind,id,data,deleted,updated_at&order=updated_at.asc&offset=$offset&limit=1000"
            if (since != null) q += "&updated_at=gt.${URLEncoder.encode(since, "UTF-8")}"
            val r = http("GET", q, token = tok)
            if (r.code !in 200..299) error(errorText(r))
            val rows = json.parseToJsonElement(r.text) as JsonArray
            rows.forEach { pulled += it.jsonObject }
            if (rows.size < 1000) break
            offset += 1000
        }
        if (pulled.isNotEmpty()) {
            applying = true
            try {
                Repo.update { start ->
                    var d = start
                    for (row in pulled) {
                        val kind = row["kind"]!!.jsonPrimitive.content
                        val id = row["id"]!!.jsonPrimitive.content
                        val ts = row["updated_at"]!!.jsonPrimitive.content
                        val deleted = (row["deleted"] as? JsonPrimitive)?.booleanOrNull ?: false
                        val data = row["data"] ?: JsonNull
                        if (maxTs == null || ts > maxTs!!) maxTs = ts
                        val key = "$kind/$id"
                        val local = toRecords(d)[key]
                        val lh = local?.let { hash(it) }
                        if (first) {
                            if (kind == "settings" && !deleted && data is JsonObject && isDefaultSettings(data) &&
                                !isDefaultSettings(sharedSettings(d.settings))) continue
                        } else if (lh != snap[key]) continue // edited on this phone since last sync: ours wins
                        d = runCatching { apply(d, kind, id, data, deleted) }.getOrDefault(d)
                        val after = toRecords(d)[key]
                        if (after == null) snap.remove(key) else snap[key] = hash(after)
                    }
                    d
                }
            } finally {
                applying = false
            }
        }

        // 2. push local changes
        val recs = toRecords(Repo.data.value)
        val rows = ArrayList<JsonObject>()
        for ((key, v) in recs) {
            if (key == "settings/main" && first && snap[key] == null && isDefaultSettings(v.jsonObject)) continue
            if (hash(v) != snap[key]) rows += row(uid, key, v, false)
        }
        for (key in snap.keys) if (key !in recs) rows += row(uid, key, JsonObject(emptyMap()), true)
        rows.chunked(500).forEach { chunk ->
            val body = JsonArray(chunk).toString().toByteArray()
            val r = http("POST", "/rest/v1/records?on_conflict=user_id,kind,id", body, tok,
                headers = mapOf("Prefer" to "resolution=merge-duplicates,return=minimal"))
            if (r.code !in 200..299) error(errorText(r))
        }
        for (r in rows) {
            val key = "${r["kind"]!!.jsonPrimitive.content}/${r["id"]!!.jsonPrimitive.content}"
            if ((r["deleted"] as JsonPrimitive).booleanOrNull == true) snap.remove(key) else snap[key] = hash(r["data"]!!)
        }
        save(_state.value.copy(cursor = maxTs ?: _state.value.cursor ?: "1970-01-01T00:00:00Z", snap = snap))

        // 3. photos: upload ones taken here, download ones taken on the iPad
        val uploaded = HashSet(_state.value.uploaded)
        val referenced = Storage.referencedPhotos(Repo.data.value)
        for (name in referenced) {
            val f = Storage.photoFile(appCtx, name)
            val path = "/storage/v1/object/photos/$uid/${URLEncoder.encode(name, "UTF-8")}"
            if (f.exists()) {
                if (name in uploaded) continue
                val r = http("POST", path, f.readBytes(), tok, contentType = "image/jpeg", headers = mapOf("x-upsert" to "true"))
                if (r.code in 200..299) uploaded += name
            } else {
                val r = http("GET", "/storage/v1/object/authenticated/photos/$uid/${URLEncoder.encode(name, "UTF-8")}", token = tok)
                if (r.code in 200..299 && r.body.isNotEmpty()) {
                    val tmp = File(f.parentFile, f.name + ".tmp")
                    tmp.writeBytes(r.body)
                    tmp.renameTo(f)
                    uploaded += name
                }
            }
        }
        save(_state.value.copy(uploaded = uploaded.intersect(referenced)))
    }

    private fun row(uid: String, key: String, data: JsonElement, deleted: Boolean): JsonObject {
        val i = key.indexOf('/')
        return buildJsonObject {
            put("user_id", uid); put("kind", key.substring(0, i)); put("id", key.substring(i + 1))
            put("data", data); put("deleted", deleted)
        }
    }

    /** PostgREST returns e.g. "2026-12-05T06:01:02.123456+00:00"; Instant.parse needs "Z" or an offset it accepts. */
    private fun normaliseTs(ts: String): String = runCatching { java.time.OffsetDateTime.parse(ts).toInstant().toString() }
        .getOrDefault("1970-01-01T00:00:00Z")
}
