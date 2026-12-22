package com.turfgdd.app.ui

import android.Manifest
import android.os.Build
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.Saver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import androidx.core.graphics.drawable.toBitmap
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.turfgdd.app.R
import com.turfgdd.app.data.AppData
import com.turfgdd.app.data.Cloud
import com.turfgdd.app.data.CloudConfig
import com.turfgdd.app.data.DEFAULT_N_TARGET
import com.turfgdd.app.data.ModelPreset
import com.turfgdd.app.data.Repo
import com.turfgdd.app.data.Zone
import com.turfgdd.app.gdd.*
import java.time.LocalDate

private const val STEPS = 5
private val SQUEEZE = mapOf(Soil.SANDY to ("Sandy" to "Falls apart as soon as you open your hand"),
    Soil.LOAM to ("Loam, or not sure" to "Holds its shape, then crumbles when poked"), Soil.CLAY to ("Clay" to "Sticky, and rolls into a ribbon"))
private val draftSaver = Saver<SetupDraft, String>({ Repo.json.encodeToString(SetupDraft.serializer(), it) }, { Repo.json.decodeFromString(SetupDraft.serializer(), it) })
private fun monthName(m: Int) = java.time.Month.of(m).getDisplayName(java.time.format.TextStyle.FULL, java.util.Locale.getDefault())

/**
 * Guided setup: five short steps, then a check of the answers. Nothing is saved until Finish ([onFinish]). [canNotify] =
 * notifications are allowed already. The rules are in gdd/Setup.kt.
 */
@Composable
fun SetupScreen(data: AppData, canNotify: Boolean, onFinish: (SetupDraft) -> Unit, onLeave: () -> Unit) {
    val fresh = rememberSaveable { Setup.needed(data) }
    var x by rememberSaveable(stateSaver = draftSaver) { mutableStateOf(Setup.draft(data)) }
    var step by rememberSaveable { mutableIntStateOf(if (fresh) 0 else 1) }
    var changing by rememberSaveable { mutableStateOf(false) } // came from "Change" on the last step
    var signIn by rememberSaveable { mutableStateOf(false) }
    var push by rememberSaveable { mutableStateOf(true) }
    var allowed by remember { mutableStateOf(canNotify) }
    val today = LocalDate.now().toString()
    val need = Setup.needs(step, x, today)
    fun goto(n: Int, change: Boolean = false) { step = n; changing = change }
    fun forward() = goto(if (changing) STEPS + 1 else step + 1)
    val permission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok -> allowed = ok; push = ok; forward() }
    fun next() {
        if (step > STEPS) onFinish(x)
        else if (step == STEPS && push && !allowed && Build.VERSION.SDK_INT >= 33) permission.launch(Manifest.permission.POST_NOTIFICATIONS)
        else forward()
    }
    fun prev() { when { changing -> goto(STEPS + 1); step > 1 -> goto(step - 1); fresh -> goto(0); else -> onLeave() } }
    BackHandler(enabled = step > 0 || signIn) { if (signIn) signIn = false else prev() }

    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        if (signIn) { SignIn { signIn = false }; return@Surface }
        if (step == 0) { Welcome(onStart = { goto(1) }, onSignIn = { signIn = true }, onSkip = onLeave); return@Surface }
        Column(Modifier.fillMaxSize().safeDrawingPadding()) {
            Row(Modifier.fillMaxWidth().padding(horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                TextButton(onClick = ::prev) { Icon(Icons.Filled.ChevronLeft, null); Text("Back") }
                Text(if (step > STEPS) "Last check" else "$step of $STEPS", Modifier.weight(1f), textAlign = TextAlign.Center,
                    style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                TextButton(onClick = onLeave) { Text(if (fresh) "Skip setup" else "Cancel") }
            }
            Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                for (i in 1..STEPS) Box(Modifier.weight(1f).height(5.dp).clip(CircleShape)
                    .background(if (i <= step) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceContainerHighest))
            }
            key(step) { // each step starts at the top
                Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    when (step) {
                        1 -> StepPlace(x) { x = it }
                        2 -> StepAreas(x) { x = it }
                        3 -> StepWater(x, fresh) { x = it }
                        4 -> StepMow(x, data) { x = it }
                        5 -> StepNotify(x, allowed, push, { push = it }) { x = it }
                        else -> StepCheck(x, data, allowed) { goto(it, true) }
                    }
                }
            }
            HorizontalDivider()
            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                if (need.isNotEmpty()) Small(need)
                Button(onClick = ::next, enabled = need.isEmpty(), modifier = Modifier.fillMaxWidth().height(50.dp)) {
                    Text(if (step > STEPS) "Finish" else if (changing) "Back to check" else "Next")
                }
            }
        }
    }
}

