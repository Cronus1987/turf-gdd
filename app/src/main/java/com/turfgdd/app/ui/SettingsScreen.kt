package com.turfgdd.app.ui

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.text.input.ImeAction
import androidx.core.content.ContextCompat
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.unit.dp
import com.turfgdd.app.data.AppData
import com.turfgdd.app.data.ModelPreset
import com.turfgdd.app.data.Place
import com.turfgdd.app.data.Places
import com.turfgdd.app.data.Repo
import com.turfgdd.app.data.Settings
import com.turfgdd.app.data.Storage
import com.turfgdd.app.data.Zone
import com.turfgdd.app.data.DEFAULT_N_TARGET
import com.turfgdd.app.data.newId
import com.turfgdd.app.notify.Notifier
import com.turfgdd.app.gdd.Soil
import com.turfgdd.app.gdd.nSeasonMonth
import com.turfgdd.app.gdd.seasonStartMonth
import com.turfgdd.app.gdd.WATER_DOW
import com.turfgdd.app.notify.Scheduler
import androidx.compose.ui.focus.onFocusChanged
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import java.time.LocalDate
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

private fun set(f: (Settings) -> Settings) = Repo.update { it.copy(settings = f(it.settings)) }

/** A numeric field bound to a setting. Saves when you leave the field or the screen, and only an edit: what's shown is rounded. */
@Composable
private fun SettingNumber(label: String, value: Double, suffix: String? = null, supporting: String? = null,
                          min: Double = Double.NEGATIVE_INFINITY, max: Double = Double.POSITIVE_INFINITY,
                          modifier: Modifier = Modifier, onCommit: (Double) -> Unit) {
    var text by remember(value) { mutableStateOf(num(value, 4)) }
    val v = parseNum(text)
    val ok = v != null && v in min..max
    val commit by rememberUpdatedState { if (ok && text != num(value, 4)) onCommit(v!!) else if (!ok) text = num(value, 4) }
    var focused by remember { mutableStateOf(false) }
    DisposableEffect(Unit) { onDispose { commit() } }
    LifecycleEventEffect(Lifecycle.Event.ON_PAUSE) { if (ok) commit() }
    val focus = LocalFocusManager.current
    NumberField(label, text, { text = it }, modifier.onFocusChanged { if (focused && !it.isFocused) commit(); focused = it.isFocused },
        suffix = suffix, supporting = if (ok) supporting else rangeText(min, max), error = !ok,
        keyboardActions = KeyboardActions(onDone = { focus.clearFocus() }))
}

/** What a number setting accepts, for when what's typed isn't it. */
internal fun rangeText(min: Double, max: Double) = when {
    min.isInfinite() && max.isInfinite() -> "Enter a number"
    max.isInfinite() -> "Enter ${num(min)} or more"
    else -> "Enter ${num(min)} to ${num(max)}"
}

@Composable
internal fun SettingSwitch(title: String, sub: String?, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(Modifier.fillMaxWidth().padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.bodyLarge)
            if (sub != null) Text(sub, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Switch(checked, onChange)
    }
}

/** Town search and "Use my location" (GPS). */
@Composable
fun PlaceSearch(onChoose: (name: String, latitude: Double, longitude: Double) -> Unit) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    val focus = LocalFocusManager.current
    var query by remember { mutableStateOf("") }
    var results by remember { mutableStateOf<List<Place>?>(null) }
    var busy by remember { mutableStateOf<String?>(null) } // "search" or "gps"
    var error by remember { mutableStateOf<String?>(null) }

    fun choose(name: String, lat: Double, lon: Double) {
        onChoose(name, lat, lon)
        results = null; query = ""; error = null
    }
    fun search() {
        if (query.trim().length < 2 || busy != null) return
        focus.clearFocus()
        busy = "search"; error = null
        scope.launch {
            runCatching { withContext(Dispatchers.IO) { Places.search(query) } }
                .onSuccess { results = it; if (it.isEmpty()) error = "No towns found for \"${query.trim()}\". Check the spelling or try a nearby town." }
                .onFailure { error = "Couldn't search right now. Check your internet connection." }
            busy = null
        }
    }
    fun locate() {
        busy = "gps"; error = null; results = null
        scope.launch {
            val loc = Places.currentLocation(ctx)
            if (loc == null) {
                error = "Couldn't get your location. Check Location is turned on in the phone's quick settings, then try again."
            } else {
                val lat = Places.round4(loc.latitude); val lon = Places.round4(loc.longitude)
                choose(withContext(Dispatchers.IO) { Places.nameFor(lat, lon) }, lat, lon)
            }
            busy = null
        }
    }
    val permission = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { granted ->
        if (granted.values.any { it }) locate()
        else error = "Location permission is off. Allow it for Turf Pilot in the phone's Settings > Apps > Turf Pilot > Permissions, or search for your town instead."
    }

    Column {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedTextField(query, { query = it }, label = { Text("Search for your town or suburb") },
                placeholder = { Text("e.g. Dubbo or 2830") }, singleLine = true, modifier = Modifier.weight(1f),
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search), keyboardActions = KeyboardActions(onSearch = { search() }))
            FilledTonalIconButton(onClick = { search() }, enabled = busy == null && query.trim().length >= 2) {
                if (busy == "search") CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp)
                else Icon(Icons.Filled.Search, contentDescription = "Search")
            }
        }
        results?.takeIf { it.isNotEmpty() }?.let { list ->
            Spacer(Modifier.height(6.dp))
            OutlinedCard(Modifier.fillMaxWidth()) {
                list.forEachIndexed { i, p ->
                    if (i > 0) HorizontalDivider()
                    Row(Modifier.fillMaxWidth().clickable { choose(p.label, p.latitude, p.longitude) }.padding(horizontal = 12.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        Icon(Icons.Filled.Place, null, Modifier.size(18.dp), tint = MaterialTheme.colorScheme.primary)
                        Column(Modifier.weight(1f)) {
                            Text(p.label, style = MaterialTheme.typography.bodyLarge)
                            if (p.detail.isNotEmpty()) Text(p.detail, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }
        }
        Spacer(Modifier.height(8.dp))
        OutlinedButton(onClick = {
            val perms = arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION)
            if (perms.any { ContextCompat.checkSelfPermission(ctx, it) == PackageManager.PERMISSION_GRANTED }) locate() else permission.launch(perms)
        }, enabled = busy == null) {
            if (busy == "gps") CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp)
            else Icon(Icons.Filled.MyLocation, null, Modifier.size(18.dp))
            Spacer(Modifier.width(8.dp)); Text("Use my location")
        }
        error?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(top = 4.dp)) }
    }
}

