package com.turfgdd.app.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.foundation.background
import java.time.LocalDate
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt

data class ChartSeries(
    val name: String,
    val values: List<Double?>,
    val color: Color,
    val bar: Boolean = false,
    val dashed: Boolean = false,
    val fill: Boolean = false,
    val width: Float = 2.5f,
    val legend: Boolean = true,
    val unit: String = "",
)

data class HLine(val y: Double, val color: Color, val label: String)

private fun niceStep(range: Double, ticks: Int): Double {
    if (range <= 0) return 1.0
    val raw = range / ticks
    val mag = 10.0.pow(floor(log10(raw)))
    val n = raw / mag
    val nice = when { n < 1.5 -> 1.0; n < 3 -> 2.0; n < 7 -> 5.0; else -> 10.0 }
    return nice * mag
}

/**
 * Lightweight time-series chart: lines (solid / dashed / filled), bars, threshold lines, vertical markers,
 * and touch-to-inspect.
 */
@Composable
fun TimeChart(
    dates: List<LocalDate>,
    series: List<ChartSeries>,
    modifier: Modifier = Modifier,
    height: androidx.compose.ui.unit.Dp = 220.dp,
    hLines: List<HLine> = emptyList(),
    markers: List<Int> = emptyList(),
    markerColor: Color = MaterialTheme.colorScheme.tertiary,
    /** Optional colour per marker index (e.g. one colour per lawn zone); others use markerColor. */
    markerColors: Map<Int, Color> = emptyMap(),
    todayIndex: Int? = null,
    forceZero: Boolean = true,
) {
    if (dates.isEmpty()) return
    val tm = rememberTextMeasurer()
    val labelColor = MaterialTheme.colorScheme.onSurfaceVariant
    val gridColor = MaterialTheme.colorScheme.outlineVariant
    val tipBg = MaterialTheme.colorScheme.inverseSurface
    val tipFg = MaterialTheme.colorScheme.inverseOnSurface
    val labelStyle = TextStyle(fontSize = 10.sp, color = labelColor)
    var sel by remember(dates.size, dates.firstOrNull()) { mutableStateOf<Int?>(null) }

    val all = series.flatMap { it.values.filterNotNull() } + hLines.map { it.y }
    var yMin = all.minOrNull() ?: 0.0
    var yMax = all.maxOrNull() ?: 1.0
    if (forceZero || series.any { it.bar }) yMin = min(0.0, yMin)
    if (yMax - yMin < 1e-6) yMax = yMin + 1
    val step = niceStep(yMax - yMin, 4)
    yMin = floor(yMin / step) * step
    yMax = ceil(yMax / step) * step
    val n = dates.size

    Column(modifier) {
        Canvas(
            Modifier
                .fillMaxWidth()
                .height(height)
                .pointerInput(n) {
                    detectTapGestures { p ->
                        val left = 40.dp.toPx(); val w = size.width - left - 8.dp.toPx()
                        sel = (((p.x - left) / w) * (n - 1)).roundToInt().coerceIn(0, n - 1)
                    }
                }
                .pointerInput(n) {
                    detectDragGestures(onDragEnd = { }, onDrag = { change, _ ->
                        val left = 40.dp.toPx(); val w = size.width - left - 8.dp.toPx()
                        sel = (((change.position.x - left) / w) * (n - 1)).roundToInt().coerceIn(0, n - 1)
                    })
                }
        ) {
            val left = 40.dp.toPx()
            val right = size.width - 8.dp.toPx()
            val top = 8.dp.toPx()
            val bottom = size.height - 20.dp.toPx()
            val w = right - left
            val h = bottom - top
            fun x(i: Int) = if (n == 1) left + w / 2 else left + w * i / (n - 1).toFloat()
            fun y(v: Double) = (bottom - h * ((v - yMin) / (yMax - yMin))).toFloat()

            // grid + y labels
            var g = yMin
            while (g <= yMax + step / 2) {
                val yy = y(g)
                drawLine(gridColor, Offset(left, yy), Offset(right, yy), strokeWidth = 1f)
                val t = tm.measure(num(g, 1), labelStyle)
                drawText(t, topLeft = Offset(left - t.size.width - 6.dp.toPx(), yy - t.size.height / 2))
                g += step
            }
            // x labels
            val labelCount = min(5, n)
            for (k in 0 until labelCount) {
                val i = if (labelCount == 1) 0 else (k * (n - 1)) / (labelCount - 1)
                val t = tm.measure(dates[i].format(shortFmt), labelStyle)
                val xx = (x(i) - t.size.width / 2).coerceIn(left - 10f, right - t.size.width)
                drawText(t, topLeft = Offset(xx, bottom + 4.dp.toPx()))
            }
            // today line
            todayIndex?.takeIf { it in 0 until n }?.let { ti ->
                drawLine(labelColor.copy(alpha = 0.5f), Offset(x(ti), top), Offset(x(ti), bottom), 1.5f,
                    pathEffect = PathEffect.dashPathEffect(floatArrayOf(4f, 6f)))
            }
            // markers (e.g. applications)
            markers.filter { it in 0 until n }.forEach { i ->
                val mc = markerColors[i] ?: markerColor
                drawLine(mc, Offset(x(i), top), Offset(x(i), bottom), 2f)
                drawCircle(mc, 5.dp.toPx(), Offset(x(i), top + 5.dp.toPx()))
            }
            // bars
            val bars = series.filter { it.bar }
            val bw = max(1.5f, (w / n) * 0.7f / max(1, bars.size))
            bars.forEachIndexed { bi, s ->
                s.values.forEachIndexed { i, v ->
                    if (v != null && v != 0.0) {
                        val x0 = x(i) - (bw * bars.size) / 2 + bi * bw
                        val y0 = y(max(v, 0.0)); val y1 = y(min(v, 0.0).coerceAtLeast(yMin))
                        drawRoundRect(s.color, Offset(x0, y0), Size(bw, max(1f, y1 - y0)), CornerRadius(2f, 2f))
                    }
                }
            }
            // lines
            series.filter { !it.bar }.forEach { s ->
                val path = Path(); val fillPath = Path()
                var started = false; var firstX = 0f; var lastX = 0f
                fun closeFill() {
                    if (s.fill && started) {
                        fillPath.lineTo(lastX, y(max(yMin, 0.0))); fillPath.lineTo(firstX, y(max(yMin, 0.0))); fillPath.close()
                    }
                }
                s.values.forEachIndexed { i, v ->
                    if (v == null) {
                        closeFill(); started = false
                    } else {
                        val px = x(i); val py = y(v)
                        if (!started) {
                            path.moveTo(px, py)
                            if (s.fill) fillPath.moveTo(px, py)
                            firstX = px; started = true
                        } else {
                            path.lineTo(px, py); if (s.fill) fillPath.lineTo(px, py)
                        }
                        lastX = px
                    }
                }
                closeFill()
                if (s.fill) drawPath(fillPath, s.color.copy(alpha = 0.15f))
                drawPath(
                    path, s.color,
                    style = Stroke(
                        width = s.width.dp.toPx() / 1.5f, cap = StrokeCap.Round,
                        pathEffect = if (s.dashed) PathEffect.dashPathEffect(floatArrayOf(10f, 8f)) else null
                    )
                )
            }
            // threshold lines
            hLines.forEach { hl ->
                val yy = y(hl.y)
                drawLine(hl.color, Offset(left, yy), Offset(right, yy), 2f, pathEffect = PathEffect.dashPathEffect(floatArrayOf(12f, 8f)))
                val t = tm.measure(hl.label, labelStyle.copy(color = hl.color))
                drawText(t, topLeft = Offset(right - t.size.width, yy - t.size.height - 2))
            }
            // selection tooltip
            sel?.let { i ->
                drawLine(labelColor, Offset(x(i), top), Offset(x(i), bottom), 1.5f)
                val lines = buildList {
                    add(dates[i].format(dayFmt))
                    series.forEach { s -> s.values.getOrNull(i)?.let { v -> add("${s.name}: ${num(v, 1)}${s.unit}") } }
                }
                val t = tm.measure(lines.joinToString("\n"), TextStyle(fontSize = 11.sp, color = tipFg))
                val pad = 6.dp.toPx()
                val bx = if (x(i) + t.size.width + 2 * pad + 8 > right) x(i) - t.size.width - 2 * pad - 8 else x(i) + 8
                drawRoundRect(tipBg, Offset(bx, top), Size(t.size.width + 2 * pad, t.size.height + 2 * pad), CornerRadius(12f, 12f))
                drawText(t, topLeft = Offset(bx + pad, top + pad))
            }
        }
        // legend
        val legend = series.filter { it.legend }.distinctBy { it.name }
        if (legend.isNotEmpty() || hLines.isNotEmpty()) {
            Spacer(Modifier.height(6.dp))
            FlowRow(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                legend.forEach { s -> LegendItem(s.name, s.color, s.dashed) }
                if (markers.isNotEmpty() && markerColors.isEmpty()) LegendItem("Application", markerColor, false)
            }
        }
    }
}

