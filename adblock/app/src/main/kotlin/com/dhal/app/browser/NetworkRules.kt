package com.dhal.app.browser

import com.dhal.app.filter.DomainSet
import com.dhal.app.filter.Domains
import java.util.Locale

/** What a page is trying to load. A guess may combine several types. */
object ResourceType {
    const val SCRIPT = 1
    const val IMAGE = 2
    const val STYLESHEET = 4
    const val XHR = 8
    const val SUBDOCUMENT = 16
    const val MEDIA = 32
    const val FONT = 64
    const val OTHER = 128
    const val ALL = 255

    /** Page-level switches that only appear in exception rules. */
    const val DOCUMENT = 256
    const val GENERIC_HIDE = 512
}

/**
 * The part of the Adblock Plus rule language that EasyList relies on: `||host^`, `|` anchors, `*`, `^`, exceptions
 * (`@@`) and the resource-type, `third-party` and `domain=` options. Rules using anything else are skipped, because
 * applying half of a rule would block things its author did not mean to block.
 */
class NetworkRules private constructor(
    /** Plain `||host^` rules. By far the most common kind, so they get the compact representation. */
    private val hosts: DomainSet,
    private val block: RuleIndex,
    private val allow: RuleIndex,
) {
    val size: Int get() = hosts.size + block.size + allow.size

    /** [pageHost] is the site shown in the address bar, or null when a page is opened from outside. */
    fun isBlocked(url: String, host: String, pageHost: String?, types: Int): Boolean {
        val lower = url.lowercase(Locale.ROOT)
        val thirdParty = pageHost != null && Domains.site(pageHost) != Domains.site(host)
        val request = Request(lower, pageHost.orEmpty(), thirdParty, types)
        return (hosts.matches(host) || block.matches(request)) && !allow.matches(request)
    }

    /** Whether an exception applies to this resource even though something else wants to block it. */
    fun isAllowed(url: String, host: String, pageHost: String?, types: Int): Boolean {
        val thirdParty = pageHost != null && Domains.site(pageHost) != Domains.site(host)
        return allow.matches(Request(url.lowercase(Locale.ROOT), pageHost.orEmpty(), thirdParty, types))
    }

    /** The [ResourceType.DOCUMENT] and [ResourceType.GENERIC_HIDE] exceptions that apply to a page. */
    fun pageExceptions(url: String, host: String): Int {
        val request = Request(url.lowercase(Locale.ROOT), host, thirdParty = false, types = 0)
        return listOf(ResourceType.DOCUMENT, ResourceType.GENERIC_HIDE)
            .filter { allow.matches(request.copy(types = it)) }
            .sum()
    }

    internal data class Request(val url: String, val pageHost: String, val thirdParty: Boolean, val types: Int)

    class Builder {
        private val hosts = DomainSet.Builder(60_000)
        private val block = RuleIndex()
        private val allow = RuleIndex()

        /** Adds one filter line; returns false if it is not a network rule this engine supports. */
        fun add(line: String): Boolean {
            if (line.startsWith("||") && line.endsWith("^") && '*' !in line && '/' !in line) {
                val host = line.substring(2, line.length - 1).lowercase(Locale.ROOT)
                if (Domains.isValid(host)) {
                    hosts.add(host)
                    return true
                }
            }
            val exception = line.startsWith("@@")
            val rule = Rule.parse(if (exception) line.substring(2) else line, exception) ?: return false
            (if (exception) allow else block).add(rule)
            return true
        }

        fun build() = NetworkRules(hosts.build(), block, allow)
    }

    companion object {
        val EMPTY = Builder().build()
    }
}

/** Finds candidate rules by one distinctive word in their pattern instead of trying all of them on each URL. */
internal class RuleIndex {
    private val byWord = HashMap<String, MutableList<Rule>>()
    private val withoutWord = ArrayList<Rule>()
    var size = 0
        private set

    fun add(rule: Rule) {
        val word = rule.indexWord()
        if (word == null) withoutWord += rule else byWord.getOrPut(word) { ArrayList(1) } += rule
        size++
    }

    fun matches(request: NetworkRules.Request): Boolean {
        val url = request.url
        var start = -1
        for (i in 0..url.length) {
            val inWord = i < url.length && isWordChar(url[i])
            if (inWord && start < 0) start = i
            if (!inWord && start >= 0) {
                if (byWord[url.substring(start, i)]?.any { it.matches(request) } == true) return true
                start = -1
            }
        }
        return withoutWord.any { it.matches(request) }
    }

    companion object {
        fun isWordChar(c: Char) = c in 'a'..'z' || c in '0'..'9' || c == '%'
    }
}

