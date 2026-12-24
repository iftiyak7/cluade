package com.dhal.app.browser

import android.net.Uri
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import com.dhal.app.browser.ResourceType.IMAGE
import com.dhal.app.browser.ResourceType.SCRIPT
import com.dhal.app.browser.ResourceType.SUBDOCUMENT
import com.dhal.app.filter.DomainFilter
import com.dhal.app.filter.DomainSet
import com.dhal.app.ui.ShadowServiceWorkers
import kotlinx.coroutines.flow.MutableStateFlow
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

/** Drives the WebView callbacks the way Android does. Pages are not really rendered here. */
@RunWith(RobolectricTestRunner::class)
@Config(application = android.app.Application::class, shadows = [ShadowServiceWorkers::class])
class BrowserControllerTest {
    private val network = NetworkRules.Builder().apply { add("||banner.net^"); add("@@||trusted.org^\$document") }.build()
    private val cosmetic = CosmeticRules.Builder().apply { add("##.ad-box") }.build()
    private val rules = WebFilter(network, cosmetic, DomainFilter(DomainSet.of(listOf("ads.com"))), unfilteredSites = setOf("paused.com"))
    private val filter = MutableStateFlow<WebFilter?>(rules)
    private val activity = Robolectric.buildActivity(android.app.Activity::class.java).setup().get()
    private val browser = BrowserController(activity, filter, onCrashed = {})
    private val client = shadowOf(browser.webView).webViewClient

    private class Request(private val address: String, private val main: Boolean, private val gesture: Boolean = false) : WebResourceRequest {
        override fun getUrl(): Uri = Uri.parse(address)
        override fun isForMainFrame() = main
        override fun isRedirect() = false
        override fun hasGesture() = gesture
        override fun getMethod() = "GET"
        override fun getRequestHeaders() = emptyMap<String, String>()
    }

    private fun load(address: String, main: Boolean = false): WebResourceResponse? = client.shouldInterceptRequest(browser.webView, Request(address, main))
    private fun follow(address: String, gesture: Boolean) = client.shouldOverrideUrlLoading(browser.webView, Request(address, main = true, gesture = gesture))

    @Test fun `ad requests get an empty answer and are counted per page`() {
        assertNull("the page itself always loads", load("https://news.com/", main = true))
        client.onPageStarted(browser.webView, "https://news.com/", null)
        assertNull(load("https://news.com/site.js"))
        assertNotNull(load("https://x.ads.com/a.js"))
        assertEquals(0, load("https://banner.net/1.gif")!!.data.available())
        shadowOf(android.os.Looper.getMainLooper()).idle()
        assertEquals(2, browser.blockedOnPage)
        client.onPageStarted(browser.webView, "https://other.com/", null)
        assertEquals(0, browser.blockedOnPage)
    }

    @Test fun `sites that are switched off or trusted are left alone`() {
        for (page in listOf("https://www.paused.com/", "https://trusted.org/")) {
            load(page, main = true)
            assertNull(page, load("https://x.ads.com/a.js"))
            assertFalse(page, follow("https://ads.com/click", gesture = true))
        }
    }

    @Test fun `links to ad domains need a second yes`() {
        load("https://news.com/", main = true)
        assertTrue(follow("https://ads.com/click", gesture = true))
        assertEquals("https://ads.com/click", browser.refusedLink)
        assertFalse(follow("https://shop.com/", gesture = true))
        browser.open(browser.refusedLink!!)
        assertNull(browser.refusedLink)
        assertEquals("https://ads.com/click", shadowOf(browser.webView).lastLoadedUrl)
    }

    @Test fun `pages cannot start other apps by themselves or reach private screens`() {
        load("https://news.com/", main = true)
        assertTrue(follow("market://details?id=x", gesture = false))
        assertNull(shadowOf(activity).nextStartedActivity)
        assertTrue(follow("intent://x#Intent;scheme=foo;component=com.bank/.Secret;SEL;component=com.bank/.Other;end", gesture = true))
        val started = shadowOf(activity).nextStartedActivity
        assertNull(started.component)
        assertNull(started.selector)
        assertTrue(started.hasCategory(android.content.Intent.CATEGORY_BROWSABLE))
    }

    @Test fun `nothing is blocked before the rules are ready`() {
        filter.value = null
        assertNull(load("https://x.ads.com/a.js"))
    }

    @Test fun `tells addresses from searches`() {
        assertEquals("https://example.com", BrowserController.addressFor(" example.com "))
        assertEquals("http://10.0.0.1/x", BrowserController.addressFor("http://10.0.0.1/x"))
        assertEquals("https://prothomalo.com/a?b=c", BrowserController.addressFor("prothomalo.com/a?b=c"))
        assertEquals("https://www.google.com/search?q=dhaka%20weather", BrowserController.addressFor("dhaka weather"))
        assertEquals("https://www.google.com/search?q=what%20is%20example.com", BrowserController.addressFor("what is example.com"))
        assertEquals("https://www.google.com/search?q=%E0%A6%96%E0%A6%AC%E0%A6%B0", BrowserController.addressFor("খবর"))
    }

    @Test fun `guesses what a request is for`() {
        assertEquals(IMAGE, BrowserController.guessType("/x", "image/avif,image/webp,*/*;q=0.8"))
        assertEquals(SUBDOCUMENT, BrowserController.guessType("/x", "text/html,application/xhtml+xml"))
        assertEquals(SCRIPT, BrowserController.guessType("/a/b.min.js", "*/*"))
        assertTrue(BrowserController.guessType("/api", "*/*") and SCRIPT != 0)
    }
}
