package com.dhal.app.browser

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.File

/** Runs the engine on the real EasyList. Needs its files: -Ddhal.easylist.dir is set with -PeasylistDir=/abs/path. */
class EasyListTest {
    private val files = File(System.getProperty("dhal.easylist.dir").orEmpty()).listFiles { f -> f.name.endsWith(".txt") }.orEmpty().toList()

    @Test fun `loads quickly and filters real addresses`() {
        assumeTrue("EasyList not available", files.isNotEmpty())
        var start = System.nanoTime()
        val (network, cosmetic) = WebFilterStore.parse(files)
        println("EasyList: ${network.size} network and ${cosmetic.size} cosmetic rules in ${(System.nanoTime() - start) / 1_000_000} ms")
        assertTrue(network.size > 45_000)
        assertTrue(cosmetic.size > 20_000)

        fun blocked(url: String, page: String, type: Int) = network.isBlocked(url, url.substringAfter("://").substringBefore('/'), page, type)
        assertTrue(blocked("https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js", "news.com", ResourceType.SCRIPT))
        assertTrue(blocked("https://securepubads.g.doubleclick.net/tag/js/gpt.js", "news.com", ResourceType.SCRIPT))
        assertFalse(blocked("https://www.google.com/recaptcha/api.js", "news.com", ResourceType.SCRIPT))
        assertFalse(blocked("https://cdn.jsdelivr.net/npm/vue@3/dist/vue.global.js", "news.com", ResourceType.SCRIPT))
        assertFalse(blocked("https://i.ytimg.com/vi/abc/hqdefault.jpg", "www.youtube.com", ResourceType.IMAGE))
        assertFalse(blocked("https://upload.wikimedia.org/wikipedia/commons/a/a9/Example.jpg", "bn.wikipedia.org", ResourceType.IMAGE))

        val urls = List(2000) { "https://static$it.example-cdn.com/assets/js/vendor/bundle.$it.min.js?v=$it&build=release" }
        start = System.nanoTime()
        urls.forEach { blocked(it, "news.com", ResourceType.SCRIPT) }
        val micros = (System.nanoTime() - start) / 1000 / urls.size
        println("EasyList: $micros µs per request")
        assertTrue("$micros µs per request", micros < 1000)
    }
}
