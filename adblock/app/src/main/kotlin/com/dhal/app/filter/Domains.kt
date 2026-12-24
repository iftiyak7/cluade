package com.dhal.app.filter

import java.net.IDN
import java.util.Locale

object Domains {
    /**
     * Turns what a person may type or paste ("https://Ads.Example.com/x?y", "*.example.com") into a plain
     * lower-case domain, or returns null if it is not one.
     */
    fun normalize(input: String): String? {
        val host = input.trim()
            .substringAfter("://")
            .substringBefore('/').substringBefore('?').substringBefore('#')
            .substringAfter('@')
            .substringBefore(':')
            .removePrefix("*.")
            .trim('.')
        if (host.isEmpty()) return null
        val ascii = runCatching { IDN.toASCII(host) }.getOrNull()?.lowercase(Locale.ROOT) ?: return null
        return ascii.takeIf(::isValid)
    }

    /** A lower-case domain with at least two labels that is not an IPv4 address. */
    fun isValid(domain: String): Boolean {
        if (domain.length !in 3..253) return false
        var labelLength = 0
        var dots = 0
        var lastLabelHasLetter = false
        for (c in domain) {
            when (c) {
                '.' -> {
                    if (labelLength == 0) return false
                    dots++
                    labelLength = 0
                    lastLabelHasLetter = false
                }
                in 'a'..'z' -> { labelLength++; lastLabelHasLetter = true }
                in '0'..'9', '-', '_' -> labelLength++
                else -> return false
            }
            if (labelLength > 63) return false
        }
        return dots > 0 && labelLength > 0 && lastLabelHasLetter
    }

    /** [domain] itself, then each parent, stopping before the bare top-level domain. */
    fun withParents(domain: String): Sequence<String> = sequence {
        var d = domain
        while ('.' in d) {
            yield(d)
            d = d.substringAfter('.')
        }
    }

    private val secondLevel = setOf("com", "co", "net", "org", "gov", "edu", "ac", "info", "or", "ne", "go", "mil", "sch")

    /**
     * The part of a host that one owner registers ("m.bbc.co.uk" -> "bbc.co.uk"). An approximation of the Public
     * Suffix List that is good enough to tell first-party from third-party requests.
     */
    fun site(host: String): String {
        val labels = host.split('.')
        if (labels.size <= 2) return host
        val keep = if (labels.last().length == 2 && labels[labels.size - 2] in secondLevel) 3 else 2
        return labels.takeLast(keep).joinToString(".")
    }
}
