package com.turfgdd.app.data

import kotlinx.serialization.Serializable
import kotlinx.serialization.Transient

@Serializable
data class Settings(
    val locationName: String = "Dubbo, NSW",
    val latitude: Double = -32.25,
    val longitude: Double = 148.60,
    val modelPreset: String = ModelPreset.COUCH_PARKES.id,
    val baseTempC: Double = 10.0,
    val reapplyGdd: Double = 220.0,
    val warnPercent: Int = 90,
    val lawnAreaM2: Double = 100.0,
    val primoConcGPerL: Double = 120.0,
    val defaultRateMl: Double = 0.0,
    val themeMode: Int = 0, // 0 system, 1 light, 2 dark
    val dynamicColor: Boolean = false,
    val notifyHour: Int = 7,
    val primoNotify: Boolean = true,
    val inputNotify: Boolean = true,
    val weatherAlerts: Boolean = true,
    val mowReminderDays: Int = 0,
    /** Morning reminder on watering days from the irrigation scheduler, at [waterHour]. */
    val waterNotify: Boolean = true,
    val waterHour: Int = 6,
    val defaultMowHeightMm: Double = 15.0, // no longer used (2.19 mowing guide uses mowHeightMm)
    /** Lawn cut height for the mowing guide. 0 = the grass type's guide height. */
    val mowHeightMm: Double = 0.0,
    /** Mow reminder on the mowing guide's predicted day instead of after a fixed number of days. */
    val mowReminderSmart: Boolean = false,
    // Spray windows, minutes after midnight (local time at the location)
    val amStartMin: Int = 7 * 60,
    val amEndMin: Int = 10 * 60,
    val pmStartMin: Int = 19 * 60,
    val pmEndMin: Int = 20 * 60 + 30,
    val maxWindKmh: Double = 20.0,
    val sprayAlerts: Boolean = true,
    val defaultTrendDays: Int = 30,
    // Nitrogen budget
    val nTargetKgPer100m2: Double = 0.0, // 0 = use default
    /** Month the nitrogen year starts, 1 to 12. 0 = follow the season planner (see [nSeasonMonth]). */
    val nSeasonStartMonth: Int = 0,
    // Seasonal soil-temperature timing alerts
    val soilAlerts: Boolean = true,
    // Heat and frost stress: hold off applications when the high reaches these (°C) or the low drops to frostC.
    val stressAlerts: Boolean = true,
    val herbHeatC: Double = 30.0,
    val pgrHeatC: Double = 35.0,
    val liquidHeatC: Double = 35.0,
    val granularHeatC: Double = 38.0,
    val frostC: Double = 2.0,
    // Backup
    val autoBackup: Boolean = false,
    val backupTreeUri: String = "",
    val lastAutoBackup: Long = 0,
    // Zones
    val selectedZoneId: Long = DEFAULT_ZONE_ID,
    // Cost
    val primoPricePerL: Double = 0.0,
    // Stock: the product that PGR logs take off (0 = none)
    val pgrProductId: Long = 0,
    // Disease risk (Home card + alerts). diseaseOff = comma-separated disease ids turned off.
    val diseaseAlerts: Boolean = true,
    val diseaseOff: String = "",
    val dollarSpotPct: Int = 20,
    // Clipping tracking: catcher size (L), ask in Log mow, and the day the last interval suggestion was answered (a lawn without zones)
    val catcherL: Double = 50.0,
    val askCatcher: Boolean = true,
    val clipDate: String = "",
)

const val DEFAULT_ZONE_ID = 1L
const val ALL_ZONES = 0L

/** Default yearly N target: Lawn Solutions Australia's maximum for TifTuf (1.4 kg actual N per 100 m² per year). */
const val DEFAULT_N_TARGET = 1.4

/**
 * A lawn zone. [modelPreset] blank = use the lawn's default GDD model (Settings). Otherwise the zone has its own grass
 * type, with its own base temperature and reapply interval.
 */
