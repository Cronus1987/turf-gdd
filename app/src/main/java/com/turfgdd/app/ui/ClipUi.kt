package com.turfgdd.app.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ContentCut
import androidx.compose.material.icons.filled.Spa
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.turfgdd.app.data.*
import com.turfgdd.app.data.Zone
import com.turfgdd.app.gdd.*
import com.turfgdd.app.gdd.Clip
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min

private fun colorOf(all: AppData, id: Long) = ZoneColors[max(0, all.zoneList().indexOfFirst { it.id == id }) % ZoneColors.size]

@Composable
private fun ZoneTag(all: AppData, id: Long, modifier: Modifier = Modifier) = Row(modifier, verticalAlignment = Alignment.CenterVertically) {
    Box(Modifier.size(10.dp).clip(CircleShape).background(colorOf(all, id)))
    Spacer(Modifier.width(8.dp))
    Text(all.zoneName(id), style = MaterialTheme.typography.bodyMedium)
}

/** One zone's catcher fill. [value] = number of catchers, null = not recorded. */
@Composable
private fun FillRow(value: Double?, onChange: (Double?) -> Unit) {
    val preset = Clip.FILLS.any { it.first == value }
    var more by remember { mutableStateOf(value != null && !preset) }
    var text by remember { mutableStateOf(if (value != null && !preset) num(value) else "") }
    @Composable
    fun RowScope.pick(label: String, name: String, on: Boolean, tap: () -> Unit) = Box(
        Modifier.weight(1f).heightIn(min = 48.dp).clip(RoundedCornerShape(12.dp))
            .background(if (on) MaterialTheme.colorScheme.primary else Color.Transparent)
            .border(1.dp, if (on) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp))
            .toggleable(on, role = Role.Checkbox) { tap() }.semantics { contentDescription = name },
        contentAlignment = Alignment.Center,
    ) {
        Text(label, style = MaterialTheme.typography.labelLarge, maxLines = 1, softWrap = false,
            color = if (on) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface)
    }
    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        Clip.FILLS.forEach { (v, l, name) -> pick(l, name, !more && value == v) { onChange(if (!more && value == v) null else v); more = false } }
        pick("More", "More than one catcher", more) { more = !more; onChange(if (more) amount(text) else null) }
    }
    if (more) NumberField("Number of catchers", text, { text = it; onChange(amount(it)) })
}
private fun amount(t: String): Double? = t.replace(',', '.').toDoubleOrNull()?.takeIf { it in 0.0..100.0 }

/** Catcher fill for each zone a mow covers. */
@Composable
fun FillFields(all: AppData, ids: List<Long>, fills: Map<Long, Double?>, onChange: (Map<Long, Double?>) -> Unit) {
    val muted = MaterialTheme.colorScheme.onSurfaceVariant
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Column {
            Text("Catcher fill (optional)", style = MaterialTheme.typography.titleSmall)
            Text("How full was the catcher${if (ids.size > 1) " after each zone" else ""}?", style = MaterialTheme.typography.bodySmall, color = muted)
        }
        ids.forEach { id -> key(id) {
            if (all.multiZone) ZoneTag(all, id)
            FillRow(fills[id]) { onChange(fills + (id to it)) }
        } }
        Text("Not sure? Leave it blank. It isn't counted as zero.", style = MaterialTheme.typography.labelSmall, color = muted)
    }
}

