package com.dhal.app.vpn

import android.content.Context
import android.content.Intent
import android.net.VpnService
import androidx.core.content.ContextCompat
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

sealed interface ProtectionState {
    data object Off : ProtectionState
    data object Starting : ProtectionState
    data class On(val since: Long) : ProtectionState
    data class Paused(val until: Long) : ProtectionState

    /** Android refused the tunnel, or another VPN app took it over. */
    data class Failed(val takenOver: Boolean) : ProtectionState

    val isRunning: Boolean get() = this is On || this is Paused || this is Starting
}

/** What the rest of the app knows about the VPN service, and how it controls it. */
object Protection {
    internal val mutableState = MutableStateFlow<ProtectionState>(ProtectionState.Off)
    val state: StateFlow<ProtectionState> = mutableState.asStateFlow()

    /** Things on the phone that stop the filter from working while protection is on. */
    data class Problems(val privateDnsHost: String? = null, val lockdown: Boolean = false)

    internal val mutableProblems = MutableStateFlow(Problems())
    val problems: StateFlow<Problems> = mutableProblems.asStateFlow()

    /** The system dialog the person must accept before the first start, or null if already accepted. */
    fun consentIntent(context: Context): Intent? = VpnService.prepare(context)

    fun start(context: Context) =
        ContextCompat.startForegroundService(context, intent(context, DhalVpnService.ACTION_START))

    // The service is already in the foreground for these, so a plain start is allowed.
    fun stop(context: Context) = send(context, DhalVpnService.ACTION_STOP)
    fun pause(context: Context) = send(context, DhalVpnService.ACTION_PAUSE)
    fun resume(context: Context) = send(context, DhalVpnService.ACTION_RESUME)

    fun reportUnavailable() {
        mutableState.value = ProtectionState.Failed(takenOver = false)
    }

    private fun send(context: Context, action: String) {
        if (state.value.isRunning) context.startService(intent(context, action))
    }

    internal fun intent(context: Context, action: String): Intent =
        Intent(context, DhalVpnService::class.java).setAction(action)
}