@Serializable
data class Zone(
    val id: Long,
    val name: String,
    val areaM2: Double,
    val modelPreset: String = "",
    val baseTempC: Double? = null,
    val reapplyGdd: Double? = null,
    /** Irrigation scheduler: soil type id (sandy, loam, clay; blank = loam), sprinkler rate (0 = unknown) and
     *  allowed watering days (0 = Monday … 6 = Sunday; empty = any day). */
    val soil: String = "",
    val sprinklerMmHr: Double = 0.0,
    val waterDays: List<Int> = emptyList(),
    /** Cut height for the mowing guide; null = lawn cut height / grass guide. */
    val mowHeightMm: Double? = null,
    /**
     * Deleted in Settings. The zone is kept so its old logs still have a name and area and don't count for other zones.
     * Left out of the file when false, so zones saved by earlier versions don't look edited to sync.
     */
    @OptIn(kotlinx.serialization.ExperimentalSerializationApi::class)
    @kotlinx.serialization.EncodeDefault(kotlinx.serialization.EncodeDefault.Mode.NEVER)
    val removed: Boolean = false,
    /** The day this zone's last interval suggestion was answered (Keep or Use). */
    @OptIn(kotlinx.serialization.ExperimentalSerializationApi::class)
    @kotlinx.serialization.EncodeDefault(kotlinx.serialization.EncodeDefault.Mode.NEVER)
    val clipDate: String = "",
) {
    val ownModel: Boolean get() = modelPreset.isNotBlank()

    /** Lawn settings with this zone's grass model applied. */
    fun applyTo(s: Settings): Settings {
        if (!ownModel) return s
        val p = ModelPreset.of(modelPreset)
        return s.copy(modelPreset = p.id, baseTempC = baseTempC ?: p.base, reapplyGdd = reapplyGdd ?: p.threshold)
    }
}

/** Cool-season grass (uses the cool-season growth potential curve). Custom models count as cool-season below a 5°C base. */
fun Settings.coolSeason(): Boolean = ModelPreset.of(modelPreset).let { if (it == ModelPreset.CUSTOM) baseTempC < 5.0 else it.cool }

/** Short name of the grass / model, e.g. "Kikuyu" or "Custom". */
fun Settings.grassName(): String = ModelPreset.of(modelPreset).short

@Serializable
data class Product(
    val id: Long,
    val name: String,
    val form: String = InputForm.GRANULAR,
    val category: String = InputCategory.FERT_GRANULAR.name,
    val npk: String = "",
    val rate: Double = 0.0,
    val rateUnit: String = "g/m²",
    val price: Double = 0.0,
    val packSize: Double = 0.0,
    val packUnit: String = "kg", // kg or L
    val reminderMode: String = ReminderMode.AUTO,
    val intervalDays: Int = 0,
    val notes: String = "",
    val brand: String = "",
    /** Set on a private copy of a shared library product: the library product's id and its website rate at copy time. */
    val libraryId: Long = 0,
    val libraryRate: Double = 0.0,
    val libraryRateUnit: String = "",
    /** Stock in the shed (see gdd/Stock.kt): amount in [packUnit] at the last stocktake, plus anything bought since. */
    val stockTracked: Boolean = false,
    val stockQty: Double = 0.0,
    /** Date (yyyy-MM-dd) and time (epoch ms) of the last stocktake. Logs after it come off the stock. */
    val stockDate: String = "",
    val stockAt: Long = 0,
    /** Warn when stock drops below this. 0 = enough for one more application. */
    val lowStockAt: Double = 0.0,
)

/** True for a copy of a library product whose rate is still the brand's website rate. */
val Product.rateFromWebsite: Boolean get() = libraryId != 0L && rate == libraryRate && rateUnit == libraryRateUnit

/** Without what only makes sense on a user's own copy: where it came from and the stock in their shed. */
fun Product.shared(): Product = copy(libraryId = 0, libraryRate = 0.0, libraryRateUnit = "", stockTracked = false, stockQty = 0.0, stockDate = "", stockAt = 0, lowStockAt = 0.0)

/** A private, editable copy of a shared library product. */
fun Product.copyOfLibrary(): Product = shared().copy(id = newId(), libraryId = id, libraryRate = rate, libraryRateUnit = rateUnit)

/**
 * Library products this user sees: not ones they already have (same id, which is how the owner's own products
 * look) and not ones they have copied.
 */
fun visibleLibrary(own: List<Product>, library: List<Product>): List<Product> {
    val ids = own.map { it.id }.toSet()
    val copied = own.map { it.libraryId }.filter { it != 0L }.toSet()
    return library.filter { it.id !in ids && it.id !in copied }.sortedWith(productOrder)
}