@Composable
private fun Title(title: String, sub: String? = null) = Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
    Text(title, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.SemiBold)
    if (sub != null) Text(sub, color = MaterialTheme.colorScheme.onSurfaceVariant)
}

@Composable private fun Heading(t: String) = Text(t, style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 6.dp))
@Composable private fun Small(t: String) = Text(t, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)

@Composable
private fun Option(on: Boolean, title: String, sub: String? = null, onClick: () -> Unit) {
    val c = MaterialTheme.colorScheme
    Surface(selected = on, onClick = onClick, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(16.dp),
        color = if (on) c.secondaryContainer else c.background, border = BorderStroke(1.5.dp, if (on) c.primary else c.outlineVariant)) {
        Row(Modifier.padding(horizontal = 14.dp, vertical = 12.dp).heightIn(min = 26.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) { Text(title, fontWeight = FontWeight.SemiBold); if (sub != null) Small(sub) }
            if (on) Icon(Icons.Filled.Check, "Chosen", tint = c.primary)
        }
    }
}

@Composable
private fun Say(text: String) = Surface(Modifier.fillMaxWidth(), shape = RoundedCornerShape(16.dp), color = MaterialTheme.colorScheme.primaryContainer) {
    Row(Modifier.padding(14.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) { Icon(Icons.Filled.Spa, null); Text(text) }
}

@Composable
private fun Welcome(onStart: () -> Unit, onSignIn: () -> Unit, onSkip: () -> Unit) {
    val ctx = LocalContext.current
    val logo = remember { runCatching { ContextCompat.getDrawable(ctx, R.mipmap.ic_launcher)?.toBitmap(384, 384)?.asImageBitmap() }.getOrNull() }
    val st by Cloud.state.collectAsStateWithLifecycle()
    Column(Modifier.fillMaxSize().safeDrawingPadding().padding(20.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()), horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(18.dp, Alignment.CenterVertically)) {
            if (logo != null) Image(logo, null, Modifier.size(116.dp))
            Text("Let's set up your lawn", style = MaterialTheme.typography.headlineLarge, fontWeight = FontWeight.SemiBold, textAlign = TextAlign.Center)
            Text("Five short questions, about two minutes. Turf Pilot works out the rest of the settings from your answers, and you can change any of them later.",
                textAlign = TextAlign.Center, color = MaterialTheme.colorScheme.onSurfaceVariant)
            if (st.signedIn) Small("Signed in as ${st.email}. This account has no saved lawn yet.")
        }
        Button(onClick = onStart, modifier = Modifier.fillMaxWidth().height(50.dp)) { Text("Start") }
        if (CloudConfig.configured && !st.signedIn) TextButton(onClick = onSignIn) { Text("I already have an account") }
        TextButton(onClick = onSkip) { Text("Skip setup") }
    }
}

/** Signing in downloads the account's lawn, which closes the setup. An account without one comes back to the welcome page. */
@Composable
private fun SignIn(onDone: () -> Unit) {
    val st by Cloud.state.collectAsStateWithLifecycle()
    LaunchedEffect(st.signedIn) { if (st.signedIn) onDone() }
    Column(Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        TextButton(onClick = onDone) { Icon(Icons.Filled.ChevronLeft, null); Text("Back") }
        Title("Sign in", "Your saved lawn comes down and the setup is skipped, so nothing gets overwritten.")
        CloudCard()
    }
}

@Composable
private fun StepPlace(x: SetupDraft, set: (SetupDraft) -> Unit) {
    Title("Where is your lawn?", "This sets your forecast, frost and heat warnings, spray times and growing season.")
    PlaceSearch { name, lat, lon -> set(x.copy(loc = SetupPlace(name, lat, lon))) }
    x.loc?.let { Say("${it.name}. Your growing season starts in ${monthName(seasonStartMonth(it.latitude))}, so the season planner starts then.") }
}

