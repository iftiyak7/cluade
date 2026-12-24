package com.dhal.app.ui

import android.content.ActivityNotFoundException
import android.view.ViewGroup
import android.widget.Toast
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.net.toUri
import com.dhal.app.R
import com.dhal.app.browser.BrowserController
import com.dhal.app.filter.Domains

private val QUICK_LINKS = listOf(
    "YouTube" to "https://m.youtube.com",
    "Facebook" to "https://m.facebook.com",
    "Google" to "https://www.google.com",
    "Wikipedia" to "https://bn.wikipedia.org",
)

@Composable
fun BrowserScreen(browser: BrowserController, unfilteredSites: Set<String>, onFilterSite: (site: String, filter: Boolean) -> Unit) {
    val url = browser.url
    BackHandler(enabled = url != null) { if (browser.canGoBack) browser.back() else browser.goHome() }
    FileChooser(browser)
    // Sound and timers of the page stop while another tab is shown.
    DisposableEffect(browser) {
        browser.webView.onResume()
        onDispose { browser.webView.onPause() }
    }
    Column(Modifier.fillMaxSize()) {
        AddressBar(browser, unfilteredSites, onFilterSite)
        Box(Modifier.fillMaxWidth().heightIn(min = 3.dp)) {
            if (url != null && browser.progress < 1f) LinearProgressIndicator({ browser.progress }, Modifier.fillMaxWidth())
        }
        browser.refusedLink?.let { RefusedLink(it, browser) }
        Box(Modifier.weight(1f)) {
            AndroidView(
                factory = { browser.webView.also { (it.parent as? ViewGroup)?.removeView(it) } },
                modifier = Modifier.fillMaxSize(),
            )
            if (url == null) StartPage(browser)
        }
    }
}

/** A video a page asked to show over the whole screen. */
@Composable
fun FullscreenVideo(browser: BrowserController) {
    val view = browser.fullscreenView ?: return
    BackHandler { browser.exitFullscreen() }
    AndroidView({ view.also { (it.parent as? ViewGroup)?.removeView(it) } }, Modifier.fillMaxSize().background(Color.Black))
}

@Composable
private fun AddressBar(browser: BrowserController, unfilteredSites: Set<String>, onFilterSite: (String, Boolean) -> Unit) {
    val focus = LocalFocusManager.current
    var editing by remember { mutableStateOf(false) }
    var field by remember { mutableStateOf(TextFieldValue()) }
    val url = browser.url
    LaunchedEffect(url, editing) {
        // While reading, the site's name is what matters; while editing, the whole address, ready to be replaced.
        if (editing) url.orEmpty().let { field = TextFieldValue(it, TextRange(0, it.length)) }
        else field = TextFieldValue(url?.toUri()?.host?.removePrefix("www.").orEmpty())
    }
    Row(Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
        if (!editing) IconButton({ if (browser.canGoBack) browser.back() else browser.goHome() }, enabled = url != null) {
            Icon(Icons.AutoMirrored.Rounded.ArrowBack, stringResource(R.string.action_back))
        }
        OutlinedTextField(
            field, { field = it },
            Modifier.weight(1f).onFocusChanged { editing = it.isFocused },
            singleLine = true, shape = MaterialTheme.shapes.medium, textStyle = MaterialTheme.typography.bodyLarge,
            placeholder = { Text(stringResource(R.string.browser_address), maxLines = 1, overflow = TextOverflow.Ellipsis) },
            keyboardOptions = KeyboardOptions(KeyboardCapitalization.None, autoCorrectEnabled = false, keyboardType = KeyboardType.Uri, imeAction = ImeAction.Go),
            keyboardActions = KeyboardActions(onGo = {
                if (field.text.isNotBlank()) browser.open(BrowserController.addressFor(field.text))
                focus.clearFocus()
            }),
            trailingIcon = {
                if (editing) IconButton({ field = TextFieldValue() }) { Icon(Icons.Rounded.Close, stringResource(R.string.browser_clear_input)) }
                else if (url != null && browser.progress < 1f) IconButton(browser::stop) { Icon(Icons.Rounded.Close, stringResource(R.string.browser_stop)) }
                else if (url != null) IconButton(browser::reload) { Icon(Icons.Rounded.Refresh, stringResource(R.string.browser_reload)) }
            },
        )
        if (!editing) FilterMenu(browser, unfilteredSites, onFilterSite)
    }
}

