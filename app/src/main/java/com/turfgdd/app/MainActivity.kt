package com.turfgdd.app

import android.Manifest
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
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
        enableEdgeToEdge()
        setContent {
            val data by Repo.data.collectAsStateWithLifecycle()
            TurfTheme(data.settings.themeMode, data.settings.dynamicColor) {
                App(onLocationChanged = {
                    locationJob?.cancel()
                    locationJob = lifecycleScope.launch { delay(1500); Repo.refreshWeather(force = true) }
                })
            }
        }
    }

    private enum class Screen(val title: String, val icon: ImageVector) {
        HOME("Turf GDD", Icons.Outlined.Home), TRENDS("Trends", Icons.Filled.ShowChart),
        LOGS("Logs", Icons.Outlined.ListAlt), SETTINGS("Settings", Icons.Outlined.Settings)
    }

    @Composable
    private fun App(onLocationChanged: () -> Unit) {
        val data by Repo.data.collectAsStateWithLifecycle()
        val wx by Repo.weather.collectAsStateWithLifecycle()
        val loading by Repo.loading.collectAsStateWithLifecycle()
        val error by Repo.error.collectAsStateWithLifecycle()
        val scope = rememberCoroutineScope()
        var screen by rememberSaveable { mutableStateOf(Screen.HOME) }
        var logTab by rememberSaveable { mutableIntStateOf(0) }
        var edit by remember { mutableStateOf<EditTarget?>(null) }
        val snackbar = remember { SnackbarHostState() }
        val engine = remember(wx, data.settings.baseTempC) { Engine(wx, data.settings.baseTempC) }

        // Ask for notification permission once (Android 13+)
        val permLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { }
        LaunchedEffect(Unit) {
            if (Build.VERSION.SDK_INT >= 33 && !Notifier.canNotify(this@MainActivity)) permLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
        LifecycleEventEffect(Lifecycle.Event.ON_RESUME) {
            scope.launch { Repo.refreshWeather(maxAgeMin = 30); DailyCheckWorker.check(applicationContext) }
        }
        LaunchedEffect(error) {
            error?.let { snackbar.showSnackbar(it); Repo.clearError() }
        }

        Scaffold(
            topBar = {
                TopAppBar(
                    title = {
                        Column {
                            Text(screen.title)
                            if (screen == Screen.HOME) Text(
                                data.settings.locationName + (wx?.currentTemp?.let { " · ${num(it, 0)}°C now" } ?: ""),
                                style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    },
                    actions = {
                        if (loading) CircularProgressIndicator(Modifier.size(24.dp).padding(end = 4.dp), strokeWidth = 2.dp)
                        else IconButton(onClick = { scope.launch { Repo.refreshWeather(force = true) } }) { Icon(Icons.Filled.Refresh, "Refresh") }
                    },
                )
            },
            bottomBar = {
                NavigationBar {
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
                            data, wx, engine,
                            onLogPrimo = { edit = EditTarget(0, null) },
                            onLogMow = { edit = EditTarget(1, null) },
                            onLogInput = { edit = EditTarget(2, null) },
                            onLogWater = { edit = EditTarget(3, null) },
                            onOpenCharts = { screen = Screen.TRENDS },
                            onOpenInputs = { logTab = 2; screen = Screen.LOGS },
                        )
                    }
                    Screen.TRENDS -> ChartsScreen(data, wx, engine)
                    Screen.LOGS -> LogsScreen(data, engine, logTab, { logTab = it }, { edit = it })
                    Screen.SETTINGS -> SettingsScreen(data, onLocationChanged)
                }
            }
        }

        edit?.let { t ->
            val close = { edit = null }
            when (t.tab) {
                0 -> PrimoDialog(
                    data.primo.firstOrNull { it.id == t.id }, data.settings,
                    data.primo.maxByOrNull { it.date }?.rateMlPer100m2,
                    onSave = { p -> Repo.update { d -> d.copy(primo = d.primo.filter { it.id != p.id } + p) }; close() },
                    onDismiss = close,
                )
                1 -> MowDialog(
                    data.mows.firstOrNull { it.id == t.id },
                    data.mows.maxByOrNull { it.date }?.heightMm ?: data.settings.defaultMowHeightMm,
                    onSave = { m -> Repo.update { d -> d.copy(mows = d.mows.filter { it.id != m.id } + m) }; close() },
                    onDismiss = close,
                )
                2 -> InputDialog(
                    data.inputs.firstOrNull { it.id == t.id },
                    data.inputs.sortedByDescending { it.date }.distinctBy { it.product.trim().lowercase() },
                    onSave = { e -> Repo.update { d -> d.copy(inputs = d.inputs.filter { it.id != e.id } + e) }; close() },
                    onDismiss = close,
                )
                else -> WaterDialog(
                    data.water.firstOrNull { it.id == t.id },
                    onSave = { w -> Repo.update { d -> d.copy(water = d.water.filter { it.id != w.id } + w) }; close() },
                    onDismiss = close,
                )
            }
        }
    }
}
