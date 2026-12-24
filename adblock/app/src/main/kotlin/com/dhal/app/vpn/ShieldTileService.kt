package com.dhal.app.vpn

import android.annotation.SuppressLint
import android.app.PendingIntent
import android.content.Intent
import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService
import com.dhal.app.MainActivity
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.launch

/** On/off switch in the notification shade. */
class ShieldTileService : TileService() {
    private var watching: Job? = null
    private val scope: CoroutineScope = MainScope()

    override fun onStartListening() {
        watching?.cancel()
        watching = scope.launch(Dispatchers.Main.immediate) {
            Protection.state.collect { state ->
                qsTile?.apply {
                    this.state = if (state.isRunning) Tile.STATE_ACTIVE else Tile.STATE_INACTIVE
                    updateTile()
                }
            }
        }
    }

    override fun onStopListening() {
        watching?.cancel()
    }

    override fun onClick() {
        when {
            Protection.state.value.isRunning -> Protection.stop(this)
            Protection.consentIntent(this) == null -> Protection.start(this)
            else -> openApp() // The first start needs the system's VPN dialog, which only an activity can show.
        }
    }

    @SuppressLint("StartActivityAndCollapseDeprecated")
    private fun openApp() {
        val intent = Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        if (Build.VERSION.SDK_INT >= 34) {
            startActivityAndCollapse(PendingIntent.getActivity(this, 0, intent, PendingIntent.FLAG_IMMUTABLE))
        } else {
            @Suppress("DEPRECATION")
            startActivityAndCollapse(intent)
        }
    }
}
