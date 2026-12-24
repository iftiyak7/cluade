package com.dhal.app.vpn

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.util.Log
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.dhal.app.DhalApp
import com.dhal.app.data.SettingsStore
import java.util.concurrent.TimeUnit

/** Turns protection back on if it was on when the app's process went away. */
suspend fun Protection.restore(context: Context, settings: SettingsStore) {
    if (state.value.isRunning || !settings.current().protectionWanted) return
    // Even asking for the VPN permission would disconnect a VPN of another app.
    if (isAnyVpnActive(context) || consentIntent(context) != null) return
    try {
        start(context)
    } catch (e: IllegalStateException) {
        Log.w("DhalVpn", "Android did not let the filter start in the background", e)
    }
}

private fun isAnyVpnActive(context: Context): Boolean {
    val connectivity = context.getSystemService(ConnectivityManager::class.java)
    @Suppress("DEPRECATION") // The replacement reports changes over time; only the present matters here.
    return connectivity.allNetworks.any { connectivity.getNetworkCapabilities(it)?.hasTransport(NetworkCapabilities.TRANSPORT_VPN) == true }
}

/**
 * Looks after the filter while it should be on. Android usually restarts a killed service by itself, but for a VPN
 * it can lose track when the process dies, and some phone makers stop background apps for good.
 */
class RestoreWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        Protection.restore(applicationContext, (applicationContext as DhalApp).graph.settings)
        return Result.success()
    }

    companion object {
        private const val NAME = "restore"

        fun schedule(context: Context, wanted: Boolean) {
            val work = WorkManager.getInstance(context)
            if (wanted) {
                val check = PeriodicWorkRequestBuilder<RestoreWorker>(15, TimeUnit.MINUTES).setInitialDelay(15, TimeUnit.MINUTES).build()
                work.enqueueUniquePeriodicWork(NAME, ExistingPeriodicWorkPolicy.KEEP, check)
            } else {
                work.cancelUniqueWork(NAME)
            }
        }
    }
}
