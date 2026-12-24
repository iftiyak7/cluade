package com.dhal.app.dns

import org.junit.After
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertThrows
import org.junit.Test
import java.io.DataInputStream
import java.io.DataOutputStream
import java.io.IOException
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.ServerSocket
import kotlin.concurrent.thread

/** Talks to real sockets on the loopback interface. */
class PlainUpstreamTest {
    private val udp = DatagramSocket(InetSocketAddress(GOOD, 0))
    private val port = udp.localPort
    private val query = DnsTestData.query("example.org")

    @After fun close() = udp.close()

    private fun answerWith(vararg answers: (ByteArray) -> ByteArray) = thread(isDaemon = true) {
        runCatching {
            val packet = DatagramPacket(ByteArray(512), 512)
            udp.receive(packet)
            val received = packet.data.copyOf(packet.length)
            answers.forEach { val a = it(received); udp.send(DatagramPacket(a, a.size, packet.socketAddress)) }
        }
    }

    private fun upstream(vararg servers: InetAddress) = PlainUpstream(port, timeoutMillis = 500) { servers.toList() }

    @Test fun `ignores an answer to a different question`() {
        val answer = DnsTestData.aliasAnswer(query, "example.org", "b.org")
        answerWith({ answer.clone().also { it[0] = 0 } }, { answer })
        assertArrayEquals(answer, upstream(GOOD).resolve(query))
    }

    @Test fun `asks again over TCP when the answer was cut short`() {
        val full = DnsTestData.aliasAnswer(query, "example.org", "b.org") + ByteArray(5000)
        answerWith({ q -> q.copyOf(12).also { it[2] = 0x83.toByte() } })
        ServerSocket().use { server ->
            server.bind(InetSocketAddress(GOOD, port))
            thread(isDaemon = true) {
                server.accept().use {
                    val asked = DataInputStream(it.getInputStream()).run { ByteArray(readUnsignedShort()).also(::readFully) }
                    assertArrayEquals(query, asked)
                    DataOutputStream(it.getOutputStream()).run { writeShort(full.size); write(full) }
                }
            }
            assertArrayEquals(full, upstream(GOOD).resolve(query))
        }
    }

    @Test fun `moves on to the second server when the first is silent`() {
        val answer = DnsTestData.aliasAnswer(query, "example.org", "b.org")
        answerWith({ answer })
        assertArrayEquals(answer, upstream(InetAddress.getByName("127.0.0.9"), GOOD).resolve(query))
    }

    @Test fun `fails when nobody answers or there is no network`() {
        assertThrows(IOException::class.java) { upstream(InetAddress.getByName("127.0.0.9")).resolve(query) }
        assertThrows(IOException::class.java) { upstream().resolve(query) }
    }

    private companion object {
        val GOOD: InetAddress = InetAddress.getByName("127.0.0.1")
    }
}
