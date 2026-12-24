package com.dhal.app.vpn

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.dhal.app.DhalApp
import kotlinx.coroutines.launch

/** Turns protection back on after the phone restarts or the app is updated. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val updated = intent.action == Intent.ACTION_MY_PACKAGE_REPLACED
        if (!updated && intent.action != Intent.ACTION_BOOT_COMPLETED) return
        val graph = (context.applicationContext as DhalApp).graph
        val pending = goAsync()
        graph.scope.launch {
            try {
                val settings = graph.settings.current()
                val wanted = settings.protectionWanted && (updated || settings.startOnBoot)
                if (wanted && Protection.consentIntent(context) == null) Protection.start(context)
            } finally {
                pending.finish()
            }
        }
    }
}