/** A product by id from the user's own list, then the shared library. */
fun findProduct(own: List<Product>, library: List<Product>, id: Long): Product? =
    if (id == 0L) null else own.firstOrNull { it.id == id } ?: library.firstOrNull { it.id == id }

/** "Brand · Name" when a brand is set. */
fun Product.label(): String = if (brand.isBlank() || name.startsWith(brand.trim(), ignoreCase = true)) name else "${brand.trim()} · $name"

/** Brand A–Z (no brand last), then name. */
val productOrder: Comparator<Product> = compareBy({ it.brand.isBlank() }, { it.brand.lowercase() }, { it.name.lowercase() })

/** Products matching every word of the query in brand, name, analysis or type. */
fun searchProducts(list: List<Product>, q: String): List<Product> {
    val words = q.lowercase().split(Regex("\\s+")).filter { it.isNotBlank() }
    val sorted = list.sortedWith(productOrder)
    if (words.isEmpty()) return sorted
    return sorted.filter { p ->
        val hay = "${p.brand} ${p.name} ${p.npk} ${InputCategory.of(p.category).label}".lowercase()
        words.all { hay.contains(it) }
    }
}

enum class ModelPreset(val id: String, val label: String, val short: String, val base: Double, val threshold: Double, val cool: Boolean, val note: String) {
    COUCH_PARKES(
        "couch_220", "Couch / bermuda, e.g. TifTuf", "Couch", 10.0, 220.0, false,
        "Base 10°C, reapply at 220 GDD. Peak suppression on hybrid bermudagrass occurs at about 166–177 GDD (base 10°C) " +
            "(Reasor et al. 2018). Reapplying at 1.3× the peak (Kreuser & Soldat 2011) gives ~216–230 GDD, used by Parkes & Reasor."
    ),
    COUCH_TIGHT("couch_180", "Couch – tighter control", "Couch (tight)", 10.0, 180.0, false,
        "Base 10°C, reapply at 180 GDD, i.e. right after peak suppression. More applications, more even regulation."),
    COUCH_RELAXED("couch_260", "Couch – relaxed (home lawn)", "Couch (relaxed)", 10.0, 260.0, false,
        "Base 10°C, reapply at 260 GDD. Bermudagrass showed little rebound growth, so longer intervals can work on lawns."),
    BUFFALO("buffalo_220", "Buffalo (St Augustine)", "Buffalo", 10.0, 220.0, false,
        "Base 10°C, reapply at 220 GDD. No GDD study exists for buffalo, so this uses the couch model. Trinexapac-ethyl " +
            "suppression on St Augustine lasts about 4 weeks (McCarty et al. 2004), similar to couch. Fine-tune against your clippings."),
    ZOYSIA("zoysia_220", "Zoysia", "Zoysia", 10.0, 220.0, false,
        "Base 10°C, reapply at 220 GDD. No GDD study exists for zoysia, so this uses the couch model. Suppression lasted " +
            "4–6 weeks in trials (Qian & Engelke 1999), so you may be able to stretch the interval."),
    KIKUYU("kikuyu_220", "Kikuyu", "Kikuyu", 10.0, 220.0, false,
        "Base 10°C, reapply at 220 GDD. No PGR timing study exists for kikuyu, so this uses the couch model. Kikuyu grows " +
            "hard and rebounds quickly, so watch for regrowth near the end of each interval."),
    RYEGRASS("rye_200", "Perennial ryegrass", "Ryegrass", 0.0, 200.0, true,
        "Base 0°C, reapply every 200 GDD. No ryegrass study exists, so this uses the cool-season model for bentgrass " +
            "and Poa (Kreuser & Soldat 2011)."),
    KBG("kbg_200", "Kentucky bluegrass", "Kentucky blue", 0.0, 200.0, true,
        "Base 0°C, reapply every 200 GDD. PGRs suppress Kentucky bluegrass less than bentgrass, and intervals stretch " +
            "at high rates (Henke, Soldat & Kreuser 2017). 200 GDD is the safe start at lawn rates."),
    TALL_FESCUE("fescue_200", "Tall fescue", "Tall fescue", 0.0, 200.0, true,
        "Base 0°C, reapply every 200 GDD. No GDD study exists for tall fescue, so this uses the cool-season model " +
            "(Kreuser & Soldat 2011). High-rate trials held suppression for 4–6 weeks."),
    BENTGRASS("bent_200", "Bentgrass (cool-season, Kreuser)", "Bentgrass", 0.0, 200.0, true,
        "Base 0°C, reapply every 200 GDD (Kreuser & Soldat 2011). For cool-season grasses only."),
    CUSTOM("custom", "Custom", "Custom", 10.0, 220.0, false, "Your own base temperature and interval.");

