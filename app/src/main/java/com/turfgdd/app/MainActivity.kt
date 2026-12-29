package com.turfgdd.app

import android.Manifest
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.ListAlt
import androidx.compose.material3.*
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.lifecycleScope
import com.turfgdd.app.data.Repo
import com.turfgdd.app.gdd.Engine
import com.turfgdd.app.gdd.JobKind
import com.turfgdd.app.gdd.Setup
import com.turfgdd.app.gdd.zoneIds
import com.turfgdd.app.notify.DailyCheckWorker
import com.turfgdd.app.notify.Notifier
import com.turfgdd.app.ui.*
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    private var locationJob: Job? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Repo.init(applicationContext)
        com.turfgdd.app.data.Cloud.init(applicationContext)
        enableEdgeToEdge()
        setContent {
            val data by Repo.data.collectAsStateWithLifecycle()
            TurfTheme(data.settings.themeMode, data.settings.dynamicColor) {
                var now by remember { mutableStateOf(hourNow()) }
                LifecycleEventEffect(Lifecycle.Event.ON_RESUME) { now = hourNow() }
                LaunchedEffect(Unit) { while (true) { delay(30_000); now = hourNow() } }
                CompositionLocalProvider(LocalNow provides now) { App(onLocationChanged = {
                    locationJob?.cancel()
                    locationJob = lifecycleScope.launch { delay(1500); Repo.refreshWeather(force = true) }
                }) }
            }
        }
    }

    private enum class Screen(val title: String, val icon: ImageVector) {
        HOME("Turf Pilot", Icons.Outlined.Home), TRENDS("Trends", Icons.Filled.ShowChart),
        LOGS("Logs", Icons.Outlined.ListAlt), SETTINGS("Settings", Icons.Outlined.Settings)
    }

    @Composable
    private fun App(onLocationChanged: () -> Unit) {
        val allData by Repo.data.collectAsStateWithLifecycle()
        val library by com.turfgdd.app.data.Cloud.library.collectAsStateWithLifecycle()
        val zone = allData.currentZone()
        val data = remember(allData) { allData.forZone(zone) }
        // Trends + Logs zone; starts on All areas each time the app opens.
        var viewZone by rememberSaveable { mutableLongStateOf(com.turfgdd.app.data.ALL_ZONES) }
        val vzId = if (allData.zoneList().any { it.id == viewZone }) viewZone else com.turfgdd.app.data.ALL_ZONES
        val view = remember(allData, vzId) { allData.forView(vzId) }
        val wx by Repo.weather.collectAsStateWithLifecycle()
        val loading by Repo.loading.collectAsStateWithLifecycle()
        val error by Repo.error.collectAsStateWithLifecycle()
        val scope = rememberCoroutineScope()
        var screen by rememberSaveable { mutableStateOf(Screen.HOME) }
        var logTab by rememberSaveable { mutableIntStateOf(0) }
        var edit by remember { mutableStateOf<EditTarget?>(null) }
        var report by remember { mutableStateOf(false) }
        var mowJob by remember { mutableStateOf<com.turfgdd.app.gdd.Job?>(null) }
        var repeatLog by remember { mutableStateOf<com.turfgdd.app.gdd.Job?>(null) }
        var planLog by remember { mutableStateOf<PlanLog?>(null) }
        // zones = the ones a Today job still has to do, when that isn't everything the item is for
        fun logPlan(p: com.turfgdd.app.data.PlanItem, zoneId: Long = p.zoneIds.first(), zones: List<Long> = p.zoneIds) {
            if (com.turfgdd.app.gdd.PlanKind.of(p.kind) == com.turfgdd.app.gdd.PlanKind.PGR) edit = EditTarget(0, null, zoneId) else planLog = PlanLog(p, zoneId, zones)
        }
        val onLogPlan: (com.turfgdd.app.data.PlanItem) -> Unit = { logPlan(it) }
        var planInput by remember { mutableStateOf<Pair<com.turfgdd.app.data.PlanItem?, java.time.LocalDate?>?>(null) } // the item being changed, or the day picked
        val onPlanInput: (com.turfgdd.app.data.PlanItem?, java.time.LocalDate?) -> Unit = { p, d -> planInput = p to d }
        var work by remember { mutableStateOf<WorkForm?>(null) }
        val snackbar = remember { SnackbarHostState() }
        /** A short message with an Undo button. */
        val onDone: (String, () -> Unit) -> Unit = { msg, undo -> scope.launch {
            snackbar.currentSnackbarData?.dismiss()
            if (snackbar.showSnackbar(msg, "Undo", duration = SnackbarDuration.Long) == SnackbarResult.ActionPerformed) undo()
        } }
        fun deleteWork(l: List<com.turfgdd.app.data.WorkEntry>, name: String) {
            val ids = l.map { it.id }
            Repo.update { d -> d.copy(works = d.works.filter { it.id !in ids }) }
            work = null
            onDone("$name deleted") { Repo.update { d -> d.copy(works = d.works.filter { it.id !in ids } + l) } }
        }
        fun watered(mm: Int, zones: List<Long>) {
            val base = com.turfgdd.app.data.newId()
            Repo.update { it.copy(water = it.water + zones.mapIndexed { i, z ->
                com.turfgdd.app.data.WaterEntry(base + i, java.time.LocalDate.now().toString(), mm.toDouble(), "Watering plan", z, areaM2 = it.areaFor(z)) }) }
            onDone("Logged $mm mm of irrigation") { Repo.update { d -> d.copy(water = d.water.filter { it.id !in base until base + zones.size }) } }
        }
        // "Log it" on the Today card: the usual log dialog, filled in for the job.
        val onLogJob: (com.turfgdd.app.gdd.Job) -> Unit = { j ->
            val log = j.log
            when {
                j.kind == JobKind.WORK -> allData.works.firstOrNull { "work-${it.id}" == j.keys.first() }?.let { work = WorkForm(it, log = true) }
                j.kind == JobKind.WATER -> watered(j.mm, log.zones)
                j.kind == JobKind.PGR -> edit = EditTarget(0, null, log.zoneId)
                j.kind == JobKind.MOW -> { mowJob = j; edit = EditTarget(1, null, log.zoneId) }
                log.entry != null -> repeatLog = j
                log.item != null -> logPlan(log.item, log.zoneId, log.zones)
            }
        }
        val day = LocalNow.current.toLocalDate()
        val engine = remember(wx, data.settings.baseTempC, data.settings.modelPreset, day) { Engine(wx, data.settings, day) }

        // A new lawn starts with the setup. On an account, only once its saved lawn has had the chance to come down.
        val prefs = remember { getSharedPreferences("setup", MODE_PRIVATE) }
        var skipped by remember { mutableStateOf(prefs.getString("skipped", "") ?: "") } // "card" = Home offers to finish it, "hidden" = that card was closed
        val skip: (String) -> Unit = { skipped = it; prefs.edit().putString("skipped", it).apply() }
        val cloud by com.turfgdd.app.data.Cloud.state.collectAsStateWithLifecycle()
        var setup by rememberSaveable { mutableStateOf(false) } // run again from Settings or the Home card
        val blank = remember(allData) { Setup.needed(allData) } && skipped.isEmpty() && !Repo.unreadable
        val unsynced = blank && cloud.signedIn && cloud.cursor == null
        val waiting = unsynced && cloud.lastError == null
        val showSetup = setup || (blank && !unsynced)

        // Ask for notification permission once (Android 13+). The setup asks for it itself.
        val permLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { }
        LaunchedEffect(showSetup, waiting) {
            if (!showSetup && !waiting && !prefs.getBoolean("askedNotify", false) && Build.VERSION.SDK_INT >= 33 && !Notifier.canNotify(this@MainActivity)) permLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
        LifecycleEventEffect(Lifecycle.Event.ON_RESUME) {
            com.turfgdd.app.data.Cloud.syncSoon(0)
            com.turfgdd.app.notify.Scheduler.realign(applicationContext)
            scope.launch { Repo.refreshWeather(maxAgeMin = 30); DailyCheckWorker.check(applicationContext) }
        }
        LaunchedEffect(allData, wx) { runCatching { com.turfgdd.app.widget.TurfWidget.updateAll(applicationContext) } }
        LaunchedEffect(error) {
            error?.let { snackbar.showSnackbar(it); Repo.clearError() }
        }

        if (waiting) {
            Surface(Modifier.fillMaxSize()) {
                Column(Modifier.fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.spacedBy(16.dp, androidx.compose.ui.Alignment.CenterVertically), horizontalAlignment = androidx.compose.ui.Alignment.CenterHorizontally) {
                    CircularProgressIndicator()
                    Text("Checking your account for a saved lawn…", color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
            return
        }
        if (showSetup) {
            SetupScreen(allData, Notifier.canNotify(this@MainActivity), onFinish = { draft ->
                Repo.update { Setup.apply(it, draft) }
                com.turfgdd.app.notify.Scheduler.schedule(applicationContext, replace = true)
                prefs.edit().putBoolean("askedNotify", true).apply()
                skip(""); setup = false; screen = Screen.HOME
                onLocationChanged()
                scope.launch { snackbar.showSnackbar("Your lawn is ready") }
            }, onLeave = { if (blank) skip("card"); setup = false; screen = Screen.HOME })
            return
        }

        val side = sideMenu()
        Row(Modifier.fillMaxSize()) {
        if (side) NavigationRail(containerColor = MaterialTheme.colorScheme.surfaceContainer) {
            Column(Modifier.fillMaxHeight(), verticalArrangement = Arrangement.spacedBy(if (wideLayout()) 12.dp else 0.dp, if (wideLayout()) androidx.compose.ui.Alignment.Top else androidx.compose.ui.Alignment.CenterVertically)) {
                if (wideLayout()) Spacer(Modifier.height(56.dp))
                Screen.entries.forEach { sc ->
                    NavigationRailItem(selected = screen == sc, onClick = { screen = sc }, icon = { Icon(sc.icon, null) }, label = { Text(if (sc == Screen.HOME) "Home" else sc.title) })
                }
            }
        }
        Scaffold(
            // The side menu already keeps clear of the left edge.
            modifier = Modifier.weight(1f).then(if (side) Modifier.consumeWindowInsets(WindowInsets.safeDrawing.only(WindowInsetsSides.Start)) else Modifier),
            topBar = {
                TopAppBar(
                    title = {
                        Column {
                            Text(screen.title)
                            if (allData.multiZone && screen != Screen.SETTINGS && screen != Screen.HOME) ZoneSwitcher(allData, vzId) { viewZone = it }
                            else if (screen == Screen.HOME) Text(
                                data.settings.locationName + (wx?.currentTemp?.let { " · ${num(it, 0)}°C now" } ?: ""),
                                style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    },
                    actions = {
                        if (screen == Screen.TRENDS || screen == Screen.LOGS) IconButton(onClick = { report = true }) { Icon(Icons.Filled.Description, "Create report") }
                        if (loading) CircularProgressIndicator(Modifier.size(24.dp).padding(end = 4.dp), strokeWidth = 2.dp)
                        else IconButton(onClick = { scope.launch { Repo.refreshWeather(force = true) } }) { Icon(Icons.Filled.Refresh, "Refresh") }
                    },
                )
            },
            bottomBar = {
                if (!side) NavigationBar {
                    Screen.entries.forEach { sc ->
                        NavigationBarItem(selected = screen == sc, onClick = { screen = sc },
                            icon = { Icon(sc.icon, null) }, label = { Text(if (sc == Screen.HOME) "Home" else sc.title) })
                    }
                }
            },
            snackbarHost = { SnackbarHost(snackbar) },
        ) { pad ->
            Box(Modifier.padding(pad).fillMaxSize()) {
                when (screen) {
                    Screen.HOME -> PullToRefreshBox(isRefreshing = loading, onRefresh = { scope.launch { Repo.refreshWeather(force = true) } }) {
                        HomeScreen(
                            data, allData, wx, engine,
                            onLogPrimo = { edit = EditTarget(0, null) },
                            onLogMow = { edit = EditTarget(1, null) },
                            onLogInput = { edit = EditTarget(2, null) },
                            onLogWater = { edit = EditTarget(3, null) },
                            onOpenInputs = { logTab = 2; screen = Screen.LOGS },
                            onSelectZone = { id -> Repo.update { it.copy(settings = it.settings.copy(selectedZoneId = id)) } },
                            onWatered = { mm -> watered(mm, listOf(if (allData.multiZone) allData.currentZone().id else com.turfgdd.app.data.ALL_ZONES)) },
                            onLogJob = onLogJob,
                            onPlanInput = { onPlanInput(null, null) },
                            onWork = { work = it },
                            setupCard = if (skipped == "card" && Setup.untouched(allData)) ({ SetupCard(onOpen = { setup = true }, onHide = { skip("hidden") }) }) else null,
                            onDone = onDone,
                        )
                    }
                    Screen.TRENDS -> ChartsScreen(view, wx, engine, allData.zoneList().firstOrNull { it.id == vzId } ?: allData.currentZone(), allData, onDone = onDone)
                    Screen.LOGS -> LogsScreen(view, allData, vzId, engine, logTab, { logTab = it }, { edit = it.copy(zone = vzId) }, onLogPlan = onLogPlan, onPlanInput = onPlanInput, onWork = { work = it }, onDeleteWork = ::deleteWork, onDone = onDone)
                    Screen.SETTINGS -> SettingsScreen(allData, onLocationChanged, onSetup = { setup = true })
                }
            }
        }
        }

        if (report) ReportDialog(allData, vzId, onDismiss = { report = false })

        work?.let { w ->
            WorkDialog(w, if (!allData.multiZone) com.turfgdd.app.data.ALL_ZONES else if (screen == Screen.LOGS) vzId else zone.id, engine.today, allData,
                onSave = { l, gone ->
                    val ids = l.map { it.id } + gone
                    // The days set here win over an earlier Reschedule.
                    Repo.update { d -> d.copy(works = d.works.filter { it.id !in ids } + l).clearMarks(ids.map { "work-$it" }) }
                    val name = if (l[0].group != 0L && l.size > 1) "Renovation" else com.turfgdd.app.gdd.workJob(l[0].job).label
                    work = null
                    scope.launch { snackbar.currentSnackbarData?.dismiss(); snackbar.showSnackbar(if (l.any { !it.done }) "$name planned" else "$name saved") }
                },
                onDelete = if (w.log) null else w.group?.let { { deleteWork(it, "Renovation") } } ?: w.item?.let { { deleteWork(listOf(it), com.turfgdd.app.gdd.workJob(it.job).label) } },
                onDismiss = { work = null })
        }

        planInput?.let { (p, date) ->
            PlanInputDialog(p, date ?: engine.today, engine.today, allData, library.items,
                onSave = { n ->
                    // The day set here wins over an earlier Reschedule.
                    Repo.update { d -> d.copy(plan = d.plan.filter { it.id != n.id } + n).let { if (p != null) it.clearMarks(listOf("plan-${n.id}")) else it } }
                    planInput = null
                    val on = java.time.LocalDate.parse(n.date)
                    scope.launch { snackbar.currentSnackbarData?.dismiss(); snackbar.showSnackbar("${n.product} planned for ${if (on == engine.today) "today" else on.pretty()}") }
                },
                onDelete = p?.let { { ->
                    Repo.update { d -> d.copy(plan = d.plan.filter { it.id != p.id }) }
                    planInput = null
                    onDone("${p.product} taken off the plan") { Repo.update { d -> d.copy(plan = d.plan.filter { it.id != p.id } + p) } }
                } },
                onDismiss = { planInput = null })
        }

        planLog?.let { (p, zoneId, zones) ->
            val close = { planLog = null }
            val own = com.turfgdd.app.gdd.PlanKind.of(p.kind) == com.turfgdd.app.gdd.PlanKind.INPUT
            // A planned input is a one-off, so its log starts with the product's own reminder.
            val product = if (own) com.turfgdd.app.data.findProduct(allData.products, library.items, p.productId) else null
            InputDialog(
                com.turfgdd.app.gdd.planLog(allData, p, engine.today, zones).copy(zoneId = zoneId, id = remember(p.id) { com.turfgdd.app.data.newId() })
                    .let { if (product != null) it.copy(reminderMode = product.reminderMode, intervalDays = product.intervalDays) else it },
                allData, zoneId, library.items, emptyList(),
                onSave = { es, np ->
                    Repo.update { d -> d.copy(inputs = d.inputs.filter { it.id != es[0].id } + es, products = d.products + listOfNotNull(np),
                        plan = d.plan.map { if (it.id == p.id) it.copy(loggedId = es[0].id) else it }) }
                    close()
                },
                onDismiss = close,
                title = if (own) "Log ${p.product}" else "Log planned ${com.turfgdd.app.gdd.PlanKind.of(p.kind).label.lowercase()}",
                zones = zones,
                planned = own,
            )
        }

        repeatLog?.log?.let { l ->
            val last = l.entry ?: return@let
            val close = { repeatLog = null }
            InputDialog(
                com.turfgdd.app.gdd.reapply(allData, last, l.zones).copy(zoneId = l.zoneId, id = remember(last.id) { com.turfgdd.app.data.newId() }, date = engine.today.toString(), notes = "", photos = emptyList(), reminderDone = false),
                allData, l.zoneId, library.items, emptyList(),
                onSave = { es, np -> // one log per zone
                    Repo.update { d -> d.copy(inputs = d.inputs.filter { it.id != es[0].id } + es, products = d.products + listOfNotNull(np),
                        plan = d.plan.map { if (it.id == l.item?.id) it.copy(loggedId = es[0].id) else it }) }
                    close()
                },
                onDismiss = close,
                title = "Log ${last.product}",
                zones = l.zones,
            )
        }

        edit?.let { t ->
            val close = { edit = null; mowJob = null }
            when (t.tab) {
                0 -> PrimoDialog(
                    allData.primo.firstOrNull { it.id == t.id }, allData, t.zone, data.settings,
                    data.primo.maxByOrNull { it.date }?.rateMlPer100m2,
                    onSave = { p -> Repo.update { d -> d.copy(primo = d.primo.filter { it.id != p.id } + p) }; close() },
                    onDismiss = close,
                )
                1 -> MowDialog(
                    allData.mows.firstOrNull { it.id == t.id }, allData, t.zone,
                    mowJob?.height ?: data.mows.maxByOrNull { it.date }?.heightMm ?: com.turfgdd.app.gdd.targetHeight(allData, allData.currentZone()),
                    zones = mowJob?.log?.zones ?: emptyList(),
                    onSave = { ms -> // one log per zone
                        Repo.update { d -> d.copy(mows = d.mows.filter { it.id != ms[0].id } + ms) }
                        close()
                    },
                    onDismiss = close,
                )
                2 -> InputDialog(
                    allData.inputs.firstOrNull { it.id == t.id }, allData, t.zone, library.items,
                    data.inputs.sortedByDescending { it.date }.distinctBy { it.product.trim().lowercase() },
                    onSave = { es, np -> Repo.update { d -> d.copy(inputs = d.inputs.filter { it.id != es[0].id } + es, products = d.products + listOfNotNull(np)) }; close() },
                    onDismiss = close,
                )
                4 -> ProductDialog(
                    allData.products.firstOrNull { it.id == t.id }, allData,
                    onSave = { p, pgr ->
                        Repo.update { d ->
                            val pgrId = when { pgr -> p.id; d.settings.pgrProductId == p.id -> 0L; else -> d.settings.pgrProductId }
                            d.copy(products = d.products.filter { it.id != p.id } + p, settings = d.settings.copy(pgrProductId = pgrId))
                        }
                        close()
                    },
                    onDismiss = close,
                )
                else -> WaterDialog(
                    allData.water.firstOrNull { it.id == t.id }, allData, t.zone,
                    onSave = { w -> Repo.update { d -> d.copy(water = d.water.filter { it.id != w.id } + w) }; close() },
                    onDismiss = close,
                )
            }
        }
    }
}

/** A planned item being logged, and the zones it's for. */
private data class PlanLog(val item: com.turfgdd.app.data.PlanItem, val zoneId: Long, val zones: List<Long>)

@Composable
private fun ZoneSwitcher(all: com.turfgdd.app.data.AppData, value: Long, onChange: (Long) -> Unit) {
    var open by remember { mutableStateOf(false) }
    Box {
        Row(Modifier.clickable { open = true }, verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
            Text(if (value == com.turfgdd.app.data.ALL_ZONES) "All areas" else all.zoneName(value), style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
            Icon(Icons.Filled.ArrowDropDown, null, tint = MaterialTheme.colorScheme.primary)
        }
        DropdownMenu(expanded = open, onDismissRequest = { open = false }) {
            DropdownMenuItem(text = { Text("All areas (${num(all.totalAreaM2, 0)} m²)") }, onClick = {
                onChange(com.turfgdd.app.data.ALL_ZONES); open = false
            })
            all.zoneList().forEach { z ->
                DropdownMenuItem(text = { Text("${z.name} (${num(z.areaM2, 0)} m²)") }, onClick = {
                    onChange(z.id); open = false
                })
            }
        }
    }
}
