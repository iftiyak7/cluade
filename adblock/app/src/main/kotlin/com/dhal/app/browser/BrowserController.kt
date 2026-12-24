package com.dhal.app.browser

import android.annotation.SuppressLint
import android.app.Activity
import android.app.DownloadManager
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.Message
import android.view.View
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.ServiceWorkerClient
import android.webkit.ServiceWorkerController
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebStorage
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.net.toUri
import androidx.webkit.WebSettingsCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import com.dhal.app.filter.Domains
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeoutOrNull
import java.io.ByteArrayInputStream
import java.util.Locale
import java.util.UUID
import java.util.concurrent.atomic.AtomicInteger

/** Gives the injected script its style sheet. The script hides this object from the page before the page runs. */
class CssBridge(private val styleSheet: (String) -> String?) {
    @JavascriptInterface
    fun styleSheet(url: String): String? = styleSheet.invoke(url)
}

/** Owns the browser's single WebView and exposes what the screen shows. Use from the main thread. */
@Stable
// REQUESTED_WITH_HEADER_ALLOW_LIST is marked library-only, but WebView only honours the setting after this check.
@SuppressLint("SetJavaScriptEnabled", "RestrictedApi")
class BrowserController(
    private val activity: Activity,
    private val filter: StateFlow<WebFilter?>,
    /** The page's process died and this controller can no longer be used. */
    private val onCrashed: () -> Unit,
) {
    var url by mutableStateOf<String?>(null)
        private set
    var progress by mutableFloatStateOf(1f)
        private set
    var canGoBack by mutableStateOf(false)
        private set
    var canGoForward by mutableStateOf(false)
        private set
    var blockedOnPage by mutableIntStateOf(0)
        private set

    /** An address that was not opened because it leads to an advertising domain. */
    var refusedLink by mutableStateOf<String?>(null)
    var fullscreenView by mutableStateOf<View?>(null)
        private set
    var fileRequest by mutableStateOf<FileRequest?>(null)
        private set

    class FileRequest(val intent: Intent, val result: (Int, Intent?) -> Unit)

    private var leaveFullscreen: WebChromeClient.CustomViewCallback? = null
    private val blockedCounter = AtomicInteger()

    /** Address of the page being shown or opened; read from WebView's network threads. */
    @Volatile private var page: Uri = Uri.EMPTY

    private val bridgeName = "b" + UUID.randomUUID().toString().replace("-", "")
    private val pageScript = activity.assets.open("page_script.js").reader().use { it.readText() }.replace("__BRIDGE__", bridgeName)
    private val scriptRunsAtStart = WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)

    val webView: WebView = WebView(activity).apply {
        settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            loadWithOverviewMode = true
            useWideViewPort = true
            builtInZoomControls = true
            displayZoomControls = false
            allowFileAccess = false
            allowContentAccess = false
            mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
            // Needed to see where a pop-up wants to go before anything opens.
            setSupportMultipleWindows(true)
            javaScriptCanOpenWindowsAutomatically = false
            // This is a browser, not a page embedded in some app; many sites limit the latter.
            userAgentString = userAgentString.replace("; wv)", ")").replace("Version/4.0 ", "")
        }
        // Do not tell every site which app this is.
        if (WebViewFeature.isFeatureSupported(WebViewFeature.REQUESTED_WITH_HEADER_ALLOW_LIST)) {
            WebSettingsCompat.setRequestedWithHeaderOriginAllowList(settings, emptySet())
        }
        CookieManager.getInstance().setAcceptThirdPartyCookies(this, false)
        addJavascriptInterface(CssBridge(::styleSheetFor), bridgeName)
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) WebViewCompat.addDocumentStartJavaScript(this, pageScript, setOf("*"))
        webViewClient = PageClient()
        webChromeClient = ChromeClient()
        setDownloadListener { url, userAgent, disposition, mimeType, _ -> download(url, userAgent, disposition, mimeType) }
    }

    init {
        // Requests made by service workers do not go through WebViewClient.
        ServiceWorkerController.getInstance().setServiceWorkerClient(object : ServiceWorkerClient() {
            override fun shouldInterceptRequest(request: WebResourceRequest) = intercept(request)
        })
    }

    fun open(address: String) {
        refusedLink = null
        url = address
        webView.loadUrl(address)
    }

    fun back() = webView.goBack()
    fun forward() = webView.goForward()
    fun reload() = webView.reload()
    fun stop() = webView.stopLoading()

    fun goHome() {
        webView.stopLoading()
        webView.loadUrl("about:blank")
        url = null
        refusedLink = null
    }

    fun exitFullscreen() = leaveFullscreen?.onCustomViewHidden() ?: Unit

    fun clearData() {
        CookieManager.getInstance().removeAllCookies(null)
        WebStorage.getInstance().deleteAllData()
        webView.clearCache(true)
        goHome()
        webView.clearHistory()
        canGoBack = false
        canGoForward = false
    }

    fun destroy() {
        fileRequest?.result?.invoke(Activity.RESULT_CANCELED, null)
        webView.destroy()
    }

    private fun currentFilter(): WebFilter? = filter.value

    private fun styleSheetFor(frameUrl: String): String? {
        val rules = currentFilter() ?: return null
        val top = page
        if (!rules.isActiveOn(top.toString(), top.host.orEmpty())) return null
        val host = frameUrl.toUri().host?.lowercase(Locale.ROOT) ?: return ""
        return rules.styleSheet(frameUrl, host)
    }

    /** Called on WebView's own threads for everything a page loads. */
    private fun intercept(request: WebResourceRequest): WebResourceResponse? {
        val target = request.url
        if (target.scheme != "http" && target.scheme != "https") return null
        if (request.isForMainFrame) {
            page = target
            // The first page after a cold start would otherwise load before the rules are ready.
            if (filter.value == null) runBlocking { withTimeoutOrNull(RULES_WAIT_MS) { filter.filterNotNull().first() } }
            return null
        }
        val rules = currentFilter() ?: return null
        val top = page
        val topHost = top.host?.lowercase(Locale.ROOT)
        val host = target.host?.lowercase(Locale.ROOT) ?: return null
        val types = guessType(target.path.orEmpty(), request.requestHeaders["Accept"])
        if (topHost != null && !rules.isActiveOn(top.toString(), topHost)) return null
        if (!rules.isBlocked(target.toString(), host, topHost, types)) return null
        blockedCounter.incrementAndGet()
        activity.runOnUiThread { blockedOnPage = blockedCounter.get() }
        return WebResourceResponse("text/plain", "utf-8", ByteArrayInputStream(ByteArray(0)))
    }

    /** Returns true if the link was dealt with here instead of being opened by the WebView. */
    private fun handleLink(target: Uri, hasGesture: Boolean): Boolean {
        val scheme = target.scheme?.lowercase(Locale.ROOT)
        if (scheme != "http" && scheme != "https") {
            // Ads like to open the Play Store or other apps by themselves; only follow such links after a tap.
            if (hasGesture) openInApp(target)
            return true
        }
        val rules = currentFilter() ?: return false
        val host = target.host?.lowercase(Locale.ROOT) ?: return false
        val top = page
        if (!rules.isActiveOn(top.toString(), top.host.orEmpty()) || !rules.isBlockedDestination(host)) return false
        refusedLink = target.toString()
        return true
    }

    private fun openInApp(target: Uri) {
        val intent = if (target.scheme == "intent") {
            val parsed = runCatching { Intent.parseUri(target.toString(), Intent.URI_INTENT_SCHEME) }.getOrNull() ?: return
            // A web page may only reach what other apps offer to browsers, never a component of its choosing.
            parsed.apply { component = null; selector = null }
        } else {
            Intent(Intent.ACTION_VIEW, target)
        }
        intent.addCategory(Intent.CATEGORY_BROWSABLE).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        try {
            activity.startActivity(intent)
        } catch (_: ActivityNotFoundException) {
            intent.getStringExtra("browser_fallback_url")?.takeIf(URLUtil::isNetworkUrl)?.let(::open)
        } catch (_: SecurityException) {
            // The link pointed at something that is not open to other apps.
        }
    }

    private fun download(url: String, userAgent: String?, disposition: String?, mimeType: String?) {
        if (!URLUtil.isNetworkUrl(url)) return
        if (Build.VERSION.SDK_INT < 29) {
            // Saving to Downloads would need a storage permission here; let another app do it.
            openInApp(url.toUri())
            return
        }
        val name = URLUtil.guessFileName(url, disposition, mimeType)
        val request = DownloadManager.Request(url.toUri())
            .setMimeType(mimeType)
            .setTitle(name)
            .addRequestHeader("User-Agent", userAgent)
            .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
            .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name)
        CookieManager.getInstance().getCookie(url)?.let { request.addRequestHeader("Cookie", it) }
        activity.getSystemService(DownloadManager::class.java).enqueue(request)
    }

    private inner class PageClient : WebViewClient() {
        override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest) = intercept(request)

        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean =
            request.isForMainFrame && handleLink(request.url, request.hasGesture())

        override fun onPageStarted(view: WebView, address: String, favicon: android.graphics.Bitmap?) {
            page = address.toUri()
            blockedCounter.set(0)
            blockedOnPage = 0
            showAddress(address)
            if (!scriptRunsAtStart) view.evaluateJavascript(pageScript, null)
        }

        override fun doUpdateVisitedHistory(view: WebView, address: String, isReload: Boolean) = showAddress(address)

        private fun showAddress(address: String) {
            url = address.takeIf { it != "about:blank" } // The blank page stands for the start screen.
            canGoBack = webView.canGoBack()
            canGoForward = webView.canGoForward()
        }

        // Without this, a crash in a page would take down the whole app, and the VPN with it.
        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            onCrashed()
            return true
        }
    }

    private inner class ChromeClient : WebChromeClient() {
        override fun onProgressChanged(view: WebView, newProgress: Int) {
            progress = newProgress / 100f
        }

        override fun onCreateWindow(view: WebView, isDialog: Boolean, isUserGesture: Boolean, resultMsg: Message): Boolean {
            if (!isUserGesture) return false
            // The only way to learn the address is to hand over a WebView; this one never loads anything.
            val probe = WebView(activity)
            probe.webViewClient = object : WebViewClient() {
                private var done = false
                override fun shouldOverrideUrlLoading(v: WebView, request: WebResourceRequest): Boolean {
                    if (!done) {
                        done = true
                        if (!handleLink(request.url, hasGesture = true)) open(request.url.toString())
                        v.post { v.destroy() }
                    }
                    return true
                }

                override fun onRenderProcessGone(v: WebView, detail: RenderProcessGoneDetail) = true
            }
            (resultMsg.obj as WebView.WebViewTransport).webView = probe
            resultMsg.sendToTarget()
            return true
        }

        override fun onShowCustomView(view: View, callback: CustomViewCallback) {
            leaveFullscreen = callback
            fullscreenView = view
        }

        override fun onHideCustomView() {
            fullscreenView = null
            leaveFullscreen = null
        }

        override fun onShowFileChooser(view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
            fileRequest = FileRequest(params.createIntent()) { code, data ->
                fileRequest = null
                callback.onReceiveValue(FileChooserParams.parseResult(code, data))
            }
            return true
        }
    }

    companion object {
        private const val RULES_WAIT_MS = 6000L

        /** What a person typed: a web address if it looks like one, otherwise a search. */
        fun addressFor(input: String): String {
            val text = input.trim()
            if (URLUtil.isNetworkUrl(text)) return text
            val looksLikeAddress = ' ' !in text && Domains.isValid(text.substringBefore('/').substringBefore(':').lowercase(Locale.ROOT))
            return if (looksLikeAddress) "https://$text" else "https://www.google.com/search?q=" + Uri.encode(text)
        }

        /** WebView does not say what a request is for; the Accept header and the file extension tell in most cases. */
        fun guessType(path: String, accept: String?): Int {
            val header = accept.orEmpty()
            when {
                header.startsWith("image/") -> return ResourceType.IMAGE
                header.startsWith("text/css") -> return ResourceType.STYLESHEET
                header.startsWith("text/html") -> return ResourceType.SUBDOCUMENT
            }
            return when (path.substringAfterLast('/').substringAfterLast('.', "").lowercase(Locale.ROOT)) {
                "js", "mjs" -> ResourceType.SCRIPT
                "css" -> ResourceType.STYLESHEET
                "png", "jpg", "jpeg", "gif", "webp", "avif", "svg", "ico" -> ResourceType.IMAGE
                "mp4", "webm", "m3u8", "ts", "mp3", "m4a", "ogg" -> ResourceType.MEDIA
                "woff", "woff2", "ttf", "otf" -> ResourceType.FONT
                "html", "htm" -> ResourceType.SUBDOCUMENT
                else -> ResourceType.SCRIPT or ResourceType.XHR or ResourceType.OTHER
            }
        }
    }
}
