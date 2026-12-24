package com.dhal.app.lists

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import com.dhal.app.data.SettingsStore
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeout
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.io.IOException

@RunWith(RobolectricTestRunner::class)
@Config(application = android.app.Application::class)
class ListRepositoryTest {
    @get:Rule val folder = TemporaryFolder()
    private val context: Context = ApplicationProvider.getApplicationContext()
    private val scope = CoroutineScope(Dispatchers.Default + Job())
    private val settings = SettingsStore(context, scope)
    private var server: (etag: String?) -> Pair<String, String>? = { throw IOException("offline") }
    private val repository by lazy {
        ListRepository(folder.root, context.assets, settings, { _, target, etag ->
            server(etag)?.let { (content, newTag) -> target.writeText(content); newTag } ?: etag
        }, scope)
    }

    @After fun stop() = scope.cancel()

    private fun list(count: Int, vararg extra: String) = (1..count).joinToString("\n") { "d$it.test" } + "\n" + extra.joinToString("\n")
    private suspend fun waitFor(domain: String, blocked: Boolean) = withTimeout(20_000) { repository.domains.first { it.size > 0 && it.matches(domain) == blocked } }

    @Test fun `works from the bundled list before anything was downloaded`(): Unit = runBlocking {
        waitFor("doubleclick.net", true)
    }

    @Test fun `a download replaces the list and an unchanged one is kept`(): Unit = runBlocking {
        server = { list(45_000, "fresh.example") to "v1" }
        assertEquals(emptySet<ListId>(), repository.update(listOf(ListId.ADS)))
        waitFor("www.fresh.example", true)
        assertEquals(45_001, settings.current().listInfo.getValue(ListId.ADS).entries)

        var sent: String? = null
        server = { sent = it; null }
        assertEquals(emptySet<ListId>(), repository.update(listOf(ListId.ADS)))
        assertEquals("v1", sent)
        assertTrue(repository.domains.value.matches("fresh.example"))
    }

    @Test fun `a login page or a lost connection does not damage the list`(): Unit = runBlocking {
        server = { list(45_000, "good.example") to "v1" }
        repository.update(listOf(ListId.ADS))
        server = { "<html>Log in to the Wi-Fi</html>" to "v2" }
        assertEquals(setOf(ListId.ADS), repository.update(listOf(ListId.ADS)))
        server = { throw IOException("offline") }
        assertEquals(setOf(ListId.ADS), repository.update(listOf(ListId.ADS)))
        waitFor("good.example", true)
        assertEquals("v1", settings.current().listInfo.getValue(ListId.ADS).etags.single())
        assertFalse(folder.root.listFiles()!!.any { it.name.endsWith(".tmp") })
    }

    @Test fun `switching a list off stops using it`(): Unit = runBlocking {
        server = { list(15_000, "casino.example") to "v1" }
        repository.update(listOf(ListId.BETTING))
        waitFor("doubleclick.net", true)
        assertFalse(repository.domains.value.matches("casino.example"))
        settings.update { it.copy(enabledLists = it.enabledLists + ListId.BETTING) }
        waitFor("casino.example", true)
        settings.update { it.copy(enabledLists = it.enabledLists - ListId.BETTING) }
        waitFor("casino.example", false)
    }
}
