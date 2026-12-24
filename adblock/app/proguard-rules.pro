# Called from the injected page script by name.
-keepclassmembers class com.dhal.app.browser.CssBridge {
    @android.webkit.JavascriptInterface <methods>;
}
