package com.dhal.app.lists

import android.content.res.AssetManager
import android.util.Log
import com.dhal.app.data.ListInfo
import com.dhal.app.data.SettingsStore
import com.dhal.app.filter.BlocklistParser
import com.dhal.app.filter.DomainSet
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import java.io.File
import java.io.IOException
import java.io.Reader
import kotlin.coroutines.coroutineContext

/** Downloads blocklists, keeps them on disk and compiles the enabled ones into one [DomainSet]. */
class ListRepository(
    private val directory: File,
    private val assets: AssetManager,
    private val settings: SettingsStore,
    private val downloader: Downloader,
    scope: CoroutineScope,
) {
    private val _domains = MutableStateFlow(DomainSet.EMPTY)
    val domains: StateFlow<DomainSet> = _domains.asStateFlow()

    private val _updating = MutableStateFlow(false)
    val updating: StateFlow<Boolean> = _updating.asStateFlow()

    private val updateLock = Mutex()

    init {
        scope.launch(Dispatchers.IO) {
            settings.data
                .map { s -> s.enabledLists.filter { it.isDomainList }.sorted().associateWith { s.listInfo[it]?.updatedAt } }
                .distinctUntilChanged()
                .collectLatest { _domains.value = load(it) }
        }
    }

    /** Downloads [ids] again. Returns the lists that failed; those keep their previous content. */
    suspend fun update(ids: Collection<ListId>): Set<ListId> = updateLock.withLock {
        _updating.value = true
        try {
            withContext(Dispatchers.IO) { ids.filterNotTo(HashSet()) { updateOne(it) } }
        } finally {
            _updating.value = false
        }
    }

    private suspend fun updateOne(id: ListId): Boolean = try {
        directory.mkdirs()
        val known = settings.current().listInfo[id]
        val files = files(id)
        val temps = files.map { File(it.path + ".tmp") }
        val etags = id.urls.mapIndexed { i, url ->
            downloader.fetch(url, temps[i], known?.etags?.getOrNull(i)?.takeIf { files[i].exists() })
        }
        if (temps.all { !it.exists() }) {
            true // Every file is unchanged on the server.
        } else {
            val current = files.mapIndexed { i, f -> if (temps[i].exists()) temps[i] else f }
            val entries = current.sumOf { file -> file.reader().use { count(id, it) } }
            if (entries < id.minEntries) throw IOException("only $entries entries")
            temps.forEachIndexed { i, t -> if (t.exists() && !t.renameTo(files[i])) throw IOException("cannot replace ${files[i]}") }
            settings.update {
                it.copy(listInfo = it.listInfo + (id to ListInfo(entries, System.currentTimeMillis(), etags)))
            }
            true
        }
    } catch (e: IOException) {
        Log.w(TAG, "Updating $id failed: ${e.message}")
        files(id).forEach { File(it.path + ".tmp").delete() }
        false
    }

    private fun count(id: ListId, reader: Reader): Int =
        if (id.isDomainList) BlocklistParser.parse(reader) {}
        else reader.buffered().useLines { lines -> lines.count { it.isNotBlank() && it[0] != '!' && it[0] != '<' } }

    /** Files holding the downloaded content of [id]; they may not exist yet. */
    fun files(id: ListId): List<File> = id.urls.indices.map { File(directory, "${id.name.lowercase()}_$it.txt") }

    private suspend fun load(enabled: Map<ListId, Long?>): DomainSet {
        val key = enabled.entries.joinToString("\n", prefix = "v1\n") { "${it.key}=${it.value}" }
        val compiled = File(directory, "compiled.bin")
        val keyFile = File(directory, "compiled.key")
        if (runCatching { keyFile.readText() }.getOrNull() == key) {
            runCatching { compiled.inputStream().use(DomainSet::readFrom) }
                .onSuccess { return it }
                .onFailure { Log.w(TAG, "Compiled blocklist unreadable, rebuilding", it) }
        }
        val builder = DomainSet.Builder(expected = 300_000)
        for (id in enabled.keys) {
            coroutineContext.ensureActive()
            open(id)?.use { BlocklistParser.parse(it, builder::add) }
        }
        val set = builder.build()
        try {
            directory.mkdirs()
            keyFile.delete()
            compiled.outputStream().use(set::writeTo)
            keyFile.writeText(key)
        } catch (e: IOException) {
            Log.w(TAG, "Could not cache the compiled blocklist", e) // Only costs time at the next start.
        }
        return set
    }

    private fun open(id: ListId): Reader? {
        val file = files(id).single()
        return when {
            file.exists() -> file.reader()
            id == ListId.ADS -> assets.open(BUNDLED_ADS).reader()
            else -> null // Enabled but not downloaded yet.
        }
    }

    companion object {
        private const val TAG = "DhalLists"
        const val BUNDLED_ADS = "blocklist_ads.txt"
    }
}
