package com.dhal.app.lists

import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

fun interface Downloader {
    /**
     * Downloads [url] into [target] and returns its ETag. If the server says the content still matches [etag],
     * [target] is not created and [etag] is returned.
     */
    @Throws(IOException::class)
    fun fetch(url: String, target: File, etag: String?): String?
}

object HttpDownloader : Downloader {
    private const val MAX_BYTES = 40L * 1024 * 1024

    override fun fetch(url: String, target: File, etag: String?): String? {
        target.delete()
        val connection = URL(url).openConnection() as HttpURLConnection
        try {
            connection.connectTimeout = 15_000
            connection.readTimeout = 30_000
            if (etag != null) connection.setRequestProperty("If-None-Match", etag)
            when (val status = connection.responseCode) {
                HttpURLConnection.HTTP_NOT_MODIFIED -> return etag
                HttpURLConnection.HTTP_OK -> Unit
                else -> throw IOException("HTTP $status")
            }
            connection.inputStream.use { input ->
                target.outputStream().use { output ->
                    val buffer = ByteArray(64 * 1024)
                    var total = 0L
                    while (true) {
                        val n = input.read(buffer)
                        if (n < 0) break
                        total += n
                        if (total > MAX_BYTES) throw IOException("file too large")
                        output.write(buffer, 0, n)
                    }
                }
            }
            return connection.getHeaderField("ETag")
        } finally {
            connection.disconnect()
        }
    }
}
