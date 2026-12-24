package com.dhal.app.filter

import java.io.Reader

/** Reads the three common blocklist formats: hosts files, plain domain lists and simple `||domain^` rules. */
object BlocklistParser {
    /** Calls [onDomain] for each entry and returns how many were found. Lines that are not plain entries are skipped. */
    fun parse(reader: Reader, onDomain: (String) -> Unit): Int {
        var count = 0
        reader.buffered().forEachLine { raw ->
            val domain = parseLine(raw)
            if (domain != null) {
                onDomain(domain)
                count++
            }
        }
        return count
    }

    fun parseLine(raw: String): String? {
        var line = raw.trim()
        if (line.isEmpty() || line[0] == '#' || line[0] == '!' || line[0] == '[' || line.startsWith("@@")) return null
        if (line.startsWith("||")) {
            if (!line.endsWith("^")) return null
            line = line.substring(2, line.length - 1)
        } else {
            line = line.substringBefore('#').trimEnd()
            val space = line.indexOfFirst { it == ' ' || it == '\t' }
            if (space > 0) {
                val address = line.substring(0, space)
                if (address != "0.0.0.0" && address != "127.0.0.1" && address != "::" && address != "::1") return null
                line = line.substring(space).trim()
            }
        }
        val domain = line.lowercase(java.util.Locale.ROOT).removePrefix("*.")
        return domain.takeIf(Domains::isValid)
    }
}