@Composable
private fun FilterMenu(browser: BrowserController, unfilteredSites: Set<String>, onFilterSite: (String, Boolean) -> Unit) {
    var open by remember { mutableStateOf(false) }
    val site = browser.url?.toUri()?.host?.let(Domains::site)
    Box {
        IconButton({ open = true }) {
            BadgedBox({ if (browser.blockedOnPage > 0) Badge { Text(count(minOf(browser.blockedOnPage, 999))) } }) {
                Icon(painterResource(R.drawable.ic_shield), stringResource(R.string.browser_menu))
            }
        }
        DropdownMenu(open, { open = false }) {
            if (site != null) {
                Text(
                    stringResource(R.string.browser_blocked_count, count(browser.blockedOnPage)),
                    Modifier.padding(horizontal = 16.dp, vertical = 8.dp), style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                SwitchRow(stringResource(R.string.browser_filter_site, site), null, site !in unfilteredSites, { onFilterSite(site, it) })
            }
            DropdownMenuItem(
                { Text(stringResource(R.string.browser_forward)) }, { open = false; browser.forward() }, enabled = browser.canGoForward,
                leadingIcon = { Icon(Icons.AutoMirrored.Rounded.ArrowForward, null) },
            )
            DropdownMenuItem(
                { Text(stringResource(R.string.browser_home)) }, { open = false; browser.goHome() }, enabled = browser.url != null,
                leadingIcon = { Icon(Icons.Rounded.Home, null) },
            )
            DropdownMenuItem(
                { Text(stringResource(R.string.browser_clear_data)) }, { open = false; browser.clearData() },
                leadingIcon = { Icon(Icons.Rounded.Close, null) },
            )
        }
    }
}

@Composable
private fun RefusedLink(link: String, browser: BrowserController) {
    Surface(color = MaterialTheme.colorScheme.tertiaryContainer, contentColor = MaterialTheme.colorScheme.onTertiaryContainer) {
        Row(Modifier.fillMaxWidth().padding(start = 16.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(
                stringResource(R.string.browser_refused, link.toUri().host.orEmpty()), Modifier.weight(1f).padding(vertical = 8.dp),
                style = MaterialTheme.typography.bodyMedium, maxLines = 2, overflow = TextOverflow.Ellipsis,
            )
            TextButton({ browser.open(link) }) { Text(stringResource(R.string.browser_open_anyway)) }
            IconButton({ browser.refusedLink = null }) { Icon(Icons.Rounded.Close, stringResource(R.string.action_close)) }
        }
    }
}

@Composable
private fun StartPage(browser: BrowserController) {
    Column(
        Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).padding(ScreenPadding).padding(top = 24.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Text(stringResource(R.string.browser_start_title), style = MaterialTheme.typography.headlineMedium)
        Text(stringResource(R.string.browser_start_body), style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Panel(Modifier.padding(top = 14.dp)) {
            QUICK_LINKS.forEach { (name, address) ->
                Text(
                    name, Modifier.fillMaxWidth().clickable(role = Role.Button) { browser.open(address) }.padding(16.dp),
                    style = MaterialTheme.typography.titleMedium,
                )
            }
        }
    }
}

@Composable
private fun FileChooser(browser: BrowserController) {
    val context = LocalContext.current
    val request = browser.fileRequest
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        browser.fileRequest?.result?.invoke(result.resultCode, result.data)
    }
    LaunchedEffect(request) {
        if (request == null) return@LaunchedEffect
        try {
            launcher.launch(request.intent)
        } catch (_: ActivityNotFoundException) {
            request.result(android.app.Activity.RESULT_CANCELED, null)
            Toast.makeText(context, R.string.browser_no_file_app, Toast.LENGTH_LONG).show()
        }
    }
}
