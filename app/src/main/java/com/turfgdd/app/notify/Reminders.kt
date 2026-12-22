package com.turfgdd.app.notify

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.turfgdd.app.MainActivity
import com.turfgdd.app.R
import com.turfgdd.app.data.Repo
import com.turfgdd.app.gdd.Engine
import com.turfgdd.app.gdd.mowPlan
import com.turfgdd.app.gdd.soilTiming
import com.turfgdd.app.gdd.planReminders
import java.time.Duration
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.time.temporal.ChronoUnit
import java.util.concurrent.TimeUnit

object Notifier {
    const val CHANNEL = "turf_reminders"

    fun ensureChannel(ctx: Context) {
        if (Build.VERSION.SDK_INT >= 26) {
            val nm = ctx.getSystemService(NotificationManager::class.java)
            nm.createNotificationChannel(
                NotificationChannel(CHANNEL, "Turf reminders", NotificationManager.IMPORTANCE_DEFAULT).apply {
                    description = "PGR reapplication, fertiliser, mowing, watering and weather reminders"
                }
            )
        }
    }

    fun canNotify(ctx: Context) = Build.VERSION.SDK_INT < 33 ||
        ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    fun show(ctx: Context, key: String, title: String, text: String) {
        ensureChannel(ctx)
        if (!canNotify(ctx)) return
        val pi = PendingIntent.getActivity(
            ctx, 0, Intent(ctx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val n = NotificationCompat.Builder(ctx, CHANNEL)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(NotificationCompat.BigTextStyle().bigText(text))
            .setContentIntent(pi)
            .setAutoCancel(true)
            .build()
        try { NotificationManagerCompat.from(ctx).notify(key.hashCode(), n) } catch (_: SecurityException) { }
    }
}

object Scheduler {
    private const val DAILY = "daily_turf_check"

    fun schedule(ctx: Context, replace: Boolean = false) {
        val hour = Repo.settings.notifyHour
        val now = LocalDateTime.now()
        var next = now.toLocalDate().atTime(hour, 0)
        if (!next.isAfter(now)) next = next.plusDays(1)
        val delay = Duration.between(now, next).toMinutes()
        val req = PeriodicWorkRequestBuilder<DailyCheckWorker>(24, TimeUnit.HOURS)
            .setInitialDelay(delay, TimeUnit.MINUTES)
            .build()
        WorkManager.getInstance(ctx).enqueueUniquePeriodicWork(
            DAILY, if (replace) ExistingPeriodicWorkPolicy.CANCEL_AND_REENQUEUE else ExistingPeriodicWorkPolicy.KEEP, req
        )
        scheduleWater(ctx, replace)
    }

    /**
     * The checks repeat every 24 hours, so daylight saving would shift them by an hour. Called when the app opens:
     * lines them up with the chosen times again if the clocks have changed since they were set.
     */
    fun realign(ctx: Context) {
        val prefs = ctx.getSharedPreferences("scheduler", Context.MODE_PRIVATE)
        val offset = java.time.ZonedDateTime.now().offset.totalSeconds
        if (prefs.getInt("offset", Int.MIN_VALUE) == offset) return
        schedule(ctx, replace = true)
        prefs.edit().putInt("offset", offset).apply()
    }

    private const val WATER = "water_turf_check"

    /** Morning watering reminder at Settings.waterHour, separate from the daily check. */
    fun scheduleWater(ctx: Context, replace: Boolean = false) {
        val wm = WorkManager.getInstance(ctx)
        val st = Repo.settings
        if (!st.waterNotify) { wm.cancelUniqueWork(WATER); return }
        val now = LocalDateTime.now()
        var next = now.toLocalDate().atTime(st.waterHour, 0)
        if (!next.isAfter(now)) next = next.plusDays(1)
        val req = PeriodicWorkRequestBuilder<WaterCheckWorker>(24, TimeUnit.HOURS)
            .setInitialDelay(Duration.between(now, next).toMinutes(), TimeUnit.MINUTES)
            .build()
        wm.enqueueUniquePeriodicWork(WATER, if (replace) ExistingPeriodicWorkPolicy.CANCEL_AND_REENQUEUE else ExistingPeriodicWorkPolicy.KEEP, req)
    }

    fun runNow(ctx: Context) {
        val req = OneTimeWorkRequestBuilder<DailyCheckWorker>()
            .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.NOT_REQUIRED).build())
            .build()
        WorkManager.getInstance(ctx).enqueueUniqueWork("turf_check_now", ExistingWorkPolicy.REPLACE, req)
    }
}

class DailyCheckWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result {
        val ctx = applicationContext
        Repo.init(ctx)
        com.turfgdd.app.data.Cloud.init(ctx)
        com.turfgdd.app.data.Cloud.sync() // pick up logs made on the iPad before working out reminders
        Repo.refreshWeather(maxAgeMin = 120)
        check(ctx)
        val st = Repo.settings
        if (st.autoBackup && st.backupTreeUri.isNotBlank() && System.currentTimeMillis() - st.lastAutoBackup > 7L * 86_400_000) {
            com.turfgdd.app.data.Storage.autoBackup(ctx)
        }
        com.turfgdd.app.data.Storage.cleanOrphans(ctx, Repo.data.value)
        return Result.success()
    }

    companion object {
        private val fmt = DateTimeFormatter.ofPattern("EEE d MMM")

        /** Evaluates every reminder and posts a notification once per event. */
        fun check(ctx: Context) {
            val all = Repo.data.value
            val s = all.settings
            val engine = Engine(Repo.weather.value, s)
            val today = engine.today
            val fired = mutableSetOf<String>()
            fun once(key: String, title: String, text: String) {
                if (key in all.notified || key in fired) return
                Notifier.show(ctx, key, title, text)
                fired += key
            }
            var primoSoonAny = false
            var liquidSoonAny = false
            // Due applications that clash with tomorrow's heat or frost, as sentences for the weather alert.
            val heatHolds = mutableListOf<String>()
            val frostHolds = mutableListOf<String>()

            for (z in all.zoneList()) {
                val data = all.forZone(z)
                val pre = if (all.multiZone) "${z.name}: " else ""
                fun sfx(entryZone: Long) = if (all.multiZone && entryZone == com.turfgdd.app.data.ALL_ZONES) "" else if (all.multiZone) "-z${z.id}" else ""

                if (s.primoNotify) {
                    val c = engine.cycle(data)
                    c.last?.takeIf { !c.paused }?.let { last ->
                        val pct = (c.fraction * 100).toInt()
                        val predicted = c.predicted?.format(fmt) ?: "soon"
                        if (c.fraction >= 1.0) {
                            once("primo-due-${last.id}${sfx(last.zoneId)}", "${pre}Time to reapply PGR",
                                "${c.gddSince.toInt()} of ${c.threshold.toInt()} GDD since ${LocalDate.parse(last.date).format(fmt)}. Reapply now to avoid rebound growth.")
                        } else if (pct >= s.warnPercent) {
                            once("primo-warn-${last.id}${sfx(last.zoneId)}", "${pre}PGR reapply coming up",
                                "$pct% of the interval used (${c.gddSince.toInt()}/${c.threshold.toInt()} GDD). Predicted reapply: $predicted.")
                        }
                    }
                    if (c.last != null && c.predicted?.let { !it.isAfter(today.plusDays(3)) } == true) primoSoonAny = true
                }

                val dues = engine.activeDues(data)
                if (dues.any { it.entry.form == com.turfgdd.app.data.InputForm.LIQUID && it.date?.let { d -> !d.isAfter(today.plusDays(3)) } == true })
                    liquidSoonAny = true
                if (s.inputNotify) {
                    dues.forEach { d ->
                        val date = d.date ?: return@forEach
                        if (!date.isAfter(today)) {
                            once("input-${d.entry.id}${sfx(d.entry.zoneId)}", "$pre${d.entry.product} is due again",
                                "Last applied ${LocalDate.parse(d.entry.date).format(fmt)} at ${fmtNum(d.entry.rate)} ${d.entry.rateUnit}. ${d.basis}.")
                        }
                    }
                }

                if (s.stressAlerts && engine.hasWeather) {
                    val sd = com.turfgdd.app.gdd.Stress.forecast(engine, data.settings)
                    com.turfgdd.app.gdd.Stress.clashes(engine, data, sd)
                        .filter { it.day.date == today.plusDays(1) && !it.due.isAfter(today.plusDays(3)) }
                        .forEach { c ->
                            val due = when (c.due) { today -> "due today"; today.plusDays(1) -> "due tomorrow"; else -> "due ${c.due.format(fmt)}" }
                            val wait = c.nextClear?.let { "wait until ${it.format(fmt)}" } ?: "hold off until the forecast clears"
                            val line = "$pre${c.what} is $due, so $wait."
                            if (c.day.heat) heatHolds += line else frostHolds += line
                        }
                }

                if (s.mowReminderSmart) {
                    // Smart: on the mowing guide's predicted day (one-third rule).
                    val p = engine.mowPlan(data, com.turfgdd.app.gdd.targetHeight(all, z))
                    val m = p.last
                    if (m != null && p.due(today)) {
                        once("mow-smart-${m.id}${sfx(m.zoneId)}", "${pre}Time to mow",
                            "The grass is about ${fmtNum(kotlin.math.round(p.heightNowMm ?: 0.0))} mm. Mow back to ${fmtNum(p.raiseToMm ?: p.targetMm)} mm, taking off no more than a third.")
                    }
                } else if (s.mowReminderDays > 0) {
                    data.mows.maxByOrNull { it.date }?.let { m ->
                        val days = ChronoUnit.DAYS.between(LocalDate.parse(m.date), today)
                        if (days >= s.mowReminderDays) {
                            once("mow-${m.id}${sfx(m.zoneId)}", "${pre}Time to mow",
                                "It's been $days days since you mowed at ${fmtNum(m.heightMm)} mm.")
                        }
                    }
                }
            }

            if (s.inputNotify) {
                for ((p, st) in com.turfgdd.app.gdd.shedList(all)) {
                    if (st.status == com.turfgdd.app.gdd.StockStatus.OK) continue
                    val left = com.turfgdd.app.ui.fmtAmount(maxOf(0.0, st.left), p.packUnit)
                    if (st.status == com.turfgdd.app.gdd.StockStatus.OUT)
                        once(com.turfgdd.app.gdd.stockAlertKey(p, st), "Out of ${p.name}", "Your logs have used up the ${p.name} in the shed. Tap Bought more on the product once you've restocked.")
                    else
                        once(com.turfgdd.app.gdd.stockAlertKey(p, st), "Running low: ${p.name}",
                            "$left left in the shed, below your warning level of ${com.turfgdd.app.ui.fmtAmount(st.warnAt, p.packUnit)}.")
                }
            }

            // Season planner: 3 days before each planned item (and on the day).
            if (s.inputNotify) engine.planReminders(all).forEach { (key, title, text) -> once(key, title, text) }

            if ((s.weatherAlerts || heatHolds.isNotEmpty() || frostHolds.isNotEmpty()) && engine.hasWeather) {
                val tmr = engine.day(today.plusDays(1))
                if (tmr.src != com.turfgdd.app.gdd.Src.NORMAL) {
                    val frostAt = if (s.stressAlerts) s.frostC else 1.0
                    tmr.tMin?.let { if ((s.weatherAlerts && it <= frostAt) || frostHolds.isNotEmpty()) once("frost-${tmr.date}", "Frost likely tomorrow",
                        "Forecast low of ${it.toInt()}°C. Keep foot and mower traffic off frosted turf until it thaws." +
                            frostHolds.joinToString("") { l -> " $l" }) }
                    tmr.tMax?.let { if ((s.weatherAlerts && it >= 38.0) || heatHolds.isNotEmpty()) once("heat-${tmr.date}", "Heat stress day tomorrow",
                        "Forecast high of ${it.toInt()}°C. Check irrigation and avoid spraying in the heat of the day." +
                            heatHolds.joinToString("") { l -> " $l" }) }
                    if (s.weatherAlerts) tmr.rain?.let { r ->
                        if (r >= 10.0 && primoSoonAny) once("rain-${tmr.date}", "Heavy rain forecast tomorrow",
                            "${r.toInt()} mm forecast. Your PGR reapplication is due within 3 days, so consider timing it around the rain.")
                    }
                }
            }

            if (s.soilAlerts && engine.hasWeather) {
                engine.soilTiming(s.latitude)?.let { t ->
                    if (t.active && t.alertKey != null) once(t.alertKey, t.title, t.body)
                }
            }

            if (s.diseaseAlerts && engine.hasWeather) {
                com.turfgdd.app.gdd.Diseases.alerts(all, Repo.weather.value, today).forEach { once(it.key, it.title, it.body) }
            }

            if (s.sprayAlerts && (primoSoonAny || liquidSoonAny)) {
                val now = LocalDateTime.now()
                val good = com.turfgdd.app.gdd.Spray.windows(Repo.weather.value, s, days = 2, now = now)
                    .firstOrNull { !it.passed && it.light == com.turfgdd.app.gdd.Light.GREEN }
                if (good != null) {
                    val what = if (primoSoonAny) "PGR" else "your liquid application"
                    val day = if (good.date == today) "Today" else "Tomorrow"
                    once("spray-${good.date}-${good.morning}", "Good spray window: $day ${good.label}",
                        "Light wind (${good.maxWind?.toInt() ?: "?"} km/h) and no rain expected. A good time for $what.")
                }
            }

            if (s.waterNotify && java.time.LocalTime.now().hour >= s.waterHour) {
                com.turfgdd.app.gdd.Irrigation.reminders(all, engine).forEach { once(it.key, it.title, it.body) }
            }

            if (fired.isNotEmpty()) {
                // keep the set bounded
                Repo.update { it.copy(notified = (it.notified + fired).toList().takeLast(400).toSet()) }
            }
            runCatching { com.turfgdd.app.widget.TurfWidget.updateAll(ctx) }
        }

        /** Watering reminders only (the morning check at Settings.waterHour). */
        fun checkWater(ctx: Context) {
            val all = Repo.data.value
            if (!all.settings.waterNotify) return
            val fired = com.turfgdd.app.gdd.Irrigation.reminders(all, Engine(Repo.weather.value, all.settings))
                .filter { it.key !in all.notified }
                .onEach { Notifier.show(ctx, it.key, it.title, it.body) }
                .map { it.key }
            if (fired.isNotEmpty()) Repo.update { it.copy(notified = (it.notified + fired).toList().takeLast(400).toSet()) }
        }

        fun fmtNum(v: Double) = if (v == Math.floor(v)) v.toLong().toString() else "%.2f".format(v).trimEnd('0').trimEnd('.')
    }
}

class WaterCheckWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result {
        val ctx = applicationContext
        Repo.init(ctx)
        com.turfgdd.app.data.Cloud.init(ctx)
        com.turfgdd.app.data.Cloud.sync() // pick up irrigation logged on the iPad
        Repo.refreshWeather(maxAgeMin = 120)
        DailyCheckWorker.checkWater(ctx)
        return Result.success()
    }
}