@Composable
private fun StepAreas(x: SetupDraft, set: (SetupDraft) -> Unit) {
    Title("What are you growing?", "Add a second area if you treat part of the lawn differently, such as front and back.")
    var map by rememberSaveable { mutableIntStateOf(-1) } // the area being measured on the map
    val loc = x.loc
    x.areas.forEachIndexed { i, a ->
        AreaCard(a, loc, { map = i }, { b -> set(x.copy(areas = x.areas.mapIndexed { j, o -> if (j == i) b else o })) },
            if (a.id == 0L && x.areas.size > 1) ({ set(x.copy(areas = x.areas.filterIndexed { j, _ -> j != i })) }) else null)
    }
    FilledTonalButton(onClick = { set(x.copy(areas = x.areas + Setup.newArea(x.areas.size, x.areas.first()))) }, modifier = Modifier.fillMaxWidth()) {
        Icon(Icons.Filled.Add, null, Modifier.size(18.dp)); Spacer(Modifier.width(8.dp)); Text("Add another area")
    }
    val a = x.areas.getOrNull(map)
    if (a != null && loc != null) MeasureMap(a.name, MapPoint(loc.latitude, loc.longitude), a.corners,
        x.areas.filterIndexed { i, o -> i != map && o.corners.isNotEmpty() }.map { it.corners },
        onUse = { m2, c -> set(x.copy(areas = x.areas.mapIndexed { i, o -> if (i == map) a.copy(m = num(m2.toDouble()), corners = c) else o })); map = -1 },
        onClose = { map = -1 })
}

@Composable
private fun AreaCard(a: SetupArea, loc: SetupPlace?, onMap: () -> Unit, set: (SetupArea) -> Unit, onRemove: (() -> Unit)?) {
    var calc by rememberSaveable { mutableStateOf(false) }
    var l by rememberSaveable { mutableStateOf("") }
    var w by rememberSaveable { mutableStateOf("") }
    SectionCard {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            OutlinedTextField(a.name, { set(a.copy(name = it)) }, label = { Text("Name") }, singleLine = true, modifier = Modifier.fillMaxWidth())
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                NumberField("Size", a.m, { set(a.copy(m = it)) }, Modifier.weight(1f), suffix = "m²")
                if (!calc) FilledTonalButton(onClick = { calc = true }) { Text("Length × width") }
            }
            if (calc) {
                val size = (l.toDoubleOrNull() ?: 0.0) * (w.toDoubleOrNull() ?: 0.0)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    NumberField("Length", l, { l = it }, Modifier.weight(1f), suffix = "m")
                    NumberField("Width", w, { w = it }, Modifier.weight(1f), suffix = "m")
                }
                FilledTonalButton(onClick = { if (size > 0) set(a.copy(m = num(size, 1))); calc = false; l = ""; w = "" }, modifier = Modifier.fillMaxWidth()) {
                    Text(if (size > 0) "Use ${num(size, 0)} m²" else "Cancel")
                }
            }
            if (loc != null) MeasureButton(loc.latitude, loc.longitude, onMap)
            val own = a.g0?.takeIf { SetupGrass.of(it) == null }
            val label = { g: String -> when { g.isEmpty() -> "Choose your grass"; g == "custom" -> "My own numbers"; else -> SetupGrass.of(g)?.label ?: ModelPreset.of(g).label } }
            Dropdown("Grass", listOfNotNull(own) + SetupGrass.entries.map { it.id }, a.g, label, { set(a.copy(g = it, h = 0.0)) })
            if (a.g.isNotEmpty()) a.grass().let { Small("PGR every ${num(it.gdd)} GDD, counted from ${num(it.base)}°C. ${if (a.cool) "Cool-season" else "Warm-season"} grass.") }
            if (onRemove != null) TextButton(onClick = onRemove) { Text("Remove ${a.name.ifBlank { "this area" }}") }
        }
    }
}

