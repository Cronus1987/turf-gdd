package com.turfgdd.app.report

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.DashPathEffect
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import java.io.OutputStream

// A4 page in PDF points. Same layout numbers as the web app's report.js.
const val PW = 595.28f
const val PH = 841.89f
const val MG = 40f
const val CW = PW - 2 * MG
const val BOTTOM = PH - 46

object RC {
    const val ink = 0xFF1D241C.toInt(); const val muted = 0xFF5B6358.toInt(); const val faint = 0xFF8A9286.toInt()
    const val line = 0xFFE3E7DE.toInt(); const val rule = 0xFF9AA395.toInt(); const val green = 0xFF2E6B30.toInt()
    const val tile = 0xFFF1F5EB.toInt(); const val hiFill = 0xFFF7FBF1.toInt(); const val hiLine = 0xFFD6E8CF.toInt()
    const val red = 0xFFC62828.toInt(); const val up = 0xFF2E7D32.toInt(); const val hot = 0xFFE53935.toInt(); const val cold = 0xFF1E88E5.toInt()
    const val rain = 0xFF1E88E5.toInt(); const val irr = 0xFF00897B.toInt(); const val et = 0xFFF9A825.toInt(); const val band = 0xFFFDE0D6.toInt()
    const val track = 0xFFE7EBE2.toInt(); const val thresh = 0xFFE53935.toInt()
    val zones = intArrayOf(0xFF257DE0.toInt(), 0xFFF47230.toInt(), 0xFF00B894.toInt(), 0xFFF2A600.toInt(),
        0xFFEE7FAC.toInt(), 0xFF008A17.toInt(), 0xFF6A4CE2.toInt(), 0xFFEC4647.toInt())
}

sealed class Op {
    data class Text(val x: Float, val y: Float, val s: String, val size: Float, val bold: Boolean, val color: Int, val anchor: Paint.Align) : Op()
    data class Rect(val x: Float, val y: Float, val w: Float, val h: Float, val r: Float, val fill: Int?, val stroke: Int?, val lw: Float) : Op()
    data class Line(val x1: Float, val y1: Float, val x2: Float, val y2: Float, val color: Int, val lw: Float, val dash: Boolean) : Op()
    data class Poly(val pts: List<Pair<Float, Float>>, val color: Int?, val lw: Float, val fill: Int?) : Op()
    data class Circle(val x: Float, val y: Float, val r: Float, val fill: Int?, val stroke: Int?, val lw: Float) : Op()
    data class Image(val x: Float, val y: Float, val w: Float, val h: Float, val r: Float, val bmp: Bitmap) : Op()
}

private val regular: Typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.NORMAL)
private val boldFace: Typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
private val measurePaint = Paint(Paint.ANTI_ALIAS_FLAG)

fun textWidth(s: String, size: Float, bold: Boolean = false): Float {
    measurePaint.typeface = if (bold) boldFace else regular
    measurePaint.textSize = size
    return measurePaint.measureText(s)
}

fun wrap(s: String, width: Float, size: Float, bold: Boolean = false): List<String> {
    val out = ArrayList<String>()
    for (para in s.split('\n')) {
        var line = ""
        for (w in para.split(Regex("\\s+")).filter { it.isNotEmpty() }) {
            var word = w
            if (textWidth(word, size, bold) > width) { // longer than a line, such as a web address: cut it
                if (line.isNotEmpty()) { out += line; line = "" }
                while (word.length > 1 && textWidth(word, size, bold) > width) {
                    var lo = 1; var hi = word.length - 1 // the most letters that fit
                    while (lo < hi) { val mid = (lo + hi + 1) / 2; if (textWidth(word.take(mid), size, bold) <= width) lo = mid else hi = mid - 1 }
                    out += word.take(lo); word = word.drop(lo)
                }
            }
            val t = if (line.isEmpty()) word else "$line $word"
            if (textWidth(t, size, bold) <= width || line.isEmpty()) line = t else { out += line; line = word }
        }
        out += line
    }
    return out
}

/** The text cut to a width, with dots. */
fun fit(s: String, width: Float, size: Float, bold: Boolean = false): String {
    if (textWidth(s, size, bold) <= width) return s
    var t = s
    while (t.isNotEmpty() && textWidth("$t…", size, bold) > width) t = t.dropLast(1)
    return t.trimEnd() + "…"
}

