package com.dhal.app.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Block
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.dhal.app.R
import com.dhal.app.data.AppSettings
import com.dhal.app.data.LogEntry

private enum class LogFilter(val label: Int) { ALL(R.string.filter_all), BLOCKED(R.string.filter_blocked), ALLOWED(R.string.filter_allowed) }

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ActivityScreen(entries: List<LogEntry>, settings: AppSettings, onRule: (domain: String, blocked: Boolean?) -> Unit) {
    var filter by rememberSaveable { mutableStateOf(LogFilter.ALL) }
    var query by rememberSaveable { mutableStateOf("") }
    var open by rememberSaveable { mutableStateOf<String?>(null) }
    val shown = remember(entries, filter, query) {
        entries.filter { e ->
            (filter == LogFilter.ALL || e.blocked == (filter == LogFilter.BLOCKED)) && (query.isBlank() || query.trim().lowercase() in e.domain)
        }
    }
    LazyColumn(Modifier.fillMaxSize().padding(ScreenPadding)) {
        item {
            ScreenTitle(R.string.tab_activity)
            Text(stringResource(R.string.activity_note), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            SearchField(query, { query = it }, R.string.activity_search, Modifier.padding(top = 12.dp))
            SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth().padding(vertical = 12.dp)) {
                LogFilter.entries.forEachIndexed { i, f ->
                    SegmentedButton(filter == f, { filter = f }, SegmentedButtonDefaults.itemShape(i, LogFilter.entries.size)) {
                        Text(stringResource(f.label), maxLines = 1)
                    }
                }
            }
            if (shown.isEmpty()) {
                Text(
                    stringResource(if (entries.isEmpty()) R.string.activity_empty else R.string.activity_no_match),
                    Modifier.padding(vertical = 32.dp), style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
        items(shown, key = { it.id }) { LogRow(it) { open = it.domain } }
    }
    open?.let { domain ->
        ModalBottomSheet({ open = null }) {
            RuleSheet(domain, settings) { rule -> onRule(domain, rule); open = null }
        }
    }
}

@Composable
private fun LogRow(entry: LogEntry, onClick: () -> Unit) {
    val context = LocalContext.current
    Row(
        Modifier.fillMaxWidth().clickable(onClick = onClick).heightIn(min = 52.dp).padding(vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Icon(
            if (entry.blocked) Icons.Rounded.Block else Icons.Rounded.Check,
            stringResource(if (entry.blocked) R.string.filter_blocked else R.string.filter_allowed),
            Modifier.size(20.dp),
            tint = if (entry.blocked) MaterialTheme.colorScheme.tertiary else MaterialTheme.colorScheme.outline,
        )
        Text(entry.domain, Modifier.weight(1f), style = MaterialTheme.typography.bodyMedium, maxLines = 1, overflow = TextOverflow.MiddleEllipsis)
        Text(formatTime(context, entry.time), style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun RuleSheet(domain: String, settings: AppSettings, onRule: (Boolean?) -> Unit) {
    val rule = when (domain) {
        in settings.blockedDomains -> true
        in settings.allowedDomains -> false
        else -> null
    }
    Column(Modifier.fillMaxWidth().padding(horizontal = 24.dp).padding(bottom = 24.dp).navigationBarsPadding(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text(domain, style = MaterialTheme.typography.titleLarge)
        Text(
            if (rule == null) stringResource(R.string.rule_scope, domain)
            else stringResource(if (rule) R.string.rule_blocked_by_you else R.string.rule_allowed_by_you),
            style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        if (rule != false) Button({ onRule(false) }, Modifier.fillMaxWidth()) { Text(stringResource(R.string.rule_allow)) }
        if (rule != true) {
            if (rule == null) OutlinedButton({ onRule(true) }, Modifier.fillMaxWidth()) { Text(stringResource(R.string.rule_block)) }
            else Button({ onRule(true) }, Modifier.fillMaxWidth()) { Text(stringResource(R.string.rule_block)) }
        }
        if (rule != null) OutlinedButton({ onRule(null) }, Modifier.fillMaxWidth()) { Text(stringResource(R.string.rule_remove)) }
    }
}
