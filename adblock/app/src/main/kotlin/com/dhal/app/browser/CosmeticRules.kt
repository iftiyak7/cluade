package com.dhal.app.browser

import com.dhal.app.filter.Domains

/** Element-hiding rules: `##.ad`, `site.com##.ad`, `site.com#@#.ad`. Builds the style sheet that removes ad boxes. */
class CosmeticRules private constructor(
    private val generic: Set<String>,
    private val bySite: Map<String, List<String>>,
    private val exceptions: Map<String, Set<String>>,
) {
    val size: Int get() = generic.size + bySite.values.sumOf { it.size }

    /** For the great majority of sites, those without exceptions, the generic part is the same text. */
    private val genericCss by lazy { css(generic) }

    fun styleSheet(host: String, includeGeneric: Boolean): String {
        val sites = Domains.withParents(host).toList()
        val excepted = sites.flatMapTo(HashSet()) { exceptions[it].orEmpty() }
        val specific = sites.flatMap { bySite[it].orEmpty() }.filterNot { it in excepted }
        val common = when {
            !includeGeneric -> ""
            excepted.isEmpty() -> genericCss
            else -> css(generic.filterNot { it in excepted })
        }
        return common + css(specific)
    }

    /**
     * One bad selector voids its whole CSS rule. Plain `.class` and `#id` selectors cannot be bad, so they are
     * grouped to keep the sheet small; every other selector gets a rule of its own.
     */
    private fun css(selectors: Collection<String>): String {
        val (plain, complex) = selectors.partition(PLAIN::matches)
        return buildString {
            plain.chunked(100).forEach { append(it.joinToString(",")).append(HIDE) }
            complex.forEach { append(it).append(HIDE) }
        }
    }

    class Builder {
        private val generic = LinkedHashSet<String>()
        private val bySite = HashMap<String, MutableList<String>>()
        private val exceptions = HashMap<String, MutableSet<String>>()

        /** Adds one filter line; returns false if it is not an element-hiding rule this engine supports. */
        fun add(line: String): Boolean {
            val exceptionAt = line.indexOf("#@#")
            val at = if (exceptionAt >= 0) exceptionAt else line.indexOf("##")
            if (at < 0) return false
            val selector = line.substring(at + if (exceptionAt >= 0) 3 else 2).trim()
            if (selector.isEmpty() || !isPlainCss(selector)) return false
            val sites = line.substring(0, at).lowercase().split(',').filter { it.isNotBlank() }
            if (exceptionAt >= 0) {
                sites.forEach { exceptions.getOrPut(it) { HashSet() } += selector }
                return true
            }
            val (excluded, included) = sites.partition { it.startsWith("~") }
            if (included.isEmpty()) generic += selector else included.forEach { bySite.getOrPut(it) { ArrayList(2) } += selector }
            excluded.forEach { exceptions.getOrPut(it.substring(1)) { HashSet() } += selector }
            return true
        }

        fun build() = CosmeticRules(generic, bySite, exceptions)

        /** Rejects uBlock/AdGuard extensions (script injection, text matching) and anything that could end the rule. */
        private fun isPlainCss(selector: String): Boolean =
            selector.none { it == '{' || it == '}' } && !selector.startsWith("+js") && !selector.startsWith("^") &&
                EXTENDED.none { it in selector }
    }

    companion object {
        private const val HIDE = "{display:none!important}\n"
        private val PLAIN = Regex("[.#][A-Za-z][A-Za-z0-9_-]*")
        private val EXTENDED = listOf(":has-text(", ":contains(", ":-abp-", ":matches-", ":xpath(", ":upward(", ":remove(", ":style(", ":min-text-length(", ":nth-ancestor(")
        val EMPTY = Builder().build()
    }
}