@Composable
private fun StepWater(x: SetupDraft, fresh: Boolean, set: (SetupDraft) -> Unit) {
    Title("Soil and watering", "Squeeze a handful of damp soil. What happens?")
    Soil.entries.forEach { s -> Option(x.soil == s.id, SQUEEZE.getValue(s).first, SQUEEZE.getValue(s).second) { set(x.copy(soil = s.id)) } }
    Heading("Which days can you water?")
    Small("Leave them all off if you can water any day.")
    Row(horizontalArrangement = Arrangement.spacedBy(5.dp)) {
        val c = MaterialTheme.colorScheme
        WATER_DOW.forEachIndexed { i, d ->
            val on = i in x.days
            Surface(selected = on, onClick = { set(x.copy(days = if (on) x.days - i else (x.days + i).sorted())) }, modifier = Modifier.weight(1f).height(46.dp),
                shape = RoundedCornerShape(10.dp), color = if (on) c.primary else c.background, border = BorderStroke(1.dp, if (on) c.primary else c.outline)) {
                Box(contentAlignment = Alignment.Center) { Text(d, style = MaterialTheme.typography.bodySmall, maxLines = 1, softWrap = false) }
            }
        }
    }
    NumberField("Sprinkler rate (optional)", x.rate, { set(x.copy(rate = it)) }, suffix = "mm an hour",
        supporting = "To measure it, run the sprinkler for 15 minutes into a few tuna cans, then multiply the depth by 4.")
    if (!fresh && x.areas.size > 1) Small("A change here applies to every area. Edit a zone in Settings to change just one.")
}

@Composable
private fun StepMow(x: SetupDraft, data: AppData, set: (SetupDraft) -> Unit) {
    Title("Mowing and PGR")
    Heading("Cut height")
    Small("Filled in from the guide for your grass. Change it if you cut higher or lower.")
    SectionCard {
        x.areas.forEachIndexed { i, a ->
            if (i > 0) HorizontalDivider(Modifier.padding(vertical = 8.dp))
            fun by(k: Int) {
                val h = a.height + k * (if (a.height + (if (k < 0) -1 else 0) >= 30) 5 else 1)
                set(x.copy(areas = x.areas.mapIndexed { j, o -> if (j == i) a.copy(h = h.coerceIn(5.0, 100.0)) else o }))
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(a.name)
                    Small(SetupGrass.nameOf(a.g) + (if (a.g != "custom" && SetupGrass.of(a.g)?.display == null) ", ${mowProfile(a.settings).rangeText}" else ""))
                }
                FilledTonalIconButton(onClick = { by(-1) }, modifier = Modifier.semantics { contentDescription = "Lower ${a.name}" }) { Icon(Icons.Filled.Remove, null) }
                Text("${num(a.height)} mm", Modifier.width(62.dp), textAlign = TextAlign.Center, fontWeight = FontWeight.SemiBold)
                FilledTonalIconButton(onClick = { by(1) }, modifier = Modifier.semantics { contentDescription = "Higher ${a.name}" }) { Icon(Icons.Filled.Add, null) }
            }
        }
    }
    SettingSwitch("I use a catcher", "The app asks how full it was, to track growth", x.catcher) { set(x.copy(catcher = it)) }
    if (x.catcher) NumberField("Catcher size", x.size, { set(x.copy(size = it)) }, suffix = "litres")
    Heading("Do you use a plant growth regulator (PGR)?")
    Option(x.pgr == "yes", "Yes") { set(x.copy(pgr = "yes")) }
    if (x.pgr == "yes" && data.primo.isEmpty()) SectionCard {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Small("Add your last application and the PGR ring starts straight away. Leave it blank if you haven't sprayed yet.")
            DateField("Last applied", x.last.takeIf { it.isNotEmpty() }?.toDate(), { set(x.copy(last = it.toString())) })
            NumberField("Rate", x.ml, { set(x.copy(ml = it)) }, suffix = "mL / 100 m²")
            if (x.last.isNotEmpty() || x.ml.isNotEmpty()) TextButton(onClick = { set(x.copy(last = "", ml = "")) }) { Text("Clear") }
        }
    }
    Option(x.pgr == "no", "No, or not yet", if (data.primo.isNotEmpty()) "Turns PGR reminders off" else "PGR reminders stay off until you log one") { set(x.copy(pgr = "no")) }
}

@Composable
private fun StepNotify(x: SetupDraft, allowed: Boolean, push: Boolean, onPush: (Boolean) -> Unit, set: (SetupDraft) -> Unit) {
    Title("Morning summary", "One notification with the day's jobs and any frost, heat or disease warnings. Nothing is sent on a day with nothing to do.")
    if (allowed) Say("Notifications are already on for this phone.")
    else SettingSwitch("Send me the summary", "Your phone asks for permission when you tap Next", push, onPush)
    if (allowed || push) Dropdown("Time", (5..21).toList(), x.hour, { fmtMin(it * 60) }, { set(x.copy(hour = it)) })
    SettingSwitch("Tell me when to mow", "Works out the day from growth and your cut height", x.mow) { set(x.copy(mow = it)) }
}

