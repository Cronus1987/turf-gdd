package com.turfgdd.app.gdd

import kotlinx.serialization.Serializable
import kotlin.math.*

// Measuring a lawn on satellite photos: the map sums, with no screen code. Same rules as web/js/mapmath.js.

@Serializable
data class MapPoint(val lat: Double, val lon: Double)

/** The centre as a 0-1 position on the web map, and a zoom where the whole world is 256 × 2^zoom dp wide. */
data class MapView(val x: Double, val y: Double, val zoom: Double) {
    constructor(p: MapPoint, zoom: Double) : this(MapMath.worldX(p.lon), MapMath.worldY(p.lat), zoom)
    val size: Double get() = 256 * 2.0.pow(zoom)
}

/**
 * Esri World Imagery, which its users may trace from. It covers everywhere, mostly from the last year or two. Cities go to
 * level 19 or 20, country towns to 18. Google's terms don't allow measuring from its photos, and the NSW Government's are
 * free and sharper but too old (Dubbo's were from 2009).
 */
object MapPhotos {
    /** Public by design and only good for photos. Lasts a year at most: replace it here and in web/js/config.js. Blank hides the map. */
    const val KEY = ""
    fun url(z: Int, x: Int, y: Int) = "https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/$z/$y/$x?blankTile=false&token=$KEY"
    const val MAX_LEVEL = 20
    const val CREDIT = "Powered by Esri | Esri, Vantor, Earthstar Geographics, and the GIS User Community"
}

/** Screen positions and sizes are in dp. */
object MapMath {
    const val MIN_ZOOM = 13.0
    const val MAX_ZOOM = 22.0
    /** Further out than this a finger is too coarse to mark a corner, so a tap zooms in instead. */
    const val TAP_ZOOM = 19.0

    fun worldX(lon: Double) = (lon + 180) / 360
    fun worldY(lat: Double) = (1 - asinh(tan(lat * PI / 180)) / PI) / 2

    /** Where a point is on a [w] × [h] screen, and the point under a spot on it. */
    fun toScreen(p: MapPoint, v: MapView, w: Double, h: Double) = (worldX(p.lon) - v.x) * v.size + w / 2 to (worldY(p.lat) - v.y) * v.size + h / 2
    fun fromScreen(sx: Double, sy: Double, v: MapView, w: Double, h: Double): MapPoint {
        val x = v.x + (sx - w / 2) / v.size
        val y = v.y + (sy - h / 2) / v.size
        return MapPoint(atan(sinh(PI * (1 - 2 * y))) * 180 / PI, x * 360 - 180)
    }

    /** Zoom so that what is under ([sx], [sy]) stays there. */
    fun zoomAt(v: MapView, zoom: Double, sx: Double, sy: Double, w: Double, h: Double): MapView {
        val to = v.copy(zoom = zoom.coerceIn(MIN_ZOOM, MAX_ZOOM))
        val k = 1 / v.size - 1 / to.size
        return to.copy(x = v.x + (sx - w / 2) * k, y = v.y + (sy - h / 2) * k)
    }

    /** A view with all the points on it, no closer than zoom 21. */
    fun fitView(points: List<MapPoint>, w: Double, h: Double): MapView {
        val xs = points.map { worldX(it.lon) }
        val ys = points.map { worldY(it.lat) }
        val span = maxOf((xs.max() - xs.min()) / w, (ys.max() - ys.min()) / h, 1e-12)
        return MapView((xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2, log2(0.7 / span / 256).coerceIn(MIN_ZOOM, 21.0))
    }

    /** The points in metres east and north of the first one, on the WGS84 ellipsoid. */
    private fun metres(points: List<MapPoint>): List<DoubleArray> {
        val o = points.firstOrNull() ?: return emptyList()
        val a = o.lat * PI / 180
        val north = 111132.954 - 559.822 * cos(2 * a) + 1.175 * cos(4 * a)
        val east = 111412.84 * cos(a) - 93.5 * cos(3 * a) + 0.118 * cos(5 * a)
        return points.map { doubleArrayOf((it.lon - o.lon) * east, (it.lat - o.lat) * north) }
    }

    fun area(points: List<MapPoint>): Double {
        val m = metres(points)
        return abs(m.indices.sumOf { i -> val b = m[(i + 1) % m.size]; m[i][0] * b[1] - b[0] * m[i][1] }) / 2
    }

    /** Length of each side in metres, the last one back to the first corner. */
    fun sides(points: List<MapPoint>): List<Double> {
        val m = metres(points)
        return m.indices.map { i -> val b = m[(i + 1) % m.size]; hypot(b[0] - m[i][0], b[1] - m[i][1]) }
    }

    private fun turn(a: DoubleArray, b: DoubleArray, c: DoubleArray) = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])

    /** Whether two sides cross, so the outline has no single inside to measure. */
    fun crossed(points: List<MapPoint>): Boolean {
        val p = metres(points)
        val n = p.size
        for (i in 0 until n) for (j in i + 2 until n) {
            if (i == 0 && j == n - 1) continue // neighbours
            val a = p[i]; val b = p[i + 1]; val c = p[j]; val d = p[(j + 1) % n]
            if (turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0) return true
        }
        return false
    }

    /** The size to use in whole m², or 0 while the outline can't be measured yet. */
    fun measured(points: List<MapPoint>): Int = if (points.size > 2 && !crossed(points)) area(points).roundToInt() else 0

    /** Where a tapped corner goes in the list: on a side (within [near]) it splits that side, otherwise it goes last. */
    fun cornerIndex(points: List<MapPoint>, sx: Double, sy: Double, v: MapView, w: Double, h: Double, near: Double): Int {
        val s = points.map { toScreen(it, v, w, h) }
        for (i in 0 until s.size - 1) {
            val (ax, ay) = s[i]
            val dx = s[i + 1].first - ax
            val dy = s[i + 1].second - ay
            val len = dx * dx + dy * dy
            val t = if (len > 0) ((sx - ax) * dx + (sy - ay) * dy) / len else 0.0
            if (t > 0 && t < 1 && hypot(sx - ax - t * dx, sy - ay - t * dy) <= near) return i + 1
        }
        return points.size
    }

    /** The corner within [near] of a spot, or -1. */
    fun cornerAt(points: List<MapPoint>, sx: Double, sy: Double, v: MapView, w: Double, h: Double, near: Double): Int =
        points.indices.map { i -> toScreen(points[i], v, w, h).let { (x, y) -> i to hypot(x - sx, y - sy) } }
            .filter { it.second <= near }.minByOrNull { it.second }?.first ?: -1

    /** The photo level to load for a zoom, with [density] screen pixels to a dp. */
    fun photoLevel(zoom: Double, density: Double): Int = floor(zoom + log2(density) + 0.5).toInt().coerceAtMost(MapPhotos.MAX_LEVEL)

    /** The photos on the screen at a level as x to y, nearest the middle first. */
    fun photosFor(v: MapView, level: Int, w: Double, h: Double): List<Pair<Int, Int>> {
        val n = 1 shl level
        fun at(p: Double) = floor(p * n).toInt().coerceIn(0, n - 1)
        val dx = w / 2 / v.size
        val dy = h / 2 / v.size
        return (at(v.y - dy)..at(v.y + dy)).flatMap { y -> (at(v.x - dx)..at(v.x + dx)).map { x -> x to y } }
            .sortedBy { (x, y) -> hypot(x + 0.5 - v.x * n, y + 0.5 - v.y * n) }
    }
}
