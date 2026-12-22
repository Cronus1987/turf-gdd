package com.turfgdd.app.gdd

import com.turfgdd.app.data.ALL_ZONES
import com.turfgdd.app.data.AppData
import com.turfgdd.app.data.DEFAULT_ZONE_ID
import com.turfgdd.app.data.ModelPreset
import com.turfgdd.app.data.PrimoApp
import com.turfgdd.app.data.Records
import com.turfgdd.app.data.Settings
import com.turfgdd.app.data.Zone
import com.turfgdd.app.data.coolSeason
import com.turfgdd.app.data.newId
import com.turfgdd.app.ui.num
import kotlinx.serialization.Serializable

// Guided setup: when it shows, what it starts with and what its answers change. Same rules as web/js/setupplan.js.

/**
 * Grasses to pick from. "Not sure" ([name] set) uses the couch or cool-season numbers as a custom model, with a cut height
 * in the middle of the guides. [nTarget] = yearly nitrogen (kg/100 m²), 0 = the app's default (Lawn Solutions Australia's
 * TifTuf maximum). The others are the lower of the published university figures, converted from lb/1,000 sq ft: UC IPM
 * (ipm.ucanr.edu/TOOLS/TURF/MAINTAIN/fertrate.html), NC State (content.ces.ncsu.edu/caring-for-your-lawn-and-the-environment)
 * and University of Maryland (extension.umd.edu/node/3112).
 */
enum class SetupGrass(val id: String, val label: String, val nTarget: Double = 0.0, val display: String? = null, val base: Double = 0.0, val threshold: Double = 0.0, val height: Double = 0.0) {
    COUCH("couch_220", "Couch (TifTuf, Santa Ana, bermuda)"),
    BUFFALO("buffalo_220", "Buffalo (Sir Walter, Sapphire)", 1.0), // NC State 2 lb, UC 4 lb
    KIKUYU("kikuyu_220", "Kikuyu", 1.0), // UC 2 lb
    ZOYSIA("zoysia_220", "Zoysia", 1.0), // NC State 2 lb, UC 2 to 4 lb
    FESCUE("fescue_200", "Tall fescue", 1.3), // Maryland 2.7 lb, UC 3 to 6 lb
    RYE("rye_200", "Perennial ryegrass", 1.5), // NC State 3 lb, UC 4 to 6 lb
    KBG("kbg_200", "Kentucky bluegrass", 1.3), // Maryland 2.7 lb, UC 4 to 6 lb
    WARM("warm", "Not sure, browns off in winter", 0.0, "Warm-season grass", 10.0, 220.0, 30.0),
    COOL("cool", "Not sure, stays green in winter", 1.3, "Cool-season grass", 0.0, 200.0, 50.0);

    companion object {
        fun of(id: String?) = entries.firstOrNull { it.id == id }
        fun nameOf(id: String): String = of(id)?.display ?: ModelPreset.of(id).short
        fun nTargetOf(id: String?): Double = of(id)?.nTarget ?: 0.0
    }
}

@Serializable
data class GrassModel(val preset: String, val base: Double, val gdd: Double) {
    fun applyTo(s: Settings) = s.copy(modelPreset = preset, baseTempC = base, reapplyGdd = gdd)
}

/** One area in the setup. [corners] = its outline on the map, kept only until the setup is finished. Fields ending in 0 (and [model]) are what a zone had when the setup opened; blank for a new area. */
@Serializable
data class SetupArea(
    val id: Long = 0, val name: String, val m: String = "", val g: String = "", val h: Double = 0.0,
    val m0: String? = null, val g0: String? = null, val h0: Double = 0.0, val model: GrassModel? = null,
    val corners: List<MapPoint> = emptyList(),
) {
    /** The model this area will have: the picked grass, or the one it has now when the grass wasn't changed. */
    fun grass(): GrassModel {
        if (model != null && g == g0) return model
        val u = SetupGrass.of(g)
        if (u?.display != null) return GrassModel(ModelPreset.CUSTOM.id, u.base, u.threshold)
        return ModelPreset.of(g).let { GrassModel(it.id, it.base, it.threshold) }
    }
    val settings: Settings get() = grass().applyTo(Settings())
    val cool: Boolean get() = settings.coolSeason()
    val height: Double get() = if (h > 0) h else SetupGrass.of(g)?.height?.takeIf { it > 0 } ?: mowProfile(settings).defaultMm
    /** [height], or 0 when it's the grass guide's own. */
    val ownHeight: Double get() = if (height == mowProfile(settings).defaultMm) 0.0 else height
}

