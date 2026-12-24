package com.dhal.app.vpn

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.dhal.app.DhalApp
import kotlinx.coroutines.launch

/** Turns protection back on after the phone restarts or the app is updated. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val booted = intent.action == Intent.ACTION_BOOT_COMPLETED
        if (!booted && intent.action != Intent.ACTION_MY_PACKAGE_REPLACED) return
        val graph = (context.applicationContext as DhalApp).graph
        val pending = goAsync()
        graph.scope.launch {
            try {
                if (booted && !graph.settings.current().startOnBoot) graph.settings.update { it.copy(protectionWanted = false) }
                Protection.restore(context, graph.settings)
            } finally {
                pending.finish()
            }
        }
    }
}