internal class Rule private constructor(
    private val pattern: String,
    private val hostAnchor: Boolean,
    private val startAnchor: Boolean,
    private val endAnchor: Boolean,
    private val types: Int,
    private val thirdParty: Boolean?,
    private val includeSites: List<String>,
    private val excludeSites: List<String>,
) {
    fun matches(r: NetworkRules.Request): Boolean =
        types and r.types != 0 &&
            (thirdParty == null || thirdParty == r.thirdParty) &&
            (includeSites.isEmpty() || includeSites.any { covers(it, r.pageHost) }) &&
            excludeSites.none { covers(it, r.pageHost) } &&
            matchesUrl(r.url)

    private fun matchesUrl(url: String): Boolean {
        if (startAnchor) return matchAt(url, 0, 0)
        if (!hostAnchor) return (0..url.length).any { matchAt(url, it, 0) }
        // "||" matches at the start of the host name or of any of its labels.
        val hostStart = url.indexOf("://").let { if (it < 0) return false else it + 3 }
        var at = hostStart
        while (true) {
            if (matchAt(url, at, 0)) return true
            while (at < url.length && url[at] != '.') {
                if (url[at] == '/' || url[at] == '?' || url[at] == ':') return false
                at++
            }
            if (at >= url.length) return false
            at++
        }
    }

    private fun matchAt(url: String, urlStart: Int, patternStart: Int): Boolean {
        var u = urlStart
        var p = patternStart
        while (p < pattern.length) {
            when (val c = pattern[p]) {
                '*' -> {
                    if (p == pattern.length - 1) return true
                    return (u..url.length).any { matchAt(url, it, p + 1) }
                }
                '^' -> {
                    // A separator, or the very end of the address.
                    if (u == url.length) return (p + 1 until pattern.length).all { pattern[it] == '^' || pattern[it] == '*' }
                    if (!isSeparator(url[u])) return false
                }
                else -> if (u >= url.length || url[u] != c) return false
            }
            u++
            p++
        }
        return !endAnchor || u == url.length
    }

    /** The longest word in the pattern that is certain to appear as a whole word in every matching address. */
    fun indexWord(): String? {
        var best: String? = null
        var i = 0
        while (i < pattern.length) {
            if (!RuleIndex.isWordChar(pattern[i])) {
                i++
                continue
            }
            var end = i
            while (end < pattern.length && RuleIndex.isWordChar(pattern[end])) end++
            val closedLeft = if (i == 0) hostAnchor || startAnchor else pattern[i - 1] != '*'
            val closedRight = if (end == pattern.length) endAnchor else pattern[end] != '*'
            if (closedLeft && closedRight && end - i > (best?.length ?: 1)) best = pattern.substring(i, end)
            i = end
        }
        return best?.takeUnless { it in COMMON_WORDS }
    }

    companion object {
        private val COMMON_WORDS = setOf("http", "https", "www", "com")

        private val TYPE_OPTIONS = mapOf(
            "script" to ResourceType.SCRIPT,
            "image" to ResourceType.IMAGE,
            "stylesheet" to ResourceType.STYLESHEET, "css" to ResourceType.STYLESHEET,
            "xmlhttprequest" to ResourceType.XHR, "xhr" to ResourceType.XHR,
            "subdocument" to ResourceType.SUBDOCUMENT, "frame" to ResourceType.SUBDOCUMENT,
            "media" to ResourceType.MEDIA,
            "font" to ResourceType.FONT,
            "other" to ResourceType.OTHER, "object" to ResourceType.OTHER,
            "ping" to ResourceType.OTHER, "websocket" to ResourceType.OTHER,
        )

        private fun isSeparator(c: Char) = !(c in 'a'..'z' || c in '0'..'9' || c == '_' || c == '-' || c == '.' || c == '%')

        private fun covers(rule: String, host: String) =
            host.endsWith(rule) && (host.length == rule.length || host[host.length - rule.length - 1] == '.')

        fun parse(text: String, exception: Boolean): Rule? {
            var pattern = text
            var include = 0
            var exclude = 0
            var thirdParty: Boolean? = null
            val includeSites = ArrayList<String>(0)
            val excludeSites = ArrayList<String>(0)

            val dollar = text.lastIndexOf('$')
            if (dollar >= 0 && dollar < text.length - 1) {
                pattern = text.substring(0, dollar)
                for (option in text.substring(dollar + 1).split(',')) {
                    val negated = option.startsWith("~")
                    val name = option.removePrefix("~").substringBefore('=')
                    val type = TYPE_OPTIONS[name]
                    when {
                        type != null -> if (negated) exclude = exclude or type else include = include or type
                        name == "third-party" || name == "3p" -> thirdParty = !negated
                        name == "first-party" || name == "1p" -> thirdParty = negated
                        name == "domain" || name == "from" -> option.substringAfter('=').lowercase(Locale.ROOT).split('|').forEach {
                            if (it.startsWith("~")) excludeSites += it.substring(1) else includeSites += it
                        }
                        name == "document" || name == "doc" -> include = include or ResourceType.DOCUMENT
                        exception && (name == "generichide" || name == "ghide") -> include = include or ResourceType.GENERIC_HIDE
                        else -> return null
                    }
                }
            }
            // As an exception, "document" means: do not filter this site at all. As a blocking rule it would stop
            // the page itself from opening, which is the person's own choice, so only its other types are kept.
            if (!exception && include == ResourceType.DOCUMENT) return null
            val types = if (include != 0) include else ResourceType.ALL and exclude.inv()
            if (pattern.length > 1 && pattern.startsWith("/") && pattern.endsWith("/")) return null // regular expression

            pattern = pattern.lowercase(Locale.ROOT)
            val hostAnchor = pattern.startsWith("||")
            val startAnchor = !hostAnchor && pattern.startsWith("|")
            pattern = pattern.substring(if (hostAnchor) 2 else if (startAnchor) 1 else 0)
            val endAnchor = pattern.endsWith("|")
            if (endAnchor) pattern = pattern.dropLast(1)
            // "*" at either end adds nothing except to cancel an anchor, which EasyList does not do.
            pattern = pattern.trim('*')
            // A bare or tiny pattern is only safe when it is limited to certain sites.
            if (pattern.length < 3 && includeSites.isEmpty()) return null
            return Rule(pattern, hostAnchor, startAnchor, endAnchor, types, thirdParty, includeSites, excludeSites)
        }
    }
}
