package com.turfgdd.app.ui

import android.content.Context
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.unit.dp
import com.turfgdd.app.data.AppData
import com.turfgdd.app.data.ModelPreset
import com.turfgdd.app.data.Repo
import com.turfgdd.app.data.Settings
import com.turfgdd.app.data.Storage
import com.turfgdd.app.data.Zone
import com.turfgdd.app.data.ALL_ZONES
import com.turfgdd.app.data.DEFAULT_N_TARGET
import com.turfgdd.app.data.newId
import com.turfgdd.app.notify.Notifier
import com.turfgdd.app.notify.Scheduler
import java.time.LocalDate

private fun set(f: (Settings) -> Settings) = Repo.update { it.copy(settings = f(it.settings)) }

/** A numeric field bound to a setting; commits whenever the text parses. */
@Composable
private fun SettingNumber(label: String, value: Double, suffix: String? = null, supporting: String? = null,
                          min: Double = Double.NEGATIVE_INFINITY, max: Double = Double.POSITIVE_INFINITY,
                          modifier: Modifier = Modifier, onCommit: (Double) -> Unit) {
    var text by remember(value) { mutableStateOf(num(value, 4)) }
    NumberField(label, text, {
        text = it
        it.toDoubleOrNull()?.takeIf { v -> v in min..max }?.let(onCommit)
    }, modifier, suffix = suffix, supporting = supporting)
}

@Composable
private fun SwitchRow(title: String, sub: String?, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(Modifier.fillMaxWidth().padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.bodyLarge)
            if (sub != null) Text(sub, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Switch(checked, onChange)
    }
}

