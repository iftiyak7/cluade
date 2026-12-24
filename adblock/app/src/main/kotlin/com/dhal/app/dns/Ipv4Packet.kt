package com.dhal.app.dns

/**
 * A read-only view of an IPv4 packet taken from the tunnel, plus builders for the two replies we ever send:
 * a UDP datagram and a TCP reset. Only IPv4 is routed into the tunnel, so IPv6 is never seen here.
 */
class Ipv4Packet private constructor(private val data: ByteArray, private val headerSize: Int, private val length: Int) {
    val protocol: Int get() = data[9].toInt() and 0xFF
    val source: ByteArray get() = data.copyOfRange(12, 16)
    val destination: ByteArray get() = data.copyOfRange(16, 20)
    val sourcePort: Int get() = u16(headerSize)
    val destinationPort: Int get() = u16(headerSize + 2)

    fun udpPayload(): ByteArray? {
        val udpLength = u16(headerSize + 4)
        if (udpLength < 8 || headerSize + udpLength > length) return null
        return data.copyOfRange(headerSize + 8, headerSize + udpLength)
    }

    /** The same conversation in the other direction, carrying [payload]. */
    fun udpReply(payload: ByteArray): ByteArray {
        val out = replyHeader(PROTOCOL_UDP, 8 + payload.size)
        put16(out, 20, destinationPort)
        put16(out, 22, sourcePort)
        put16(out, 24, 8 + payload.size)
        payload.copyInto(out, 28)
        val sum = transportChecksum(out)
        put16(out, 26, if (sum == 0) 0xFFFF else sum) // 0 would mean "no checksum"
        return out
    }

    /** A reset for this TCP segment (RFC 9293 §3.10.7.1), or null if it is itself a reset. */
    fun tcpReset(): ByteArray? {
        val flags = data[headerSize + 13].toInt()
        if (flags and RST != 0) return null
        val out = replyHeader(PROTOCOL_TCP, 20)
        put16(out, 20, destinationPort)
        put16(out, 22, sourcePort)
        if (flags and ACK != 0) {
            data.copyInto(out, 24, headerSize + 8, headerSize + 12) // seq = their ack
            out[33] = RST.toByte()
        } else {
            val dataOffset = (data[headerSize + 12].toInt() and 0xF0) shr 2
            val payload = maxOf(0, length - headerSize - dataOffset)
            var next = u32(headerSize + 4) + payload
            if (flags and SYN != 0) next++
            if (flags and FIN != 0) next++
            put16(out, 28, (next ushr 16).toInt() and 0xFFFF)
            put16(out, 30, next.toInt() and 0xFFFF)
            out[33] = (RST or ACK).toByte()
        }
        out[32] = 0x50 // header length: 5 words
        put16(out, 36, transportChecksum(out))
        return out
    }

    private fun replyHeader(protocol: Int, payloadSize: Int): ByteArray {
        val out = ByteArray(20 + payloadSize)
        out[0] = 0x45
        put16(out, 2, out.size)
        out[6] = 0x40 // don't fragment
        out[8] = 64 // time to live
        out[9] = protocol.toByte()
        data.copyInto(out, 12, 16, 20)
        data.copyInto(out, 16, 12, 16)
        put16(out, 10, fold(sum(out, 0, 20)))
        return out
    }

    private fun u16(at: Int) = (data[at].toInt() and 0xFF shl 8) or (data[at + 1].toInt() and 0xFF)
    private fun u32(at: Int) = (u16(at).toLong() shl 16) or u16(at + 2).toLong()

    companion object {
        const val PROTOCOL_TCP = 6
        const val PROTOCOL_UDP = 17
        private const val FIN = 0x01
        private const val SYN = 0x02
        private const val RST = 0x04
        private const val ACK = 0x10

        /** Returns null for anything but a complete, unfragmented IPv4 UDP or TCP packet. */
        fun parse(buffer: ByteArray, length: Int): Ipv4Packet? {
            if (length < 20 || length > buffer.size || buffer[0].toInt() shr 4 != 4) return null
            val headerSize = (buffer[0].toInt() and 0x0F) * 4
            val packet = Ipv4Packet(buffer, headerSize, length)
            val total = packet.u16(2)
            val fragmented = packet.u16(6) and 0x3FFF != 0 // "more fragments" flag or an offset
            val minimum = when (packet.protocol) {
                PROTOCOL_UDP -> 8
                PROTOCOL_TCP -> 20
                else -> return null
            }
            if (headerSize < 20 || fragmented || total > length || headerSize + minimum > total) return null
            return Ipv4Packet(buffer.copyOf(total), headerSize, total)
        }

        /** Checksum over the pseudo header and transport part; the checksum field must still be zero. */
        internal fun transportChecksum(packet: ByteArray): Int {
            val size = packet.size - 20
            return fold(sum(packet, 12, 8) + (packet[9].toInt() and 0xFF) + size + sum(packet, 20, size))
        }

        internal fun sum(b: ByteArray, start: Int, count: Int): Long {
            var total = 0L
            var i = start
            val end = start + count
            while (i + 1 < end) {
                total += (b[i].toInt() and 0xFF shl 8) or (b[i + 1].toInt() and 0xFF)
                i += 2
            }
            if (i < end) total += b[i].toInt() and 0xFF shl 8
            return total
        }

        internal fun fold(sum: Long): Int {
            var s = sum
            while (s shr 16 != 0L) s = (s and 0xFFFF) + (s shr 16)
            return s.inv().toInt() and 0xFFFF
        }

        private fun put16(b: ByteArray, at: Int, value: Int) {
            b[at] = (value shr 8).toByte()
            b[at + 1] = value.toByte()
        }
    }
}