@Composable
private fun LegendItem(name: String, color: Color, dashed: Boolean) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(
            Modifier.size(width = if (dashed) 14.dp else 10.dp, height = if (dashed) 3.dp else 10.dp)
                .clip(if (dashed) androidx.compose.foundation.shape.RoundedCornerShape(2.dp) else CircleShape)
                .background(if (dashed) color.copy(alpha = 0.6f) else color)
        )
        Spacer(Modifier.width(4.dp))
        Text(name, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

/** Fixed colour per lawn zone, in zone order (same palette as the web app). */
val ZoneColors = listOf(
    Color(0xFF257DE0), Color(0xFFF47230), Color(0xFF00B894), Color(0xFFF2A600),
    Color(0xFFEE7FAC), Color(0xFF008A17), Color(0xFF6A4CE2), Color(0xFFEC4647),
)

/** Concentric gauge: one ring per lawn zone, outermost = first zone. */
@Composable
fun MultiZoneGauge(fractions: List<Double>, colors: List<Color>, track: Color, modifier: Modifier = Modifier, content: @Composable BoxScope.() -> Unit) {
    Box(modifier, contentAlignment = Alignment.Center) {
        Canvas(Modifier.fillMaxSize()) {
            val n = fractions.size.coerceAtLeast(1)
            val sw = (if (n <= 2) 13.dp else if (n <= 4) 9.dp else 6.dp).toPx()
            val gap = 3.dp.toPx()
            for (i in fractions.indices) {
                val d = min(size.width, size.height) - sw - 2 * i * (sw + gap)
                if (d <= sw) break
                val tl = Offset((size.width - d) / 2, (size.height - d) / 2)
                drawArc(track, 135f, 270f, false, tl, Size(d, d), style = Stroke(sw, cap = StrokeCap.Round))
                val sweep = 270f * fractions[i].toFloat().coerceIn(0f, 1f)
                if (sweep > 0) drawArc(colors[i], 135f, sweep, false, tl, Size(d, d), style = Stroke(sw, cap = StrokeCap.Round))
            }
        }
        content()
    }
}

/** Big circular gauge for the PGR cycle. */
@Composable
fun CycleGauge(fraction: Double, color: Color, track: Color, modifier: Modifier = Modifier, content: @Composable BoxScope.() -> Unit) {
    val anim by androidx.compose.animation.core.animateFloatAsState(
        targetValue = fraction.toFloat().coerceIn(0f, 1.25f), label = "gauge"
    )
    Box(modifier, contentAlignment = Alignment.Center) {
        Canvas(Modifier.fillMaxSize()) {
            val sw = 16.dp.toPx()
            val d = min(size.width, size.height) - sw
            val tl = Offset((size.width - d) / 2, (size.height - d) / 2)
            drawArc(track, 135f, 270f, false, tl, Size(d, d), style = Stroke(sw, cap = StrokeCap.Round))
            val sweep = 270f * min(anim, 1f)
            if (sweep > 0) drawArc(color, 135f, sweep, false, tl, Size(d, d), style = Stroke(sw, cap = StrokeCap.Round))
            if (anim > 1f) {
                val extra = 270f * min(anim - 1f, 0.25f)
                drawArc(Palette.danger, 135f, extra, false, tl, Size(d, d), style = Stroke(sw / 2.5f, cap = StrokeCap.Round))
            }
        }
        content()
    }
}

@Suppress("unused")
private fun approxEq(a: Double, b: Double) = abs(a - b) < 1e-9