@Composable
fun SettingsScreen(data: AppData, onLocationChanged: () -> Unit) {
    val s = data.settings
    val ctx = LocalContext.current
    val uri = LocalUriHandler.current
    val preset = ModelPreset.of(s.modelPreset)

    val exportLauncher = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/zip")) { u ->
        if (u != null) runCatching {
            ctx.contentResolver.openOutputStream(u)?.use { Storage.writeBackup(ctx, it) } ?: error("Couldn't open file")
        }.onSuccess { toast(ctx, "Backup saved") }.onFailure { toast(ctx, "Backup failed: ${it.message}") }
    }
    var pendingImport by remember { mutableStateOf<ByteArray?>(null) }
    val importLauncher = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { u ->
        if (u != null) runCatching { ctx.contentResolver.openInputStream(u)?.use { it.readBytes() } }
            .onSuccess { pendingImport = it }.onFailure { toast(ctx, "Couldn't read file") }
    }
    val folderLauncher = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocumentTree()) { u ->
        if (u != null) {
            runCatching {
                ctx.contentResolver.takePersistableUriPermission(u,
                    android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION or android.content.Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
            }
            set { it.copy(backupTreeUri = u.toString(), autoBackup = true) }
            toast(ctx, "Backup folder set")
        }
    }
    var editZone by remember { mutableStateOf<Zone?>(null) }

    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Spacer(Modifier.height(4.dp))

        CloudCard()

        SectionCard(title = "Location", icon = Icons.Filled.Place) {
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
            TextButton(onClick = {
                set { it.copy(locationName = "Dubbo, NSW", latitude = -32.25, longitude = 148.60) }; onLocationChanged()
            }) { Text("Reset to Dubbo") }
            Text("Tip: long-press your yard in Google Maps to copy its exact coordinates.",
                style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }

        SectionCard(title = "GDD model", icon = Icons.Filled.Science) {
            Dropdown("Preset", ModelPreset.entries.toList(), preset, { it.label }, { p ->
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

        SectionCard(title = "Lawn zones", icon = Icons.Filled.Layers,
            action = { TextButton(onClick = { editZone = Zone(0, "", 50.0) }) { Text("Add") } }) {
            Text("Split your lawn into zones (e.g. front and back) if you treat them differently. Each zone has its own area, " +
                "Primo cycle and logs. Entries logged to \"All zones\" count for every zone.",
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.height(6.dp))
            data.zoneList().forEach { z ->
                Row(Modifier.fillMaxWidth().padding(vertical = 2.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(z.name, style = MaterialTheme.typography.bodyLarge)
                        Text("${num(z.areaM2)} m²", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    IconButton(onClick = { editZone = z }) { Icon(Icons.Filled.Edit, "Edit zone") }
                    if (data.zoneList().size > 1) IconButton(onClick = {
                        Repo.update { d ->
                            fun fix(id: Long) = if (id == z.id) ALL_ZONES else id
                            val left = d.zoneList().filter { it.id != z.id }
                            d.copy(zones = left,
                                settings = d.settings.copy(selectedZoneId = if (d.settings.selectedZoneId == z.id) left.first().id else d.settings.selectedZoneId),
                                primo = d.primo.map { it.copy(zoneId = fix(it.zoneId)) }, mows = d.mows.map { it.copy(zoneId = fix(it.zoneId)) },
                                inputs = d.inputs.map { it.copy(zoneId = fix(it.zoneId)) }, water = d.water.map { it.copy(zoneId = fix(it.zoneId)) })
                        }
                    }) { Icon(Icons.Filled.DeleteOutline, "Delete zone") }
                }
            }
        }

        SectionCard(title = "Nitrogen budget", icon = Icons.Filled.Eco) {
            SettingNumber("Yearly target", s.nTargetKgPer100m2, "kg N / 100 m²",
                supporting = "0 = default ${num(DEFAULT_N_TARGET)} kg (Lawn Solutions Australia's maximum for TifTuf)", min = 0.0, max = 10.0) { v ->
                set { it.copy(nTargetKgPer100m2 = v) }
            }
            Spacer(Modifier.height(8.dp))
            Dropdown("Season starts", (1..12).toList(), s.nSeasonStartMonth,
                { java.time.Month.of(it).getDisplayName(java.time.format.TextStyle.FULL, java.util.Locale.getDefault()) },
                { v -> set { it.copy(nSeasonStartMonth = v) } })
        }

        SectionCard(title = "Lawn & product", icon = Icons.Filled.Grass) {
            SettingNumber("Usual Primo Maxx rate", s.defaultRateMl, "mL/100 m²", supporting = "Pre-fills new applications. 0 = use last rate", min = 0.0) { v ->
                set { it.copy(defaultRateMl = v) }
            }
            Spacer(Modifier.height(8.dp))
            SettingNumber("Product concentration", s.primoConcGPerL, "g/L trinexapac-ethyl", min = 1.0) { v -> set { it.copy(primoConcGPerL = v) } }
            Spacer(Modifier.height(8.dp))
            SettingNumber("Primo Maxx price", s.primoPricePerL, "$ per litre", supporting = "Optional, for season cost. 0 = off", min = 0.0) { v ->
                set { it.copy(primoPricePerL = v) }
            }
            Spacer(Modifier.height(8.dp))
            SettingNumber("Usual mowing height", s.defaultMowHeightMm, "mm", min = 1.0) { v -> set { it.copy(defaultMowHeightMm = v) } }
        }

        SectionCard(title = "Notifications", icon = Icons.Filled.Notifications) {
            SwitchRow("Primo Maxx reapply", "Early warning and when the interval is reached", s.primoNotify) { v -> set { it.copy(primoNotify = v) } }
            SwitchRow("Fertiliser & amendments", "When an input with a reminder is due", s.inputNotify) { v -> set { it.copy(inputNotify = v) } }
            SwitchRow("Weather alerts", "Frost, heat (38°C+), heavy rain near a Primo due date", s.weatherAlerts) { v -> set { it.copy(weatherAlerts = v) } }
            SwitchRow("Seasonal timing alerts", "Spring pre-emergent (soil 13°C) and autumn spring dead spot / winter grass window", s.soilAlerts) { v -> set { it.copy(soilAlerts = v) } }
            Spacer(Modifier.height(8.dp))
            SettingNumber("Mow reminder after", s.mowReminderDays.toDouble(), "days", supporting = "0 = off", min = 0.0, max = 60.0) { v ->
                set { it.copy(mowReminderDays = v.toInt()) }
            }
            Spacer(Modifier.height(8.dp))
            Dropdown("Daily check time", (5..21).toList(), s.notifyHour, { h -> "%d:00 %s".format(if (h % 12 == 0) 12 else h % 12, if (h < 12) "am" else "pm") }, { h ->
                set { it.copy(notifyHour = h) }; Scheduler.schedule(ctx, replace = true)
            })
            Spacer(Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(onClick = {
                    if (!Notifier.canNotify(ctx)) toast(ctx, "Notifications are blocked. Allow them in Android settings.")
                    Notifier.show(ctx, "test-${System.currentTimeMillis()}", "Turf Pilot", "Notifications are working.")
                }) { Text("Test") }
                OutlinedButton(onClick = { Scheduler.runNow(ctx); toast(ctx, "Checking reminders now") }) { Text("Check now") }
            }
        }

        SectionCard(title = "Spray windows", icon = Icons.Filled.Air) {
            Text("When you usually spray liquids. The traffic light on the home screen rates these times.",
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.height(8.dp))
            val times = (8 until 48).map { it * 30 } // 4:00am to 11:30pm
            val fmt: (Int) -> String = { com.turfgdd.app.gdd.fmtMin(it) }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Dropdown("Morning from", times, s.amStartMin, fmt, { v -> set { it.copy(amStartMin = v) } }, Modifier.weight(1f))
                Dropdown("to", times, s.amEndMin, fmt, { v -> set { it.copy(amEndMin = v) } }, Modifier.weight(1f))
            }
            Spacer(Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Dropdown("Evening from", times, s.pmStartMin, fmt, { v -> set { it.copy(pmStartMin = v) } }, Modifier.weight(1f))
                Dropdown("to", times, s.pmEndMin, fmt, { v -> set { it.copy(pmEndMin = v) } }, Modifier.weight(1f))
            }
            Spacer(Modifier.height(8.dp))
            SettingNumber("Max wind speed", s.maxWindKmh, "km/h", supporting = "Red above this; amber above 75% of it, or when gusty", min = 5.0, max = 60.0) { v ->
                set { it.copy(maxWindKmh = v) }
            }
            SwitchRow("Good spray window alerts", "When Primo or a liquid input is due within 3 days and a green window is coming up", s.sprayAlerts) { v ->
                set { it.copy(sprayAlerts = v) }
            }
        }

        SectionCard(title = "Trends", icon = Icons.Filled.ShowChart) {
            Dropdown("Default time range", trendRanges.map { it.first }, s.defaultTrendDays,
                { d -> trendRanges.firstOrNull { it.first == d }?.second?.replace(" d", " days")?.replace(" mo", " months")?.replace(" yr", " year") ?: "$d days" },
                { v -> set { it.copy(defaultTrendDays = v) } })
        }

        SectionCard(title = "Appearance", icon = Icons.Filled.Palette) {
            Segments(listOf("0", "1", "2"), s.themeMode.toString(), { v -> set { it.copy(themeMode = v.toInt()) } }) {
                when (it) { "1" -> "Light"; "2" -> "Dark"; else -> "System" }
            }
            if (android.os.Build.VERSION.SDK_INT >= 31)
                SwitchRow("Match wallpaper colours", "Material You dynamic colour", s.dynamicColor) { v -> set { it.copy(dynamicColor = v) } }
        }

        SectionCard(title = "Backup", icon = Icons.Filled.Backup) {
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
            SwitchRow("Weekly automatic backup", if (s.backupTreeUri.isBlank()) "Choose a folder first" else
                "Keeps the latest 4" + (s.lastAutoBackup.takeIf { it > 0 }?.let {
                    " · last " + java.text.SimpleDateFormat("d MMM", java.util.Locale.getDefault()).format(java.util.Date(it))
                } ?: ""), s.autoBackup && s.backupTreeUri.isNotBlank()) { v ->
                if (v && s.backupTreeUri.isBlank()) folderLauncher.launch(null) else set { it.copy(autoBackup = v) }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(onClick = { folderLauncher.launch(null) }) { Text(if (s.backupTreeUri.isBlank()) "Choose folder" else "Change folder") }
                if (s.backupTreeUri.isNotBlank()) OutlinedButton(onClick = {
                    Storage.autoBackup(ctx).onSuccess { toast(ctx, "Backed up") }.onFailure { toast(ctx, "Backup failed: ${it.message}") }
                }) { Text("Back up now") }
            }
            Text("Tip: choose a folder that syncs (e.g. Documents, or a Google Drive folder if your phone offers one). Android's own " +
                "Google backup also saves the app's data if you have it turned on.",
                style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }

        SectionCard(title = "About the model", icon = Icons.Filled.Info) {
            Text(
                "Defaults follow GDD research on trinexapac-ethyl (Primo Maxx) for bermudagrass (couch): base 10°C, peak suppression " +
                    "at ~166–177 GDD, reapply around 220 GDD. Research was done on ultradwarf bermudagrass greens; on a TifTuf lawn " +
                    "at higher mowing heights you may be able to stretch the interval. Watch your clippings and adjust.",
                style = MaterialTheme.typography.bodySmall,
            )
            Spacer(Modifier.height(6.dp))
            TextButton(onClick = { uri.openUri("https://etd.auburn.edu/handle/10415/6777") }) { Text("Auburn University GDD study") }
            TextButton(onClick = { uri.openUri("https://issuu.com/leadingedgepubs/docs/ms-turfgrass-2019-winter/s/10319291") }) { Text("Parkes & Reasor article") }
            TextButton(onClick = { uri.openUri("https://open-meteo.com/") }) { Text("Weather data by Open-Meteo.com (CC BY 4.0)") }
        }
        Spacer(Modifier.height(96.dp))
    }

    editZone?.let { z ->
        var name by remember(z) { mutableStateOf(z.name) }
        var area by remember(z) { mutableStateOf(num(z.areaM2)) }
        val a = area.toDoubleOrNull()
        AlertDialog(
            onDismissRequest = { editZone = null },
            title = { Text(if (z.id == 0L) "Add zone" else "Edit zone") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(name, { name = it }, label = { Text("Name") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    NumberField("Area", area, { area = it }, suffix = "m²")
                }
            },
            confirmButton = {
                TextButton(enabled = name.isNotBlank() && a != null && a > 0, onClick = {
                    Repo.update { d ->
                        val list = d.zoneList()
                        val zones = if (z.id == 0L) list + Zone(newId(), name.trim(), a!!)
                        else list.map { if (it.id == z.id) it.copy(name = name.trim(), areaM2 = a!!) else it }
                        d.copy(zones = zones, settings = d.settings.copy(lawnAreaM2 = zones.first().areaM2))
                    }
                    editZone = null
                }) { Text("Save") }
            },
            dismissButton = { TextButton(onClick = { editZone = null }) { Text("Cancel") } },
        )
    }

    pendingImport?.let { bytes ->
        AlertDialog(
            onDismissRequest = { pendingImport = null },
            title = { Text("Restore backup?") },
            text = { Text("This replaces all current logs and settings with the backup.") },
            confirmButton = {
                TextButton(onClick = {
                    Storage.restore(ctx, bytes).onSuccess { toast(ctx, "Restored"); onLocationChanged() }
                        .onFailure { toast(ctx, "Not a valid Turf Pilot backup") }
                    pendingImport = null
                }) { Text("Restore") }
            },
            dismissButton = { TextButton(onClick = { pendingImport = null }) { Text("Cancel") } },
        )
    }
}

private fun toast(ctx: Context, msg: String) = Toast.makeText(ctx, msg, Toast.LENGTH_SHORT).show()
