package com.turfgdd.app.data

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.net.Uri
import android.provider.DocumentsContract
import androidx.exifinterface.media.ExifInterface
import java.io.File
import java.io.InputStream
import java.io.OutputStream
import java.util.UUID
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream

/** Photos (stored as downsized JPEGs in app storage) and zip backups. */
object Storage {
    fun photoDir(ctx: Context) = File(ctx.filesDir, "photos").apply { mkdirs() }
    fun photoFile(ctx: Context, name: String) = File(photoDir(ctx), name)

    /** Copies an image into app storage, max 1600 px, respecting EXIF rotation. Returns the stored file name. */
    fun importPhoto(ctx: Context, uri: Uri): String? = runCatching {
        val cr = ctx.contentResolver
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        cr.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
        var sample = 1
        while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= 1600) sample *= 2
        var bmp = cr.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = sample }) }
            ?: return null
        val rot = runCatching {
            cr.openInputStream(uri)?.use { ExifInterface(it).rotationDegrees } ?: 0
        }.getOrDefault(0)
        if (rot != 0) bmp = Bitmap.createBitmap(bmp, 0, 0, bmp.width, bmp.height, Matrix().apply { postRotate(rot.toFloat()) }, true)
        val scale = 1600f / maxOf(bmp.width, bmp.height)
        if (scale < 1f) bmp = Bitmap.createScaledBitmap(bmp, (bmp.width * scale).toInt(), (bmp.height * scale).toInt(), true)
        val name = "p_${UUID.randomUUID()}.jpg"
        photoFile(ctx, name).outputStream().use { bmp.compress(Bitmap.CompressFormat.JPEG, 85, it) }
        name
    }.getOrNull()

    fun loadThumb(ctx: Context, name: String, maxPx: Int): Bitmap? = runCatching {
        val f = photoFile(ctx, name)
        if (!f.exists()) return null
        val b = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(f.path, b)
        var sample = 1
        while (maxOf(b.outWidth, b.outHeight) / (sample * 2) >= maxPx) sample *= 2
        BitmapFactory.decodeFile(f.path, BitmapFactory.Options().apply { inSampleSize = sample })
    }.getOrNull()

    fun referencedPhotos(d: AppData): Set<String> =
        (d.primo.flatMap { it.photos } + d.mows.flatMap { it.photos } + d.inputs.flatMap { it.photos } + d.water.flatMap { it.photos } + d.works.flatMap { it.photos }).toSet()

    /** Removes photo files no entry refers to (older than a day, so photos in an open dialog are safe). */
    fun cleanOrphans(ctx: Context, d: AppData) {
        val keep = referencedPhotos(d) + Accounts.photos(ctx.filesDir)
        photoDir(ctx).listFiles()?.forEach {
            if (it.name !in keep && System.currentTimeMillis() - it.lastModified() > 86_400_000) it.delete()
        }
    }

    // ---------- backup ----------

    fun writeBackup(ctx: Context, out: OutputStream) {
        ZipOutputStream(out.buffered()).use { zip ->
            zip.putNextEntry(ZipEntry("turf_data.json")); zip.write(Repo.exportJson().toByteArray()); zip.closeEntry()
            referencedPhotos(Repo.data.value).forEach { name ->
                val f = photoFile(ctx, name)
                if (f.exists()) { zip.putNextEntry(ZipEntry("photos/$name")); f.inputStream().use { it.copyTo(zip) }; zip.closeEntry() }
            }
        }
    }

    /** Restores from a .zip backup (with photos) or a plain .json backup. */
    fun restore(ctx: Context, bytes: ByteArray): Result<Unit> = runCatching {
        if (bytes.size > 2 && bytes[0] == 'P'.code.toByte() && bytes[1] == 'K'.code.toByte()) {
            var json: String? = null
            ZipInputStream(bytes.inputStream()).use { zip ->
                while (true) {
                    val e = zip.nextEntry ?: break
                    when {
                        e.name == "turf_data.json" -> json = zip.readBytes().decodeToString()
                        e.name.startsWith("photos/") && !e.isDirectory -> {
                            val name = File(e.name).name
                            if (name.matches(Regex("""[\w.\-]+"""))) photoFile(ctx, name).outputStream().use { zip.copyTo(it) }
                        }
                    }
                }
            }
            Repo.importJson(json ?: error("No data in backup")).getOrThrow()
        } else {
            Repo.importJson(bytes.decodeToString()).getOrThrow()
        }
    }

    /** What a backup holds, without restoring it. */
    fun readData(bytes: ByteArray): Result<AppData> = runCatching {
        var text: String? = if (bytes.size > 2 && bytes[0] == 'P'.code.toByte() && bytes[1] == 'K'.code.toByte()) null else bytes.decodeToString()
        if (text == null) ZipInputStream(bytes.inputStream()).use { zip ->
            while (text == null) { val e = zip.nextEntry ?: break; if (e.name == "turf_data.json") text = zip.readBytes().decodeToString() }
        }
        Repo.parse(text ?: error("No data in backup"))
    }

    fun readAll(input: InputStream): ByteArray = input.use { it.readBytes() }

    /** Writes a dated zip into the chosen backup folder and keeps the newest 4 automatic backups. */
    fun autoBackup(ctx: Context): Result<Unit> = runCatching {
        val tree = Uri.parse(Repo.settings.backupTreeUri.ifBlank { error("No backup folder chosen") })
        val cr = ctx.contentResolver
        val parent = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree))
        val name = "turf-gdd-auto-${java.time.LocalDate.now()}.zip"
        val doc = DocumentsContract.createDocument(cr, parent, "application/zip", name) ?: error("Couldn't create file")
        cr.openOutputStream(doc)?.use { writeBackup(ctx, it) } ?: error("Couldn't write file")
        // prune old automatic backups
        val children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree))
        val found = ArrayList<Pair<String, String>>()
        cr.query(children, arrayOf(DocumentsContract.Document.COLUMN_DOCUMENT_ID, DocumentsContract.Document.COLUMN_DISPLAY_NAME), null, null, null)?.use { c ->
            while (c.moveToNext()) {
                val n = c.getString(1) ?: continue
                if (n.startsWith("turf-gdd-auto-")) found += c.getString(0) to n
            }
        }
        found.sortedByDescending { it.second }.drop(4).forEach { (id, _) ->
            runCatching { DocumentsContract.deleteDocument(cr, DocumentsContract.buildDocumentUriUsingTree(tree, id)) }
        }
        Repo.update { it.copy(settings = it.settings.copy(lastAutoBackup = System.currentTimeMillis())) }
    }
}