/** Location: search or GPS, and the name / coordinates by hand. */
@Composable
private fun LocationCard(s: Settings, onLocationChanged: () -> Unit) {
    val ctx = LocalContext.current
    fun choose(name: String, lat: Double, lon: Double) {
        set { it.copy(locationName = name, latitude = lat, longitude = lon) }; onLocationChanged()
        toast(ctx, "Location set to $name")
    }
    SectionCard(title = "Location", icon = Icons.Filled.Place,
            fold = Fold("set-location", s.locationName)) {
        PlaceSearch(::choose)
        Spacer(Modifier.height(8.dp))
        var name by remember(s.locationName) { mutableStateOf(s.locationName) }
        OutlinedTextField(name, { name = it; set { st -> st.copy(locationName = it) } }, label = { Text("Name") },
            singleLine = true, modifier = Modifier.fillMaxWidth())
        Spacer(Modifier.height(8.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            SettingNumber("Latitude", s.latitude, min = -90.0, max = 90.0, modifier = Modifier.weight(1f)) { v ->
                set { it.copy(latitude = v) }; onLocationChanged()
            }
            SettingNumber("Longitude", s.longitude, min = -180.0, max = 180.0, modifier = Modifier.weight(1f)) { v ->
                set { it.copy(longitude = v) }; onLocationChanged()
            }
        }
        TextButton(onClick = { choose("Dubbo, NSW", -32.25, 148.60) }) { Text("Reset to Dubbo") }
        Text("Search finds the town centre. For your exact yard, tap \"Use my location\" while you're at home, or type the coordinates.",
            style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
fun SettingsScreen(data: AppData, onLocationChanged: () -> Unit, onSetup: () -> Unit = {}) {
    val s = data.settings
    val ctx = LocalContext.current
    val uri = LocalUriHandler.current
    val preset = ModelPreset.of(s.modelPreset)

    // Backups hold every photo, so they are written and read in the background.
    val scope = rememberCoroutineScope()
    var working by remember { mutableStateOf(false) }
    fun backup(done: String, run: () -> Result<Unit>) {
        working = true
        scope.launch {
            withContext(Dispatchers.IO) { run() }.onSuccess { toast(ctx, done) }.onFailure { toast(ctx, "Backup failed: ${it.message}") }
            working = false
        }
    }

    val exportLauncher = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/zip")) { u ->
        if (u != null) backup("Backup saved") { runCatching { ctx.contentResolver.openOutputStream(u)?.use { Storage.writeBackup(ctx, it) } ?: error("Couldn't open file") } }
    }
    var pendingImport by remember { mutableStateOf<PendingRestore?>(null) }
    val importLauncher = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { u ->
        if (u != null) scope.launch {
            withContext(Dispatchers.IO) { runCatching { ctx.contentResolver.openInputStream(u)?.use { it.readBytes() }?.let { PendingRestore(it, Storage.readData(it).getOrNull()) } } }
                .onSuccess { pendingImport = it }.onFailure { toast(ctx, "Couldn't read file") }
        }
    }
    val folderLauncher = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocumentTree()) { u ->
        if (u != null) {
            runCatching {
                ctx.contentResolver.takePersistableUriPermission(u,
                    android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION or android.content.Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
            }
            set { it.copy(backupTreeUri = u.toString(), autoBackup = true) }
            backup("Folder set and backed up") { Storage.autoBackup(ctx) }
        }
    }
    var editZone by remember { mutableStateOf<Zone?>(null) }
    var deleteZone by remember { mutableStateOf<Zone?>(null) }

    // The parts in order. Wide screens list them on the left and show one on the right; narrow ones stack them as folding cards.
    val cloud by com.turfgdd.app.data.Cloud.state.collectAsState()
    val parts = ArrayList<SettingsPart>()
    fun part(title: String, icon: ImageVector, summary: String?, content: @Composable () -> Unit) { parts += SettingsPart(title, icon, summary, content) }
    if (com.turfgdd.app.data.CloudConfig.configured) {
        part("Account & sync", Icons.Filled.Cloud, if (cloud.signedIn) cloud.email else "Not signed in") { CloudCard() }
        if (cloud.signedIn) part("Shared product library", Icons.Filled.Groups, "Products everyone can pick") { LibraryCard() }
    }
    val before = parts.size
    part("Location", Icons.Filled.Place, s.locationName) { LocationCard(s, onLocationChanged) }

    part("GDD model", Icons.Filled.Science, "${preset.short}, reapply at ${num(s.reapplyGdd)} GDD") {
        SectionCard(title = "GDD model", icon = Icons.Filled.Science,
            fold = Fold("set-model", "${preset.short}, reapply at ${num(s.reapplyGdd)} GDD")) {
            if (data.multiZone) {
                Text("This is the lawn default. Give a zone its own grass under Lawn zones below.",
                    style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(Modifier.height(6.dp))
            }
            Dropdown("Grass type", ModelPreset.entries.toList(), preset, { it.label }, { p ->
                set { if (p == ModelPreset.CUSTOM) it.copy(modelPreset = p.id) else it.copy(modelPreset = p.id, baseTempC = p.base, reapplyGdd = p.threshold) }
            })
            Spacer(Modifier.height(6.dp))
            Text(preset.note, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                SettingNumber("Base temp", s.baseTempC, "°C", min = -5.0, max = 20.0, modifier = Modifier.weight(1f)) { v ->
                    set { it.copy(baseTempC = v, modelPreset = ModelPreset.CUSTOM.id) }
                }
                SettingNumber("Reapply at", s.reapplyGdd, "GDD", min = 20.0, max = 2000.0, modifier = Modifier.weight(1f)) { v ->
                    set { it.copy(reapplyGdd = v, modelPreset = ModelPreset.CUSTOM.id) }
                }
            }
            SettingNumber("Early warning at", s.warnPercent.toDouble(), "% of interval", min = 50.0, max = 100.0) { v ->
                set { it.copy(warnPercent = v.toInt()) }
            }
            Spacer(Modifier.height(6.dp))
            Text("Daily GDD = max(0, (max temp + min temp) ÷ 2 − base). Summed from the day of application.",
                style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }

    part("Lawn zones", Icons.Filled.Layers, data.zoneList().joinToString(", ") { it.name }) {
        SectionCard(title = "Lawn zones", icon = Icons.Filled.Layers,
            fold = Fold("set-zones", data.zoneList().joinToString(", ") { it.name }),
            action = { TextButton(onClick = { editZone = Zone(0, "", 50.0) }) { Text("Add") } }) {
            Text("Split your lawn into zones (e.g. front and back) if you treat them differently. Each zone has its own area, " +
                "grass type, PGR cycle, watering plan and logs. Entries logged to \"All zones\" count for every zone.",
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.height(6.dp))
            data.zoneList().forEach { z ->
                Row(Modifier.fillMaxWidth().padding(vertical = 2.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(z.name, style = MaterialTheme.typography.bodyLarge)
                        Text("${num(z.areaM2)} m²" + (if (data.multiZone) " · " + zoneGrassLabel(z, s) else "") + " · ${Soil.of(z.soil).label} soil" +
                            (if (z.sprinklerMmHr > 0) " · ${num(z.sprinklerMmHr)} mm/h" else ""), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    IconButton(onClick = { editZone = z }) { Icon(Icons.Filled.Edit, "Edit zone") }
                    if (data.zoneList().size > 1) IconButton(onClick = { deleteZone = z }) { Icon(Icons.Filled.DeleteOutline, "Delete zone") }
                }
            }
    }
        }

    part("Nitrogen budget", Icons.Filled.Eco, "${num(if (s.nTargetKgPer100m2 > 0) s.nTargetKgPer100m2 else DEFAULT_N_TARGET)} kg N/100 m² a year") {
        SectionCard(title = "Nitrogen budget", icon = Icons.Filled.Eco,
            fold = Fold("set-nitrogen", "${num(if (s.nTargetKgPer100m2 > 0) s.nTargetKgPer100m2 else DEFAULT_N_TARGET)} kg N/100 m² a year")) {
            SettingNumber("Yearly target", s.nTargetKgPer100m2, "kg N / 100 m²",
                supporting = "0 = default ${num(DEFAULT_N_TARGET)} kg (Lawn Solutions Australia's maximum for TifTuf). Guided setup fills in a university figure for other grasses.", min = 0.0, max = 10.0) { v ->
                set { it.copy(nTargetKgPer100m2 = v) }
            }
            Spacer(Modifier.height(8.dp))
            fun month(m: Int) = java.time.Month.of(m).getDisplayName(java.time.format.TextStyle.FULL, java.util.Locale.getDefault())
            val planner = month(seasonStartMonth(s.latitude))
            Dropdown("Season starts", (0..12).toList(), s.nSeasonStartMonth,
                { if (it == 0) "Same as the planner ($planner)" else month(it) },
                { v -> set { it.copy(nSeasonStartMonth = v) } })
            if (s.nSeasonMonth() != seasonStartMonth(s.latitude)) {
                Spacer(Modifier.height(6.dp))
                Text("Your nitrogen year starts in ${month(s.nSeasonMonth())}, but the season planner starts in $planner, so their nitrogen totals won't line up.",
                    style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                TextButton(onClick = { set { it.copy(nSeasonStartMonth = 0) } }) { Text("Match the planner") }
            }
    }
        }

    part("Heat and frost stress", Icons.Filled.Thermostat, if (s.stressAlerts) "Hold PGR from ${num(s.pgrHeatC)}°C, frost at ${num(s.frostC)}°C" else "Off") {
        SectionCard(title = "Heat and frost stress", icon = Icons.Filled.Thermostat,
            fold = Fold("set-stress", if (s.stressAlerts) "Hold PGR from ${num(s.pgrHeatC)}°C, frost at ${num(s.frostC)}°C" else "Off")) {
            SettingSwitch("Stress watch", "Home card, forecast markers, log warnings and notifications", s.stressAlerts) { v -> set { it.copy(stressAlerts = v) } }
            if (s.stressAlerts) {
                Spacer(Modifier.height(8.dp))
                SettingNumber("Hold herbicide from", s.herbHeatC, "°C high", min = 20.0, max = 50.0) { v -> set { it.copy(herbHeatC = v) } }
                Spacer(Modifier.height(8.dp))
                SettingNumber("Hold PGR from", s.pgrHeatC, "°C high", min = 20.0, max = 50.0) { v -> set { it.copy(pgrHeatC = v) } }
                Spacer(Modifier.height(8.dp))
                SettingNumber("Hold liquid fertiliser and iron from", s.liquidHeatC, "°C high", min = 20.0, max = 50.0) { v -> set { it.copy(liquidHeatC = v) } }
                Spacer(Modifier.height(8.dp))
                SettingNumber("Hold granular fertiliser from", s.granularHeatC, "°C high", supporting = "Unless you water it in", min = 20.0, max = 50.0) { v -> set { it.copy(granularHeatC = v) } }
                Spacer(Modifier.height(8.dp))
                SettingNumber("Frost at or below", s.frostC, "°C low", supporting = "Holds PGR, herbicide and liquid fertiliser", min = -10.0, max = 10.0) { v -> set { it.copy(frostC = v) } }
                Spacer(Modifier.height(6.dp))
                Text("Counts the day you apply and the 2 days after. Zones with a cool-season grass hold 4°C lower.",
                    style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
    }
        }

    part("Lawn & product", Icons.Filled.Grass, "PGR rate, cut height and catcher") {
        SectionCard(title = "Lawn & product", icon = Icons.Filled.Grass,
            fold = Fold("set-lawn", "PGR rate, cut height and catcher")) {
            SettingNumber("Usual PGR rate", s.defaultRateMl, "mL/100 m²", supporting = "Pre-fills new applications. 0 = use last rate", min = 0.0) { v ->
                set { it.copy(defaultRateMl = v) }
            }
            Spacer(Modifier.height(8.dp))
            SettingNumber("Product concentration", s.primoConcGPerL, "g/L trinexapac-ethyl", min = 1.0) { v -> set { it.copy(primoConcGPerL = v) } }
            Spacer(Modifier.height(8.dp))
            SettingNumber("PGR price", s.primoPricePerL, "$ per litre", supporting = "Optional, for season cost. 0 = off", min = 0.0) { v ->
                set { it.copy(primoPricePerL = v) }
            }
            Spacer(Modifier.height(8.dp))
            val mp = com.turfgdd.app.gdd.mowProfile(s)
            SettingNumber("Cut height", s.mowHeightMm, "mm", min = 0.0, max = 200.0,
                supporting = "For the mowing guide. 0 = ${mp.grass.lowercase()} guide (${num(mp.defaultMm)} mm, range ${mp.rangeText})" +
                    if (data.multiZone) ". Zones can have their own." else "") { v -> set { it.copy(mowHeightMm = v) } }
            SettingSwitch("Ask for catcher fill", "When you log a mow, to track how much the PGR slows growth", s.askCatcher) { v -> set { it.copy(askCatcher = v) } }
            if (s.askCatcher) SettingNumber("Catcher size", s.catcherL, "L", supporting = "Used from the next mow you log", min = 1.0, max = 1000.0) { v -> set { it.copy(catcherL = v) } }
        }
    }

    part("Disease risk", Icons.Filled.BugReport, if (s.diseaseAlerts) "Alerts on, dollar spot at ${s.dollarSpotPct}%" else "Alerts off") {
        SectionCard(title = "Disease risk", icon = Icons.Filled.BugReport,
            fold = Fold("set-disease", if (s.diseaseAlerts) "Alerts on, dollar spot at ${s.dollarSpotPct}%" else "Alerts off")) {
            Text("The Home card rates fungal disease risk from humidity and temperature. Brown patch shows for cool-season grass and large patch for warm-season grass.",
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            val off = s.diseaseOff.split(',').filter { it.isNotBlank() }
            com.turfgdd.app.gdd.Diseases.ALL.forEach { dz ->
                SettingSwitch(dz.name, null, dz.id !in off) { v ->
                    set { st -> val o = st.diseaseOff.split(',').filter { it.isNotBlank() && it != dz.id }; st.copy(diseaseOff = (if (v) o else o + dz.id).joinToString(",")) }
                }
            }
            Spacer(Modifier.height(8.dp))
            SettingNumber("Dollar spot alert at", s.dollarSpotPct.toDouble(), "% chance",
                supporting = "Smith-Kerns model. ${com.turfgdd.app.gdd.Diseases.DEFAULT_DOLLAR_SPOT_PCT}% is the published threshold; lower warns earlier", min = 5.0, max = 60.0) { v ->
                set { it.copy(dollarSpotPct = v.toInt()) }
            }
            SettingSwitch("Disease risk alerts", "A notification when a disease turns high within the next 3 days", s.diseaseAlerts) { v -> set { it.copy(diseaseAlerts = v) } }
        }
    }

    part("Notifications", Icons.Filled.Notifications, "Morning summary at ${com.turfgdd.app.gdd.fmtMin(s.notifyHour * 60)}") {
        SectionCard(title = "Notifications", icon = Icons.Filled.Notifications,
            fold = Fold("set-push", "Morning summary at ${com.turfgdd.app.gdd.fmtMin(s.notifyHour * 60)}")) {
            Text("One summary each morning at the time below, with the day's jobs and any warnings. Nothing is sent on a day with nothing to do.",
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.height(8.dp))
            SettingSwitch("PGR reapply", "When the growing degree day interval is reached", s.primoNotify) { v -> set { it.copy(primoNotify = v) } }
            SettingSwitch("Fertiliser & amendments", "When an input with a reminder or a planned item is due, and when stock runs low", s.inputNotify) { v -> set { it.copy(inputNotify = v) } }
            SettingSwitch("Weather alerts", "Frost and heat the day before (with what to hold off on), heavy rain near a PGR due date", s.weatherAlerts) { v -> set { it.copy(weatherAlerts = v) } }
            SettingSwitch("Seasonal timing alerts", "Spring pre-emergent (soil 13°C) and autumn spring dead spot / winter grass window", s.soilAlerts) { v -> set { it.copy(soilAlerts = v) } }
            SettingSwitch("Watering days", "When the watering plan says to water", s.waterNotify) { v -> set { it.copy(waterNotify = v) } }
            Spacer(Modifier.height(8.dp))
            SettingSwitch("Smart mow reminder", "On the day the mowing guide says the grass needs a cut (one-third rule)", s.mowReminderSmart) { v -> set { it.copy(mowReminderSmart = v) } }
            if (!s.mowReminderSmart) SettingNumber("Mow reminder after", s.mowReminderDays.toDouble(), "days", supporting = "0 = off", min = 0.0, max = 60.0) { v ->
                set { it.copy(mowReminderDays = v.toInt()) }
            }
            Spacer(Modifier.height(8.dp))
            Dropdown("Morning summary time", (5..21).toList(), s.notifyHour, { h -> "%d:00 %s".format(if (h % 12 == 0) 12 else h % 12, if (h < 12) "am" else "pm") }, { h ->
                set { it.copy(notifyHour = h) }; Scheduler.schedule(ctx, replace = true)
            })
            Spacer(Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(onClick = {
                    if (!Notifier.canNotify(ctx)) toast(ctx, "Notifications are blocked. Allow them in Android settings.")
                    Notifier.show(ctx, "test-${System.currentTimeMillis()}", "Turf Pilot", "Notifications are working.")
                }) { Text("Test") }
                OutlinedButton(onClick = { Scheduler.runNow(ctx); toast(ctx, "Checking. You'll get the summary if there is anything to do today.") }) { Text("Check now") }
            }
    }
        }

    part("Spray windows", Icons.Filled.Air, "${com.turfgdd.app.gdd.fmtMin(s.amStartMin)}–${com.turfgdd.app.gdd.fmtMin(s.amEndMin)} and ${com.turfgdd.app.gdd.fmtMin(s.pmStartMin)}–${com.turfgdd.app.gdd.fmtMin(s.pmEndMin)}, wind up to ${num(s.maxWindKmh)} km/h") {
        SectionCard(title = "Spray windows", icon = Icons.Filled.Air,
            fold = Fold("set-spray", "${com.turfgdd.app.gdd.fmtMin(s.amStartMin)}–${com.turfgdd.app.gdd.fmtMin(s.amEndMin)} and ${com.turfgdd.app.gdd.fmtMin(s.pmStartMin)}–${com.turfgdd.app.gdd.fmtMin(s.pmEndMin)}, wind up to ${num(s.maxWindKmh)} km/h")) {
            Text("When you usually spray liquids. The traffic light on the home screen rates these times.",
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.height(8.dp))
            val times = (8 until 48).map { it * 30 } // 4:00am to 11:30pm
            val fmt: (Int) -> String = { com.turfgdd.app.gdd.fmtMin(it) }
            // A window has to end after it starts, or it never comes up.
            val starts = times.dropLast(1)
            fun end(start: Int, end: Int) = if (end > start) end else minOf(start + 120, times.last())
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Dropdown("Morning from", starts, s.amStartMin, fmt, { v -> set { it.copy(amStartMin = v, amEndMin = end(v, it.amEndMin)) } }, Modifier.weight(1f))
                Dropdown("to", times.filter { it > s.amStartMin }, s.amEndMin, fmt, { v -> set { it.copy(amEndMin = v) } }, Modifier.weight(1f))
            }
            Spacer(Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Dropdown("Evening from", starts, s.pmStartMin, fmt, { v -> set { it.copy(pmStartMin = v, pmEndMin = end(v, it.pmEndMin)) } }, Modifier.weight(1f))
                Dropdown("to", times.filter { it > s.pmStartMin }, s.pmEndMin, fmt, { v -> set { it.copy(pmEndMin = v) } }, Modifier.weight(1f))
            }
            Spacer(Modifier.height(8.dp))
            SettingNumber("Max wind speed", s.maxWindKmh, "km/h", supporting = "Red above this; amber above 75% of it, or when gusty", min = 5.0, max = 60.0) { v ->
                set { it.copy(maxWindKmh = v) }
            }
    }
        }

    part("Trends", Icons.Filled.ShowChart, "Default range ${trendRanges.firstOrNull { it.first == s.defaultTrendDays }?.second ?: "${s.defaultTrendDays} d"}") {
        SectionCard(title = "Trends", icon = Icons.Filled.ShowChart,
            fold = Fold("set-trends", "Default range ${trendRanges.firstOrNull { it.first == s.defaultTrendDays }?.second ?: "${s.defaultTrendDays} d"}")) {
            Dropdown("Default time range", trendRanges.map { it.first }, s.defaultTrendDays,
                { d -> trendRanges.firstOrNull { it.first == d }?.second?.replace(" d", " days")?.replace(" mo", " months")?.replace(" yr", " year") ?: "$d days" },
                { v -> set { it.copy(defaultTrendDays = v) } })
        }
    }

    part("Appearance", Icons.Filled.Palette, "Theme: " + when (s.themeMode) { 1 -> "Light"; 2 -> "Dark"; else -> "System" }) {
        SectionCard(title = "Appearance", icon = Icons.Filled.Palette,
            fold = Fold("set-look", "Theme: " + when (s.themeMode) { 1 -> "Light"; 2 -> "Dark"; else -> "System" })) {
            Segments(listOf("0", "1", "2"), s.themeMode.toString(), { v -> set { it.copy(themeMode = v.toInt()) } }) {
                when (it) { "1" -> "Light"; "2" -> "Dark"; else -> "System" }
            }
            if (android.os.Build.VERSION.SDK_INT >= 31)
                SettingSwitch("Match wallpaper colours", "Material You dynamic colour", s.dynamicColor) { v -> set { it.copy(dynamicColor = v) } }
        }
    }

    part("Backup", Icons.Filled.Backup, if (s.backupLate()) "The weekly backup has stopped working" else if (s.autoBackup && s.backupTreeUri.isNotBlank()) "Automatic every week" else "Export or restore your logs") {
        SectionCard(title = "Backup", icon = Icons.Filled.Backup,
            fold = Fold("set-backup", if (s.backupLate()) "The weekly backup has stopped working" else if (s.autoBackup && s.backupTreeUri.isNotBlank()) "Automatic every week" else "Export or restore your logs")) {
            if (s.backupLate()) {
                BackupWarning(s)
                Spacer(Modifier.height(8.dp))
            }
            Text("Save all logs, settings and photos to a .zip file (e.g. to Google Drive), or restore from one. Old .json backups also restore.",
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(onClick = { exportLauncher.launch("turf-pilot-backup-${LocalDate.now()}.zip") }) {
                    Icon(Icons.Filled.Upload, null); Spacer(Modifier.width(6.dp)); Text("Export")
                }
                OutlinedButton(onClick = { importLauncher.launch(arrayOf("application/json", "text/plain", "*/*")) }) {
                    Icon(Icons.Filled.Download, null); Spacer(Modifier.width(6.dp)); Text("Restore")
                }
            }
            Spacer(Modifier.height(8.dp))
            HorizontalDivider()
            SettingSwitch("Weekly automatic backup", if (s.backupTreeUri.isBlank()) "Choose a folder first" else
                "Keeps the latest 4" + (s.lastAutoBackup.takeIf { it > 0 }?.let {
                    " · last " + java.text.SimpleDateFormat("d MMM", java.util.Locale.getDefault()).format(java.util.Date(it))
                } ?: ""), s.autoBackup && s.backupTreeUri.isNotBlank()) { v ->
                if (v && s.backupTreeUri.isBlank()) folderLauncher.launch(null) else {
                    set { it.copy(autoBackup = v) }
                    if (v && System.currentTimeMillis() - s.lastAutoBackup > 7L * 86_400_000) backup("Backed up") { Storage.autoBackup(ctx) }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(onClick = { folderLauncher.launch(null) }) { Text(if (s.backupTreeUri.isBlank()) "Choose folder" else "Change folder") }
                if (s.backupTreeUri.isNotBlank()) OutlinedButton(onClick = {
                    backup("Backed up") { Storage.autoBackup(ctx) }
                }, enabled = !working) { Text(if (working) "Working…" else "Back up now") }
            }
            Text("Tip: choose a folder that syncs (e.g. Documents, or a Google Drive folder if your phone offers one). Android's own " +
                "Google backup also saves the app's data if you have it turned on.",
                style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }

    part("About the model", Icons.Filled.Info, "Where the numbers come from") {
        SectionCard(title = "About the model", icon = Icons.Filled.Info,
            fold = Fold("set-about", "Where the numbers come from")) {
            Text(
                "Defaults follow GDD research on trinexapac-ethyl (Primo Maxx) for bermudagrass (couch): base 10°C, peak suppression " +
                    "at ~166–177 GDD, reapply around 220 GDD. Research was done on ultradwarf bermudagrass greens; on a TifTuf lawn " +
                    "at higher mowing heights you may be able to stretch the interval. Watch your clippings and adjust.",
                style = MaterialTheme.typography.bodySmall,
            )
            Spacer(Modifier.height(6.dp))
            Text(
                "Published GDD models exist only for couch/bermuda and for cool-season greens grasses (bentgrass and Poa: base 0°C, " +
                    "200 GDD). Buffalo, zoysia and kikuyu have no GDD study, so they use the couch model. Ryegrass and tall fescue " +
                    "use the cool-season model. Kentucky bluegrass has been studied but needs a different threshold, so 200 GDD " +
                    "is a starting point. Cool-season grasses also use a cool-season growth potential curve (best at 20°C).",
                style = MaterialTheme.typography.bodySmall,
            )
            Spacer(Modifier.height(6.dp))
            TextButton(onClick = { uri.openUri("https://etd.auburn.edu/handle/10415/6777") }) { Text("Auburn University GDD study") }
            TextButton(onClick = { uri.openUri("https://issuu.com/leadingedgepubs/docs/ms-turfgrass-2019-winter/s/10319291") }) { Text("Parkes & Reasor article") }
            TextButton(onClick = { uri.openUri("https://open-meteo.com/") }) { Text("Weather data by Open-Meteo.com (CC BY 4.0)") }
        }
    }
    val guided: @Composable () -> Unit = {
        Card(onClick = onSetup, modifier = Modifier.fillMaxWidth(), shape = androidx.compose.foundation.shape.RoundedCornerShape(24.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer)) {
            Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Icon(Icons.Filled.Spa, null)
                Column(Modifier.weight(1f)) {
                    Text("Guided setup", style = MaterialTheme.typography.titleMedium)
                    Text("Go through location, grass, soil and reminders again", style = MaterialTheme.typography.bodySmall)
                }
                Icon(Icons.Filled.ChevronRight, null)
            }
        }
    }

    if (wideLayout()) {
        var open by rememberSaveable { mutableStateOf("") }
        val shown = parts.firstOrNull { it.title == open } ?: parts.first()
        Row(Modifier.fillMaxSize().padding(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(16.dp)) {
            Column(Modifier.width(340.dp).fillMaxHeight().verticalScroll(rememberScrollState()).padding(vertical = 4.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                guided()
                Card(shape = RoundedCornerShape(24.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow)) {
                    Column(Modifier.padding(6.dp)) { parts.forEach { p -> SettingsRow(p, p === shown) { open = p.title } } }
                }
            }
            key(shown.title) {
                Column(Modifier.weight(1f).widthIn(max = 720.dp).fillMaxHeight().verticalScroll(rememberScrollState()).padding(top = 4.dp, bottom = 24.dp)) {
                    CompositionLocalProvider(LocalUnfolded provides true) { shown.content() }
                }
            }
        }
    } else Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Spacer(Modifier.height(4.dp))
        parts.take(before).forEach { it.content() }
        guided()
        parts.drop(before).forEach { it.content() }
        Spacer(Modifier.height(if (sideMenu()) 24.dp else 96.dp))
    }

    editZone?.let { z ->
        var name by remember(z) { mutableStateOf(z.name) }
        var area by remember(z) { mutableStateOf(num(z.areaM2)) }
        var past by remember(z) { mutableStateOf(false) }
        val a = area.d()
        // null = lawn default
        var grass by remember(z) { mutableStateOf(if (z.ownModel) ModelPreset.of(z.modelPreset) else null) }
        val own = z.applyTo(s)
        var zBase by remember(z) { mutableStateOf(num(own.baseTempC)) }
        var zInt by remember(z) { mutableStateOf(num(own.reapplyGdd)) }
        val zb = zBase.d()?.takeIf { it in -5.0..20.0 }
        val zi = zInt.d()?.takeIf { it in 20.0..2000.0 }
        val customOk = grass != ModelPreset.CUSTOM || (zb != null && zi != null)
        var soil by remember(z) { mutableStateOf(Soil.of(z.soil)) }
        var rate by remember(z) { mutableStateOf(if (z.sprinklerMmHr > 0) num(z.sprinklerMmHr) else "") }
        var days by remember(z) { mutableStateOf(z.waterDays) }
        var zMow by remember(z) { mutableStateOf(z.mowHeightMm?.let { num(it) } ?: "") }
        val zm = zMow.trim().let { t -> if (t.isEmpty()) null else t.d()?.takeIf { it in 1.0..200.0 } }
        val mowOk = zMow.isBlank() || zm != null
        AlertDialog(
            onDismissRequest = { editZone = null },
            properties = FormDialog,
            title = { Text(if (z.id == 0L) "Add zone" else "Edit zone") },
            text = {
                Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(name, { name = it }, label = { Text("Name") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    NumberField("Area", area, { area = it }, suffix = "m²")
                    if (z.id != 0L && a != null && a > 0 && a != z.areaM2)
                        SettingSwitch("Correct past logs too", "On if the old area was wrong. Off if the zone changed size, so old logs keep the area and amounts they had.", past) { past = it }
                    // Grass per zone only matters once there are 2+ zones (a single lawn uses the GDD model card).
                    if (data.multiZone || z.id == 0L) Dropdown("Grass type", listOf<ModelPreset?>(null) + ModelPreset.entries, grass,
                        { it?.label ?: "Lawn default (${ModelPreset.of(s.modelPreset).short})" }, { grass = it })
                    if (grass == ModelPreset.CUSTOM) Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        NumberField("Base temp", zBase, { zBase = it }, Modifier.weight(1f), suffix = "°C")
                        NumberField("Reapply at", zInt, { zInt = it }, Modifier.weight(1f), suffix = "GDD")
                    }
                    if (data.multiZone || z.id == 0L) Text((grass ?: preset).note, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    if (data.multiZone || z.id == 0L) {
                        val gp = com.turfgdd.app.gdd.mowProfile(grass?.let { g -> s.copy(modelPreset = g.id, baseTempC = if (g == ModelPreset.CUSTOM) zb ?: s.baseTempC else g.base) } ?: s)
                        NumberField("Cut height", zMow, { zMow = it }, suffix = "mm")
                        Text("For the mowing guide. Blank = ${if (grass == null && s.mowHeightMm > 0) "lawn cut height (${num(s.mowHeightMm)} mm)" else "${gp.grass.lowercase()} guide (${num(gp.defaultMm)} mm, range ${gp.rangeText})"}.",
                            style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Text("Watering plan", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
                    Dropdown("Soil", Soil.entries.toList(), soil, { it.label }, { soil = it })
                    Text(soil.note, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    NumberField("Sprinkler rate (optional)", rate, { rate = it }, suffix = "mm/h")
                    Text("Run the sprinkler 15 min into a few tuna cans, then multiply the mm by 4.",
                        style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text("Watering days", style = MaterialTheme.typography.bodyMedium)
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        WATER_DOW.forEachIndexed { i, d ->
                            FilterChip(selected = i in days, onClick = { days = if (i in days) days - i else (days + i).sorted() }, label = { Text(d) })
                        }
                    }
                    Text((if (days.isEmpty()) "None picked: any day." else "Watering only goes on these days.") +
                        " Use this for water restrictions or a set roster.",
                        style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            },
            confirmButton = {
                Button(enabled = name.isNotBlank() && a != null && a > 0 && customOk && mowOk, onClick = {
                    val g = grass
                    val model: (Zone) -> Zone = { it.copy(
                        modelPreset = g?.id ?: "",
                        baseTempC = when { g == null -> null; g == ModelPreset.CUSTOM -> zb; else -> g.base },
                        reapplyGdd = when { g == null -> null; g == ModelPreset.CUSTOM -> zi; else -> g.threshold },
                        soil = soil.id, sprinklerMmHr = rate.d()?.takeIf { r -> r > 0 } ?: 0.0, waterDays = days.sorted(),
                        mowHeightMm = zm,
                    ) }
                    Repo.update { d ->
                        val list = d.zoneList() + d.zones.filter { it.removed } // deleted zones stay for their old logs
                        val n = if (z.id == 0L) d.stampAreas().copy(zones = list + model(Zone(newId(), name.trim(), a!!)))
                        else d.copy(zones = list).setZoneArea(z.id, a!!, past).let { x -> x.copy(zones = x.zones.map { if (it.id == z.id) model(it.copy(name = name.trim())) else it }) }
                        n.copy(settings = d.settings.copy(lawnAreaM2 = n.zones.first().areaM2))
                    }
                    editZone = null
                }) { Text("Save") }
            },
            dismissButton = { TextButton(onClick = { editZone = null }) { Text("Cancel") } },
        )
    }

    deleteZone?.let { z ->
        AlertDialog(
            onDismissRequest = { deleteZone = null },
            title = { Text("Delete ${z.name}?") },
            text = { Text("Its logs stay in your history under All areas, but no longer count for your other zones. Anything planned just for this zone is deleted.") },
            confirmButton = { TextButton(onClick = { Repo.update { it.removeZone(z.id) }; deleteZone = null }) { Text("Delete") } },
            dismissButton = { TextButton(onClick = { deleteZone = null }) { Text("Cancel") } },
        )
    }

    pendingImport?.let { p ->
        AlertDialog(
            onDismissRequest = { pendingImport = null },
            title = { Text("Restore backup?") },
            text = { Text(remember(p) { restoreText(data, p.data, com.turfgdd.app.data.Cloud.state.value.signedIn) }) },
            confirmButton = {
                TextButton(onClick = {
                    pendingImport = null
                    scope.launch {
                        withContext(Dispatchers.IO) { Storage.restore(ctx, p.bytes) }.onSuccess { toast(ctx, "Restored"); onLocationChanged() }
                            .onFailure { toast(ctx, "Not a valid Turf Pilot backup") }
                    }
                }) { Text("Restore") }
            },
            dismissButton = { TextButton(onClick = { pendingImport = null }) { Text("Cancel") } },
        )
    }
}

private class PendingRestore(val bytes: ByteArray, val data: AppData?)

private class SettingsPart(val title: String, val icon: ImageVector, val summary: String?, val content: @Composable () -> Unit)

@Composable
private fun SettingsRow(p: SettingsPart, on: Boolean, onClick: () -> Unit) {
    Surface(selected = on, onClick = onClick, shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth(),
        color = if (on) MaterialTheme.colorScheme.secondaryContainer else androidx.compose.ui.graphics.Color.Transparent) {
        Row(Modifier.heightIn(min = 56.dp).padding(horizontal = 12.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(p.icon, null, Modifier.size(20.dp), tint = MaterialTheme.colorScheme.primary)
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(p.title, style = MaterialTheme.typography.titleSmall)
                if (!p.summary.isNullOrEmpty()) Text(p.summary, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
            }
            Icon(Icons.Filled.ChevronRight, null, Modifier.size(18.dp), tint = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

/** What a restore does, with how many logs made since the backup would go. */
fun restoreText(now: com.turfgdd.app.data.AppData, backup: com.turfgdd.app.data.AppData?, synced: Boolean): String {
    if (backup == null) return "This file isn't a Turf Pilot backup."
    fun ids(d: com.turfgdd.app.data.AppData) = d.primo.map { "p${it.id}" } + d.mows.map { "m${it.id}" } + d.inputs.map { "i${it.id}" } + d.water.map { "w${it.id}" } + d.works.map { "k${it.id}" }
    val lost = (ids(now) - ids(backup).toSet()).size
    return "This replaces all current logs and settings with the backup." +
        (if (lost > 0) " $lost ${if (lost == 1) "log that isn't" else "logs that aren't"} in the backup will be deleted." else "") +
        (if (synced) " The change syncs to your account and your iPad." else "")
}

private fun zoneGrassLabel(z: Zone, lawn: com.turfgdd.app.data.Settings): String =
    if (!z.ownModel) "Lawn default (${ModelPreset.of(lawn.modelPreset).short})"
    else z.applyTo(lawn).let { m -> "${ModelPreset.of(z.modelPreset).short} · base ${num(m.baseTempC)}°C, ${num(m.reapplyGdd)} GDD" }

private fun toast(ctx: Context, msg: String) = Toast.makeText(ctx, msg, Toast.LENGTH_SHORT).show()