/** Growth after each mow against GDD since PGR: one dot per mow, and the PGR curve that fits them. */
@Composable
private fun ClipChart(c: Clippings, sel: Long, onSel: (Long) -> Unit) {
    val dots = c.mows.filter { it.gdd != null }.sortedBy { it.current }
    val interval = c.interval0
    val xMax = max(interval * 1.15, min(interval * 2, dots.maxOf { it.gdd!! } + 10))
    val yMax = min(200.0, max(125.0, ceil(dots.maxOf { it.pct } / 25) * 25))
    val tm = rememberTextMeasurer()
    val scheme = MaterialTheme.colorScheme
    val small = TextStyle(fontSize = 11.sp, color = scheme.onSurfaceVariant)
    val d = LocalDensity.current
    val left = with(d) { 40.dp.toPx() }; val right = with(d) { 10.dp.toPx() }; val top = with(d) { 26.dp.toPx() }; val bottom = with(d) { 38.dp.toPx() }
    fun px(g: Double, w: Float) = left + (min(g, xMax) / xMax).toFloat() * (w - left - right)
    fun py(p: Double, h: Float) = top + (1 - min(p, yMax) / yMax).toFloat() * (h - top - bottom)
    Canvas(Modifier.fillMaxWidth().height(230.dp).semantics { contentDescription = "Clippings by GDD since PGR, ${dots.size} mows" }
        .pointerInput(c) { detectTapGestures { o ->
            dots.minByOrNull { (Offset(px(it.gdd!!, size.width.toFloat()), py(it.pct, size.height.toFloat())) - o).getDistance() }?.let { onSel(it.id) }
        } }) {
        val w = size.width; val h = size.height; val dp = 1.dp.toPx()
        fun label(t: String, x: Float, y: Float, align: Float = 0.5f, st: TextStyle = small) { val l = tm.measure(t, st); drawText(l, topLeft = Offset(x - l.size.width * align, y - l.size.height / 2f)) }
        for (p in listOf(0.0, 50.0)) drawLine(scheme.outlineVariant, Offset(left, py(p, h)), Offset(w - right, py(p, h)), dp)
        drawLine(scheme.onSurfaceVariant, Offset(left, py(100.0, h)), Offset(w - right, py(100.0, h)), 1.5f * dp, pathEffect = PathEffect.dashPathEffect(floatArrayOf(5 * dp, 4 * dp)))
        for (p in listOf(0, 50, 100)) label("$p%", left - 6 * dp, py(p.toDouble(), h), 1f)
        val step = if (xMax > 450) 100 else 50
        for (g in 0..xMax.toInt() step step) label("$g", px(g.toDouble(), w), h - bottom + 11 * dp)
        label("GDD since PGR", (left + w - right) / 2, h - 9 * dp)
        label("Usual growth", px(xMax * 0.45, w), py(100.0, h) - 9 * dp)
        val rx = px(interval, w)
        drawLine(scheme.onSurface, Offset(rx, top - 6 * dp), Offset(rx, h - bottom), 1.5f * dp)
        label("Reminder at ${num(interval)}", min(w - right, rx + 30 * dp), top - 15 * dp, 1f, small.copy(color = scheme.onSurface, fontWeight = FontWeight.SemiBold))
        val path = Path()
        for (i in 0..60) { val g = xMax * i / 60; val y = py(100 * (1 - c.cut * regulationAt(g, c.interval)), h); if (i == 0) path.moveTo(px(g, w), y) else path.lineTo(px(g, w), y) }
        drawPath(path, scheme.primary, style = Stroke(2 * dp))
        for (m in dots) {
            val o = Offset(px(m.gdd!!, w), py(m.pct, h)); val r = (if (m.id == sel) 7f else if (m.current) 6f else 4.5f) * dp
            drawCircle(if (m.current) scheme.primary else scheme.surfaceContainerLow, r, o)
            drawCircle(if (m.current) scheme.surfaceContainerLow else scheme.primary, r, o, style = Stroke(2 * dp))
        }
    }
}

