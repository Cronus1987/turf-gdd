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
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.encodeToJsonElement
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.longOrNull
import kotlinx.serialization.json.put
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

/**
 * Supabase project shared with the iPad web app (web/js/config.js). Both values are public by design:
 * data is protected by login and row-level security (supabase/setup.sql).
 */
object CloudConfig {
    const val URL = "https://hrzlvzqbbakltzvexzlu.supabase.co"
    const val KEY = "sb_publishable_jcWJQTljJZSruf4wX7_-ew_CKyfLj1_"
    /** The iPad web app. Password reset and email change links open here (it must be in Supabase's redirect URLs). */
    const val WEB_APP_URL = "https://turf-pilot.turfpilot.workers.dev/"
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
    /** What the app version of the last sync synced ([Records.SCHEMA]), and the settings as last synced. */
    val schema: String = "",
    val syncedSettings: JsonObject? = null,
    /** Settings uploaded without an answer, so nobody knows whether they got there. */
    val sent: JsonObject? = null,
    val uploaded: Set<String> = emptySet(),
    /** Photos in the cloud that no log uses any more, and when that was first seen. */
    val gone: Map<String, Long> = emptyMap(),
    val lastSync: Long = 0,
    val lastError: String? = null,
) {
    val signedIn: Boolean get() = refreshToken.isNotEmpty()

    /** Before an upload: until the answer comes, the records in it stay marked as edited here ("" matches nothing), deleted ones too. */
    fun sending(snap: Map<String, String>, changes: Map<String, JsonElement?>) =
        copy(snap = snap + (changes.keys - "settings/main").associateWith { "" }, sent = changes["settings/main"] as? JsonObject ?: sent)
    /** After an upload that worked. */
    fun answered(snap: Map<String, String>, changes: Map<String, JsonElement?>, settings: JsonObject?, maxTs: String?) =
        copy(cursor = maxTs ?: cursor ?: "1970-01-01T00:00:00Z", schema = Records.SCHEMA, sent = null, syncedSettings = changes["settings/main"] as? JsonObject ?: settings,
            snap = (snap - changes.filterValues { it == null }.keys) + changes.mapNotNull { (k, v) -> v?.let { k to Records.hash(it) } })

    /**
     * For when the phone starts with no logs (its file was missing or couldn't be read). Without this, sync would take
     * every record it knows as deleted here and delete it from the account. Starting over downloads them all instead.
     */
    fun startOver(): CloudState = copy(cursor = null, snap = emptyMap(), schema = "", syncedSettings = null, sent = null)
}

/** The shared product library as last downloaded (kept on the phone so it works offline). */
@Serializable
data class LibraryState(
    val items: List<Product> = emptyList(),
    /** This account can publish the library. */
    val owner: Boolean = false,
    val at: Long = 0,
    val error: String? = null,
)

/**
 * Login and two-way sync with Supabase. Each log entry, product, zone and the shared settings is one row in the
 * "records" table (kind, id, data). Same format as the web app (web/js/records.js and sync.js); the merging itself is in [Records].
 */
