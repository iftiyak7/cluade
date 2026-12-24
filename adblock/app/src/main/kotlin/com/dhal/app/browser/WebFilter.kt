package com.dhal.app.browser

import com.dhal.app.data.SettingsStore
import com.dhal.app.filter.DomainFilter
import com.dhal.app.filter.Domains
import com.dhal.app.lists.ListId
import com.dhal.app.lists.ListRepository
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import java.io.File

/** Everything the built-in browser needs to decide what to load and what to hide. Immutable and thread-safe. */
class WebFilter(
    private val network: NetworkRules,
    private val cosmetic: CosmeticRules,
    private val domains: DomainFilter,
    private val unfilteredSites: Set<String>,
) {
    fun isActiveOn(pageUrl: String, pageHost: String): Boolean =
        Domains.site(pageHost) !in unfilteredSites &&
            network.pageExceptions(pageUrl, pageHost) and ResourceType.DOCUMENT == 0

    /** For links and pop-ups that lead to an advertising or tracking domain. */
    fun isBlockedDestination(host: String): Boolean = domains.isBlocked(host)

    fun isBlocked(url: String, host: String, pageHost: String?, types: Int): Boolean = when {
        domains.isUserAllowed(host) -> false
        // Lists made for DNS cannot know which page is asking; the browser rules' exceptions can.
        domains.isBlocked(host) -> !network.isAllowed(url, host, pageHost, types)
        else -> network.isBlocked(url, host, pageHost, types)
    }

    fun styleSheet(url: String, host: String): String =
        cosmetic.styleSheet(host, includeGeneric = network.pageExceptions(url, host) and ResourceType.GENERIC_HIDE == 0)
}

/** Parses the web rules when the browser is first used and again after each update. */
class WebFilterStore(lists: ListRepository, settings: SettingsStore, domains: StateFlow<DomainFilter>, scope: CoroutineScope) {
    private val rules = settings.data
        .map { if (ListId.WEB in it.enabledLists) it.listInfo[ListId.WEB]?.updatedAt else null }
        .distinctUntilChanged()
        .map { version -> parse(if (version == null) emptyList() else lists.files(ListId.WEB)) }
        .flowOn(Dispatchers.IO)

    /** Null until the rules have been read for the first time. */
    val current: StateFlow<WebFilter?> = combine(rules, domains, settings.data.map { it.unfilteredSites }) { (network, cosmetic), d, sites ->
        WebFilter(network, cosmetic, d, sites)
    }.stateIn(scope, SharingStarted.WhileSubscribed(5 * 60_000), null)

    companion object {
        fun parse(files: List<File>): Pair<NetworkRules, CosmeticRules> {
            val network = NetworkRules.Builder()
            val cosmetic = CosmeticRules.Builder()
            for (file in files) {
                if (!file.exists()) continue
                file.forEachLine { raw ->
                    val line = raw.trim()
                    if (line.isEmpty() || line[0] == '!' || line[0] == '[' || line.startsWith("<!--")) return@forEachLine
                    if ("##" in line || "#@#" in line || "#?#" in line || "#$#" in line) cosmetic.add(line) else network.add(line)
                }
            }
            return network.build() to cosmetic.build()
        }
    }
}
