package com.dhal.app.data

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.time.Clock
import java.time.Duration
import java.time.Instant
import java.time.ZoneId

class StatsStoreTest {
    @get:Rule val folder = TemporaryFolder()
    private var now = Instant.parse("2026-12-24T17:50:00Z") // 23:50 in Dhaka
    private val clock = object : Clock() {
        override fun instant() = now
        override fun getZone(): ZoneId = ZoneId.of("Asia/Dhaka")
        override fun withZone(zone: ZoneId) = this
    }
    private val file by lazy { folder.root.resolve("stats.json") }

    @Test fun `the lookups of one connection count once`() {
        val stats = StatsStore(file, clock)
        repeat(3) { stats.record("ads.com", true) }
        stats.record("example.org", false)
        assertEquals(DayCount(total = 2, blocked = 1), stats.snapshot().today)
        now += Duration.ofSeconds(3)
        stats.record("ads.com", true)
        assertEquals(DayCount(total = 3, blocked = 2), stats.snapshot().today)
        assertEquals(listOf("ads.com" to 2), stats.snapshot().topBlocked)
    }

    @Test fun `days change at local midnight and the week keeps its order`() {
        val stats = StatsStore(file, clock)
        stats.record("ads.com", true)
        now += Duration.ofMinutes(20)
        stats.record("ads.com", true)
        stats.record("b.com", false)
        val week = stats.snapshot().week
        assertEquals(7, week.size)
        assertEquals(listOf(DayCount(1, 1), DayCount(2, 1)), week.takeLast(2).map { it.second })
        assertEquals("2026-12-25", week.last().first.toString())
    }

    @Test fun `counters survive a restart but visited names do not`() {
        StatsStore(file, clock).apply { record("ads.com", true); record("private.example", false); save() }
        val restored = StatsStore(file, clock).snapshot()
        assertEquals(DayCount(2, 1), restored.today)
        assertEquals(emptyList<LogEntry>(), restored.recent)
        assertFalse("allowed names must not reach the disk", "private.example" in file.readText())
    }

    @Test fun `a damaged file starts from zero`() {
        file.writeText("{broken")
        assertEquals(DayCount(), StatsStore(file, clock).snapshot().today)
    }

    @Test fun `the log is limited`() {
        val stats = StatsStore(file, clock)
        repeat(700) { stats.record("site$it.com", false) }
        assertEquals(500, stats.snapshot().recent.size)
        assertEquals("site699.com", stats.snapshot().recent.first().domain)
    }
}
