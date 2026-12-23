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
import androidx.work.workDataOf
import com.turfgdd.app.MainActivity
import com.turfgdd.app.R
import com.turfgdd.app.data.Repo
import com.turfgdd.app.gdd.Today
import java.time.Duration
import java.time.LocalDateTime
import java.util.concurrent.TimeUnit

object Notifier {
    const val CHANNEL = "turf_reminders"

    fun ensureChannel(ctx: Context) {
        if (Build.VERSION.SDK_INT >= 26) {
            val nm = ctx.getSystemService(NotificationManager::class.java)
            nm.createNotificationChannel(
                NotificationChannel(CHANNEL, "Turf reminders", NotificationManager.IMPORTANCE_DEFAULT).apply {
                    description = "A morning summary of the day's lawn jobs and warnings"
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
        WorkManager.getInstance(ctx).cancelUniqueWork("water_turf_check") // the separate watering reminder of 2.26 and earlier
    }

    /**
     * The checks repeat every 24 hours, so daylight saving would shift them by an hour. Called when the app opens and after each check:
     * lines them up with the chosen times again if the clocks have changed since they were set.
     */
    fun realign(ctx: Context) {
        val prefs = ctx.getSharedPreferences("scheduler", Context.MODE_PRIVATE)
        val offset = java.time.ZonedDateTime.now().offset.totalSeconds
        if (prefs.getInt("offset", Int.MIN_VALUE) == offset) return
        schedule(ctx, replace = true)
        prefs.edit().putInt("offset", offset).apply()
    }

    fun runNow(ctx: Context) {
        val req = OneTimeWorkRequestBuilder<DailyCheckWorker>()
            .setInputData(workDataOf(DailyCheckWorker.NOW to true))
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
        check(ctx, now = inputData.getBoolean(NOW, false))
        val st = Repo.settings
        if (st.autoBackup && st.backupTreeUri.isNotBlank() && System.currentTimeMillis() - st.lastAutoBackup > 7L * 86_400_000) {
            com.turfgdd.app.data.Storage.autoBackup(ctx)
        }
        // After opening without its logs, the photos may still belong to them.
        if (!Repo.startedBlank) com.turfgdd.app.data.Storage.cleanOrphans(ctx, Repo.data.value)
        // Last, because lining up the daily check again replaces this one.
        if (!inputData.getBoolean(NOW, false)) runCatching { Scheduler.realign(ctx) }
        return Result.success()
    }

    companion object {
        const val NOW = "now"

        /**
         * Sends the morning summary once a day, from the chosen time on. Also called when the app opens, in case the
         * phone held the daily check back (the ten minutes allow for a check that runs slightly early). [now] = the Check now button: any time, and again if it was already sent.
         */
        fun check(ctx: Context, now: Boolean = false) {
            val all = Repo.data.value
            val time = LocalDateTime.now()
            val key = "today-${time.toLocalDate()}"
            if (now || (time.plusMinutes(10).hour >= all.settings.notifyHour && key !in all.notified)) {
                Today.summary(all, Repo.weather.value, if (now) emptySet() else all.notified, time)?.let { m ->
                    Notifier.show(ctx, "today", m.title, m.body)
                    // keep the set bounded
                    Repo.update { it.copy(notified = (it.notified + m.keys).toList().takeLast(400).toSet()) }
                }
            }
            runCatching { com.turfgdd.app.widget.TurfWidget.updateAll(ctx) }
        }
    }
}
