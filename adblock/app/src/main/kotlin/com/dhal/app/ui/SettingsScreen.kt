package com.dhal.app.ui

import androidx.appcompat.app.AppCompatDelegate
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import androidx.core.os.LocaleListCompat
import com.dhal.app.BuildConfig
import com.dhal.app.R
import com.dhal.app.data.AppSettings
import com.dhal.app.data.DnsProvider
import com.dhal.app.data.ThemeChoice
import com.dhal.app.lists.ListId

private enum class Dialog { DNS, THEME, LANGUAGE, LIMITS, LICENCES }

@Composable
fun SettingsScreen(settings: AppSettings, onChange: ((AppSettings) -> AppSettings) -> Unit, onOpenApps: () -> Unit, onClearStats: () -> Unit) {
    var dialog by rememberSaveable { mutableStateOf<Dialog?>(null) }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(ScreenPadding).padding(bottom = 24.dp)) {
        ScreenTitle(R.string.tab_settings)
        SectionTitle(R.string.settings_protection)
        Panel {
            LinkRow(
                stringResource(R.string.settings_apps),
                if (settings.excludedApps.isEmpty()) stringResource(R.string.settings_apps_none)
                else stringResource(R.string.settings_apps_count, count(settings.excludedApps.size)),
                onOpenApps,
            )
            LinkRow(stringResource(R.string.settings_dns), dnsName(settings.dns), { dialog = Dialog.DNS })
            SwitchRow(stringResource(R.string.settings_strict), stringResource(R.string.settings_strict_summary), settings.strictMode, { on -> onChange { it.copy(strictMode = on) } })
            SwitchRow(stringResource(R.string.settings_boot), stringResource(R.string.settings_boot_summary), settings.startOnBoot, { on -> onChange { it.copy(startOnBoot = on) } })
            SwitchRow(stringResource(R.string.settings_wifi), stringResource(R.string.settings_wifi_summary), settings.updateOnWifiOnly, { on -> onChange { it.copy(updateOnWifiOnly = on) } })
        }
        SectionTitle(R.string.settings_look)
        Panel {
            LinkRow(stringResource(R.string.settings_theme), stringResource(themeName(settings.theme)), { dialog = Dialog.THEME })
            LinkRow(stringResource(R.string.settings_language), languageName(currentLanguage()), { dialog = Dialog.LANGUAGE })
        }
        SectionTitle(R.string.settings_about)
        Panel {
            LinkRow(stringResource(R.string.settings_limits), null, { dialog = Dialog.LIMITS })
            LinkRow(stringResource(R.string.settings_licences), null, { dialog = Dialog.LICENCES })
            LinkRow(stringResource(R.string.settings_clear_stats), null, onClearStats)
        }
        Text(
            stringResource(R.string.settings_version, BuildConfig.VERSION_NAME), Modifier.padding(top = 16.dp),
            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
    val close = { dialog = null }
    when (dialog) {
        Dialog.DNS -> ChoiceDialog(R.string.settings_dns, DnsProvider.entries, settings.dns, { dnsName(it) }, close, note = R.string.settings_dns_note) { dns -> onChange { it.copy(dns = dns) } }
        Dialog.THEME -> ChoiceDialog(R.string.settings_theme, ThemeChoice.entries, settings.theme, { stringResource(themeName(it)) }, close) { theme -> onChange { it.copy(theme = theme) } }
        Dialog.LANGUAGE -> ChoiceDialog(R.string.settings_language, listOf("", "bn", "en"), currentLanguage(), { languageName(it) }, close) {
            AppCompatDelegate.setApplicationLocales(LocaleListCompat.forLanguageTags(it))
        }
        Dialog.LIMITS -> TextDialog(R.string.settings_limits, close) { Text(stringResource(R.string.limits_body), style = MaterialTheme.typography.bodyMedium) }
        Dialog.LICENCES -> TextDialog(R.string.settings_licences, close) { Licences() }
        null -> Unit
    }
}

@Composable
private fun dnsName(provider: DnsProvider): String = when (provider) {
    DnsProvider.NETWORK -> stringResource(R.string.dns_network)
    DnsProvider.CLOUDFLARE -> "Cloudflare · 1.1.1.1"
    DnsProvider.GOOGLE -> "Google · 8.8.8.8"
    DnsProvider.QUAD9 -> "Quad9 · 9.9.9.9"
}

private fun themeName(theme: ThemeChoice): Int = when (theme) {
    ThemeChoice.SYSTEM -> R.string.theme_system
    ThemeChoice.LIGHT -> R.string.theme_light
    ThemeChoice.DARK -> R.string.theme_dark
}

private fun currentLanguage(): String = AppCompatDelegate.getApplicationLocales()[0]?.language.orEmpty()

@Composable
private fun languageName(tag: String): String = when (tag) {
    "bn" -> "বাংলা"
    "en" -> "English"
    else -> stringResource(R.string.theme_system)
}

@Composable
private fun <T> ChoiceDialog(title: Int, options: List<T>, selected: T, name: @Composable (T) -> String, onClose: () -> Unit, note: Int? = null, onSelect: (T) -> Unit) =
    TextDialog(title, onClose) {
        if (note != null) Text(stringResource(note), style = MaterialTheme.typography.bodyMedium)
        Column(Modifier.selectableGroup()) {
            options.forEach { option ->
                Row(
                    Modifier.fillMaxWidth().selectable(option == selected, role = Role.RadioButton) { onSelect(option); onClose() }.heightIn(min = 48.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    RadioButton(option == selected, onClick = null)
                    Text(name(option), Modifier.padding(start = 12.dp), style = MaterialTheme.typography.bodyLarge)
                }
            }
        }
    }

@Composable
private fun TextDialog(title: Int, onClose: () -> Unit, content: @Composable () -> Unit) = AlertDialog(
    onDismissRequest = onClose,
    confirmButton = { TextButton(onClose) { Text(stringResource(R.string.action_close)) } },
    title = { Text(stringResource(title), style = MaterialTheme.typography.titleLarge) },
    text = { Column(Modifier.verticalScroll(rememberScrollState())) { content() } },
)

@Composable
private fun Licences() {
    val links = LocalUriHandler.current
    val assets = LocalContext.current.assets
    var licence by rememberSaveable { mutableStateOf<String?>(null) }
    ListId.entries.distinctBy { it.source }.forEach { list ->
        LinkRow(stringResource(list.title), list.source, { links.openUri(list.homepage) })
    }
    // Full texts of the licences of what is packed inside the app itself.
    assets.list("licenses").orEmpty().forEach { file ->
        LinkRow(file.removeSuffix(".txt").replace('_', ' '), null, { licence = if (licence == file) null else file })
        if (licence == file) {
            Text(
                assets.open("licenses/$file").reader().use { it.readText() },
                Modifier.padding(horizontal = 16.dp), style = MaterialTheme.typography.bodySmall,
            )
        }
    }
}
