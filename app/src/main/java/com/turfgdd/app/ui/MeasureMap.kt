package com.turfgdd.app.ui

import android.Manifest
import android.graphics.BitmapFactory
import android.graphics.Paint
import android.graphics.Typeface
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material.icons.filled.Place
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.listSaver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.turfgdd.app.data.CloudConfig
import com.turfgdd.app.data.Places
import com.turfgdd.app.gdd.MapMath
import com.turfgdd.app.gdd.MapPhotos
import com.turfgdd.app.gdd.MapPoint
import com.turfgdd.app.gdd.MapView
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.net.HttpURLConnection
import java.net.URL
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.log2
import kotlin.math.roundToInt

private const val NEAR = 24.0 // finger reach for a corner, in dp
private const val KEEP = 300 // photos held at once, several screens' worth
private const val AREA = 14 // level of the tiles that share a deepest level
private const val LEAST = 12 // no point asking for photos wider than this
private const val USEFUL = 16 // houses can't be made out on photos wider than this

/** Loads photos and keeps them while the map is open. Where a level has none, the next one out is used. */
private class Photos(private val scope: CoroutineScope) {
    private data class Key(val z: Int, val x: Int, val y: Int) { fun up(n: Int) = Key(z - n, x shr n, y shr n) }
    private class Got(val image: ImageBitmap? = null, val none: Boolean = false)
    class Found(val image: ImageBitmap, val up: Int)

    private val got = LinkedHashMap<Key, Got>(64, 0.75f, true) // least recently looked at first
    private val wanted = LinkedHashSet<Key>()
    private val deepest = HashMap<Key, Int>()
    private var loading = 0
    /** Goes up when a photo arrives, so the map draws again. */
    var version by mutableIntStateOf(0)
        private set
    var failed by mutableStateOf(false)
        private set

    /** Levels to skip because a tile nearby (within about 2 km) had none that deep, so each one isn't asked for in turn. */
    private fun skip(k: Key) = if (k.z > AREA) (k.z - (deepest[k.up(k.z - AREA)] ?: k.z)).coerceAtLeast(0) else 0

    /** The best photo loaded for a tile and how many levels further out it is, or null. Notes what's missing. */
    fun find(z: Int, x: Int, y: Int): Found? {
        val k = Key(z, x, y)
        for (up in skip(k)..z - LEAST) {
            val t = got[k.up(up)]
            if (t?.image != null) return Found(t.image, up)
            if (t?.none == true) continue
            if (t == null) wanted += k.up(up)
            // While it loads, show any wider photo that is already here, but don't ask for one.
            return (up + 1..z - LEAST).firstNotNullOfOrNull { u -> got[k.up(u)]?.image?.let { Found(it, u) } }
        }
        return null
    }

    /** Whether a spot has no photo near enough to measure from. */
    fun isNone(z: Int, x: Int, y: Int) = z >= USEFUL && (skip(Key(z, x, y))..z - USEFUL).all { got[Key(z, x, y).up(it)]?.none == true }

    /** Loads what the last drawing wanted, six at a time, and drops the photos not looked at for longest. */
    fun pump() {
        val old = got.entries.iterator()
        while (got.size > KEEP && old.hasNext()) old.next().let { if (it.value.image != null || it.value.none) old.remove() }
        for (k in wanted) { if (loading >= 6) break; if (k !in got) load(k) }
        wanted.clear()
    }

    private fun load(k: Key) {
        got[k] = Got()
        loading++
        scope.launch {
            val r = runCatching { withContext(Dispatchers.IO) { fetch(k) } }
            loading--
            failed = r.isFailure
            r.onSuccess {
                got[k] = it
                if (it.none && k.z > AREA) k.up(k.z - AREA).let { a -> deepest[a] = minOf(k.z - 1, deepest[a] ?: k.z) }
            }.onFailure { delay(4000); got.remove(k) }
            version++
        }
    }

    private fun fetch(k: Key): Got {
        val c = URL(MapPhotos.url(k.z, k.x, k.y)).openConnection() as HttpURLConnection
        c.connectTimeout = 15_000
        c.readTimeout = 20_000
        c.setRequestProperty("User-Agent", "TurfPilot-Android/1.0")
        c.setRequestProperty("Referer", CloudConfig.WEB_APP_URL) // the key only works from the web app's address
        try {
            if (c.responseCode == 404) return Got(none = true)
            if (c.responseCode !in 200..299) throw RuntimeException("Photo error ${c.responseCode}")
            val b = c.inputStream.use { it.readBytes() }
            return Got(BitmapFactory.decodeByteArray(b, 0, b.size)?.asImageBitmap() ?: throw RuntimeException("Not a photo"))
        } finally {
            c.disconnect()
        }
    }
}

