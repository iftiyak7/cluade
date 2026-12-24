package com.dhal.app.dns

import java.io.ByteArrayOutputStream
import java.io.DataOutputStream

/** Builds DNS messages and IPv4 packets by hand, independently of the code under test. */
object DnsTestData {
    fun name(domain: String) = ByteArrayOutputStream().apply {
        domain.split('.').forEach { write(it.length); write(it.toByteArray()) }
        write(0)
    }.toByteArray()

    fun query(domain: String, type: Int = 1, id: Int = 0x1234, edns: Boolean = false) = bytes {
        writeShort(id); writeShort(0x0100); writeShort(1); writeShort(0); writeShort(0); writeShort(if (edns) 1 else 0)
        write(name(domain)); writeShort(type); writeShort(1)
        if (edns) { writeByte(0); writeShort(41); writeShort(1232); writeInt(0); writeShort(0) }
    }

    /** An answer of the form "[domain] is an alias of [alias], whose address is 93.184.216.34". */
    fun aliasAnswer(query: ByteArray, domain: String, alias: String) = bytes {
        write(query, 0, 2); writeShort(0x8180); writeShort(1); writeShort(2); writeShort(0); writeShort(0)
        write(name(domain)); writeShort(1); writeShort(1)
        val target = name(alias)
        writeShort(0xC00C); writeShort(5); writeShort(1); writeInt(300); writeShort(target.size)
        val aliasAt = size()
        write(target)
        writeShort(0xC000 or aliasAt); writeShort(1); writeShort(1); writeInt(300); writeShort(4)
        write(byteArrayOf(93, 184.toByte(), 216.toByte(), 34))
    }

    fun udp(payload: ByteArray, port: Int = 53) = ipv4(17, bytes {
        writeShort(40000); writeShort(port); writeShort(8 + payload.size); writeShort(0); write(payload)
    })

    fun tcp(flags: Int, seq: Int, ack: Int, payload: Int = 0) = ipv4(6, bytes {
        writeShort(40000); writeShort(853); writeInt(seq); writeInt(ack); writeByte(0x50); writeByte(flags)
        writeShort(65535); writeShort(0); writeShort(0); write(ByteArray(payload))
    })

    fun ipv4(protocol: Int, body: ByteArray) = bytes {
        writeByte(0x45); writeByte(0); writeShort(20 + body.size); writeShort(7); writeShort(0x4000)
        writeByte(64); writeByte(protocol); writeShort(0)
        write(byteArrayOf(192.toByte(), 0, 2, 1)); write(byteArrayOf(192.toByte(), 0, 2, 2)); write(body)
    }

    fun u16(b: ByteArray, at: Int) = (b[at].toInt() and 0xFF shl 8) or (b[at + 1].toInt() and 0xFF)

    /** Sum of 16-bit words with end-around carry; 0xFFFF over data that includes a correct checksum. */
    fun onesSum(vararg parts: ByteArray): Int {
        var sum = 0
        for (part in parts) for (i in part.indices step 2) {
            sum += (part[i].toInt() and 0xFF shl 8) + (part.getOrElse(i + 1) { 0 }.toInt() and 0xFF)
            sum = (sum and 0xFFFF) + (sum shr 16)
        }
        return sum
    }

    private fun bytes(write: DataOutputStream.() -> Unit) = ByteArrayOutputStream().also { DataOutputStream(it).write() }.toByteArray()
}