class ReportMeta(val title: String, val metaLines: List<String>, val rangeText: String, val logo: Bitmap?)

/** Pages of drawing operations, laid out top to bottom with a y cursor. */
class Doc(val meta: ReportMeta) {
    val pages = ArrayList<MutableList<Op>>()
    var ops: MutableList<Op> = ArrayList()
    var y = 0f

    init { newPage() }

    fun newPage() {
        ops = ArrayList(); pages += ops
        val m = meta
        if (pages.size == 1) {
            if (m.logo != null) image(MG, MG, 34f, 34f, m.logo, 8f) else rect(MG, MG, 34f, 34f, fill = RC.green, r = 8f)
            text(MG + 44, MG + 10, "TURF PILOT LAWN REPORT", 7f, bold = true, color = RC.green)
            // The details on the right get up to 60% of the width; the title gets smaller, then cut, to fit beside them.
            val lines = m.metaLines.mapIndexed { i, l -> fit(l, CW * 0.6f, 8f, i == 0) }
            val room = CW - 44 - 12 - lines.withIndex().maxOf { (i, l) -> textWidth(l, 8f, i == 0) }
            val size = (18 * room / maxOf(1f, textWidth(m.title, 18f, true))).coerceIn(10f, 18f)
            text(MG + 44, MG + 30, fit(m.title, room, size, true), size, bold = true)
            lines.forEachIndexed { i, l -> text(PW - MG, MG + 9 + i * 11, l, 8f, bold = i == 0, color = if (i == 0) RC.ink else RC.muted, anchor = Paint.Align.RIGHT) }
            rect(MG, MG + 46, CW, 2.2f, fill = RC.green)
            y = MG + 64
        } else {
            text(MG, MG + 6, fit(m.title, CW - 12 - textWidth(m.rangeText, 8f), 10f, true), 10f, bold = true)
            text(PW - MG, MG + 6, m.rangeText, 8f, color = RC.muted, anchor = Paint.Align.RIGHT)
            rect(MG, MG + 13, CW, 1.4f, fill = RC.green)
            y = MG + 30
        }
    }

    fun text(x: Float, y: Float, s: String, size: Float = 9f, bold: Boolean = false, color: Int = RC.ink, anchor: Paint.Align = Paint.Align.LEFT) {
        ops += Op.Text(x, y, s, size, bold, color, anchor)
    }
    fun rect(x: Float, y: Float, w: Float, h: Float, fill: Int? = null, stroke: Int? = null, lw: Float = 1f, r: Float = 0f) { ops += Op.Rect(x, y, w, h, r, fill, stroke, lw) }
    fun line(x1: Float, y1: Float, x2: Float, y2: Float, color: Int = RC.line, lw: Float = 0.6f, dash: Boolean = false) { ops += Op.Line(x1, y1, x2, y2, color, lw, dash) }
    fun poly(pts: List<Pair<Float, Float>>, color: Int? = null, lw: Float = 1f, fill: Int? = null) { if (pts.size > 1) ops += Op.Poly(pts, color, lw, fill) }
    fun circle(x: Float, y: Float, r: Float, fill: Int? = null, stroke: Int? = null, lw: Float = 1f) { ops += Op.Circle(x, y, r, fill, stroke, lw) }
    fun image(x: Float, y: Float, w: Float, h: Float, bmp: Bitmap, r: Float = 0f) { ops += Op.Image(x, y, w, h, r, bmp) }

    /** Starts a new page when [h] points don't fit. */
    fun ensure(h: Float): Boolean { if (y + h > BOTTOM) { newPage(); return true }; return false }

    fun para(s: String, size: Float = 8f, color: Int = RC.muted, bold: Boolean = false, after: Float = 4f) {
        val lh = size * 1.35f
        val lines = wrap(s, CW, size, bold)
        if (lines.size * lh < 200) ensure(lines.size * lh) // longer text may run over to the next page
        lines.forEach { l -> ensure(lh); text(MG, y + size, l, size, bold, color); y += lh }
        y += after
    }

