package com.dhal.app.vpn

import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.net.VpnService
import android.os.Build
import android.system.OsConstants
import android.util.Log
import androidx.core.app.ServiceCompat
import com.dhal.app.DhalApp
import com.dhal.app.R
import com.dhal.app.data.AppSettings
import com.dhal.app.data.DnsProvider
import com.dhal.app.dns.DnsEngine
import com.dhal.app.dns.PlainUpstream
import com.dhal.app.filter.DomainFilter
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.IOException

/**
 * A VPN that never leaves the phone. Only the address of our own DNS server is routed into it, so all other
 * traffic keeps its normal path and speed; we see domain names and nothing else.
 */
class DhalVpnService : VpnService() {
    private val graph by lazy { (application as DhalApp).graph }
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private val notifications by lazy { StatusNotification(this) }
    private val network by lazy {
        UnderlyingNetwork(this) { host -> Protection.mutableProblems.value = Protection.problems.value.copy(privateDnsHost = host) }
    }

    private var tunnel: Tunnel? = null
    private var running: Job? = null
    private var resumeTimer: Job? = null

    @Volatile private var paused = false
    @Volatile private var provider = DnsProvider.NETWORK

    /** The settings that are baked into the interface; changing one needs a new interface. */
    private data class InterfaceConfig(val excludedApps: Set<String>, val strict: Boolean)

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> {
                stopProtection(ProtectionState.Off)
                rememberWanted(false)
                return START_NOT_STICKY
            }
            ACTION_PAUSE -> if (tunnel != null) pause()
            ACTION_RESUME -> if (tunnel != null) resume()
            // ACTION_START, a restart after the process was killed, or Android's always-on VPN.
            else -> startProtection()
        }
        return START_STICKY
    }

    private fun startProtection() {
        val type = if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_SYSTEM_EXEMPTED else 0
        ServiceCompat.startForeground(this, StatusNotification.ID, notifications.build(Protection.state.value, 0), type)
        if (running?.isActive == true) {
            if (paused) resume()
            return
        }
        Protection.mutableState.value = ProtectionState.Starting
        rememberWanted(true)
        network.start()
        running = scope.launch {
            launch { graph.settings.data.collect { provider = it.dns } }
            launch { Protection.state.collect { refreshNotification() } }
            launch { showCounters() }
            graph.settings.data.map { InterfaceConfig(it.excludedApps, it.strictMode) }.distinctUntilChanged().collect(::openTunnel)
        }
    }

    private suspend fun openTunnel(config: InterfaceConfig) {
        val opened = withContext(Dispatchers.IO) { runCatching { buildInterface(config).establish() } }
        opened.exceptionOrNull()?.let { Log.e(TAG, "Could not create the VPN interface", it) }
        val device = opened.getOrNull()
        if (device == null) {
            stopProtection(ProtectionState.Failed(takenOver = false))
            // No error and no interface: the VPN permission was withdrawn, for example by starting another VPN app.
            if (opened.isSuccess) rememberWanted(false)
            return
        }
        val servers = PlainUpstream { network.servers(provider) }
        val engine = DnsEngine(
            upstream = { query ->
                try {
                    servers.resolve(query)
                } catch (e: IOException) {
                    Log.w(TAG, "No DNS server answered: $e") // Never log the name that was asked for.
                    throw e
                }
            },
            filter = { if (paused) DomainFilter.EMPTY else graph.filter.value },
            onQuery = graph.stats::record,
        )
        // Android swaps to the new interface by itself; only then is the old one closed.
        val previous = tunnel
        tunnel = Tunnel(device, engine) { scope.launch { stopProtection(ProtectionState.Failed(takenOver = false)) } }
        withContext(Dispatchers.IO) { previous?.close() }
        if (!paused) Protection.mutableState.value = ProtectionState.On(System.currentTimeMillis())
        val lockdown = Build.VERSION.SDK_INT >= 29 && isLockdownEnabled
        Protection.mutableProblems.value = Protection.problems.value.copy(lockdown = lockdown)
    }

    private fun buildInterface(config: InterfaceConfig): Builder {
        // 192.0.2.0/24 is reserved for documentation, so it never clashes with a real Wi-Fi or office network.
        val builder = Builder()
            .setSession(getString(R.string.app_name))
            .addAddress("192.0.2.1", 32)
            .addDnsServer(DNS_ADDRESS)
            .addRoute(DNS_ADDRESS, 32)
            .setMtu(1500)
            // Without these two, Android would block all IPv6 (or IPv4) traffic that has no route here.
            .allowFamily(OsConstants.AF_INET)
            .allowFamily(OsConstants.AF_INET6)
            .allowBypass()
            .addDisallowedApplication(packageName)
        if (Build.VERSION.SDK_INT >= 29) builder.setMetered(false) // Inherit from the real network instead.
        if (config.strict) PUBLIC_DNS.forEach { builder.addRoute(it, 32) }
        for (app in config.excludedApps) {
            try {
                builder.addDisallowedApplication(app)
            } catch (_: PackageManager.NameNotFoundException) {
                // Uninstalled since it was chosen.
            }
        }
        return builder
    }

    private fun pause() {
        paused = true
        val until = System.currentTimeMillis() + PAUSE_MS
        Protection.mutableState.value = ProtectionState.Paused(until)
        resumeTimer?.cancel()
        resumeTimer = scope.launch {
            // The phone may sleep through a delay, so look at the clock again after each step.
            while (isActive && System.currentTimeMillis() < until) delay(minOf(10_000L, maxOf(1L, until - System.currentTimeMillis())))
            resume()
        }
    }

    private fun resume() {
        paused = false
        Protection.mutableState.value = ProtectionState.On(System.currentTimeMillis())
        resumeTimer?.cancel()
        resumeTimer = null
    }

    /** Keeps the counter in the notification current and saves the counters now and then. */
    private suspend fun showCounters() {
        while (true) {
            delay(60_000)
            withContext(Dispatchers.IO) { graph.stats.save() }
            refreshNotification()
        }
    }

    private fun refreshNotification() = notifications.show(Protection.state.value, graph.stats.snapshot().today.blocked)

    private fun stopProtection(end: ProtectionState) {
        if (running == null) {
            stopSelf()
            return
        }
        running?.cancel()
        running = null
        resumeTimer?.cancel()
        paused = false
        network.stop()
        val old = tunnel
        tunnel = null
        graph.scope.launch(Dispatchers.IO) {
            old?.close()
            graph.stats.save()
        }
        Protection.mutableState.value = end
        Protection.mutableProblems.value = Protection.Problems()
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    private fun rememberWanted(wanted: Boolean) {
        graph.scope.launch { graph.settings.update { s: AppSettings -> s.copy(protectionWanted = wanted) } }
    }

    /** Another VPN app was started, or the person disconnected us in the system settings. */
    override fun onRevoke() {
        scope.launch {
            stopProtection(ProtectionState.Failed(takenOver = true))
            rememberWanted(false)
        }
    }

    override fun onDestroy() {
        if (running != null) stopProtection(ProtectionState.Off)
        scope.cancel()
        super.onDestroy()
    }

    companion object {
        const val ACTION_START = "com.dhal.app.START"
        const val ACTION_STOP = "com.dhal.app.STOP"
        const val ACTION_PAUSE = "com.dhal.app.PAUSE"
        const val ACTION_RESUME = "com.dhal.app.RESUME"
        const val PAUSE_MINUTES = 10
        private const val PAUSE_MS = PAUSE_MINUTES * 60_000L
        private const val TAG = "DhalVpn"
        internal const val DNS_ADDRESS = "192.0.2.2"

        /** Well-known public DNS servers that some apps contact directly; strict mode answers for them. */
        private val PUBLIC_DNS = listOf(
            "8.8.8.8", "8.8.4.4", "1.1.1.1", "1.0.0.1", "9.9.9.9", "149.112.112.112",
            "208.67.222.222", "208.67.220.220", "94.140.14.14", "94.140.15.15",
        )
    }
}