    companion object { fun of(id: String) = entries.firstOrNull { it.id == id } ?: CUSTOM }
}

@Serializable
data class PrimoApp(
    val id: Long,
    val date: String,
    val rateMlPer100m2: Double,
    val areaM2: Double,
    val notes: String = "",
    val zoneId: Long = ALL_ZONES,
    val photos: List<String> = emptyList(),
)

@Serializable
data class MowEntry(
    val id: Long,
    val date: String,
    val heightMm: Double,
    val clippingsCollected: Boolean = false,
    val notes: String = "",
    val zoneId: Long = ALL_ZONES,
    val photos: List<String> = emptyList(),
    /** Catcher fill: number of catchers of [catcherL] litres, null = not recorded. Left out of the file when blank, like [Zone.removed]. */
    @OptIn(kotlinx.serialization.ExperimentalSerializationApi::class)
    @kotlinx.serialization.EncodeDefault(kotlinx.serialization.EncodeDefault.Mode.NEVER)
    val catcher: Double? = null,
    @OptIn(kotlinx.serialization.ExperimentalSerializationApi::class)
    @kotlinx.serialization.EncodeDefault(kotlinx.serialization.EncodeDefault.Mode.NEVER)
    val catcherL: Double? = null,
)

object InputForm { const val GRANULAR = "Granular"; const val LIQUID = "Liquid"; val all = listOf(GRANULAR, LIQUID) }

object ReminderMode { const val NONE = "NONE"; const val MANUAL = "MANUAL"; const val AUTO = "AUTO" }

/** Category with a default "auto" reminder rule. gdd = 0 means a plain calendar interval. */
enum class InputCategory(val label: String, val autoGdd: Double, val autoMaxDays: Int, val why: String) {
    FERT_GRANULAR("Fertiliser (granular)", 600.0, 70,
        "Slow-release granular N usually lasts ~6–8 weeks in summer. Due after 600 GDD or 70 days."),
    FERT_LIQUID("Fertiliser (liquid / foliar)", 200.0, 35,
        "Foliar feeds are used up quickly by actively growing couch. Due after 200 GDD or 35 days."),
    IRON("Iron", 150.0, 28,
        "Iron colour response fades as new leaves grow out. Due after 150 GDD or 28 days."),
    BIOSTIM("Seaweed / biostimulant", 200.0, 28,
        "Seaweed and biostimulants are usually applied every 2–4 weeks in the growing season. Due after 200 GDD or 28 days."),
    WETTING("Wetting agent", 0.0, 30, "Most soil surfactants are labelled for ~monthly use. Due after 30 days."),
    PRE_EM("Pre-emergent herbicide", 0.0, 90, "Pre-emergent barriers typically last ~3 months. Due after 90 days."),
    POST_EM("Post-emergent herbicide", 0.0, 42, "Follow-up spot spray check. Due after 42 days."),
    FUNG_INSECT("Fungicide / insecticide", 0.0, 28, "Typical residual is 2–4 weeks. Due after 28 days."),
    AMENDMENT("Soil amendment (lime, gypsum, etc.)", 0.0, 180, "Amendments are slow acting. Due after 180 days."),
    TOPDRESS("Topdressing / sand", 0.0, 120, "Due after 120 days."),
    OTHER("Other", 0.0, 30, "Due after 30 days.");

    companion object { fun of(name: String) = if (name == "IRON_BIO") IRON else entries.firstOrNull { it.name == name } ?: OTHER }
}

