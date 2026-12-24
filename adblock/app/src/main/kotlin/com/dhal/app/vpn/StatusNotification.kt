package com.dhal.app.vpn

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import com.dhal.app.MainActivity
import com.dhal.app.R
import com.dhal.app.ui.formatCount
import com.dhal.app.ui.localized

/** The ongoing notification Android requires while the filter runs, with pause and turn-off buttons. */
class StatusNotification(private val service: Context) {
    private val manager = service.getSystemService(NotificationManager::class.java)

    fun show(state: ProtectionState, blockedToday: Int) = manager.notify(ID, build(state, blockedToday))

    fun build(state: ProtectionState, blockedToday: Int): Notification {
        val context = service.localized()
        val channel = NotificationChannel(CHANNEL, context.getString(R.string.notification_channel), NotificationManager.IMPORTANCE_LOW)
        channel.setShowBadge(false)
        manager.createNotificationChannel(channel)

        val paused = state is ProtectionState.Paused
        val builder = NotificationCompat.Builder(service, CHANNEL)
            .setSmallIcon(R.drawable.ic_shield)
            .setContentTitle(context.getString(if (paused) R.string.state_paused else R.string.shield_on))
            .setContentIntent(
                PendingIntent.getActivity(service, 0, Intent(service, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE),
            )
            .setOngoing(true)
            .setSilent(true)
            .setShowWhen(false)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
        if (!paused) builder.setContentText(context.getString(R.string.notification_blocked_today, formatCount(context, blockedToday)))
        if (paused) builder.addAction(0, context.getString(R.string.action_resume), action(DhalVpnService.ACTION_RESUME))
        else builder.addAction(0, context.getString(R.string.action_pause, formatCount(context, DhalVpnService.PAUSE_MINUTES)), action(DhalVpnService.ACTION_PAUSE))
        builder.addAction(0, context.getString(R.string.action_turn_off), action(DhalVpnService.ACTION_STOP))
        return builder.build()
    }

    private fun action(name: String): PendingIntent =
        PendingIntent.getService(service, 0, Protection.intent(service, name), PendingIntent.FLAG_IMMUTABLE)

    companion object {
        const val ID = 1
        private const val CHANNEL = "status"
    }
}
