package com.turfgdd.app.data

import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import java.io.File

/**
 * Another account signing in on this phone. The first account's logs are put aside in a file, with its sync notes, for
 * when it signs in again, so they never upload to the new one. Same as switchAccount in web/js/sync.js.
 */
object Accounts {
    @Serializable data class Kept(val data: AppData, val state: CloudState)

    private fun file(dir: File, uid: String) = File(dir, "account-${uid.filter { it.isLetterOrDigit() || it == '-' }}.json")
    private fun read(f: File): Kept? = runCatching { if (f.exists()) Repo.json.decodeFromString<Kept>(f.readText()) else null }.getOrNull()

    /** Puts [data] and [old] aside and returns what [new] starts with. Settings that belong to the phone stay. */
    fun switch(dir: File, old: CloudState, data: AppData, new: CloudState): Kept {
        val f = file(dir, old.userId)
        val tmp = File(dir, f.name + ".tmp")
        tmp.writeText(Repo.json.encodeToString(Kept(data, old.copy(accessToken = "", refreshToken = "", expiresAt = 0))))
        if (!tmp.renameTo(f)) { f.delete(); check(tmp.renameTo(f)) { "Couldn't put the other account's logs aside" } }
        val kept = read(file(dir, new.userId))
        val s = data.settings
        val next = kept?.data ?: AppData()
        val state = kept?.state?.copy(email = new.email, accessToken = new.accessToken, refreshToken = new.refreshToken, expiresAt = new.expiresAt, lastError = null) ?: new
        return Kept(next.copy(settings = next.settings.copy(themeMode = s.themeMode, dynamicColor = s.dynamicColor, autoBackup = s.autoBackup,
            backupTreeUri = s.backupTreeUri, lastAutoBackup = s.lastAutoBackup)), state)
    }

    /** The account is in use again, so its logs are no longer put aside. */
    fun used(dir: File, uid: String) { file(dir, uid).delete() }

    /** Photos in logs that are put aside, which must not be cleaned up. */
    fun photos(dir: File): Set<String> = dir.listFiles { x -> x.name.startsWith("account-") && x.name.endsWith(".json") }.orEmpty()
        .flatMap { f -> read(f)?.let { Storage.referencedPhotos(it.data) }.orEmpty() }.toSet()
}