@Serializable
data class InputEntry(
    val id: Long,
    val date: String,
    val form: String = InputForm.GRANULAR,
    val category: String = InputCategory.FERT_GRANULAR.name,
    val product: String,
    val rate: Double,
    val rateUnit: String = "g/m²",
    val npk: String = "",
    val notes: String = "",
    val reminderMode: String = ReminderMode.AUTO,
    val intervalDays: Int = 0,
    val reminderDone: Boolean = false,
    val zoneId: Long = ALL_ZONES,
    val photos: List<String> = emptyList(),
    val productId: Long = 0,
    /** The area this log covered (m²), so later changes to the zones don't change its amounts. null = a log from before 2.30. */
    @OptIn(kotlinx.serialization.ExperimentalSerializationApi::class)
    @kotlinx.serialization.EncodeDefault(kotlinx.serialization.EncodeDefault.Mode.NEVER)
    val areaM2: Double? = null,
)

@Serializable
data class WaterEntry(
    val id: Long,
    val date: String,
    val mm: Double,
    val notes: String = "",
    val zoneId: Long = ALL_ZONES,
    val photos: List<String> = emptyList(),
    /** The area this log covered (m²), so later changes to the zones don't change its amounts. null = a log from before 2.30. */
    @OptIn(kotlinx.serialization.ExperimentalSerializationApi::class)
    @kotlinx.serialization.EncodeDefault(kotlinx.serialization.EncodeDefault.Mode.NEVER)
    val areaM2: Double? = null,
)

/**
 * One lawn work job: scalping, dethatching, scarifying, coring or top dressing ([job] is a [com.turfgdd.app.gdd.WorkJob] id).
 * [done] = false for a planned one. [mm] = height of cut for a scalp, otherwise the depth, 0 = not recorded. The steps of a
 * renovation share a [group] (0 = a one-off job), and PGR waits [holdDays] after the last one.
 */
@Serializable
data class WorkEntry(
    val id: Long,
    val date: String,
    val job: String,
    val done: Boolean = false,
    val mm: Double = 0.0,
    val zoneId: Long = ALL_ZONES,
    val notes: String = "",
    val photos: List<String> = emptyList(),
    val group: Long = 0,
    val holdDays: Int = 0,
    /** The zones when it is for some of them; [zoneId] is then ALL_ZONES. */
    @OptIn(kotlinx.serialization.ExperimentalSerializationApi::class)
    @kotlinx.serialization.EncodeDefault(kotlinx.serialization.EncodeDefault.Mode.NEVER)
    val zones: List<Long> = emptyList(),
    /** The area it covered (m²), saved once it is done. */
    @OptIn(kotlinx.serialization.ExperimentalSerializationApi::class)
    @kotlinx.serialization.EncodeDefault(kotlinx.serialization.EncodeDefault.Mode.NEVER)
    val areaM2: Double? = null,
)

