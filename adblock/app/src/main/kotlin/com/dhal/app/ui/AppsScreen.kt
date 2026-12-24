package com.dhal.app.ui

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.core.graphics.drawable.toBitmap
import com.dhal.app.R
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private class AppRow(val packageName: String, val name: String)

@Composable
fun AppsScreen(excluded: Set<String>, onToggle: (packageName: String, excluded: Boolean) -> Unit, onBack: () -> Unit) {
    val context = LocalContext.current
    var query by rememberSaveable { mutableStateOf("") }
    // The order is fixed while the screen is open so rows do not jump away under the finger.
    val excludedAtStart = remember { excluded }
    val apps by produceState(emptyList<AppRow>()) {
        value = withContext(Dispatchers.IO) { installedApps(context).sortedWith(compareBy({ it.packageName !in excludedAtStart }, { it.name.lowercase() })) }
    }
    LazyColumn(Modifier.fillMaxSize().padding(ScreenPadding)) {
        item {
            IconButton(onBack, Modifier.padding(top = 8.dp)) { Icon(Icons.AutoMirrored.Rounded.ArrowBack, stringResource(R.string.action_back)) }
            ScreenTitle(R.string.settings_apps)
            Text(stringResource(R.string.apps_note), style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            SearchField(query, { query = it }, R.string.apps_search, Modifier.padding(vertical = 12.dp))
        }
        items(apps.filter { query.isBlank() || it.name.contains(query.trim(), ignoreCase = true) }, key = { it.packageName }) { app ->
            SwitchRow(app.name, null, app.packageName in excluded, { onToggle(app.packageName, it) }) { AppIcon(app.packageName) }
        }
    }
}

@Composable
private fun AppIcon(packageName: String) {
    val context = LocalContext.current
    val icon by produceState<ImageBitmap?>(null, packageName) {
        value = withContext(Dispatchers.IO) {
            runCatching { context.packageManager.getApplicationIcon(packageName).toBitmap(96, 96).asImageBitmap() }.getOrNull()
        }
    }
    val size = Modifier.size(40.dp)
    icon?.let { Image(it, contentDescription = null, size) } ?: androidx.compose.foundation.layout.Spacer(size)
}

private fun installedApps(context: Context): List<AppRow> {
    val packages: PackageManager = context.packageManager
    val launcher = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
    return packages.queryIntentActivities(launcher, 0)
        .filter { it.activityInfo.packageName != context.packageName }
        .distinctBy { it.activityInfo.packageName }
        .map { AppRow(it.activityInfo.packageName, it.activityInfo.applicationInfo.loadLabel(packages).toString()) }
}
