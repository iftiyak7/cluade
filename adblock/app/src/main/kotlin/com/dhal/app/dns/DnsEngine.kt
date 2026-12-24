package com.dhal.app.dns

import com.dhal.app.filter.DomainFilter
import java.io.IOException

/**
 * Turns a packet read from the tunnel into the packet to write back. Independent of Android so that the whole path
 * can be tested on the JVM.
 */
class DnsEngine(
    private val upstream: Upstream,
    private val filter: () -> DomainFilter,
    /** Called once per DNS query with the name asked for and whether it was blocked. */
    private val onQuery: (domain: String, blocked: Boolean) -> Unit,
) {
    sealed interface Result {
        /** Nothing to send back. */
        data object Drop : Result

        /** Write [packet] to the tunnel. */
        class Reply(val packet: ByteArray) : Result

        /** Needs a real DNS server: run [finish] on a thread that may block, then write what it returns. */
        class Forward(val finish: () -> ByteArray) : Result
    }

    fun handle(buffer: ByteArray, length: Int): Result {
        val packet = Ipv4Packet.parse(buffer, length) ?: return Result.Drop
        // Nothing in the tunnel speaks TCP. A reset makes DNS-over-TLS/HTTPS attempts fall back to plain DNS at once.
        if (packet.protocol == Ipv4Packet.PROTOCOL_TCP) return packet.tcpReset()?.let(Result::Reply) ?: Result.Drop
        if (packet.destinationPort != 53) return Result.Drop

        val query = packet.udpPayload() ?: return Result.Drop
        val question = DnsMessage.parseQuestion(query) ?: return Result.Drop
        val rules = filter()
        if (rules.isBlocked(question.name)) {
            onQuery(question.name, true)
            return Result.Reply(packet.udpReply(DnsMessage.blockedResponse(query, question)))
        }
        return Result.Forward {
            val answer = try {
                upstream.resolve(query).takeIf { it.size <= MAX_ANSWER }
            } catch (_: IOException) {
                null
            }
            // A site can point its own subdomain at a tracker; the alias in the answer gives it away.
            val cloaked = answer != null && !rules.isUserAllowed(question.name) &&
                DnsMessage.cnameTargets(answer).any(rules::isBlocked)
            onQuery(question.name, cloaked)
            packet.udpReply(
                when {
                    answer == null -> DnsMessage.serverFailure(query, question)
                    cloaked -> DnsMessage.blockedResponse(query, question)
                    else -> answer
                },
            )
        }
    }

    private companion object {
        /** An answer has to fit in one IPv4 packet (65,535 bytes with headers). */
        const val MAX_ANSWER = 65_000
    }
}
