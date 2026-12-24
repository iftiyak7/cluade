package com.dhal.app.lists

import android.content.Context
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.dhal.app.DhalApp
import java.util.concurrent.TimeUnit

/** Refreshes the enabled blocklists: once after installation and then daily. */
class UpdateWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val graph = (applicationContext as DhalApp).graph
        val failed = graph.lists.update(graph.settings.current().enabledLists)
        return if (failed.isEmpty() || runAttemptCount >= 4) Result.success() else Result.retry()
    }

    companion object {
        fun schedule(context: Context, wifiOnly: Boolean) {
            val network = if (wifiOnly) NetworkType.UNMETERED else NetworkType.CONNECTED
            val daily = PeriodicWorkRequestBuilder<UpdateWorker>(1, TimeUnit.DAYS)
                .setConstraints(Constraints(requiredNetworkType = network, requiresBatteryNotLow = true))
                .setInitialDelay(1, TimeUnit.DAYS)
                .build()
            WorkManager.getInstance(context).enqueueUniquePeriodicWork("daily", ExistingPeriodicWorkPolicy.UPDATE, daily)
        }

        /** The first download runs on any network, so the full protection is there from day one. */
        fun runOnce(context: Context) {
            val first = OneTimeWorkRequestBuilder<UpdateWorker>()
                .setConstraints(Constraints(requiredNetworkType = NetworkType.CONNECTED))
                .build()
            WorkManager.getInstance(context).enqueueUniqueWork("first", ExistingWorkPolicy.KEEP, first)
        }
    }
}