    fun heading(s: String, need: Float = 70f) {
        ensure(need + 26); y += 10
        rect(MG, y, 3f, 12f, fill = RC.green, r = 1.5f)
        text(MG + 9, y + 10, s, 11.5f, bold = true)
        y += 20
    }

    fun finish(): Doc {
        val n = pages.size
        pages.forEachIndexed { i, p ->
            ops = p
            line(MG, PH - 34, PW - MG, PH - 34, RC.line)
            text(MG, PH - 24, "Generated by Turf Pilot · Weather: Open-Meteo (ERA5 archive and forecast)", 7f, color = RC.faint)
            text(PW - MG, PH - 24, "Page ${i + 1} of $n", 7f, color = RC.faint, anchor = Paint.Align.RIGHT)
        }
        return this
    }

    /** Draws every page into a PDF. */
    fun writePdf(out: OutputStream) {
        val pdf = PdfDocument()
        try {
            pages.forEachIndexed { i, p ->
                val page = pdf.startPage(PdfDocument.PageInfo.Builder(PW.toInt(), PH.toInt(), i + 1).create())
                drawOps(page.canvas, p)
                pdf.finishPage(page)
            }
            pdf.writeTo(out)
        } finally { pdf.close() }
    }
}

fun drawOps(c: Canvas, ops: List<Op>) {
    val fill = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }
    val stroke = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeJoin = Paint.Join.ROUND; strokeCap = Paint.Cap.ROUND }
    val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply { isSubpixelText = true }
    for (o in ops) when (o) {
        is Op.Text -> { tp.typeface = if (o.bold) boldFace else regular; tp.textSize = o.size; tp.color = o.color; tp.textAlign = o.anchor; c.drawText(o.s, o.x, o.y, tp) }
        is Op.Rect -> {
            val r = RectF(o.x, o.y, o.x + o.w, o.y + o.h)
            o.fill?.let { fill.color = it; if (o.r > 0) c.drawRoundRect(r, o.r, o.r, fill) else c.drawRect(r, fill) }
            o.stroke?.let { stroke.color = it; stroke.strokeWidth = o.lw; stroke.pathEffect = null; if (o.r > 0) c.drawRoundRect(r, o.r, o.r, stroke) else c.drawRect(r, stroke) }
        }
        is Op.Line -> {
            stroke.color = o.color; stroke.strokeWidth = o.lw; stroke.strokeCap = Paint.Cap.BUTT
            stroke.pathEffect = if (o.dash) DashPathEffect(floatArrayOf(3f, 2f), 0f) else null
            c.drawLine(o.x1, o.y1, o.x2, o.y2, stroke)
            stroke.pathEffect = null; stroke.strokeCap = Paint.Cap.ROUND
        }
        is Op.Poly -> {
            val path = Path(); o.pts.forEachIndexed { i, (x, y) -> if (i == 0) path.moveTo(x, y) else path.lineTo(x, y) }
            if (o.fill != null) { path.close(); fill.color = o.fill; c.drawPath(path, fill) }
            else { stroke.color = o.color ?: RC.ink; stroke.strokeWidth = o.lw; c.drawPath(path, stroke) }
        }
        is Op.Circle -> {
            o.fill?.let { fill.color = it; c.drawCircle(o.x, o.y, o.r, fill) }
            o.stroke?.let { stroke.color = it; stroke.strokeWidth = o.lw; c.drawCircle(o.x, o.y, o.r, stroke) }
        }
        is Op.Image -> {
            val b = o.bmp
            val sc = maxOf(o.w / b.width, o.h / b.height)
            val dw = b.width * sc; val dh = b.height * sc
            val dst = RectF(o.x - (dw - o.w) / 2, o.y - (dh - o.h) / 2, o.x - (dw - o.w) / 2 + dw, o.y - (dh - o.h) / 2 + dh)
            c.save()
            val clip = Path().apply { addRoundRect(RectF(o.x, o.y, o.x + o.w, o.y + o.h), o.r, o.r, Path.Direction.CW) }
            c.clipPath(clip)
            c.drawBitmap(b, null, dst, Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG))
            c.restore()
        }
    }
}

// ---------------- building blocks (same as report.js) ----------------