private val pointsSaver = listSaver<List<MapPoint>, Double>({ l -> l.flatMap { listOf(it.lat, it.lon) } }, { l -> l.chunked(2) { MapPoint(it[0], it[1]) } })
private val viewSaver = listSaver<MapView?, Double>({ v -> v?.let { listOf(it.x, it.y, it.zoom) } ?: emptyList() }, { l -> if (l.size == 3) MapView(l[0], l[1], l[2]) else null })

/** Opens the map. Hidden when the app was built without a photo key. */
@Composable
fun MeasureButton(onClick: () -> Unit) {
    if (MapPhotos.KEY.isNotEmpty()) FilledTonalButton(onClick = onClick, modifier = Modifier.fillMaxWidth()) {
        Icon(Icons.Filled.Place, null, Modifier.size(18.dp)); Spacer(Modifier.width(8.dp)); Text("Measure on the map")
    }
}

/**
 * Full-screen satellite map: tap each corner of a lawn to get its size. [place] = where to open the map, [corners] = the
 * outline from last time, [others] = outlines of other areas to show. The sums are in gdd/MapMath.kt.
 */
@Composable
fun MeasureMap(name: String, place: MapPoint, corners: List<MapPoint> = emptyList(), others: List<List<MapPoint>> = emptyList(),
    onUse: (Int, List<MapPoint>) -> Unit, onClose: () -> Unit) =
    Dialog(onDismissRequest = onClose, properties = DialogProperties(usePlatformDefaultWidth = false, dismissOnClickOutside = false, decorFitsSystemWindows = false)) {
        MeasureScreen(name, place, corners, others, onUse, onClose)
    }