@Serializable
data class AppData(
    val version: Int = 1,
    val settings: Settings = Settings(),
    val primo: List<PrimoApp> = emptyList(),
    val mows: List<MowEntry> = emptyList(),
    val inputs: List<InputEntry> = emptyList(),
    val water: List<WaterEntry> = emptyList(),
    val notified: Set<String> = emptySet(),
    val zones: List<Zone> = emptyList(),
    val products: List<Product> = emptyList(),
    /** Season planner items (Logs > Planner). */
    val plan: List<PlanItem> = emptyList(),
    /** Jobs moved or removed on the Today card. */
    val marks: List<Mark> = emptyList(),
    /** Lawn work: renovations and one-off scalping, coring and so on, done and planned. */
    val works: List<WorkEntry> = emptyList(),
    /** True for the Trends/Logs "All areas" view (never saved). */
    @Transient val allAreas: Boolean = false,
) {
    fun markFor(key: String): Mark? = marks.filter { it.key == key }.maxByOrNull { it.id }
    fun clearMarks(keys: List<String>): AppData = copy(marks = marks.filter { it.key !in keys })

    /** Moves jobs to [date], or removes them for this time when it is null. Marks over a year old are dropped. */
    fun setMarks(keys: List<String>, date: java.time.LocalDate?, on: java.time.LocalDate): AppData {
        val base = newId()
        val oldest = on.minusDays(400).toString()
        return copy(marks = clearMarks(keys).marks.filter { it.on >= oldest } +
            keys.mapIndexed { i, k -> Mark(base + i, k, date?.toString() ?: "", on.toString()) })
    }

    /** Zones in use (not the deleted ones). */
    fun zoneList(): List<Zone> = zones.filter { !it.removed }.ifEmpty { listOf(Zone(DEFAULT_ZONE_ID, "Lawn", settings.lawnAreaM2)) }
    fun currentZone(): Zone = zoneList().let { z -> z.firstOrNull { it.id == settings.selectedZoneId } ?: z.first() }
    val multiZone: Boolean get() = zones.count { !it.removed } > 1
    /** Logs need a zone name next to them: 2+ zones, or logs left over from a deleted one. */
    val showZoneNames: Boolean get() = zones.size > 1
    fun isRemovedZone(id: Long): Boolean = zones.any { it.id == id && it.removed }

    /** Deletes a zone: its logs stay in the history without counting for the other zones, and its planned items go. */
    fun removeZone(id: Long): AppData {
        val all = zones.map { if (it.id == id) it.copy(removed = true) else it }
        val left = all.filter { !it.removed }
        if (left.isEmpty() || left.size == zoneList().size) return this
        return stampAreas().let { d -> d.copy(works = d.works.mapNotNull { if (it.done) it else com.turfgdd.app.gdd.dropWorkZone(it, id) }) }.copy(zones = all, plan = plan.mapNotNull { com.turfgdd.app.gdd.dropPlanZone(it, id) },
            settings = if (settings.selectedZoneId == id) settings.copy(selectedZoneId = left.first().id) else settings)
    }
    fun zoneName(id: Long): String = if (id == ALL_ZONES) "All zones" else zoneList().firstOrNull { it.id == id }?.name
        ?: zones.firstOrNull { it.id == id }?.let { "${it.name} (removed)" } ?: "?"
    val totalAreaM2: Double get() = zoneList().sumOf { it.areaM2 }
    fun areaFor(zoneId: Long): Double = if (zoneId == ALL_ZONES) totalAreaM2 else (zoneList() + zones).firstOrNull { it.id == zoneId }?.areaM2 ?: totalAreaM2

    /** The area an input or irrigation log covered: the one saved with it, or today's for logs from before 2.30. */
    fun entryArea(e: InputEntry): Double = e.areaM2?.takeIf { it > 0 } ?: areaFor(e.zoneId)
    fun entryArea(e: WaterEntry): Double = e.areaM2?.takeIf { it > 0 } ?: areaFor(e.zoneId)
    fun entryArea(w: WorkEntry): Double = w.areaM2?.takeIf { it > 0 } ?: w.zones.ifEmpty { listOf(w.zoneId) }.sumOf { areaFor(it) }

    /** Saves today's area with every log that has none, so a change to the zones doesn't change the amounts in old logs. */
    fun stampAreas(): AppData = copy(inputs = inputs.map { it.copy(areaM2 = entryArea(it)) }, water = water.map { it.copy(areaM2 = entryArea(it)) },
        works = works.map { if (it.done) it.copy(areaM2 = entryArea(it)) else it })

    /** Changes a zone's area. [past] = the old area was wrong, so the logs are corrected too; otherwise they keep the area they had. */
    fun setZoneArea(id: Long, area: Double, past: Boolean = false): AppData {
        val old = zoneList().firstOrNull { it.id == id }
        if (old == null || old.areaM2 == area) return this
        fun fix(zoneId: Long, a: Double?) = when {
            a == null || a <= 0 -> a
            zoneId == id -> area
            zoneId == ALL_ZONES -> maxOf(area, a + area - old.areaM2)
            else -> a
        }
        fun fixWork(w: WorkEntry) = if (w.zones.isEmpty() || (w.areaM2 ?: 0.0) <= 0) fix(w.zoneId, w.areaM2) else if (id in w.zones) maxOf(area, w.areaM2!! + area - old.areaM2) else w.areaM2
        val x = if (past) copy(works = works.map { it.copy(areaM2 = fixWork(it)) }, inputs = inputs.map { it.copy(areaM2 = fix(it.zoneId, it.areaM2)) }, water = water.map { it.copy(areaM2 = fix(it.zoneId, it.areaM2)) }) else stampAreas()
        return x.copy(zones = x.zones.map { if (it.id == id) it.copy(areaM2 = area) else it })
    }

    /** Trends/Logs view: ALL_ZONES = every entry across the whole lawn, otherwise one zone. */
    fun forView(zoneId: Long): AppData =
        if (zoneId != ALL_ZONES || !showZoneNames) forZone(zoneList().firstOrNull { it.id == zoneId } ?: currentZone())
        else copy(settings = settings.copy(lawnAreaM2 = totalAreaM2), allAreas = true)

    /** Data as seen from one zone: entries for that zone plus whole-lawn entries; lawn area = zone area. */
    fun forZone(z: Zone): AppData {
        fun ok(id: Long) = id == ALL_ZONES || id == z.id || (!multiZone && !isRemovedZone(id))
        return copy(
            // A zone's own grass only counts with 2+ zones; a single lawn uses the GDD model in Settings.
            settings = (if (multiZone) z.applyTo(settings) else settings).copy(lawnAreaM2 = z.areaM2),
            primo = primo.filter { ok(it.zoneId) }, mows = mows.filter { ok(it.zoneId) },
            inputs = inputs.filter { ok(it.zoneId) }, water = water.filter { ok(it.zoneId) },
            plan = plan.filter { if (it.zones.isNotEmpty()) it.zones.any(::ok) else ok(it.zoneId) },
            works = works.filter { if (it.zones.isNotEmpty()) it.zones.any(::ok) else ok(it.zoneId) },
        )
    }
}

