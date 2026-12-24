package com.dhal.app

import android.Manifest
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.SystemBarStyle
import androidx.activity.compose.LocalActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.annotation.StringRes
import androidx.appcompat.app.AppCompatActivity
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ListAlt
import androidx.compose.material.icons.rounded.Language
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.SwapVert
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextOverflow
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.lifecycleScope
import com.dhal.app.browser.BrowserController
import com.dhal.app.data.AppSettings
import com.dhal.app.lists.ListId
import com.dhal.app.ui.ActivityScreen
import com.dhal.app.ui.AppsScreen
import com.dhal.app.ui.BrowserScreen
import com.dhal.app.ui.DhalTheme
import com.dhal.app.ui.FullscreenVideo
import com.dhal.app.ui.HomeScreen
import com.dhal.app.ui.ListsScreen
import com.dhal.app.ui.SettingsScreen
import com.dhal.app.ui.isDark
import com.dhal.app.vpn.Protection
import com.dhal.app.vpn.ProtectionState
import com.dhal.app.vpn.restore
import kotlinx.coroutines.launch

class MainActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val graph = (application as DhalApp).graph
        setContent {
            val settings by graph.settings.data.collectAsStateWithLifecycle(null)
            // Nothing is drawn until the settings are read (a few milliseconds), so the theme never flashes.
            settings?.let { s ->
                val dark = isDark(s.theme)
                LaunchedEffect(dark) {
                    val clear = android.graphics.Color.TRANSPARENT
                    val style = if (dark) SystemBarStyle.dark(clear) else SystemBarStyle.light(clear, clear)
                    enableEdgeToEdge(style, style)
                }
                DhalTheme(s.theme) { AppShell(graph, s) }
            }
        }
    }

    override fun onStart() {
        super.onStart()
        val graph = (application as DhalApp).graph
        lifecycleScope.launch { Protection.restore(this@MainActivity, graph.settings) }
    }
}

enum class Tab(@param:StringRes val label: Int) {
    HOME(R.string.tab_home), ACTIVITY(R.string.tab_activity), BROWSER(R.string.tab_browser),
    LISTS(R.string.tab_lists), SETTINGS(R.string.tab_settings),
}

@Composable
private fun Tab.icon(): Painter = when (this) {
    Tab.HOME -> painterResource(R.drawable.ic_shield)
    Tab.ACTIVITY -> rememberVectorPainter(Icons.Rounded.SwapVert)
    Tab.BROWSER -> rememberVectorPainter(Icons.Rounded.Language)
    Tab.LISTS -> rememberVectorPainter(Icons.AutoMirrored.Rounded.ListAlt)
    Tab.SETTINGS -> rememberVectorPainter(Icons.Rounded.Settings)
}

