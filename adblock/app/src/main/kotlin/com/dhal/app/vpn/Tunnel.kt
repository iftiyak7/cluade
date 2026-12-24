package com.dhal.app.vpn

import android.os.ParcelFileDescriptor
import android.system.ErrnoException
import android.system.Os
import android.system.OsConstants
import android.system.StructPollfd
import android.util.Log
import com.dhal.app.dns.DnsEngine
import java.io.FileDescriptor
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.ThreadPoolExecutor
import java.util.concurrent.TimeUnit
import kotlin.concurrent.thread

/** Pumps packets between the VPN interface and the [DnsEngine] until [close] is called. */
class Tunnel(private val device: ParcelFileDescriptor, private val engine: DnsEngine, private val onFailure: () -> Unit) {
    private val wake: Array<FileDescriptor> = Os.pipe()

    @Volatile private var closed = false

    // Queries waiting for a DNS server. Threads disappear when idle; when the network is dead and the queue is full,
    // new queries are dropped and the asking app retries, exactly as with any lost datagram.
    private val workers = ThreadPoolExecutor(
        32, 32, 15, TimeUnit.SECONDS, LinkedBlockingQueue(256),
        { task -> Thread(task, "dhal-dns") }, ThreadPoolExecutor.DiscardPolicy(),
    ).apply { allowCoreThreadTimeOut(true) }

    private val reader = thread(name = "dhal-tunnel") {
        try {
            pump()
        } catch (e: ErrnoException) {
            if (!closed) {
                Log.e(TAG, "Tunnel failed", e)
                onFailure()
            }
        } finally {
            workers.shutdownNow()
            runCatching { device.close() }
            runCatching { Os.close(wake[0]) }
        }
    }

    private fun pump() {
        val fd = device.fileDescriptor
        val buffer = ByteArray(MAX_PACKET)
        val tunnel = StructPollfd().apply { this.fd = fd; events = OsConstants.POLLIN.toShort() }
        val stop = StructPollfd().apply { this.fd = wake[0]; events = (OsConstants.POLLIN or OsConstants.POLLHUP).toShort() }
        while (!closed) {
            try {
                Os.poll(arrayOf(tunnel, stop), -1)
            } catch (e: ErrnoException) {
                if (e.errno == OsConstants.EINTR) continue
                throw e
            }
            if (stop.revents.toInt() != 0) return
            if (tunnel.revents.toInt() == 0) continue
            val length = try {
                Os.read(fd, buffer, 0, buffer.size)
            } catch (e: ErrnoException) {
                if (e.errno == OsConstants.EAGAIN || e.errno == OsConstants.EINTR) continue
                throw e
            }
            when (val result = engine.handle(buffer, length)) {
                DnsEngine.Result.Drop -> Unit
                is DnsEngine.Result.Reply -> write(result.packet)
                is DnsEngine.Result.Forward -> workers.execute { write(result.finish()) }
            }
        }
    }

    private fun write(packet: ByteArray) {
        if (closed) return
        try {
            Os.write(device.fileDescriptor, packet, 0, packet.size)
        } catch (e: ErrnoException) {
            // The interface is being replaced or its queue is full; the app asks again.
            if (!closed) Log.w(TAG, "Reply dropped: ${e.message}")
        }
    }

    fun close() {
        if (closed) return
        closed = true
        runCatching { Os.close(wake[1]) } // Hang-up on the pipe wakes the reader, which then cleans up.
        if (Thread.currentThread() !== reader) reader.join(1000)
    }

    private companion object {
        const val TAG = "DhalTunnel"
        const val MAX_PACKET = 32 * 1024
    }
}