/** Trends > History: clippings since PGR for one zone, or a line per zone in All areas. */
@Composable
fun ClippingsCard(all: AppData, engine: Engine, zone: Zone?, allAreas: Boolean) {
    val zones = if (allAreas) all.zoneList() else listOf(zone ?: all.currentZone())
    val rows = remember(all, engine, allAreas, zone?.id) { zones.map { it to Clip.zone(engine, all, it) } }
    var sel by remember(zone?.id) { mutableStateOf<Long?>(null) }
    if (!all.settings.askCatcher && rows.none { it.second?.mows?.isNotEmpty() == true }) return
    val muted = MaterialTheme.colorScheme.onSurfaceVariant
    @Composable fun note(t: String) = Text(t, style = MaterialTheme.typography.bodySmall, color = muted)
    SectionCard(title = "Clippings since PGR", icon = Icons.Filled.ContentCut) {
        if (allAreas && zones.size > 1) {
            rows.forEach { (z, c) -> Row(Modifier.padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                ZoneTag(all, z.id, Modifier.weight(1f))
                Text(c?.mows?.lastOrNull()?.let { "${num(it.pct, 0)}% of usual, ${it.date.pretty()}" } ?: "Nothing recorded yet", style = MaterialTheme.typography.bodyMedium)
            } }
            note("Pick one zone at the top to see its chart.")
            return@SectionCard
        }
        val c = rows[0].second
        if (c == null || c.mows.isEmpty()) {
            note("Tap how full the catcher was when you log a mow, and this shows how hard the PGR is holding growth back. It needs two mows in a row to start.")
            return@SectionCard
        }
        val last = c.mows.last(); val m = c.mows.firstOrNull { it.id == sel } ?: last
        Text("${num(m.pct, 0)}% of usual", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.SemiBold)
        note((if (m == last) "Last mow, " else "") + m.date.pretty() + (m.gdd?.let { ", about ${num(it, 0)} GDD after PGR" } ?: ""))
        if (c.mows.any { it.gdd != null }) {
            ClipChart(c, m.id) { sel = it }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(11.dp).background(MaterialTheme.colorScheme.primary, CircleShape)); Spacer(Modifier.width(6.dp)); note("This cycle")
                Spacer(Modifier.width(16.dp))
                Box(Modifier.size(11.dp).border(2.dp, MaterialTheme.colorScheme.primary, CircleShape)); Spacer(Modifier.width(6.dp)); note("Earlier cycles")
            }
        } else note("Log a PGR application to see the chart.")
        if (c.cycles < Clip.CYCLES) {
            Spacer(Modifier.height(12.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) { repeat(Clip.CYCLES) { i ->
                Box(Modifier.weight(1f).height(8.dp).background(if (i < c.cycles) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant, RoundedCornerShape(4.dp)))
            } }
            Spacer(Modifier.height(6.dp))
            note("${c.cycles} of ${Clip.CYCLES} cycles recorded. A cycle counts once it has ${Clip.MOWS} mows with a catcher fill. Until then the line is the app's usual estimate.")
        }
        Spacer(Modifier.height(8.dp))
        Text("Each dot is one mow. The lower it sits, the harder the PGR is holding the grass back. Dots are adjusted for zone size, days since the last mow and growing weather. " +
            "Mows where the cut height changed by more than ${num(Clip.HEIGHT)} mm are left out.", style = MaterialTheme.typography.labelSmall, color = muted)
    }
}

/** Interval suggestions waiting for an answer, one card per zone. Shown on Home and in Trends. [onDone] shows a message with Undo. */
@Composable
fun ClipSuggestions(all: AppData, engine: Engine, zoneId: Long? = null, onDone: (String, () -> Unit) -> Unit = { _, _ -> }) {
    val list = remember(all, engine) { Clip.suggestions(engine, all) }.filter { zoneId == null || it.first.id == zoneId }
    list.forEach { (z, c) ->
        val x = c.suggest!!
        fun answer(to: Double?) {
            Repo.update { Clip.answer(it, z, to, engine.today) }
            onDone(if (to == null) "Kept at ${num(c.interval0)} GDD" else (if (all.multiZone) "${z.name} now reapplies" else "Now reapplies") + " at ${num(to)} GDD") {
                Repo.update { d -> d.copy(zones = d.zones.map { if (it.id == z.id) z else it },
                    settings = if (d.multiZone) d.settings else d.settings.copy(reapplyGdd = all.settings.reapplyGdd, clipDate = all.settings.clipDate)) }
            }
        }
        SectionCard(title = (if (all.multiZone) "${z.name}: try" else "Try") + " ${num(x.to)} GDD between PGR", icon = Icons.Filled.Spa) {
            Text(Clip.suggestText(c.interval0, x), style = MaterialTheme.typography.bodyMedium)
            if (all.multiZone) Text("Only ${z.name} changes.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.height(8.dp))
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.End)) {
                FilledTonalButton(onClick = { answer(null) }) { Text("Keep ${num(c.interval0)}") }
                Button(onClick = { answer(x.to) }) { Text("Use ${num(x.to)}") }
            }
        }
    }
}
