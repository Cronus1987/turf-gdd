package com.turfgdd.app.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import com.turfgdd.app.MainActivity
import com.turfgdd.app.R
import com.turfgdd.app.data.Repo
import com.turfgdd.app.gdd.Engine
import com.turfgdd.app.gdd.Light
import com.turfgdd.app.gdd.Spray
import com.turfgdd.app.gdd.cycle
import java.time.LocalDate
import java.time.format.DateTimeFormatter

class TurfWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        Repo.init(context)
        ids.forEach { manager.updateAppWidget(it, build(context)) }
    }

    companion object {
        fun updateAll(ctx: Context) {
            val mgr = AppWidgetManager.getInstance(ctx)
            val ids = mgr.getAppWidgetIds(ComponentName(ctx, TurfWidget::class.java))
            if (ids.isEmpty()) return
            val v = build(ctx)
            ids.forEach { mgr.updateAppWidget(it, v) }
        }

        private fun build(ctx: Context): RemoteViews {
            val v = RemoteViews(ctx.packageName, R.layout.widget_turf)
            runCatching {
                val all = Repo.data.value
                val zone = all.currentZone()
                val data = all.forZone(zone)
                val wx = Repo.weather.value
                val engine = Engine(wx, data.settings)
                val c = engine.cycle(data)
                val today = LocalDate.now()
                if (c.last == null) {
                    v.setTextViewText(R.id.w_pct, "–")
                    v.setTextViewText(R.id.w_next, "Log your first application")
                    v.setProgressBar(R.id.w_bar, 100, 0, false)
                } else {
                    val pct = (c.fraction * 100).toInt()
                    v.setTextViewText(R.id.w_pct, "$pct%")
                    v.setProgressBar(R.id.w_bar, 100, pct.coerceIn(0, 100), false)
                    val p = com.turfgdd.app.gdd.Today.dates(all, wx).cycle(c, zone.id).predicted
                    v.setTextViewText(R.id.w_next, when {
                        c.paused -> if (p == null) "When growth returns" else "Next about ${p.format(DateTimeFormatter.ofPattern("d MMM"))}"
                        p == null -> "${c.gddSince.toInt()} of ${c.threshold.toInt()} GDD"
                        !p.isAfter(today) -> "Reapply now"
                        else -> "Reapply ${p.format(DateTimeFormatter.ofPattern("EEE d MMM"))}"
                    })
                }
                v.setTextViewText(R.id.w_zone, (if (all.multiZone) zone.name + " · " else "") + c.zone.label)
                val windows = Spray.windows(wx, data.settings, days = 2)
                val next = windows.firstOrNull { !it.passed }
                if (next != null) {
                    val day = if (next.date == today) (if (next.morning) "This morning" else "Tonight") else "Tomorrow ${if (next.morning) "am" else "pm"}"
                    v.setTextViewText(R.id.w_spray, "Spray: ${next.light.label} · $day ${next.label}")
                    val col = when (next.light) {
                        Light.GREEN -> 0xFF66BB6A.toInt(); Light.AMBER -> 0xFFFBC02D.toInt()
                        Light.RED -> 0xFFE53935.toInt(); Light.NONE -> 0xFF9E9E9E.toInt()
                    }
                    v.setInt(R.id.w_dot, "setColorFilter", col)
                } else v.setTextViewText(R.id.w_spray, "")
            }
            val pi = PendingIntent.getActivity(ctx, 1, Intent(ctx, MainActivity::class.java),
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            v.setOnClickPendingIntent(R.id.widget_root, pi)
            return v
        }
    }
}