/** A table cell: text, optionally bold / coloured, with a zone dot or a hollow "all areas" ring. */
data class Cell(val s: String, val bold: Boolean = false, val color: Int? = null, val dot: Int? = null, val ring: Boolean = false)
data class Col(val h: String, val w: Float = 0f, val right: Boolean = false)

fun Any?.cell(): Cell = when (this) { is Cell -> this; null -> Cell("–"); else -> Cell(toString()) }

fun Doc.table(cols: List<Col>, rows: List<List<Any?>>, total: List<Any?>? = null, size: Float = 8f, after: Float = 6f) {
    val lh = size * 1.3f; val padY = 4.2f; val gap = 6f
    val fixed = cols.sumOf { it.w.toDouble() }.toFloat(); val flex = cols.count { it.w == 0f }
    val ws = cols.map { if (it.w > 0) it.w else (CW - fixed) / maxOf(1, flex) }
    val xs = ws.indices.map { i -> MG + ws.take(i).sum() }
    fun head() {
        val hl = cols.mapIndexed { i, c -> wrap(c.h.uppercase(), ws[i] - gap, 6.5f, true) }
        val n = hl.maxOf { it.size }; val h = n * 8 + 7f
        hl.forEachIndexed { i, ls -> ls.forEachIndexed { k, l ->
            text(if (cols[i].right) xs[i] + ws[i] - 3 else xs[i] + 3, y + 8 + (n - ls.size + k) * 8, l, 6.5f, true, RC.muted, if (cols[i].right) Paint.Align.RIGHT else Paint.Align.LEFT)
        } }
        y += h; line(MG, y, PW - MG, y, RC.rule, 1f)
    }
    ensure(40f); head()
    val all = rows.map { false to it } + (if (total != null) listOf(true to total) else emptyList())
    for ((isTotal, raw) in all) {
        val cs = raw.map { it.cell() }
        // a total row's label runs over the empty cells after it
        fun span(i: Int): Float { var w = ws[i]; if (isTotal && !cols[i].right) { var j = i + 1; while (j < cs.size && cs[j].s.isEmpty() && !cols[j].right) { w += ws[j]; j++ } }; return w }
        val ls = cs.mapIndexed { i, c -> wrap(c.s, span(i) - gap - (if (c.dot != null || c.ring) 9 else 0), size, c.bold || isTotal) }
        val count = ls.maxOf { it.size }
        fun tall(n: Int) = n * lh + padY * 2
        if (tall(count) < 200 && ensure(tall(count))) head()
        // A longer row, such as a page of notes, carries on over the page.
        var from = 0
        while (from < count) {
        if (ensure(tall(1))) head()
        val n = minOf(count - from, ((BOTTOM - y - padY * 2) / lh).toInt().coerceAtLeast(1)); val h = tall(n)
        if (isTotal) line(MG, y, PW - MG, y, RC.rule, 1f)
        cs.forEachIndexed { i, c ->
            var x = if (cols[i].right) xs[i] + ws[i] - 3 else xs[i] + 3
            if (c.dot != null) { if (from == 0) circle(x + 3, y + padY + size * 0.62f, 2.6f, fill = c.dot); x += 9 }
            else if (c.ring) { if (from == 0) circle(x + 3, y + padY + size * 0.62f, 2.6f, stroke = RC.muted, lw = 0.8f); x += 9 }
            ls[i].drop(from).take(n).forEachIndexed { k, l -> text(x, y + padY + size * 0.95f + k * lh, l, size, c.bold || isTotal, c.color ?: RC.ink, if (cols[i].right) Paint.Align.RIGHT else Paint.Align.LEFT) }
        }
        y += h; from += n
        if (!isTotal && from >= count) line(MG, y, PW - MG, y, RC.line)
        }
    }
    y += after
}

data class Tile(val v: String, val l: String, val unit: String? = null, val d: String? = null, val dc: Int? = null)

fun Doc.kpis(tiles: List<Tile>) {
    val per = 4; val g = 8f; val w = (CW - g * (per - 1)) / per; val h = 58f
    tiles.chunked(per).forEach { row ->
        ensure(h + g)
        row.forEachIndexed { k, t ->
            val x = MG + k * (w + g); val yy = y
            rect(x, yy, w, h, fill = RC.tile, r = 8f)
            text(x + 10, yy + 21, t.v, 16f, true)
            t.unit?.let { text(x + 12 + textWidth(t.v, 16f, true), yy + 21, it, 8.5f, true, RC.muted) }
            text(x + 10, yy + 34, t.l, 7.5f, color = RC.muted)
            t.d?.let { d -> wrap(d, w - 18, 7.3f, true).take(2).forEachIndexed { j, l -> text(x + 10, yy + 45 + j * 9, l, 7.3f, true, t.dc ?: RC.ink) } }
        }
        y += h + g
    }
}

