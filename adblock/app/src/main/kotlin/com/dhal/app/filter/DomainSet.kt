package com.dhal.app.filter

import java.io.DataInputStream
import java.io.DataOutputStream
import java.io.InputStream
import java.io.OutputStream
import java.nio.ByteBuffer

/**
 * A compact set of domains where an entry also covers all of its subdomains.
 *
 * Only a sorted array of 64-bit hashes is kept: 250k domains cost 2 MB instead of ~30 MB of strings, and a lookup
 * is one pass over the name plus a few binary searches. With 64 bits the chance that an unrelated name collides
 * with any of 250k entries is about 1 in 10^13.
 */
class DomainSet private constructor(private val hashes: LongArray) {
    val size: Int get() = hashes.size

    /** True if [domain] or one of its parent domains is in the set. Expects a lower-case name without a trailing dot. */
    fun matches(domain: String): Boolean {
        if (hashes.isEmpty()) return false
        // Hashing runs right to left, so every parent domain's hash is an intermediate state of one pass.
        var h = SEED
        for (i in domain.indices.reversed()) {
            if (domain[i] == '.' && hashes.binarySearch(finish(h)) >= 0) return true
            h = step(h, domain[i])
        }
        return hashes.binarySearch(finish(h)) >= 0
    }

    fun writeTo(out: OutputStream) {
        val data = DataOutputStream(out)
        data.writeInt(MAGIC)
        data.writeInt(hashes.size)
        val buffer = ByteBuffer.allocate(CHUNK * Long.SIZE_BYTES)
        var i = 0
        while (i < hashes.size) {
            buffer.clear()
            val end = minOf(i + CHUNK, hashes.size)
            while (i < end) buffer.putLong(hashes[i++])
            data.write(buffer.array(), 0, buffer.position())
        }
        data.flush()
    }

    class Builder(expected: Int = 1024) {
        private var data = LongArray(maxOf(expected, 16))
        private var count = 0

        fun add(domain: String) {
            if (count == data.size) data = data.copyOf(count * 2)
            data[count++] = hash(domain)
        }

        fun build(): DomainSet {
            data.sort(0, count)
            var unique = 0
            for (i in 0 until count) if (i == 0 || data[i] != data[i - 1]) data[unique++] = data[i]
            return DomainSet(data.copyOf(unique))
        }
    }

    companion object {
        private const val MAGIC = 0x4448_4C31 // "DHL1"
        private const val CHUNK = 8192
        private const val SEED = -0x340d631b7bdddcdbL // FNV-1a offset basis
        private const val PRIME = 0x100000001b3L

        val EMPTY = DomainSet(LongArray(0))

        fun of(domains: Iterable<String>): DomainSet = Builder().apply { domains.forEach(::add) }.build()

        /** Throws if the data is not a complete set written by [writeTo]. */
        fun readFrom(input: InputStream): DomainSet {
            val data = DataInputStream(input)
            require(data.readInt() == MAGIC) { "not a compiled blocklist" }
            val count = data.readInt()
            require(count in 0..20_000_000) { "bad entry count $count" }
            val hashes = LongArray(count)
            val bytes = ByteArray(CHUNK * Long.SIZE_BYTES)
            var i = 0
            while (i < count) {
                val n = minOf(CHUNK, count - i)
                data.readFully(bytes, 0, n * Long.SIZE_BYTES)
                ByteBuffer.wrap(bytes).asLongBuffer().get(hashes, i, n)
                i += n
            }
            return DomainSet(hashes)
        }

        private fun step(h: Long, c: Char): Long = (h xor c.code.toLong()) * PRIME

        /** Final avalanche (MurmurHash3 fmix64); FNV alone mixes the last characters poorly. */
        private fun finish(value: Long): Long {
            var h = value
            h = (h xor (h ushr 33)) * -0xae502812aa7333L
            h = (h xor (h ushr 33)) * -0x3b314601e57a13adL
            return h xor (h ushr 33)
        }

        private fun hash(domain: String): Long {
            var h = SEED
            for (i in domain.indices.reversed()) h = step(h, domain[i])
            return finish(h)
        }
    }
}