@Composable
fun MeasureScreen(name: String, place: MapPoint, corners: List<MapPoint>, others: List<List<MapPoint>>, onUse: (Int, List<MapPoint>) -> Unit, onClose: () -> Unit) {
    val ctx = LocalContext.current
    val density = LocalDensity.current.density
    val scope = rememberCoroutineScope()
    val photos = remember { Photos(scope) }
    var pts by rememberSaveable(stateSaver = pointsSaver) { mutableStateOf(corners) }
    var past by remember { mutableStateOf(emptyList<List<MapPoint>>()) } // outlines to go back to with Undo
    var view by rememberSaveable(stateSaver = viewSaver) { mutableStateOf(null) }
    var size by remember { mutableStateOf(IntSize.Zero) }
    var me by remember { mutableStateOf<MapPoint?>(null) }
    var busy by remember { mutableStateOf(false) }
    var gpsError by remember { mutableStateOf<String?>(null) }
    val w = (size.width / density).toDouble()
    val h = (size.height / density).toDouble()

    fun locate() {
        busy = true; gpsError = null
        scope.launch {
            val l = Places.currentLocation(ctx)
            if (l == null) gpsError = "Couldn't get your location. Check Location is turned on in the phone's quick settings, then try again."
            else MapPoint(l.latitude, l.longitude).let { me = it; view = MapView(it, if (l.accuracy > 60) 18.0 else 20.0) }
            busy = false
        }
    }
    val permission = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { granted ->
        if (granted.values.any { it }) locate()
        else gpsError = "Location permission is off. Allow it for Turf Pilot in the phone's Settings > Apps > Turf Pilot > Permissions, or move the map yourself."
    }
    fun step(k: Int) { view = view?.let { MapMath.zoomAt(it, it.zoom.roundToInt() + k.toDouble(), w / 2, h / 2, w, h) } }
    fun tap(x: Double, y: Double) {
        val v = view ?: return
        val p = MapMath.fromScreen(x, y, v, w, h)
        if (v.zoom < MapMath.TAP_ZOOM) { view = MapView(p, 20.0); return }
        val i = MapMath.cornerIndex(pts, x, y, v, w, h, 12.0)
        past = past + listOf(pts)
        pts = pts.take(i) + p + pts.drop(i)
    }

    val who = name.trim().ifEmpty { "the lawn" }
    val crossed = MapMath.crossed(pts)
    val m2 = MapMath.measured(pts)
    val none = view?.let { v ->
        photos.version // look again when a photo arrives
        val level = MapMath.photoLevel(v.zoom, density.toDouble())
        val n = 1 shl level
        photos.isNone(level, floor(v.x * n).toInt(), floor(v.y * n).toInt())
    } ?: false

    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        Column(Modifier.fillMaxSize().safeDrawingPadding()) {
            Row(Modifier.fillMaxWidth().padding(horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                TextButton(onClick = onClose) { Text("Cancel") }
                Text(name.trim().ifEmpty { "Measure" }, Modifier.weight(1f), textAlign = TextAlign.Center, fontWeight = FontWeight.SemiBold, maxLines = 1)
                TextButton(onClick = { pts = past.last(); past = past.dropLast(1) }, enabled = past.isNotEmpty()) { Text("Undo") }
            }
            Box(Modifier.weight(1f).fillMaxWidth().clipToBounds().onSizeChanged { s ->
                size = s
                val known = corners.ifEmpty { others.flatten() }
                if (view == null && s.width > 0 && s.height > 0)
                    view = if (known.isEmpty()) MapView(place, 17.0) else MapMath.fitView(known, (s.width / density).toDouble(), (s.height / density).toDouble())
            }) {
                Canvas(Modifier.fillMaxSize().semantics { contentDescription = "Satellite photo. Tap each corner of the lawn." }
                    .pointerInput(size) {
                        // One finger drags a corner or the map, two pinch, and a still tap adds a corner.
                        awaitEachGesture {
                            val first = awaitFirstDown()
                            first.consume()
                            fun dp(o: Offset) = (o.x / density).toDouble() to (o.y / density).toDouble()
                            var from = dp(first.position)
                            var v0 = view ?: return@awaitEachGesture
                            val before = pts
                            var corner = MapMath.cornerAt(before, from.first, from.second, v0, w, h, NEAR)
                            var still = true
                            var fingers = 1
                            var spread = 1.0
                            while (true) {
                                val e = awaitPointerEvent()
                                val down = e.changes.filter { it.pressed }
                                val at = down.map { dp(it.position) }
                                e.changes.forEach { it.consume() }
                                if (down.isEmpty()) break
                                val mx = at.sumOf { it.first } / at.size
                                val my = at.sumOf { it.second } / at.size
                                val d = at.maxOf { hypot(it.first - mx, it.second - my) }.coerceAtLeast(1.0)
                                if (down.size != fingers) { // a finger was added or lifted: carry on from here
                                    if (corner >= 0) { pts = before; corner = -1 } // the second finger makes it a pinch, so the corner goes back
                                    fingers = down.size; still = false
                                    from = mx to my; v0 = view ?: v0; spread = d
                                    continue
                                }
                                val dx = mx - from.first
                                val dy = my - from.second
                                if (still && hypot(dx, dy) < 8) continue
                                still = false
                                if (corner >= 0) {
                                    val (ox, oy) = MapMath.toScreen(before[corner], v0, w, h)
                                    pts = before.mapIndexed { i, p -> if (i == corner) MapMath.fromScreen(ox + dx, oy + dy, v0, w, h) else p }
                                } else {
                                    val v = if (fingers > 1) MapMath.zoomAt(v0, v0.zoom + log2(d / spread), from.first, from.second, w, h) else v0
                                    view = v.copy(x = v.x - dx / v.size, y = v.y - dy / v.size)
                                }
                            }
                            if (still && corner < 0) tap(from.first, from.second) else if (!still && corner >= 0) past = past + listOf(before)
                        }
                    }) {
                    photos.version // draw again when a photo arrives
                    view?.let { drawMap(photos, it, pts, crossed, others, me, density) }
                }
                Column(Modifier.align(Alignment.BottomEnd).padding(end = 12.dp, bottom = 46.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    MapTool("Zoom in", { step(1) }) { Icon(Icons.Filled.Add, null) }
                    MapTool("Zoom out", { step(-1) }) { Icon(Icons.Filled.Remove, null) }
                    MapTool("Find my location", { if (!busy) permission.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION)) }) {
                        if (busy) CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp) else Icon(Icons.Filled.MyLocation, null)
                    }
                }
                Text(MapPhotos.CREDIT, Modifier.align(Alignment.BottomStart).background(Color.Black.copy(alpha = 0.55f)).padding(horizontal = 8.dp, vertical = 2.dp),
                    color = Color.White, style = MaterialTheme.typography.labelSmall)
            }
            HorizontalDivider()
            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                gpsError?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall) }
                Row(Modifier.heightIn(min = 32.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    when {
                        none -> Text("There are no photos here to measure from. Move the map, or tap Cancel and type the size.")
                        photos.failed -> Text("Couldn't load the photos. Check your internet connection, or tap Cancel and type the size.")
                        crossed -> Text("The edges cross. Drag a corner, or tap Undo.", color = MaterialTheme.colorScheme.error)
                        m2 > 0 -> {
                            Text("${num(m2.toDouble())} m²", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
                            Text("Drag a corner to adjust it.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        (view?.zoom ?: 0.0) < MapMath.TAP_ZOOM -> Text("Move the map to your lawn, or use the button to find it. Then tap it to zoom in.")
                        else -> Text("Tap ${if (pts.isEmpty()) "the first corner" else "the next corner"} of $who.")
                    }
                }
                Button(onClick = { onUse(m2, pts) }, enabled = m2 > 0, modifier = Modifier.fillMaxWidth().height(50.dp)) { Text("Use this size") }
            }
        }
    }
}

