package com.dhal.app.vpn

import android.app.Application
import android.content.Intent
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import androidx.test.core.app.ApplicationProvider
import com.dhal.app.data.SettingsStore
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.cancel
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.shadows.ShadowNetworkCapabilities
import org.robolectric.shadows.ShadowVpnService

@RunWith(RobolectricTestRunner::class)
@Config(application = Application::class)
class RestoreTest {
    private val app: Application = ApplicationProvider.getApplicationContext()
    private val scope = CoroutineScope(Dispatchers.Default + Job())
    private val settings = SettingsStore(app, scope)

    @Before fun allowed() {
        Protection.mutableState.value = ProtectionState.Off
        ShadowVpnService.setPrepareResult(null)
        runBlocking { settings.update { it.copy(protectionWanted = true) } }
    }

    @After fun reset() {
        scope.cancel()
        Protection.mutableState.value = ProtectionState.Off
    }

    private fun startedByRestore(): String? {
        runBlocking { Protection.restore(app, settings) }
        return shadowOf(app).nextStartedService?.action
    }

    @Test fun `starts again when it was on before`() = assertEquals(DhalVpnService.ACTION_START, startedByRestore())

    @Test fun `stays off when it was turned off, is already on or lost its permission`() {
        Protection.mutableState.value = ProtectionState.Paused(0)
        assertNull(startedByRestore())
        Protection.mutableState.value = ProtectionState.Off
        ShadowVpnService.setPrepareResult(Intent("ask"))
        assertNull(startedByRestore())
        ShadowVpnService.setPrepareResult(null)
        runBlocking { settings.update { it.copy(protectionWanted = false) } }
        assertNull(startedByRestore())
    }

    @Test fun `never pushes out another VPN`() {
        val connectivity = app.getSystemService(ConnectivityManager::class.java)
        val vpn = ShadowNetworkCapabilities.newInstance().also { shadowOf(it).addTransportType(NetworkCapabilities.TRANSPORT_VPN) }
        shadowOf(connectivity).setNetworkCapabilities(connectivity.activeNetwork, vpn)
        assertNull(startedByRestore())
    }
}
