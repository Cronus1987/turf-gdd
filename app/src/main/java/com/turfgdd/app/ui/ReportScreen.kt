package com.turfgdd.app.ui

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color as AColor
import android.graphics.pdf.PdfRenderer
import android.os.ParcelFileDescriptor
import android.widget.Toast
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.TableChart
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.activity.compose.BackHandler
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.core.graphics.drawable.toBitmap
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.turfgdd.app.R
import com.turfgdd.app.data.*
import com.turfgdd.app.report.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File
import java.time.LocalDate

/** Builds the report PDF in the app's cache and returns the file. */
private fun makeReport(ctx: Context, all: AppData, wx: WeatherCache?, o: ReportOptions, library: List<Product>): Pair<File, Int> {
    val model = ReportModel(all, wx, o, LocalDate.now(), library)
    val logo = runCatching { ContextCompat.getDrawable(ctx, R.mipmap.ic_launcher)?.toBitmap(192, 192) }.getOrNull()
    val photos = if (o.on("photos") && o.layout != "onepage") model.photoList().onEach { it.bmp = Storage.loadThumb(ctx, it.name, 900) } else emptyList()
    val doc = layoutReport(model, logo, photos)
    val dir = File(ctx.cacheDir, "reports").apply { mkdirs() }
    dir.listFiles()?.forEach { it.delete() }
    val f = File(dir, "Turf Pilot report ${model.from} to ${model.to}.pdf")
    f.outputStream().use { doc.writePdf(it) }
    return f to doc.pages.size
}

/** Writes the ticked CSV files to the app's cache and opens the share sheet with all of them. */
private fun exportCsv(ctx: Context, all: AppData, wx: WeatherCache?, o: ReportOptions, library: List<Product>): List<File> {
    val model = ReportModel(all, wx, o, LocalDate.now(), library)
    val dir = File(ctx.cacheDir, "reports/csv").apply { mkdirs() }
    dir.listFiles()?.forEach { it.delete() }
    return buildCsv(model, CSV_FILES.associate { it.id to o.csvOn(it.id) }, library).map { (name, text) -> File(dir, name).apply { writeText(text) } }
}

private fun shareCsv(ctx: Context, files: List<File>, title: String) {
    val uris = ArrayList(files.map { FileProvider.getUriForFile(ctx, ctx.packageName + ".files", it) })
    val send = if (uris.size == 1) Intent(Intent.ACTION_SEND).apply { putExtra(Intent.EXTRA_STREAM, uris[0]) }
    else Intent(Intent.ACTION_SEND_MULTIPLE).apply { putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris) }
    send.type = "text/csv"
    send.putExtra(Intent.EXTRA_SUBJECT, title.ifBlank { "Lawn records" })
    send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    ctx.startActivity(Intent.createChooser(send, "Share CSV"))
}

private fun sharePdf(ctx: Context, f: File, title: String) {
    val uri = FileProvider.getUriForFile(ctx, ctx.packageName + ".files", f)
    val send = Intent(Intent.ACTION_SEND).apply {
        type = "application/pdf"
        putExtra(Intent.EXTRA_STREAM, uri)
        putExtra(Intent.EXTRA_SUBJECT, title)
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }
    ctx.startActivity(Intent.createChooser(send, "Share report"))
}

/** Pages of a PDF as bitmaps, for the preview. */
private fun renderPages(f: File, widthPx: Int): List<Bitmap> {
    val out = ArrayList<Bitmap>()
    ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY).use { fd ->
        PdfRenderer(fd).use { r ->
            for (i in 0 until r.pageCount) r.openPage(i).use { p ->
                val b = Bitmap.createBitmap(widthPx, (widthPx * p.height.toFloat() / p.width).toInt(), Bitmap.Config.ARGB_8888)
                b.eraseColor(AColor.WHITE)
                p.render(b, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                out += b
            }
        }
    }
    return out
}

/** The green "Create report" row at the top of Logs. */
@Composable
fun ReportButton(onClick: () -> Unit) {
    Surface(onClick = onClick, shape = RoundedCornerShape(16.dp), color = MaterialTheme.colorScheme.primaryContainer,
        contentColor = MaterialTheme.colorScheme.onPrimaryContainer, modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 6.dp)) {
        Row(Modifier.padding(horizontal = 16.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Filled.Description, null)
            Spacer(Modifier.width(10.dp))
            Text("Create report", style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
            Text("Share a PDF ›", style = MaterialTheme.typography.labelMedium)
        }
    }
}

@Composable
private fun Group(title: String?, content: @Composable ColumnScope.() -> Unit) {
    Surface(shape = RoundedCornerShape(18.dp), color = MaterialTheme.colorScheme.surfaceContainerLow, modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            title?.let { Text(it, style = MaterialTheme.typography.titleSmall) }
            content()
        }
    }
}

