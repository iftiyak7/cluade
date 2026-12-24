package com.dhal.app.ui

import android.graphics.Bitmap
import android.webkit.ServiceWorkerClient
import android.webkit.ServiceWorkerController
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.hasScrollAction
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTextReplacement
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipeUp
import androidx.test.core.app.ApplicationProvider
import androidx.work.testing.WorkManagerTestInitHelper
import com.dhal.app.DhalApp
import com.dhal.app.MainActivity
import com.dhal.app.R
import com.dhal.app.data.ListInfo
import com.dhal.app.data.ThemeChoice
import com.dhal.app.lists.ListId
import com.dhal.app.vpn.Protection
import com.dhal.app.vpn.ProtectionState
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.RuleChain
import org.junit.rules.TestRule
import org.junit.runner.RunWith
import org.junit.runners.model.Statement
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import org.robolectric.annotation.Implementation
import org.robolectric.annotation.Implements
import java.io.File

/** Robolectric has no service worker support. */
@Implements(ServiceWorkerController::class)
class ShadowServiceWorkers {
    companion object {
        @JvmStatic @Implementation fun getInstance() = object : ServiceWorkerController() {
            override fun getServiceWorkerWebSettings() = throw UnsupportedOperationException()
            override fun setServiceWorkerClient(client: ServiceWorkerClient?) = Unit
        }
    }
}

class TestApp : DhalApp() {
    override fun startBackgroundWork() = WorkManagerTestInitHelper.initializeTestWorkManager(this)
}

/** Walks through every screen in both languages. With -PscreenshotsDir=/abs/path it also saves what it sees. */
@RunWith(RobolectricTestRunner::class)
@Config(application = TestApp::class, shadows = [ShadowServiceWorkers::class], qualifiers = "w411dp-h891dp-xhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class ScreensTest {
    private val compose = createAndroidComposeRule<MainActivity>()

    /** The protection state is process-wide, so it has to be reset between tests. */
    private val reset = TestRule { base, _ ->
        object : Statement() {
            override fun evaluate() {
                Protection.mutableState.value = ProtectionState.Off
                base.evaluate()
            }
        }
    }

    @get:Rule val rules: RuleChain = RuleChain.outerRule(reset).around(compose)
    private val app: DhalApp = ApplicationProvider.getApplicationContext()
    private val shots = System.getProperty("dhal.screenshots.dir").orEmpty()

    @Before fun seed() {
        val now = System.currentTimeMillis()
        runBlocking {
            app.graph.settings.update { s ->
                s.copy(listInfo = ListId.entries.take(3).associateWith { ListInfo(90_000 + it.ordinal * 17_311, now - 3_600_000L * 5) })
            }
        }
        val blocked = listOf("googleads.g.doubleclick.net", "app-measurement.com", "unityads.unity3d.com", "ms.applovin.com", "an.facebook.com")
        val allowed = listOf("www.prothomalo.com", "graph.facebook.com", "mtalk.google.com", "api.bkash.com", "i.ytimg.com", "clients4.google.com")
        blocked.forEachIndexed { i, name -> repeat(212 / (i + 1)) { app.graph.stats.record(name, true) } }
        repeat(120) { round -> allowed.forEach { app.graph.stats.record(it, false) }; app.graph.stats.record(blocked[round % 5], true) }
    }

    private fun text(id: Int, vararg args: Any) = compose.activity.getString(id, *args)
    private fun waitFor(id: Int, vararg args: Any) = compose.waitUntil(10_000) { compose.onAllNodesWithText(text(id, *args)).fetchSemanticsNodes().isNotEmpty() }
    private fun openTab(id: Int) = compose.onAllNodesWithText(text(id)).onFirst().performClick()

    private fun shot(name: String) {
        compose.mainClock.advanceTimeBy(1500)
        compose.waitForIdle()
        if (shots.isEmpty()) return
        File(shots).mkdirs()
        val bitmap = compose.onRoot().captureToImage().asAndroidBitmap()
        File(shots, "$name.png").outputStream().use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    private fun walk(prefix: String) {
        waitFor(R.string.shield_off)
        shot("$prefix-home-off")
        Protection.mutableState.value = ProtectionState.On(0)
        waitFor(R.string.shield_on)
        shot("$prefix-home-on")
        Protection.mutableProblems.value = Protection.Problems(privateDnsHost = "dns.adguard.com")
        waitFor(R.string.problem_private_dns_title)
        shot("$prefix-home-problem")
        Protection.mutableProblems.value = Protection.Problems()

        openTab(R.string.tab_activity)
        waitFor(R.string.activity_note)
        shot("$prefix-activity")
        compose.onAllNodesWithText("an.facebook.com").onFirst().performClick()
        waitFor(R.string.rule_allow)
        compose.onNodeWithText(text(R.string.rule_allow)).performClick()
        compose.waitUntil(10_000) { runBlocking { "an.facebook.com" in app.graph.settings.current().allowedDomains } }

        openTab(R.string.tab_browser)
        waitFor(R.string.browser_start_title)
        shot("$prefix-browser")

        openTab(R.string.tab_lists)
        waitFor(R.string.list_ads)
        shot("$prefix-lists")

        openTab(R.string.tab_settings)
        waitFor(R.string.settings_strict)
        shot("$prefix-settings")
        compose.onNodeWithText(text(R.string.settings_strict)).performClick()
        compose.waitUntil(10_000) { runBlocking { app.graph.settings.current().strictMode } }
        compose.onNodeWithText(text(R.string.settings_limits)).performScrollTo().performClick()
        waitFor(R.string.limits_body)
        shot("$prefix-limits")
        compose.onNodeWithText(text(R.string.action_close)).performClick()
        compose.onNodeWithText(text(R.string.settings_apps)).performScrollTo().performClick()
        waitFor(R.string.apps_note)
        shot("$prefix-apps")
    }

    @Test @Config(qualifiers = "+en-notnight") fun `every screen in English, light`() = walk("en")

    @Test @Config(qualifiers = "+bn-night") fun `every screen in Bengali, dark`() = walk("bn")

    @Test @Config(qualifiers = "+en-w320dp-h568dp") fun `adding a rule by hand on a small phone`() {
        openTab(R.string.tab_lists)
        waitFor(R.string.list_ads)
        shot("small-lists")
        repeat(3) { compose.onNode(hasScrollAction()).performTouchInput { swipeUp() } }
        waitFor(R.string.rules_title)
        compose.onNode(hasSetTextAction()).performTextInput("not an address")
        compose.onNodeWithText(text(R.string.action_block)).performClick()
        waitFor(R.string.rules_invalid)
        shot("small-rules")
        assertEquals(emptySet<String>(), runBlocking { app.graph.settings.current().blockedDomains })
        compose.onNode(hasSetTextAction()).performTextReplacement("https://ads.example.com/banner?x=1")
        compose.onNodeWithText(text(R.string.action_block)).performClick()
        compose.waitUntil(10_000) { runBlocking { app.graph.settings.current().blockedDomains == setOf("ads.example.com") } }
    }

    @Test @Config(qualifiers = "+en") fun `the chosen theme is remembered`() {
        openTab(R.string.tab_settings)
        waitFor(R.string.settings_theme)
        compose.onNodeWithText(text(R.string.settings_theme)).performScrollTo().performClick()
        waitFor(R.string.theme_dark)
        compose.onNodeWithText(text(R.string.theme_dark)).performClick()
        compose.waitUntil(10_000) { runBlocking { app.graph.settings.data.first().theme == ThemeChoice.DARK } }
    }
}
