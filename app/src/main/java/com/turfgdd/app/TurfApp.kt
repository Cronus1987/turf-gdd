package com.turfgdd.app

import android.app.Application
import com.turfgdd.app.data.Repo
import com.turfgdd.app.notify.Notifier
import com.turfgdd.app.notify.Scheduler

class TurfApp : Application() {
    override fun onCreate() {
        super.onCreate()
        Repo.init(this)
        com.turfgdd.app.data.Cloud.init(this)
        Notifier.ensureChannel(this)
        Scheduler.schedule(this)
    }
}