@Composable
private fun SwitchRow(title: String, sub: String?, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(Modifier.fillMaxWidth().clickable { onChange(!checked) }.padding(vertical = 2.dp), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.bodyLarge)
            sub?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant) }
        }
        Spacer(Modifier.width(8.dp))
        Switch(checked, onChange)
    }
}

/**
 * Full-screen layer drawn over the app instead of a Dialog. A full-width Dialog window
 * can run taller than the screen on some phones, which pushed the button bar off the bottom.
 */
@Composable
private fun FullScreen(onBack: () -> Unit, content: @Composable () -> Unit) {
    BackHandler(onBack = onBack)
    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) { content() }
}

/** Create report: dates, areas, sections and look, then Preview or Share PDF. */
@Composable
fun ReportDialog(all: AppData, zoneId: Long, onDismiss: () -> Unit) {
    val ctx = LocalContext.current
    val wx by Repo.weather.collectAsStateWithLifecycle()
    val library by Cloud.library.collectAsStateWithLifecycle()
    val today = LocalDate.now()
    val lat = all.settings.latitude
    var o by remember { mutableStateOf(ReportOptions.load(ctx, today, lat).copy(zone = zoneId)) }
    fun set(n: ReportOptions) { o = n; ReportOptions.save(ctx, n) }
    var busy by remember { mutableStateOf(false) }
    var preview by remember { mutableStateOf<Pair<File, Int>?>(null) }
    val scope = rememberCoroutineScope()
    val bad = o.toDate.isBefore(o.fromDate)
    fun run(share: Boolean) {
        busy = true
        scope.launch {
            val r = runCatching { withContext(Dispatchers.Default) { makeReport(ctx, all, wx, o, library.items) } }
            busy = false
            r.onSuccess { if (share) sharePdf(ctx, it.first, o.title) else preview = it }
                .onFailure { Toast.makeText(ctx, "Couldn't make the report: ${it.message ?: it.javaClass.simpleName}", Toast.LENGTH_LONG).show() }
        }
    }
    fun csv() {
        busy = true
        scope.launch {
            val r = runCatching { withContext(Dispatchers.IO) { exportCsv(ctx, all, wx, o, library.items) } }
            busy = false
            r.onSuccess { shareCsv(ctx, it, o.title) }
                .onFailure { Toast.makeText(ctx, "Couldn't export: ${it.message ?: it.javaClass.simpleName}", Toast.LENGTH_LONG).show() }
        }
    }
    preview?.let { (f, n) -> ReportPreview(f, n, o.title, onClose = { preview = null }); return }

    FullScreen(onBack = onDismiss) {
        Scaffold(
            topBar = {
                TopAppBar(title = { Text("Create report") }, navigationIcon = { IconButton(onClick = onDismiss) { Icon(Icons.Filled.Close, "Close") } },
                    actions = { TextButton(onClick = { run(false) }, enabled = !busy && !bad, modifier = Modifier.padding(end = 4.dp)) { Text("Preview") } })
            },
            bottomBar = {
                Surface(color = MaterialTheme.colorScheme.surfaceContainer) {
                    Row(Modifier.fillMaxWidth().navigationBarsPadding().padding(16.dp, 10.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        FilledTonalButton(onClick = { run(false) }, enabled = !busy && !bad, modifier = Modifier.weight(1f)) { Text("Preview") }
                        Button(onClick = { run(true) }, enabled = !busy && !bad, modifier = Modifier.weight(1f)) {
                            if (busy) CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp, color = MaterialTheme.colorScheme.onPrimary)
                            else Icon(Icons.Filled.Share, null, Modifier.size(18.dp))
                            Spacer(Modifier.width(6.dp)); Text("Share PDF")
                        }
                    }
                }
            },
        ) { pad ->
            Column(Modifier.padding(pad).fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp, 8.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Group("Dates") {
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        PRESETS.forEach { (id, l) -> FilterChip(selected = o.preset == id, onClick = { set(o.withPreset(id, today, lat)) }, label = { Text(l) }) }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        DateField("From", o.fromDate, { set(o.copy(from = it.toString(), preset = "custom")) }, Modifier.weight(1f))
                        DateField("To", o.toDate, { set(o.copy(to = it.toString(), preset = "custom")) }, Modifier.weight(1f))
                    }
                    if (bad) Text("The end date is before the start date.", color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
                    else if (o.preset == "season") Text("This season = growing season since 1 ${if (lat < 0) "Sep" else "Mar"}.", style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant)
                    SwitchRow("Compare with same dates last year", "Totals and weather show the change from last year", o.compare) { set(o.copy(compare = it)) }
                }
                if (all.multiZone) Group("Areas") {
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(selected = o.zone == ALL_ZONES, onClick = { set(o.copy(zone = ALL_ZONES)) }, label = { Text("All areas") })
                        all.zoneList().forEachIndexed { i, z ->
                            FilterChip(selected = o.zone == z.id, onClick = { set(o.copy(zone = z.id)) }, label = { Text("${z.name} · ${num(z.areaM2, 0)} m²") },
                                leadingIcon = { Box(Modifier.size(8.dp).clip(CircleShape).background(ZoneColors[i % ZoneColors.size])) })
                        }
                    }
                    if (o.zone == ALL_ZONES) SwitchRow("Break down by area", "Totals for each area in nitrogen, mowing and irrigation", o.breakdown) { set(o.copy(breakdown = it)) }
                }
                Group(null) {
                    val n = SECTIONS.count { o.on(it.id) }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("Sections ($n of ${SECTIONS.size})", style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                        TextButton(onClick = { set(o.copy(sections = SECTIONS.associate { it.id to (n < SECTIONS.size) })) }) { Text(if (n < SECTIONS.size) "Select all" else "Clear all") }
                    }
                    SECTIONS.forEach { s -> SwitchRow(s.label, s.sub, o.on(s.id)) { v -> set(o.copy(sections = o.sections + (s.id to v))) } }
                }
                Group("Look") {
                    SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                        LAYOUTS.forEachIndexed { i, (id, l) ->
                            SegmentedButton(selected = o.layout == id, onClick = { set(o.copy(layout = id)) }, shape = SegmentedButtonDefaults.itemShape(i, LAYOUTS.size)) { Text(l) }
                        }
                    }
                    Text(when (o.layout) { "detailed" -> "Charts and tables."; "onepage" -> "Headline numbers, highlights and what's coming up on one page."; else -> "Tables without charts." },
                        style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    OutlinedTextField(o.title, { set(o.copy(title = it)) }, label = { Text("Report title") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(o.preparedBy, { set(o.copy(preparedBy = it)) }, label = { Text("Prepared by (optional)") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(o.preparedFor, { set(o.copy(preparedFor = it)) }, label = { Text("Prepared for (optional)") }, placeholder = { Text("e.g. client or property name") },
                        singleLine = true, modifier = Modifier.fillMaxWidth())
                }
                Group("Spreadsheet (CSV) files") {
                    Text("Export CSV uses the dates and area above. Each ticked item is its own file for Excel, Numbers or Google Sheets.",
                        style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    CSV_FILES.forEach { f -> SwitchRow(f.label, f.sub, o.csvOn(f.id)) { v -> set(o.copy(csv = o.csv + (f.id to v))) } }
                    OutlinedButton(onClick = { csv() }, enabled = !busy && !bad && CSV_FILES.any { o.csvOn(it.id) }, modifier = Modifier.fillMaxWidth()) {
                        Icon(Icons.Filled.TableChart, null, Modifier.size(18.dp)); Spacer(Modifier.width(6.dp)); Text("Export CSV")
                    }
                }
                Spacer(Modifier.height(8.dp))
            }
        }
    }
}

@Composable
private fun ReportPreview(f: File, pageCount: Int, title: String, onClose: () -> Unit) {
    val ctx = LocalContext.current
    val pages by produceState<List<Bitmap>?>(null, f) { value = withContext(Dispatchers.IO) { runCatching { renderPages(f, 1240) }.getOrDefault(emptyList()) } }
    FullScreen(onBack = onClose) {
        Scaffold(
            topBar = {
                TopAppBar(
                    title = { Column { Text(title.ifBlank { "Lawn report" }, maxLines = 1); Text("$pageCount page${if (pageCount == 1) "" else "s"} · ${f.length() / 1024} KB PDF", style = MaterialTheme.typography.labelMedium) } },
                    navigationIcon = { IconButton(onClick = onClose) { Icon(Icons.Filled.Close, "Close") } },
                    actions = { Button(onClick = { sharePdf(ctx, f, title) }, modifier = Modifier.padding(end = 8.dp)) { Icon(Icons.Filled.Share, null, Modifier.size(18.dp)); Spacer(Modifier.width(6.dp)); Text("Share") } },
                )
            },
            containerColor = Color(0xFF8C938A),
        ) { pad ->
            val list = pages
            if (list == null) Box(Modifier.padding(pad).fillMaxSize(), contentAlignment = Alignment.Center) { CircularProgressIndicator() }
            else LazyColumn(Modifier.padding(pad).fillMaxSize(), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp),
                horizontalAlignment = Alignment.CenterHorizontally) {
                items(list) { b -> Image(b.asImageBitmap(), null, Modifier.fillMaxWidth().widthIn(max = 820.dp).background(Color.White), contentScale = ContentScale.FillWidth) }
            }
        }
    }
}