@Composable
private fun MapTool(label: String, onClick: () -> Unit, content: @Composable () -> Unit) =
    SmallFloatingActionButton(onClick = onClick, modifier = Modifier.size(48.dp).semantics { contentDescription = label },
        containerColor = MaterialTheme.colorScheme.surfaceContainerHigh, contentColor = MaterialTheme.colorScheme.onSurface, content = content)

private fun DrawScope.drawMap(photos: Photos, v: MapView, pts: List<MapPoint>, crossed: Boolean, others: List<List<MapPoint>>, me: MapPoint?, density: Float) {
    drawRect(Color(0xFF2B3029))
    val w = (size.width / density).toDouble()
    val h = (size.height / density).toDouble()
    val level = MapMath.photoLevel(v.zoom, density.toDouble())
    val tile = v.size / (1 shl level)
    fun at(p: MapPoint) = MapMath.toScreen(p, v, w, h).let { (x, y) -> Offset((x * density).toFloat(), (y * density).toFloat()) }
    for ((tx, ty) in MapMath.photosFor(v, level, w, h)) {
        val f = photos.find(level, tx, ty) ?: continue
        val k = 1 shl f.up
        val part = (f.image.width / k).coerceAtLeast(1)
        val x = (tx * tile - v.x * v.size + w / 2) * density
        val y = (ty * tile - v.y * v.size + h / 2) * density
        val left = floor(x).toInt()
        val top = floor(y).toInt()
        drawImage(f.image, IntOffset(tx % k * part, ty % k * part), IntSize(part, part), IntOffset(left, top),
            IntSize(ceil(x + tile * density).toInt() - left, ceil(y + tile * density).toInt() - top)) // rounding out hides the joins
    }
    fun outline(points: List<MapPoint>, fill: Color, stroke: Color, dash: PathEffect? = null) {
        val path = Path().apply { points.map(::at).forEachIndexed { i, o -> if (i == 0) moveTo(o.x, o.y) else lineTo(o.x, o.y) }; close() }
        drawPath(path, fill)
        drawPath(path, stroke, style = Stroke(2.5.dp.toPx(), pathEffect = dash))
    }
    others.forEach { outline(it, Color.White.copy(alpha = 0.25f), Color.White, PathEffect.dashPathEffect(floatArrayOf(7.dp.toPx(), 5.dp.toPx()))) }
    if (me != null) at(me).let {
        drawCircle(Color(0x401A73E8), 16.dp.toPx(), it); drawCircle(Color.White, 8.dp.toPx(), it); drawCircle(Color(0xFF1A73E8), 6.dp.toPx(), it)
    }
    if (pts.size > 1) {
        if (crossed) outline(pts, Color(0x59D32F2F), Color(0xFFFF6B60)) else outline(pts, Color(0x4DFFE14D), Color(0xFFFFE14D))
        val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { textSize = 13.dp.toPx(); textAlign = Paint.Align.CENTER; typeface = Typeface.DEFAULT_BOLD; strokeJoin = Paint.Join.ROUND }
        MapMath.sides(pts).forEachIndexed { i, m ->
            val a = at(pts[i])
            val b = at(pts[(i + 1) % pts.size])
            if ((pts.size == 2 && i == 1) || (a - b).getDistance() < 48.dp.toPx()) return@forEachIndexed
            val x = (a.x + b.x) / 2
            val y = (a.y + b.y) / 2 - (paint.ascent() + paint.descent()) / 2
            drawIntoCanvas { c ->
                paint.style = Paint.Style.STROKE; paint.strokeWidth = 4.dp.toPx(); paint.color = 0xBF000000.toInt()
                c.nativeCanvas.drawText("${num(m, 1)} m", x, y, paint)
                paint.style = Paint.Style.FILL; paint.color = android.graphics.Color.WHITE
                c.nativeCanvas.drawText("${num(m, 1)} m", x, y, paint)
            }
        }
    }
    pts.map(::at).forEach { drawCircle(Color.White, 8.dp.toPx(), it); drawCircle(Color(0xFF191D17), 8.dp.toPx(), it, style = Stroke(2.dp.toPx())) }
    photos.pump()
}