@Serializable
data class SetupPlace(val name: String, val latitude: Double, val longitude: Double)

@Serializable
data class SetupDraft(
    val loc: SetupPlace?, val areas: List<SetupArea>, val soil: String, val days: List<Int>, val rate: String,
    val catcher: Boolean, val size: String, val pgr: String, val last: String = "", val ml: String = "",
    val hour: Int, val mow: Boolean,
)

object Setup {
    /** Still on the settings the app came with, and no zones of its own. */
    fun untouched(d: AppData) = d.zones.isEmpty() && Records.isDefaultSettings(Records.sharedSettings(d.settings))

    /** A new lawn: nothing logged, planned or added, and every setting as the app came. */
    fun needed(d: AppData) = d.primo.isEmpty() && d.mows.isEmpty() && d.inputs.isEmpty() && d.water.isEmpty() &&
        d.products.isEmpty() && d.plan.isEmpty() && untouched(d)

    /** A further area starts on the first one's grass. */
    fun newArea(i: Int, first: SetupArea? = null) = SetupArea(name = when (i) { 0 -> "Front lawn"; 1 -> "Back lawn"; else -> "Area ${i + 1}" },
        g = first?.g ?: "", g0 = first?.g0?.takeIf { first.g.isNotEmpty() }, model = first?.model)

    /** What the setup starts with: blank for a new lawn, otherwise filled in from the current settings. */
    fun draft(d: AppData): SetupDraft {
        val s = d.settings
        val z0 = d.zoneList().first()
        val fresh = needed(d)
        return SetupDraft(
            loc = if (fresh) null else SetupPlace(s.locationName, s.latitude, s.longitude),
            areas = if (fresh) listOf(newArea(0)) else d.zoneList().map { z ->
                val m = if (d.multiZone) z.applyTo(s) else s
                val h = targetHeight(d, z)
                val p = ModelPreset.of(m.modelPreset).id
                SetupArea(z.id, z.name, num(z.areaM2), p, h, num(z.areaM2), p, h, GrassModel(p, m.baseTempC, m.reapplyGdd))
            },
            soil = z0.soil.ifEmpty { "loam" }, days = z0.waterDays, rate = if (z0.sprinklerMmHr > 0) num(z0.sprinklerMmHr) else "",
            catcher = s.askCatcher, size = num(if (s.catcherL > 0) s.catcherL else 50.0),
            pgr = if (fresh) "" else if (d.primo.isNotEmpty() && s.primoNotify) "yes" else "no",
            hour = s.notifyHour, mow = fresh || s.mowReminderSmart,
        )
    }

    private fun n(v: String): Double = v.trim().replace(',', '.').toDoubleOrNull()?.takeIf { it > 0 && it.isFinite() } ?: 0.0

    /** What is missing on a step, or "" when it's fine to go on. */
    fun needs(step: Int, x: SetupDraft, today: String): String = when {
        step == 1 && x.loc == null -> "Choose your town to carry on"
        step == 2 && !x.areas.all { it.name.isNotBlank() && n(it.m) > 0 && it.g.isNotEmpty() } -> "Add a name, a size and a grass for each area"
        step == 3 && x.rate.isNotBlank() && n(x.rate) == 0.0 -> "Check the sprinkler rate, or leave it blank"
        step == 4 && x.catcher && n(x.size) == 0.0 -> "Add your catcher size in litres"
        step == 4 && x.pgr.isEmpty() -> "Choose yes or no for PGR to carry on"
        step == 4 && x.pgr == "yes" && (x.last.isNotEmpty() || x.ml.isNotBlank()) && !(x.last.isNotEmpty() && x.last <= today && n(x.ml) > 0) ->
            "Add both the date and the rate, or leave both blank"
        else -> ""
    }

