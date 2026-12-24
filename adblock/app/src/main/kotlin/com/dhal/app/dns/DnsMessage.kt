package com.dhal.app.dns

import java.util.Locale

/** The first question of a DNS query. [end] is the offset just past the question section. */
data class DnsQuestion(val name: String, val type: Int, val end: Int)

/** Just enough of RFC 1035 to filter queries: read the question, read CNAME targets, and synthesise answers. */
object DnsMessage {
    const val TYPE_A = 1
    const val TYPE_CNAME = 5
    const val TYPE_AAAA = 28
    private const val HEADER = 12
    private const val CLASS_IN = 1

    /** Short, so a domain the person un-blocks starts working again quickly. */
    private const val BLOCKED_TTL = 30

    /** Returns null when [message] is not a standard query with exactly one question. */
    fun parseQuestion(message: ByteArray): DnsQuestion? {
        if (message.size < HEADER) return null
        val isResponse = message[2].toInt() and 0x80 != 0
        val opcode = message[2].toInt() shr 3 and 0x0F
        if (isResponse || opcode != 0 || u16(message, 4) != 1) return null
        val (name, next) = readName(message, HEADER) ?: return null
        if (next + 4 > message.size || u16(message, next + 2) != CLASS_IN) return null
        return DnsQuestion(name, u16(message, next), next + 4)
    }

    /** Targets of all CNAME records in the answer section, used to catch trackers hidden behind first-party names. */
    fun cnameTargets(response: ByteArray): List<String> {
        if (response.size < HEADER) return emptyList()
        var pos = HEADER
        repeat(u16(response, 4)) {
            pos = (readName(response, pos) ?: return emptyList()).second + 4
        }
        val targets = ArrayList<String>(2)
        repeat(u16(response, 6)) {
            pos = (readName(response, pos) ?: return targets).second
            if (pos + 10 > response.size) return targets
            val type = u16(response, pos)
            val length = u16(response, pos + 8)
            if (type == TYPE_CNAME) readName(response, pos + 10)?.let { targets += it.first }
            pos += 10 + length
        }
        return targets
    }

    fun isTruncated(response: ByteArray): Boolean = response.size > 2 && response[2].toInt() and 0x02 != 0

    /**
     * Answers a blocked name with 0.0.0.0 / :: so connections fail at once instead of timing out. Other record
     * types get an empty successful answer.
     */
    fun blockedResponse(query: ByteArray, question: DnsQuestion): ByteArray {
        val address = when (question.type) {
            TYPE_A -> 4
            TYPE_AAAA -> 16
            else -> 0
        }
        val answerSize = if (address == 0) 0 else 12 + address
        val out = responseHeader(query, question, rcode = 0, extra = answerSize)
        if (address > 0) {
            out[7] = 1 // one answer
            var p = question.end
            out[p++] = 0xC0.toByte(); out[p++] = HEADER.toByte() // pointer to the question name
            out[p++] = 0; out[p++] = question.type.toByte()
            out[p++] = 0; out[p++] = CLASS_IN.toByte()
            p += 3; out[p++] = BLOCKED_TTL.toByte()
            out[p++] = 0; out[p] = address.toByte()
            // The address bytes stay zero.
        }
        return out
    }

    /** "The server had a problem": lets the asking app fail or retry right away when no upstream answered. */
    fun serverFailure(query: ByteArray, question: DnsQuestion): ByteArray =
        responseHeader(query, question, rcode = 2, extra = 0)

    private fun responseHeader(query: ByteArray, question: DnsQuestion, rcode: Int, extra: Int): ByteArray {
        val out = query.copyOf(question.end).copyOf(question.end + extra)
        val recursionDesired = query[2].toInt() and 0x01
        out[2] = (0x80 or recursionDesired).toByte()
        out[3] = (0x80 or rcode).toByte() // recursion available
        for (i in 6..11) out[i] = 0 // no answer, authority or additional records (drops EDNS)
        return out
    }

    /** Reads a possibly compressed name; returns it with the offset after it, or null if malformed. */
    private fun readName(message: ByteArray, start: Int): Pair<String, Int>? {
        val name = StringBuilder()
        var pos = start
        var end = -1
        var jumps = 0
        while (true) {
            if (pos >= message.size) return null
            val length = message[pos].toInt() and 0xFF
            when {
                length == 0 -> {
                    if (end < 0) end = pos + 1
                    return name.toString().lowercase(Locale.ROOT) to end
                }
                length and 0xC0 == 0xC0 -> {
                    if (pos + 1 >= message.size || ++jumps > 16) return null
                    if (end < 0) end = pos + 2
                    pos = (length and 0x3F shl 8) or (message[pos + 1].toInt() and 0xFF)
                }
                length > 63 || pos + 1 + length > message.size || name.length + length > 254 -> return null
                else -> {
                    if (name.isNotEmpty()) name.append('.')
                    for (i in 1..length) name.append((message[pos + i].toInt() and 0xFF).toChar())
                    pos += 1 + length
                }
            }
        }
    }

    private fun u16(b: ByteArray, at: Int): Int =
        if (at + 1 >= b.size) 0 else (b[at].toInt() and 0xFF shl 8) or (b[at + 1].toInt() and 0xFF)
}