@Composable
private fun AppShell(graph: AppGraph, settings: AppSettings) {
    val scope = rememberCoroutineScope()
    val resources = LocalResources.current
    val snackbar = remember { SnackbarHostState() }
    var tab by rememberSaveable { mutableStateOf(Tab.HOME) }
    var appsOpen by rememberSaveable { mutableStateOf(false) }
    val state by Protection.state.collectAsStateWithLifecycle()
    val problems by Protection.problems.collectAsStateWithLifecycle()
    val stats by remember { graph.stats.updates() }.collectAsStateWithLifecycle(null)
    val updating by graph.lists.updating.collectAsStateWithLifecycle()
    val turnOn = rememberTurnOn()
    val browser = rememberBrowser(graph, opened = tab == Tab.BROWSER)

    fun change(edit: (AppSettings) -> AppSettings) = scope.launch { graph.settings.update(edit) }
    fun setRule(domain: String, blocked: Boolean?) = scope.launch { graph.settings.setRule(domain, blocked) }
    fun update(ids: Collection<ListId>, confirm: Boolean) = scope.launch {
        val failed = graph.lists.update(ids)
        if (failed.isNotEmpty()) snackbar.showSnackbar(resources.getString(R.string.lists_update_failed, failed.joinToString { resources.getString(it.title) }))
        else if (confirm) snackbar.showSnackbar(resources.getString(R.string.lists_updated))
    }

    BackHandler(enabled = tab != Tab.HOME) { tab = Tab.HOME }
    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        snackbarHost = { SnackbarHost(snackbar) },
        bottomBar = {
            NavigationBar(containerColor = MaterialTheme.colorScheme.surfaceContainer) {
                Tab.entries.forEach { t ->
                    NavigationBarItem(
                        selected = tab == t,
                        onClick = { tab = t; appsOpen = false },
                        icon = { Icon(t.icon(), contentDescription = null) },
                        label = { Text(stringResource(t.label), maxLines = 1, overflow = TextOverflow.Ellipsis) },
                    )
                }
            }
        },
    ) { padding ->
        Box(Modifier.padding(padding).consumeWindowInsets(padding).imePadding()) {
            when (tab) {
                Tab.HOME -> {
                    val context = LocalContext.current
                    HomeScreen(
                        state, problems, stats,
                        needsConsent = remember(state) { Protection.consentIntent(context) != null },
                        onToggle = {
                            when (state) {
                                is ProtectionState.On, ProtectionState.Starting -> Protection.stop(context)
                                is ProtectionState.Paused -> Protection.resume(context)
                                else -> turnOn()
                            }
                        },
                        onPause = { Protection.pause(context) },
                        onResume = { Protection.resume(context) },
                    )
                }
                Tab.ACTIVITY -> ActivityScreen(stats?.recent.orEmpty(), settings, ::setRule)
                Tab.BROWSER -> if (browser != null) {
                    BrowserScreen(browser, settings.unfilteredSites) { site, filter ->
                        scope.launch {
                            graph.settings.update { it.copy(unfilteredSites = if (filter) it.unfilteredSites - site else it.unfilteredSites + site) }
                            browser.reload()
                        }
                    }
                }
                Tab.LISTS -> ListsScreen(
                    settings, updating,
                    onToggle = { id, on ->
                        change { it.copy(enabledLists = if (on) it.enabledLists + id else it.enabledLists - id) }
                        if (on && id !in settings.listInfo) update(listOf(id), confirm = false)
                    },
                    onUpdate = { update(settings.enabledLists, confirm = true) },
                    onRule = ::setRule,
                )
                Tab.SETTINGS -> if (appsOpen) {
                    BackHandler { appsOpen = false }
                    AppsScreen(
                        settings.excludedApps,
                        { app, skip -> change { it.copy(excludedApps = if (skip) it.excludedApps + app else it.excludedApps - app) } },
                        onBack = { appsOpen = false },
                    )
                } else {
                    SettingsScreen(settings, ::change, onOpenApps = { appsOpen = true }) {
                        graph.stats.clear()
                        scope.launch { snackbar.showSnackbar(resources.getString(R.string.settings_clear_stats_done)) }
                    }
                }
            }
        }
    }
    if (browser != null) {
        FullscreenVideo(browser)
        HideSystemBars(browser.fullscreenView != null)
    }
}

/** Starts protection, first asking for whatever Android wants the person to confirm. */
@Composable
private fun rememberTurnOn(): () -> Unit {
    val context = LocalContext.current
    val notifications = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {
        // Protection works either way; without the permission only the notification is missing.
    }
    fun start() {
        Protection.start(context)
        val missing = Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        if (missing) notifications.launch(Manifest.permission.POST_NOTIFICATIONS)
    }
    val consent = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) {
        if (it.resultCode == Activity.RESULT_OK) start()
    }
    return {
        val intent = Protection.consentIntent(context)
        if (intent == null) start() else try {
            consent.launch(intent)
        } catch (_: ActivityNotFoundException) {
            // A few stripped-down devices have no VPN support at all.
            Protection.reportUnavailable()
        }
    }
}

/** Creates the browser when its tab is first opened and keeps the page while other tabs are shown. */
@Composable
private fun rememberBrowser(graph: AppGraph, opened: Boolean): BrowserController? {
    var everOpened by remember { mutableStateOf(false) }
    if (opened) everOpened = true
    if (!everOpened) return null
    val activity = LocalActivity.current ?: return null
    var generation by remember { mutableIntStateOf(0) }
    // Collecting keeps the browser's rules loaded.
    val filter = graph.webFilter.current
    filter.collectAsStateWithLifecycle()
    return key(generation) {
        val browser = remember { BrowserController(activity, filter) { generation++ } }
        DisposableEffect(browser) { onDispose(browser::destroy) }
        browser
    }
}

@Composable
private fun HideSystemBars(hide: Boolean) {
    val window = LocalActivity.current?.window ?: return
    DisposableEffect(hide) {
        val bars = WindowCompat.getInsetsController(window, window.decorView)
        if (hide) {
            bars.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            bars.hide(WindowInsetsCompat.Type.systemBars())
        }
        onDispose { if (hide) bars.show(WindowInsetsCompat.Type.systemBars()) }
    }
}
