package com.dhal.app.dns

import com.dhal.app.dns.DnsTestData.onesSum
import com.dhal.app.dns.DnsTestData.u16
import com.dhal.app.filter.DomainFilter
import com.dhal.app.filter.DomainSet
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.IOException
import kotlin.random.Random

class DnsEngineTest {
    private val log = mutableListOf<Pair<String, Boolean>>()
    private var upstream = Upstream { throw IOException("offline") }
    private var filter = DomainFilter(DomainSet.of(listOf("ads.example.com", "tracker.net")), userAllowed = setOf("friend.org"))
    private val engine = DnsEngine({ upstream.resolve(it) }, { filter }) { domain, blocked -> log += domain to blocked }

    private fun handle(packet: ByteArray) = engine.handle(packet, packet.size)

    /** Checks addresses, ports, lengths and both checksums of a UDP reply and returns its DNS message. */
    private fun payload(reply: ByteArray): ByteArray {
        assertEquals(reply.size, u16(reply, 2))
        assertArrayEquals(byteArrayOf(192.toByte(), 0, 2, 2, 192.toByte(), 0, 2, 1), reply.copyOfRange(12, 20))
        assertEquals("IP checksum", 0xFFFF, onesSum(reply.copyOf(20)))
        assertEquals(53, u16(reply, 20))
        assertEquals(40000, u16(reply, 22))
        assertEquals(reply.size - 20, u16(reply, 24))
        val body = reply.copyOfRange(20, reply.size)
        val pseudo = reply.copyOfRange(12, 20) + byteArrayOf(0, 17, (body.size shr 8).toByte(), body.size.toByte())
        assertEquals("UDP checksum", 0xFFFF, onesSum(pseudo, body))
        return reply.copyOfRange(28, reply.size)
    }

    @Test fun `a blocked name is answered with an address that leads nowhere`() {
        for ((type, addressSize) in listOf(1 to 4, 28 to 16)) {
            val result = handle(DnsTestData.udp(DnsTestData.query("Eu.Ads.example.com", type, edns = true))) as DnsEngine.Result.Reply
            val dns = payload(result.packet)
            assertEquals(0x1234, u16(dns, 0))
            assertEquals("response, recursion, no error", 0x8180, u16(dns, 2))
            assertEquals(listOf(1, 1, 0, 0), listOf(4, 6, 8, 10).map { u16(dns, it) })
            val answer = dns.copyOfRange(dns.size - 12 - addressSize, dns.size)
            assertEquals(0xC00C, u16(answer, 0))
            assertEquals(type, u16(answer, 2))
            assertEquals(addressSize, u16(answer, 10))
            assertTrue(answer.drop(12).all { it == 0.toByte() })
        }
        assertEquals("eu.ads.example.com" to true, log.first())
    }

    @Test fun `other record types of a blocked name get an empty answer`() {
        val dns = payload((handle(DnsTestData.udp(DnsTestData.query("tracker.net", type = 65))) as DnsEngine.Result.Reply).packet)
        assertEquals(0x8180, u16(dns, 2))
        assertEquals(0, u16(dns, 6))
    }

    @Test fun `an allowed name gets the server's answer unchanged`() {
        val query = DnsTestData.query("example.org")
        val answer = DnsTestData.aliasAnswer(query, "example.org", "cdn.example.org")
        upstream = Upstream { assertArrayEquals(query, it); answer }
        assertArrayEquals(answer, payload((handle(DnsTestData.udp(query)) as DnsEngine.Result.Forward).finish()))
        assertEquals(listOf("example.org" to false), log)
    }

    @Test fun `a tracker hiding behind an alias is blocked unless the site was allowed`() {
        upstream = Upstream { DnsTestData.aliasAnswer(it, "metrics.shop.com", "x.tracker.net") }
        val dns = payload((handle(DnsTestData.udp(DnsTestData.query("metrics.shop.com"))) as DnsEngine.Result.Forward).finish())
        assertEquals(1, u16(dns, 6))
        assertArrayEquals(ByteArray(4), dns.copyOfRange(dns.size - 4, dns.size))
        assertEquals("metrics.shop.com" to true, log.last())

        upstream = Upstream { DnsTestData.aliasAnswer(it, "friend.org", "x.tracker.net") }
        payload((handle(DnsTestData.udp(DnsTestData.query("friend.org"))) as DnsEngine.Result.Forward).finish())
        assertEquals("friend.org" to false, log.last())
    }

    @Test fun `no answer from any server is reported at once`() {
        val dns = payload((handle(DnsTestData.udp(DnsTestData.query("example.org"))) as DnsEngine.Result.Forward).finish())
        assertEquals("server failure", 0x8182, u16(dns, 2))
    }

    @Test fun `a new TCP connection is refused correctly`() {
        val reset = (handle(DnsTestData.tcp(flags = 0x02, seq = -1, ack = 0)) as DnsEngine.Result.Reply).packet
        assertEquals(853, u16(reset, 20))
        assertEquals("sequence wraps around", 0, u16(reset, 28) shl 16 or u16(reset, 30))
        assertEquals("RST and ACK", 0x14, reset[33].toInt())
        val pseudo = reset.copyOfRange(12, 20) + byteArrayOf(0, 6, 0, 20)
        assertEquals("TCP checksum", 0xFFFF, onesSum(pseudo, reset.copyOfRange(20, 40)))

        val established = (handle(DnsTestData.tcp(flags = 0x10, seq = 5, ack = 77, payload = 9)) as DnsEngine.Result.Reply).packet
        assertEquals(77, u16(established, 24) shl 16 or u16(established, 26))
        assertEquals("RST only", 0x04, established[33].toInt())
        assertSame("never answer a reset", DnsEngine.Result.Drop, handle(DnsTestData.tcp(flags = 0x04, seq = 1, ack = 0)))
    }

    @Test fun `anything that is not a DNS query is dropped`() {
        val query = DnsTestData.query("example.org")
        listOf(
            ByteArray(0), ByteArray(19), byteArrayOf(0x60) + ByteArray(60),
            DnsTestData.udp(query, port = 443), DnsTestData.udp(ByteArray(5)), DnsTestData.ipv4(1, ByteArray(8)),
            DnsTestData.udp(query).also { it[6] = 0x20 }, // first fragment
            DnsTestData.udp(query).also { it[24] = 0x7F }, // UDP length beyond the packet
            DnsTestData.udp(query.clone().also { it[2] = 0x81.toByte() }), // a response
        ).forEach { assertSame(DnsEngine.Result.Drop, handle(it)) }
    }

    @Test fun `random bytes and damaged packets never crash the tunnel`() {
        val random = Random(3)
        val good = DnsTestData.udp(DnsTestData.query("example.org", edns = true))
        repeat(50_000) {
            val packet = if (it % 2 == 0) random.nextBytes(random.nextInt(0, 90)) else good.clone().also { p -> repeat(3) { p[random.nextInt(p.size)] = random.nextInt().toByte() } }
            (handle(packet) as? DnsEngine.Result.Forward)?.finish()
        }
        val answer = DnsTestData.aliasAnswer(DnsTestData.query("a.org"), "a.org", "b.org")
        repeat(50_000) {
            DnsMessage.cnameTargets(answer.clone().also { p -> repeat(3) { p[random.nextInt(p.size)] = random.nextInt().toByte() } })
        }
    }

    @Test fun `a name that points at itself does not loop forever`() {
        val query = DnsTestData.query("example.org").clone()
        query[12] = 0xC0.toByte(); query[13] = 12
        assertNull(DnsMessage.parseQuestion(query))
    }
}
