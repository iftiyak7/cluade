package com.dhal.app.filter

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import kotlin.random.Random

class FilterTest {
    @Test fun `an entry covers its subdomains but not lookalikes or parents`() {
        val set = DomainSet.of(listOf("ads.example.com", "tracker.net"))
        listOf("ads.example.com", "eu.ads.example.com", "a.b.tracker.net").forEach { assertTrue(it, set.matches(it)) }
        listOf("example.com", "myads.example.com", "nottracker.net", "tracker.net.evil.org", "net", "").forEach { assertFalse(it, set.matches(it)) }
    }

    @Test fun `agrees with a plain set of strings on random names`() {
        val random = Random(7)
        fun label() = (1..random.nextInt(1, 4)).map { "abc1-"[random.nextInt(5)] }.joinToString("")
        fun name() = (1..random.nextInt(2, 5)).joinToString(".") { label() }
        val entries = List(3000) { name() }.toSet()
        val set = DomainSet.of(entries)
        assertEquals(entries.size, set.size)
        repeat(20_000) {
            val name = name()
            val expected = name.indices.filter { it == 0 || name[it - 1] == '.' }.any { name.substring(it) in entries }
            assertEquals(name, expected, set.matches(name))
        }
    }

    @Test fun `survives being written and read, and rejects damaged data`() {
        val set = DomainSet.of((1..20_000).map { "site$it.example" })
        val bytes = ByteArrayOutputStream().also(set::writeTo).toByteArray()
        val copy = DomainSet.readFrom(ByteArrayInputStream(bytes))
        assertEquals(20_000, copy.size)
        assertTrue(copy.matches("www.site20000.example"))
        assertThrows(Exception::class.java) { DomainSet.readFrom(ByteArrayInputStream(bytes.copyOf(bytes.size - 9))) }
        assertThrows(Exception::class.java) { DomainSet.readFrom(ByteArrayInputStream(ByteArray(64))) }
    }

    @Test fun `reads hosts files, domain lists and adblock lines`() {
        val expected = mapOf(
            "0.0.0.0 Ads.Example.com" to "ads.example.com",
            "127.0.0.1\tads.example.com # comment" to "ads.example.com",
            "ads.example.com" to "ads.example.com",
            "*.ads.example.com" to "ads.example.com",
            "||ads.example.com^" to "ads.example.com",
        )
        expected.forEach { (line, domain) -> assertEquals(line, domain, BlocklistParser.parseLine(line)) }
        listOf(
            "", "# comment", "! comment", "[Adblock Plus]", "127.0.0.1 localhost", "0.0.0.0 0.0.0.0", "fe80::1%lo0 localhost",
            "192.168.1.5 printer.home.arpa", "||ads.example.com^\$third-party", "||ads.example.com/banner^", "@@||good.example.com^",
            "<html><body>Please log in to the Wi-Fi</body></html>",
        ).forEach { assertNull(it, BlocklistParser.parseLine(it)) }
    }

    @Test fun `my own rules beat the lists and the more specific one wins`() {
        val filter = DomainFilter(
            lists = DomainSet.of(listOf("ads.com")),
            userBlocked = setOf("example.com"),
            userAllowed = setOf("good.ads.com", "shop.example.com"),
        )
        assertTrue(filter.isBlocked("ads.com"))
        assertFalse(filter.isBlocked("good.ads.com"))
        assertFalse(filter.isBlocked("cdn.good.ads.com"))
        assertTrue(filter.isBlocked("www.example.com"))
        assertFalse(filter.isBlocked("shop.example.com"))
        assertFalse(filter.isBlocked("unrelated.org"))
    }

    @Test fun `turns what people type into a domain`() {
        assertEquals("ads.example.com", Domains.normalize(" https://Ads.Example.com:8080/path?q=1#x "))
        assertEquals("example.com", Domains.normalize("*.example.com"))
        assertEquals("xn--54b7fta0cc.xn--54b7fta0cc", Domains.normalize("বাংলা.বাংলা"))
        listOf("", "localhost", "192.168.0.1", "two words.com", "a..b", "http://").forEach { assertNull(it, Domains.normalize(it)) }
    }

    @Test fun `finds the registrable part of a host`() {
        assertEquals("example.com", Domains.site("a.b.example.com"))
        assertEquals("daraz.com.bd", Domains.site("www.daraz.com.bd"))
        assertEquals("bbc.co.uk", Domains.site("bbc.co.uk"))
        assertEquals("youtu.be", Domains.site("m.youtu.be"))
    }

    @Test fun `the bundled list stops the big ad networks and leaves everyday services alone`() {
        val builder = DomainSet.Builder()
        val count = BlocklistParser.parse(File("src/main/assets/blocklist_ads.txt").reader(), builder::add)
        assertTrue("$count entries", count > 80_000)
        val set = builder.build()
        listOf(
            "googleads.g.doubleclick.net", "pagead2.googlesyndication.com", "an.facebook.com", "unityads.unity3d.com",
            "ms.applovin.com", "ads.tiktok.com", "app-measurement.com", "init.startappservice.com",
        ).forEach { assertTrue(it, set.matches(it)) }
        listOf(
            "www.google.com", "connectivitycheck.gstatic.com", "play.googleapis.com", "m.youtube.com", "i.ytimg.com",
            "rr1---sn-abc.googlevideo.com", "graph.facebook.com", "static.xx.fbcdn.net", "mmg.whatsapp.net", "mtalk.google.com",
            "www.bkash.com", "nagad.com.bd", "www.prothomalo.com", "www.daraz.com.bd", "pathao.com", "raw.githubusercontent.com",
        ).forEach { assertFalse(it, set.matches(it)) }
    }
}
