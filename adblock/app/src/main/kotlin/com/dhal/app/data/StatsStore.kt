package com.dhal.app.data

import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import java.io.File
import java.time.Clock
import java.time.Instant
import java.time.LocalDate

@Serializable
data class DayCount(val total: Int = 0, val blocked: Int = 0)

data class LogEntry(val id: Long, val time: Long, val domain: String, val blocked: Boolean)

data class StatsSnapshot(
    /** The last seven days, oldest first; always seven entries. */
    val week: List<Pair<LocalDate, DayCount>>,
    val topBlocked: List<Pair<String, Int>>,
    /** Newest first. Held in memory only: the list of sites a person visits is never written to disk. */
    val recent: List<LogEntry>,
) {
    val today: DayCount get() = week.last().second
}

/** Counts queries. Thread-safe; [record] is called from the tunnel's threads. */
class StatsStore(private val file: File, private val clock: Clock = Clock.systemDefaultZone()) {
    @Serializable
    private data class Saved(val days: Map<Long, DayCount> = emptyMap(), val topBlocked: Map<String, Int> = emptyMap())

    private val days = HashMap<Long, DayCount>()
    private val top = HashMap<String, Int>()
    private val recent = ArrayDeque<LogEntry>()
    private val lastSeen = object : LinkedHashMap<String, Long>(64, 0.75f, true) {
        override fun removeEldestEntry(eldest: Map.Entry<String, Long>) = size > 256
    }
    private var version = 0L
    private var savedVersion = 0L
    private var nextId = 0L

    init {
        runCatching { Json.decodeFromString(Saved.serializer(), file.readText()) }.onSuccess {
            days.putAll(it.days)
            top.putAll(it.topBlocked)
        }
    }

    @Synchronized
    fun record(domain: String, blocked: Boolean) {
        val now = clock.millis()
        // One connection asks for IPv4, IPv6 and HTTPS records almost at once; count that as one request.
        val previous = lastSeen.put(domain, now)
        if (previous != null && now - previous < MERGE_WINDOW_MS) return

        val day = today().toEpochDay()
        val count = days[day] ?: DayCount()
        days[day] = DayCount(count.total + 1, count.blocked + if (blocked) 1 else 0)
        if (blocked) {
            top[domain] = (top[domain] ?: 0) + 1
            if (top.size > MAX_TOP) top.entries.sortedBy { it.value }.take(MAX_TOP / 2).forEach { top.remove(it.key) }
        }
        recent.addFirst(LogEntry(nextId++, now, domain, blocked))
        if (recent.size > MAX_RECENT) recent.removeLast()
        version++
    }

    @Synchronized
    fun snapshot(): StatsSnapshot {
        val today = today()
        return StatsSnapshot(
            week = (6L downTo 0L).map { today.minusDays(it) }.map { it to (days[it.toEpochDay()] ?: DayCount()) },
            topBlocked = top.entries.sortedByDescending { it.value }.take(5).map { it.key to it.value },
            recent = recent.toList(),
        )
    }

    @Synchronized
    fun clear() {
        days.clear()
        top.clear()
        recent.clear()
        lastSeen.clear()
        version++
    }

    /** Current numbers now and again whenever they change, at most once a second. Stops when not collected. */
    fun updates(): Flow<StatsSnapshot> = flow {
        var seen = -1L
        var day: LocalDate? = null
        while (true) {
            val v = synchronized(this@StatsStore) { version }
            if (v != seen || day != today()) {
                seen = v
                day = today()
                emit(snapshot())
            }
            delay(1000)
        }
    }

    /** Writes the counters if they changed. Does file work: call off the main thread. */
    fun save() {
        val (saved, v) = synchronized(this) {
            if (version == savedVersion) return
            val oldest = today().toEpochDay() - KEEP_DAYS
            days.keys.removeAll { it < oldest }
            Saved(days.toMap(), top.toMap()) to version
        }
        val temp = File(file.path + ".tmp")
        temp.writeText(Json.encodeToString(Saved.serializer(), saved))
        if (temp.renameTo(file)) synchronized(this) { savedVersion = v }
    }

    private fun today(): LocalDate = Instant.ofEpochMilli(clock.millis()).atZone(clock.zone).toLocalDate()

    private companion object {
        const val MERGE_WINDOW_MS = 2000L
        const val MAX_RECENT = 500
        const val MAX_TOP = 2000
        const val KEEP_DAYS = 30
    }
}