object Cloud {
    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true; coerceInputValues = true; isLenient = true }

    private lateinit var file: File
    private lateinit var libFile: File
    private val _library = MutableStateFlow(LibraryState())
    /** Shared product library: everyone signed in can read it, only the owner can publish (supabase/setup.sql). */
    val library: StateFlow<LibraryState> = _library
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
        if (Repo.startedBlank && _state.value.snap.isNotEmpty()) save(_state.value.startOver())
        libFile = File(appCtx.filesDir, "library.json")
        runCatching { if (libFile.exists()) _library.value = json.decodeFromString<LibraryState>(libFile.readText()) }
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
        if (old.userId != s.userId) _library.value = _library.value.copy(owner = false, at = 0)
        // Another account's logs are on this phone: put them aside, so they don't upload to this one.
        if (old.userId.isNotEmpty() && old.userId != s.userId) {
            val n = Accounts.switch(appCtx.filesDir, old, Repo.data.value, s)
            // If the app is closed half way, the first account must not take the empty lawn for deletions.
            save(old.startOver().copy(accessToken = "", refreshToken = "", expiresAt = 0))
            Repo.update { n.data }
            save(n.state)
            Accounts.used(appCtx.filesDir, s.userId)
            return
        }
        // Same account as before on this phone: keep sync progress. First account: its logs here upload to it.
        save(if (old.userId == s.userId) old.copy(email = s.email, accessToken = s.accessToken, refreshToken = s.refreshToken,
            expiresAt = s.expiresAt, lastError = null) else s)
    }

    suspend fun signIn(email: String, password: String): Result<Unit> = withContext(Dispatchers.IO) {
        runCatching {
            val body = buildJsonObject { put("email", email); put("password", password) }.toString().toByteArray()
            val r = http("POST", "/auth/v1/token?grant_type=password", body)
            if (r.code !in 200..299) error(errorText(r))
            val s = sessionFrom(json.parseToJsonElement(r.text).jsonObject, email) ?: error("Unexpected sign-in reply")
            mutex.withLock { startSession(s) } // not while the last account's sync is still finishing
        }.onSuccess { syncSoon(0) }
    }

    /** Returns true when signed in straight away, false when Supabase sent a confirmation email first. */
    suspend fun signUp(email: String, password: String): Result<Boolean> = withContext(Dispatchers.IO) {
        runCatching {
            val body = buildJsonObject { put("email", email); put("password", password) }.toString().toByteArray()
            val r = http("POST", "/auth/v1/signup", body)
            if (r.code !in 200..299) error(errorText(r))
            val s = sessionFrom(json.parseToJsonElement(r.text).jsonObject, email)
            if (s != null) { mutex.withLock { startSession(s) }; syncSoon(0); true } else false
        }
    }

    fun signOut() {
        pending?.cancel()
        _library.value = _library.value.copy(owner = false, at = 0)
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

    /** Whether the server refused the sign-in itself. A busy or slow server (408, 429, 5xx) is tried again at the next sync. */
    internal fun signedOutBy(code: Int) = code == 400 || code == 401 || code == 403

    private fun token(): String {
        var s = _state.value
        if (System.currentTimeMillis() > s.expiresAt - 60_000) {
            val body = buildJsonObject { put("refresh_token", s.refreshToken) }.toString().toByteArray()
            val r = http("POST", "/auth/v1/token?grant_type=refresh_token", body)
            if (signedOutBy(r.code)) { signOut(); error("Signed out: please sign in again") }
            if (r.code !in 200..299) error(errorText(r))
            val n = sessionFrom(json.parseToJsonElement(r.text).jsonObject, s.email) ?: error("Unexpected refresh reply")
            s = _state.value.copy(accessToken = n.accessToken, refreshToken = n.refreshToken, expiresAt = n.expiresAt)
            save(s)
        }
        return s.accessToken
    }

    // ---------------- sync ----------------

    suspend fun sync(): Result<Unit> = withContext(Dispatchers.IO) {
        if (!ready || !CloudConfig.configured || !_state.value.signedIn) return@withContext Result.success(Unit)
        mutex.withLock {
            _busy.value = true
            try {
                syncOnce()
                save(_state.value.copy(lastSync = System.currentTimeMillis(), lastError = null))
                refreshLibrary(force = false)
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
        val upgraded = !first && st.schema != Records.SCHEMA
        var snap = st.snap
        var maxTs = st.cursor
        var settings = st.syncedSettings
        var sent = st.sent

        // 1. pull. After an update that syncs new things, read everything again: the old version skipped those records.
        val since = st.cursor?.takeIf { !upgraded }?.let { java.time.Instant.parse(normaliseTs(it)).minusSeconds(5).toString() }
        // Each page starts at the time the last one ended (a row on the join comes twice, which is harmless). Counting rows
        // instead would skip one whenever a record is saved while this runs, because it moves to the end.
        var at = since
        var skip = 0
        val pulled = ArrayList<JsonObject>()
        while (true) {
            var q = "/rest/v1/records?select=kind,id,data,deleted,updated_at&order=updated_at.asc,kind.asc,id.asc&offset=$skip&limit=1000"
            if (at != null) q += "&updated_at=gte.${URLEncoder.encode(at, "UTF-8")}"
            val r = http("GET", q, token = tok)
            if (r.code !in 200..299) error(errorText(r))
            val rows = json.parseToJsonElement(r.text) as JsonArray
            rows.forEach { pulled += it.jsonObject }
            if (rows.size < 1000) break
            val end = rows.last().jsonObject.getValue("updated_at").jsonPrimitive.content
            skip = if (end == at) skip + 1000 else 0 // a whole page saved at the same moment
            at = end
        }
        if (pulled.isNotEmpty()) {
            applying = true
            try {
                Repo.update { start ->
                    val m = Records.merge(start, pulled, st.snap, st.cursor, first, upgraded, st.syncedSettings, st.sent)
                    snap = m.snap; maxTs = m.maxTs; settings = m.settings; sent = m.sent
                    m.data
                }
            } finally {
                applying = false
            }
        }

        // Keep the notes now. If the upload below fails and the app is closed, what just came down must not look edited here.
        if (maxTs != null) save(_state.value.copy(cursor = maxTs, snap = snap, schema = Records.SCHEMA, syncedSettings = settings, sent = sent))

        // 2. push local changes
        val changes = Records.changes(Repo.data.value, snap, first)
        val rows = changes.map { (key, v) -> row(uid, key, v ?: JsonObject(emptyMap()), deleted = v == null) }
        if (rows.isNotEmpty()) save(_state.value.sending(snap, changes))
        rows.chunked(500).forEach { chunk ->
            val body = JsonArray(chunk).toString().toByteArray()
            val r = http("POST", "/rest/v1/records?on_conflict=user_id,kind,id", body, tok,
                headers = mapOf("Prefer" to "resolution=merge-duplicates,return=minimal"))
            if (r.code !in 200..299) error(errorText(r))
        }
        save(_state.value.answered(snap, changes, settings, maxTs))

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
        // Delete ones no log has used for a week.
        val now = System.currentTimeMillis()
        val gone = HashMap(Records.unusedPhotos(uploaded, _state.value.gone, referenced, now))
        for (name in Records.photosToDrop(gone, now)) {
            val r = http("DELETE", "/storage/v1/object/photos/$uid/${URLEncoder.encode(name, "UTF-8")}", token = tok)
            if (r.code in 200..299 || r.code == 400 || r.code == 404) { uploaded -= name; gone -= name } // 400 or 404 = another device did it
        }
        save(_state.value.copy(uploaded = uploaded, gone = gone))
    }

    // ---------------- shared product library ----------------

    private fun saveLibrary(s: LibraryState) {
        _library.value = s
        runCatching {
            val tmp = File(libFile.parentFile, libFile.name + ".tmp")
            tmp.writeText(json.encodeToString(s))
            if (!tmp.renameTo(libFile)) { libFile.delete(); tmp.renameTo(libFile) }
        }
    }

    /** Downloads the library, at most every 10 minutes unless forced. A failure is noted, not thrown. */
    private fun refreshLibrary(force: Boolean) {
        val old = _library.value
        if (!force && System.currentTimeMillis() - old.at < 10 * 60_000) return
        try {
            val tok = token()
            val items = ArrayList<Product>()
            var offset = 0
            while (true) {
                val r = http("GET", "/rest/v1/library_products?select=id,data&order=id.asc&offset=$offset&limit=1000", token = tok)
                if (r.code !in 200..299) error(errorText(r))
                val rows = json.parseToJsonElement(r.text) as JsonArray
                rows.forEach { row ->
                    val data = row.jsonObject["data"] ?: return@forEach
                    runCatching { json.decodeFromJsonElement<Product>(data) }.getOrNull()
                        ?.takeIf { it.name.isNotBlank() }
                        ?.let { items += it.shared() }
                }
                if (rows.size < 1000) break
                offset += 1000
            }
            val o = http("POST", "/rest/v1/rpc/is_library_owner", "{}".toByteArray(), token = tok)
            val owner = o.code in 200..299 && o.text.trim() == "true"
            saveLibrary(LibraryState(items, owner, System.currentTimeMillis(), null))
        } catch (e: Exception) {
            _library.value = old.copy(error = e.message ?: e.javaClass.simpleName)
        }
    }

    /** Settings > Sync now: fetch the library straight away. */
    suspend fun reloadLibrary() = withContext(Dispatchers.IO) {
        if (ready && CloudConfig.configured && _state.value.signedIn) mutex.withLock { refreshLibrary(force = true) }
    }

    /** Owner only: replaces the shared library with these products. Returns how many it now holds. */
    suspend fun publishLibrary(products: List<Product>): Result<Int> = withContext(Dispatchers.IO) {
        runCatching {
            mutex.withLock {
                val items = JsonArray(products.filter { it.name.isNotBlank() }.map { p ->
                    JsonObject(json.encodeToJsonElement(p.shared()).jsonObject.filterKeys { it !in setOf("libraryId", "libraryRate", "libraryRateUnit") })
                })
                val body = buildJsonObject { put("items", items) }.toString().toByteArray()
                val r = http("POST", "/rest/v1/rpc/publish_library", body, token = token())
                if (r.code !in 200..299) error(errorText(r))
                refreshLibrary(force = true)
                r.text.trim().toIntOrNull() ?: _library.value.items.size
            }
        }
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

/** What to fix in each box of the sign-in card; null for a box that is fine. */
data class SignInProblems(val email: String?, val password: String?)

/** What to fix before signing in or creating an account, or null when it can go ahead. Same as signInProblems in web/js/ui.js. */
fun signInProblems(email: String, password: String, create: Boolean): SignInProblems? {
    val e = email.trim()
    val badEmail = when {
        e.isEmpty() -> "Enter your email address."
        !Regex("[^\\s@]+@[^\\s@]+").matches(e) -> "Check the email address. It should look like name@example.com."
        else -> null
    }
    val badPassword = when {
        password.isEmpty() -> if (create) "Choose a password with at least 6 characters." else "Enter your password."
        password.length < 6 -> "The password needs at least 6 characters."
        else -> null
    }
    return if (badEmail == null && badPassword == null) null else SignInProblems(badEmail, badPassword)
}
