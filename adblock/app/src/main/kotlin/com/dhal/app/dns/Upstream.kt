package com.dhal.app.dns

import java.io.DataInputStream
import java.io.IOException
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.Socket

fun interface Upstream {
    /** Sends [query] to a real DNS server and returns its answer. Blocks; throws [IOException] if none answers. */
    fun resolve(query: ByteArray): ByteArray
}

/** Plain DNS over UDP, repeated over TCP when the answer does not fit in a datagram. */
class PlainUpstream(
    private val port: Int = 53,
    private val timeoutMillis: Int = 2500,
    private val servers: () -> List<InetAddress>,
) : Upstream {
    override fun resolve(query: ByteArray): ByteArray {
        val candidates = servers()
        if (candidates.isEmpty()) throw IOException("no DNS server")
        // Two tries in total: the second server if there is one, otherwise the same server again.
        var failure: IOException? = null
        for (server in listOf(candidates[0], candidates.getOrElse(1) { candidates[0] })) {
            try {
                val answer = udp(query, server)
                return if (DnsMessage.isTruncated(answer)) runCatching { tcp(query, server) }.getOrDefault(answer) else answer
            } catch (e: IOException) {
                failure = e
            }
        }
        throw failure!!
    }

    private fun udp(query: ByteArray, server: InetAddress): ByteArray = DatagramSocket().use { socket ->
        // Connecting makes the kernel drop datagrams from any other sender.
        socket.connect(InetSocketAddress(server, port))
        socket.soTimeout = timeoutMillis
        socket.send(DatagramPacket(query, query.size))
        val packet = DatagramPacket(ByteArray(4096), 4096)
        do socket.receive(packet) while (!answers(query, packet))
        packet.data.copyOf(packet.length)
    }

    private fun answers(query: ByteArray, packet: DatagramPacket): Boolean =
        packet.length >= 12 && packet.data[0] == query[0] && packet.data[1] == query[1]

    private fun tcp(query: ByteArray, server: InetAddress): ByteArray = Socket().use { socket ->
        socket.connect(InetSocketAddress(server, port), timeoutMillis)
        socket.soTimeout = timeoutMillis
        socket.getOutputStream().write(byteArrayOf((query.size shr 8).toByte(), query.size.toByte()) + query)
        val input = DataInputStream(socket.getInputStream())
        ByteArray(input.readUnsignedShort()).also(input::readFully)
    }
}