fun Doc.highlights(items: List<String>) {
    if (items.isEmpty()) return
    val lines = items.map { wrap(it, CW - 40, 8.5f) }
    val h = 30 + lines.sumOf { (it.size * 11.5 + 2) }.toFloat()
    ensure(h)
    rect(MG, y, CW, h, fill = RC.hiFill, stroke = RC.hiLine, lw = 0.8f, r = 8f)
    text(MG + 14, y + 18, "Highlights", 9f, true)
    var yy = y + 32
    lines.forEach { ls -> circle(MG + 18, yy - 3, 1.6f, fill = RC.ink); ls.forEachIndexed { k, l -> text(MG + 26, yy + k * 11.5f, l, 8.5f) }; yy += ls.size * 11.5f + 2 }
    y += h + 6
}

data class Legend(val color: Int, val text: String, val line: Boolean = false)

fun Doc.legend(items: List<Legend>) {
    var x = MG
    items.forEach { (c, whole, isLine) ->
        val t = fit(whole, CW - 14, 7.5f); val w = 14 + textWidth(t, 7.5f)
        if (x > MG && x + w > PW - MG) { x = MG; y += 12 }
        if (isLine) rect(x, y + 4, 11f, 2f, fill = c) else rect(x, y + 1.5f, 7f, 7f, fill = c, r = 1.5f)
        text(x + 14, y + 8, t, 7.5f, color = RC.muted); x += w + 8
    }
    y += 16
}

class Frame(val doc: Doc, val h: Float, val n: Int, val x0: Float, val x1: Float, val y0: Float, val y1: Float, val yMax: Double) {
    fun X(i: Int): Float = x0 + (if (n <= 1) 0f else i.toFloat() / (n - 1)) * (x1 - x0)
    fun X(i: Double): Float = x0 + (if (n <= 1) 0f else (i / (n - 1)).toFloat()) * (x1 - x0)
    fun Y(v: Double): Float = y1 - (v / yMax).toFloat() * (y1 - y0)
    fun done() { doc.y += h }
}

/** Plot frame for a daily series starting at [from]: draws the grid and date labels. */
fun Doc.frame(h: Float, n: Int, from: java.time.LocalDate, yMax: Double, ticks: List<Double>, fmtY: (Double) -> String, right: Boolean = false): Frame {
    ensure(h + 20)
    val f = Frame(this, h, n, MG + 26, PW - MG - (if (right) 26 else 4), y + 6, y + h - 14, yMax)
    ticks.forEach { v -> line(f.x0, f.Y(v), f.x1, f.Y(v), RC.line); text(f.x0 - 4, f.Y(v) + 2.5f, fmtY(v), 6.8f, color = RC.muted, anchor = Paint.Align.RIGHT) }
    val marks = ArrayList<Int>()
    if (n > 45) for (i in 0 until n) if (from.plusDays(i.toLong()).dayOfMonth == 1) marks += i
    if (marks.size < 2) { marks.clear(); val step = maxOf(1, Math.round(n / 5.0).toInt()); var i = 0; while (i < n) { marks += i; i += step } }
    marks.forEach { i -> text(f.X(i), f.y1 + 11, from.plusDays(i.toLong()).format(java.time.format.DateTimeFormatter.ofPattern("d MMM")), 6.8f, color = RC.muted,
        anchor = if (i == 0) Paint.Align.LEFT else Paint.Align.CENTER) }
    return f
}

fun niceMax(v: Double): Double = listOf(10.0, 20.0, 25.0, 40.0, 50.0, 60.0, 80.0, 100.0, 150.0, 200.0, 250.0, 300.0, 400.0, 500.0, 600.0, 800.0, 1000.0)
    .firstOrNull { it >= v } ?: (Math.ceil(v / 500) * 500)