/**
 * What was done to a job on the Today card. [date] = the day it was moved to, or blank when it was removed for this time;
 * [on] = the day that was done. A job's [key] names the log it follows, so a new log starts clean.
 */
@Serializable
data class Mark(val id: Long, val key: String, val date: String = "", val on: String)

/**
 * One item in the season planner. [kind] is a PlanKind name (PGR, FERT, PRE_EM, WETTING, INPUT = one product on a picked day).
 * PGR items are a window from [date] to [endDate]; the spray dates inside it come from the GDD model.
 * [nKg] = planned kg N per 100 m² for a fertiliser with no product yet. [soil] = "spring" or "autumn" when a
 * pre-emergent follows the soil temperature instead of the fixed date. [loggedId] = the input logged from it.
 */
@Serializable
data class PlanItem(
    val id: Long,
    val kind: String,
    val date: String,
    val endDate: String = "",
    val zoneId: Long = ALL_ZONES,
    val productId: Long = 0,
    val product: String = "",
    val form: String = InputForm.GRANULAR,
    val category: String = "",
    val rate: Double = 0.0,
    val rateUnit: String = "g/m²",
    val npk: String = "",
    val nKg: Double = 0.0,
    val soil: String = "",
    val notes: String = "",
    val loggedId: Long = 0,
    /** The zones of a planned input that is for some of them; [zoneId] is then ALL_ZONES. */
    @kotlinx.serialization.EncodeDefault(kotlinx.serialization.EncodeDefault.Mode.NEVER)
    val zones: List<Long> = emptyList(),
)

@Serializable
data class WeatherDay(
    val date: String,
    val tMax: Double? = null,
    val tMin: Double? = null,
    val rain: Double? = null,
    val et0: Double? = null,
    val soil: Double? = null,
    /** Forecast-only extras for the 14-day table (WMO weather code, max rain chance %, max wind/gust km/h, dominant direction °). */
    val code: Int? = null,
    val rainProb: Double? = null,
    val wind: Double? = null,
    val gust: Double? = null,
    val windDir: Double? = null,
)

@Serializable
data class WeatherCache(
    val latitude: Double,
    val longitude: Double,
    val archive: List<WeatherDay> = emptyList(),
    val archiveFetched: Long = 0,
    val recent: List<WeatherDay> = emptyList(),
    val recentFetched: Long = 0,
    /** First forecast date (the local "today" at fetch time). */
    val forecastFrom: String = "",
    val currentTemp: Double? = null,
    val hourly: List<HourWx> = emptyList(),
    /** Bumped when the archive gains fields (2 = daily wind, for the report's spray record). */
    val archiveVersion: Int = 0,
)

const val ARCHIVE_VERSION = 2

/** Hourly forecast used for spray conditions. time = local "yyyy-MM-ddTHH:mm". */
@Serializable
data class HourWx(
    val time: String,
    val temp: Double? = null,
    val rh: Double? = null,
    val wind: Double? = null,
    val gust: Double? = null,
    val rainProb: Double? = null,
    val rain: Double? = null,
)

fun newId(): Long = System.currentTimeMillis() * 1000 + (0..999).random()
