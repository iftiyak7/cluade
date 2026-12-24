package com.dhal.app.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Block
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material3.Button
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.dhal.app.R
import com.dhal.app.data.AppSettings
import com.dhal.app.filter.Domains
import com.dhal.app.lists.ListId

@Composable
fun ListsScreen(
    settings: AppSettings,
    updating: Boolean,
    onToggle: (ListId, Boolean) -> Unit,
    onUpdate: () -> Unit,
    onRule: (domain: String, blocked: Boolean?) -> Unit,
) {
    val rules = (settings.blockedDomains.map { it to true } + settings.allowedDomains.map { it to false }).sortedBy { it.first }
    LazyColumn(Modifier.fillMaxSize().padding(ScreenPadding)) {
        item {
            ScreenTitle(R.string.lists_title) {
                TextButton(onUpdate, enabled = !updating) {
                    Text(stringResource(if (updating) R.string.lists_updating else R.string.lists_update))
                }
            }
            Panel(Modifier.padding(top = 4.dp)) {
                ListId.entries.forEachIndexed { i, id ->
                    if (i > 0) HorizontalDivider(Modifier.padding(horizontal = 16.dp), color = MaterialTheme.colorScheme.outlineVariant)
                    val summary = stringResource(id.summary)
                    val enabled = id in settings.enabledLists
                    val status = if (enabled) "\n" + listStatus(id, settings) else ""
                    SwitchRow(stringResource(id.title), summary + status, enabled, { onToggle(id, it) })
                }
            }
            SectionTitle(R.string.rules_title)
            AddRule(onRule)
            if (rules.isEmpty()) {
                Text(
                    stringResource(R.string.rules_empty), Modifier.padding(vertical = 12.dp),
                    style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
        items(rules, key = { it.first }) { (domain, blocked) ->
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                Icon(
                    if (blocked) Icons.Rounded.Block else Icons.Rounded.Check,
                    stringResource(if (blocked) R.string.filter_blocked else R.string.filter_allowed), Modifier.size(20.dp),
                    tint = if (blocked) MaterialTheme.colorScheme.tertiary else MaterialTheme.colorScheme.outline,
                )
                Text(domain, Modifier.weight(1f), style = MaterialTheme.typography.bodyLarge, maxLines = 1, overflow = TextOverflow.MiddleEllipsis)
                IconButton({ onRule(domain, null) }) { Icon(Icons.Rounded.Close, stringResource(R.string.action_delete)) }
            }
        }
    }
}

@Composable
private fun listStatus(id: ListId, settings: AppSettings): String {
    val info = settings.listInfo[id]
    return when {
        info != null -> stringResource(R.string.lists_entries, count(info.entries), formatAgo(info.updatedAt))
        id == ListId.ADS -> stringResource(R.string.lists_bundled)
        else -> stringResource(R.string.lists_not_downloaded)
    }
}

@Composable
private fun AddRule(onRule: (String, Boolean?) -> Unit) {
    var text by rememberSaveable { mutableStateOf("") }
    var invalid by rememberSaveable { mutableStateOf(false) }
    fun add(blocked: Boolean) {
        val domain = Domains.normalize(text)
        invalid = domain == null
        if (domain != null) {
            onRule(domain, blocked)
            text = ""
        }
    }
    Column {
        OutlinedTextField(
            text, { text = it; invalid = false }, Modifier.fillMaxWidth(), singleLine = true, shape = MaterialTheme.shapes.medium,
            placeholder = { Text(stringResource(R.string.rules_add_hint)) },
            isError = invalid,
            supportingText = if (invalid) { { Text(stringResource(R.string.rules_invalid)) } } else null,
            keyboardOptions = KeyboardOptions(KeyboardCapitalization.None, autoCorrectEnabled = false, keyboardType = KeyboardType.Uri),
        )
        Row(Modifier.padding(vertical = 8.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Button({ add(true) }, enabled = text.isNotBlank()) { Text(stringResource(R.string.action_block)) }
            OutlinedButton({ add(false) }, enabled = text.isNotBlank()) { Text(stringResource(R.string.action_allow)) }
        }
    }
}