@Composable
private fun StepCheck(x: SetupDraft, data: AppData, notify: Boolean, change: (Int) -> Unit) {
    val after = remember(x, data) { Setup.apply(data, x) }
    val s = after.settings
    val many = x.areas.size > 1
    fun of(a: SetupArea, t: String) = if (many) "${a.name}: $t" else t.replaceFirstChar { it.uppercase() }
    val season = monthName(s.nSeasonMonth())
    Title("Check your setup")
    Column {
        Heading("Your answers")
        x.loc?.let { Line(Icons.Filled.Place, it.name, "Weather and season", 1, change) }
        x.areas.forEach { Line(Icons.Filled.Layers, "${it.name}, ${it.m} m²", SetupGrass.nameOf(it.g), 2, change) }
        Line(Icons.Filled.Water, "${Soil.of(x.soil).label} soil", if (x.days.isEmpty()) "Water any day" else "Water on ${x.days.joinToString(", ") { WATER_DOW[it] }}", 3, change)
        Line(Icons.Filled.ContentCut, "${x.areas.joinToString(", ") { "${num(it.height)} mm" }} cut", when {
            x.pgr != "yes" -> "PGR reminders off"
            x.last.isNotEmpty() -> "PGR last applied ${x.last.toDate().pretty()}"
            data.primo.isNotEmpty() -> "PGR reminders on"
            else -> "PGR on, nothing logged yet"
        }, 4, change)
        Line(Icons.Filled.Notifications, if (notify) "Summary at ${fmtMin(x.hour * 60)}" else "No notifications on this phone", if (x.mow) "Mowing days included" else "No mowing reminder", 5, change)
    }
    Column {
        Heading("Worked out for you")
        x.areas.forEach { a -> a.grass().let { Line(Icons.Filled.Speed, of(a, "PGR interval"), "${num(it.gdd)} GDD, base ${num(it.base)}°C") } }
        x.areas.forEach { a -> Line(Icons.Filled.WaterDrop, of(a, "watering"), "Water once about ${num(Irrigation.bucket(a.settings, Zone(1, "", 1.0, soil = x.soil)).raw, 0)} mm has been used") }
        val mixed = x.areas.any { SetupGrass.nTargetOf(it.g) != SetupGrass.nTargetOf(x.areas[0].g) }
        Line(Icons.Filled.Eco, "Nitrogen", "Up to ${num(if (s.nTargetKgPer100m2 > 0) s.nTargetKgPer100m2 else DEFAULT_N_TARGET)} kg per 100 m² a year" +
            (if (mixed) ", set for ${x.areas[0].name}" else "") + ", counted from $season")
        val cool = x.areas.any { it.cool }
        val warm = x.areas.any { !it.cool }
        if (s.stressAlerts) Line(Icons.Filled.Thermostat, "Frost and heat", "Holds PGR at ${num(s.frostC)}°C and below, or ${num(if (cool) s.pgrHeatC - 4 else s.pgrHeatC)}°C and above" +
            (if (cool && warm) " (${num(s.pgrHeatC)}°C on warm-season areas)" else ""))
        val ill = Diseases.forLawn(after).joinToString(", ") { it.name.lowercase() }
        if (ill.isNotEmpty()) Line(Icons.Filled.Warning, "Disease watch", ill.replaceFirstChar { it.uppercase() })
    }
}

@Composable
private fun Line(icon: ImageVector, title: String, sub: String, step: Int = 0, change: (Int) -> Unit = {}) {
    Row(Modifier.fillMaxWidth().heightIn(min = 56.dp).padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        Icon(icon, null, tint = MaterialTheme.colorScheme.primary)
        Column(Modifier.weight(1f)) { Text(title); Small(sub) }
        if (step > 0) TextButton(onClick = { change(step) }, modifier = Modifier.semantics { contentDescription = "Change $title" }) { Text("Change") }
    }
    HorizontalDivider()
}

/** On Home after the setup was skipped, until a setting or zone is changed. */
@Composable
fun SetupCard(onOpen: () -> Unit, onHide: () -> Unit) {
    SectionCard(title = "Finish setting up", icon = Icons.Filled.Spa, container = MaterialTheme.colorScheme.tertiaryContainer) {
        Text("The weather is still for Dubbo and the numbers are for TifTuf couch until you tell Turf Pilot about your lawn.")
        Spacer(Modifier.height(10.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = onOpen) { Text("Set up my lawn") }
            TextButton(onClick = onHide) { Text("Hide this") }
        }
    }
}