    /**
     * The lawn with the setup's answers in it. Only answers that differ from what the setup started with are written, so
     * running it again on a lawn with logs keeps its logs, its zones and anything the setup doesn't ask about.
     */
    fun apply(d: AppData, x: SetupDraft): AppData {
        val start = draft(d)
        val first = x.areas.first()
        val wasMulti = d.multiZone
        val multi = wasMulti || x.areas.size > 1
        val id0 = newId()
        val old = d.zoneList()
        val blank = d.zones.isEmpty() && x.areas.none { it.id != 0L }
        fun isNew(a: SetupArea) = old.none { it.id == a.id }
        var r = if (blank || d.zones.any { !it.removed }) d else d.copy(zones = d.zones + old)
        if (x.areas.any(::isNew)) r = r.stampAreas()
        for (a in x.areas) if (!isNew(a) && a.m != a.m0) r = r.setZoneArea(a.id, n(a.m))

        var s = r.settings
        fun mowEdited(a: SetupArea) = a.g != a.g0 || a.height != a.h0
        x.loc?.let { s = s.copy(locationName = it.name, latitude = it.latitude, longitude = it.longitude) }
        if (!wasMulti) {
            // Until now it was one lawn, so the first area's grass is the lawn default. Other areas get their own only if it differs.
            if (first.g != first.g0) {
                s = first.grass().applyTo(s)
                if (s.nTargetKgPer100m2 <= 0 || s.nTargetKgPer100m2 == SetupGrass.nTargetOf(first.g0)) s = s.copy(nTargetKgPer100m2 = SetupGrass.nTargetOf(first.g))
            }
            if (multi) s = s.copy(mowHeightMm = 0.0) else if (mowEdited(first)) s = s.copy(mowHeightMm = first.ownHeight)
            if (!multi && first.m != first.m0) s = s.copy(lawnAreaM2 = n(first.m))
        }
        fun make(a: SetupArea, z: Zone): Zone {
            val added = isNew(a)
            var y = z.copy(name = a.name.trim())
            if (added || x.soil != start.soil) y = y.copy(soil = x.soil)
            if (added || x.days != start.days) y = y.copy(waterDays = x.days)
            if (added || x.rate != start.rate) y = y.copy(sprinklerMmHr = n(x.rate))
            if (if (wasMulti) added || a.g != a.g0 else multi && a.g != first.g) y = a.grass().let { y.copy(modelPreset = it.preset, baseTempC = it.base, reapplyGdd = it.gdd) }
            else if (added || !wasMulti && multi) y = y.copy(modelPreset = "", baseTempC = null, reapplyGdd = null)
            if (if (wasMulti) mowEdited(a) else multi) y = y.copy(mowHeightMm = (if (wasMulti) a.height else a.ownHeight).takeIf { it > 0 })
            return y
        }
        // On a new lawn the first area takes the place of the built-in "Lawn".
        val zones = r.zones.map { z -> if (z.removed) z else x.areas.firstOrNull { it.id == z.id }?.let { make(it, z) } ?: z } +
            x.areas.mapIndexedNotNull { i, a -> if (isNew(a)) make(a, Zone(if (blank && i == 0) DEFAULT_ZONE_ID else id0 + i, "", n(a.m))) else null }

        s = s.copy(askCatcher = x.catcher, catcherL = if (x.catcher && x.size != start.size) n(x.size) else s.catcherL,
            mowReminderSmart = x.mow, notifyHour = x.hour,
            // Without a PGR log there is nothing to remind about, so "no" only has something to turn off once there are logs.
            primoNotify = if (x.pgr == "yes") true else if (d.primo.isNotEmpty()) false else s.primoNotify)
        r = r.copy(settings = s, zones = zones)
        if (x.pgr != "yes" || d.primo.isNotEmpty() || x.last.isEmpty() || n(x.ml) == 0.0) return r
        return r.copy(primo = listOf(PrimoApp(id0 + 100, x.last, n(x.ml), r.totalAreaM2, zoneId = ALL_ZONES)))
    }
}
