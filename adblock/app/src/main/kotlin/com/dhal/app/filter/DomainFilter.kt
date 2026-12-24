package com.dhal.app.filter

/** Decides whether a domain is blocked. The person's own rules beat the lists, and the more specific rule wins. */
class DomainFilter(
    private val lists: DomainSet,
    private val userBlocked: Set<String> = emptySet(),
    private val userAllowed: Set<String> = emptySet(),
    private val alwaysBlocked: Set<String> = emptySet(),
) {
    val listSize: Int get() = lists.size

    fun isBlocked(domain: String): Boolean = userRule(domain) ?: (domain in alwaysBlocked || lists.matches(domain))

    /** True when the person explicitly allowed this domain or a parent of it. */
    fun isUserAllowed(domain: String): Boolean = userRule(domain) == false

    private fun userRule(domain: String): Boolean? {
        if (userAllowed.isEmpty() && userBlocked.isEmpty()) return null
        for (d in Domains.withParents(domain)) {
            if (d in userAllowed) return false
            if (d in userBlocked) return true
        }
        return null
    }

    companion object {
        val EMPTY = DomainFilter(DomainSet.EMPTY)

        /**
         * Names that let apps switch to their own encrypted DNS and so skip the filter; blocked in strict mode.
         * `use-application-dns.net` is Firefox's documented canary for turning its default DoH off.
         */
        val DNS_BYPASS_HOSTS = setOf(
            "use-application-dns.net", "dns.google", "dns64.dns.google", "cloudflare-dns.com",
            "chrome.cloudflare-dns.com", "mozilla.cloudflare-dns.com", "one.one.one.one", "dns.quad9.net",
            "doh.opendns.com", "doh.cleanbrowsing.org", "dns.nextdns.io", "chromium.dns.nextdns.io",
            "firefox.dns.nextdns.io", "doh.xfinity.com", "dns.sb", "doh.dns.sb",
        )
    }
}
