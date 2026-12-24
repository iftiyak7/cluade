package com.dhal.app.data

import android.content.Context
import androidx.datastore.core.CorruptionException
import androidx.datastore.core.DataStore
import androidx.datastore.core.DataStoreFactory
import androidx.datastore.core.Serializer
import androidx.datastore.core.handlers.ReplaceFileCorruptionHandler
import androidx.datastore.dataStoreFile
import com.dhal.app.lists.ListId
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.serialization.Serializable
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json
import java.io.InputStream
import java.io.OutputStream

@Serializable
data class AppSettings(
    /** The person switched protection on; used to restore it after a restart. */
    val protectionWanted: Boolean = false,
    val startOnBoot: Boolean = true,
    val strictMode: Boolean = false,
    val dns: DnsProvider = DnsProvider.NETWORK,
    val theme: ThemeChoice = ThemeChoice.SYSTEM,
    val updateOnWifiOnly: Boolean = true,
    val enabledLists: Set<ListId> = ListId.entries.filter { it.enabledByDefault }.toSet(),
    val listInfo: Map<ListId, ListInfo> = emptyMap(),
    val blockedDomains: Set<String> = emptySet(),
    val allowedDomains: Set<String> = emptySet(),
    val excludedApps: Set<String> = emptySet(),
    /** Sites (registrable domains) where the built-in browser does not filter. */
    val unfilteredSites: Set<String> = emptySet(),
)

@Serializable
data class ListInfo(val entries: Int, val updatedAt: Long, val etags: List<String?> = emptyList())

enum class ThemeChoice { SYSTEM, LIGHT, DARK }

enum class DnsProvider(val addresses: List<String>) {
    NETWORK(emptyList()),
    CLOUDFLARE(listOf("1.1.1.1", "1.0.0.1")),
    GOOGLE(listOf("8.8.8.8", "8.8.4.4")),
    QUAD9(listOf("9.9.9.9", "149.112.112.112")),
}

class SettingsStore(context: Context, scope: CoroutineScope) {
    private val store: DataStore<AppSettings> = DataStoreFactory.create(
        serializer = JsonSettings,
        corruptionHandler = ReplaceFileCorruptionHandler { AppSettings() },
        scope = scope,
        produceFile = { context.dataStoreFile("settings.json") },
    )

    val data: Flow<AppSettings> = store.data
    suspend fun current(): AppSettings = store.data.first()
    suspend fun update(change: (AppSettings) -> AppSettings): AppSettings = store.updateData { change(it) }

    /** Adds a rule for [domain]; a domain is only ever in one of the two sets. */
    suspend fun setRule(domain: String, blocked: Boolean?) = update {
        it.copy(
            blockedDomains = if (blocked == true) it.blockedDomains + domain else it.blockedDomains - domain,
            allowedDomains = if (blocked == false) it.allowedDomains + domain else it.allowedDomains - domain,
        )
    }

    private object JsonSettings : Serializer<AppSettings> {
        private val json = Json { ignoreUnknownKeys = true; coerceInputValues = true }
        override val defaultValue = AppSettings()
        override suspend fun readFrom(input: InputStream): AppSettings = try {
            json.decodeFromString(AppSettings.serializer(), input.readBytes().decodeToString())
        } catch (e: SerializationException) {
            throw CorruptionException("settings unreadable", e)
        }
        override suspend fun writeTo(t: AppSettings, output: OutputStream) =
            output.write(json.encodeToString(AppSettings.serializer(), t).encodeToByteArray())
    }
}
