package com.dhal.app

import android.app.Application
import android.content.Context
import com.dhal.app.browser.WebFilterStore
import com.dhal.app.data.SettingsStore
import com.dhal.app.data.StatsStore
import com.dhal.app.filter.DomainFilter
import com.dhal.app.lists.Downloader
import com.dhal.app.lists.HttpDownloader
import com.dhal.app.lists.ListRepository
import com.dhal.app.lists.UpdateWorker
import com.dhal.app.vpn.RestoreWorker
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.io.File

open class DhalApp : Application() {
    val graph: AppGraph by lazy { AppGraph(this) }

    override fun onCreate() {
        super.onCreate()
        startBackgroundWork()
    }

    protected open fun startBackgroundWork() {
        UpdateWorker.runOnce(this)
        graph.scope.launch {
            graph.settings.data.map { it.updateOnWifiOnly }.distinctUntilChanged().collect { UpdateWorker.schedule(this@DhalApp, it) }
        }
        graph.scope.launch {
            graph.settings.data.map { it.protectionWanted }.distinctUntilChanged().collect { RestoreWorker.schedule(this@DhalApp, it) }
        }
    }
}

/** The app's long-lived objects, wired by hand. */
class AppGraph(context: Context, downloader: Downloader = HttpDownloader) {
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    val settings = SettingsStore(context, CoroutineScope(SupervisorJob() + Dispatchers.IO))
    val stats = StatsStore(File(context.filesDir, "stats.json"))
    val lists = ListRepository(File(context.filesDir, "lists"), context.assets, settings, downloader, scope)

    val filter: StateFlow<DomainFilter> = combine(settings.data, lists.domains) { s, domains ->
        DomainFilter(
            lists = domains,
            userBlocked = s.blockedDomains,
            userAllowed = s.allowedDomains,
            alwaysBlocked = if (s.strictMode) DomainFilter.DNS_BYPASS_HOSTS else emptySet(),
        )
    }.stateIn(scope, SharingStarted.Eagerly, DomainFilter.EMPTY)

    val webFilter = WebFilterStore(lists, settings, filter, scope)
}
