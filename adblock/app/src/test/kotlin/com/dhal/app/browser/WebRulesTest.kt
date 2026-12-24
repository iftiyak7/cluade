package com.dhal.app.browser

import com.dhal.app.browser.ResourceType.IMAGE
import com.dhal.app.browser.ResourceType.SCRIPT
import com.dhal.app.browser.ResourceType.SUBDOCUMENT
import com.dhal.app.browser.ResourceType.XHR
import com.dhal.app.filter.DomainFilter
import com.dhal.app.filter.DomainSet
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class WebRulesTest {
    private fun rules(vararg lines: String) = NetworkRules.Builder().apply { lines.forEach(::add) }.build()
    private fun NetworkRules.blocks(url: String, page: String = "news.com", type: Int = SCRIPT) =
        isBlocked(url, url.substringAfter("://").substringBefore('/').substringBefore(':'), page, type)

    @Test fun `host rules cover subdomains only`() {
        val r = rules("||ads.com^", "||cdn.net/banner/")
        assertTrue(r.blocks("https://x.ads.com/a.js"))
        assertFalse(r.blocks("https://myads.com/a.js"))
        assertTrue(r.blocks("https://img.cdn.net/banner/1.png"))
        assertFalse(r.blocks("https://cdn.net/photo/1.png"))
        assertFalse("the path is not a host", r.blocks("https://good.org/?u=//cdn.net/banner/"))
    }

    @Test fun `wildcards, separators and anchors`() {
        val r = rules("/ads/*/top^", "|https://start.com/x", "/end.js|", "-ad-300x250.")
        assertTrue(r.blocks("https://a.com/ads/2026/top?x=1"))
        assertTrue("^ also matches the end", r.blocks("https://a.com/ads/2026/top"))
        assertFalse(r.blocks("https://a.com/ads/2026/topic"))
        assertTrue(r.blocks("https://start.com/xyz"))
        assertFalse(r.blocks("https://a.com/?https://start.com/x"))
        assertTrue(r.blocks("https://a.com/end.js"))
        assertFalse(r.blocks("https://a.com/end.js?v=2"))
        assertTrue(r.blocks("https://a.com/big-AD-300x250.png", type = IMAGE))
    }

    @Test fun `options restrict where a rule applies`() {
        val r = rules("||widgets.com^\$third-party", "/promo.\$image,domain=a.com|~shop.a.com", "||own.com/ad\$~third-party", "/track?\$~script")
        assertTrue(r.blocks("https://widgets.com/w.js", page = "news.com"))
        assertFalse(r.blocks("https://widgets.com/w.js", page = "www.widgets.com"))
        assertTrue(r.blocks("https://i.com/promo.gif", page = "www.a.com", type = IMAGE))
        assertFalse(r.blocks("https://i.com/promo.gif", page = "shop.a.com", type = IMAGE))
        assertFalse(r.blocks("https://i.com/promo.gif", page = "b.com", type = IMAGE))
        assertFalse(r.blocks("https://i.com/promo.gif", page = "a.com", type = SCRIPT))
        assertTrue(r.blocks("https://own.com/ad.js", page = "own.com"))
        assertFalse(r.blocks("https://own.com/ad.js", page = "b.com"))
        assertTrue(r.blocks("https://x.com/track?1", type = XHR))
        assertFalse(r.blocks("https://x.com/track?1", type = SCRIPT))
    }

    @Test fun `exceptions win`() {
        val r = rules("||ads.com^", "@@||ads.com/player.js\$script,domain=video.com", "@@||trusted.org^\$document", "@@||plain.org^\$generichide")
        assertFalse(r.blocks("https://ads.com/player.js", page = "video.com"))
        assertTrue(r.blocks("https://ads.com/player.js", page = "news.com"))
        assertEquals(ResourceType.DOCUMENT, r.pageExceptions("https://trusted.org/", "trusted.org"))
        assertEquals(ResourceType.GENERIC_HIDE, r.pageExceptions("https://www.plain.org/x", "www.plain.org"))
        assertEquals(0, r.pageExceptions("https://news.com/", "news.com"))
    }

    @Test fun `rules that are not understood are skipped, not half applied`() {
        val b = NetworkRules.Builder()
        listOf("||a.com^\$csp=script-src none", "||a.com^\$popup", "||a.com^\$redirect=noop.js", "/ads[0-9]+/", "||a.com^\$document", "/a").forEach { assertFalse(it, b.add(it)) }
        assertFalse(b.build().blocks("https://a.com/ads1/x"))
    }

    @Test fun `hides generic and site specific elements and honours exceptions`() {
        val c = CosmeticRules.Builder().apply {
            listOf(
                "##.ad-box", "###top-ad", "##div[id^=\"ad_\"]", "news.com,blog.org##.sponsor", "good.com#@#.ad-box", "~nice.com##.promo",
                "news.com#?#div:has-text(Ad)", "news.com##+js(abort)", "news.com##.x{}body{display:none}",
            ).forEach(::add)
        }.build()
        val news = c.styleSheet("www.news.com", includeGeneric = true)
        listOf(".ad-box", "#top-ad", "div[id^=\"ad_\"]", ".sponsor", ".promo").forEach { assertTrue(it, it in news) }
        listOf("has-text", "+js", "body").forEach { assertFalse(it, it in news) }
        assertFalse(".ad-box" in c.styleSheet("good.com", includeGeneric = true))
        assertFalse(".promo" in c.styleSheet("nice.com", includeGeneric = true))
        assertFalse(".sponsor" in c.styleSheet("other.com", includeGeneric = true))
        assertEquals(".sponsor{display:none!important}\n", c.styleSheet("blog.org", includeGeneric = false))
    }

    @Test fun `the DNS lists, my rules and the web rules work together`() {
        val domains = DomainFilter(DomainSet.of(listOf("ads.com", "imasdk.com")), userAllowed = setOf("ok.ads.com"))
        val web = WebFilter(rules("||banner.net^", "@@||imasdk.com/sdk.js\$domain=video.com"), CosmeticRules.EMPTY, domains, setOf("paused.com"))
        assertTrue(web.isBlocked("https://ads.com/x", "ads.com", "news.com", SCRIPT))
        assertFalse(web.isBlocked("https://ok.ads.com/x", "ok.ads.com", "news.com", SCRIPT))
        assertTrue(web.isBlocked("https://banner.net/x", "banner.net", "news.com", SUBDOCUMENT))
        assertFalse(web.isBlocked("https://imasdk.com/sdk.js", "imasdk.com", "video.com", SCRIPT))
        assertFalse(web.isActiveOn("https://www.paused.com/", "www.paused.com"))
        assertTrue(web.isActiveOn("https://news.com/", "news.com"))
    }
}
