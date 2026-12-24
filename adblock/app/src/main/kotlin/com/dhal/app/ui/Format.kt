package com.dhal.app.ui

import android.content.Context
import android.content.res.Configuration
import android.text.format.DateFormat
import android.text.format.DateUtils
import androidx.appcompat.app.AppCompatDelegate
import androidx.compose.runtime.Composable
import androidx.compose.ui.platform.LocalContext
import java.text.NumberFormat
import java.util.Date
import java.util.Locale

private val Context.locale: Locale get() = resources.configuration.locales[0]

/** Digits and grouping of the app's language: 12,345 or ১২,৩৪৫. */
fun formatCount(context: Context, value: Int): String = NumberFormat.getIntegerInstance(context.locale).format(value)

@Composable
fun count(value: Int): String = formatCount(LocalContext.current, value)

fun formatTime(context: Context, millis: Long): String {
    val pattern = DateFormat.getBestDateTimePattern(context.locale, if (DateFormat.is24HourFormat(context)) "Hm" else "hm")
    return java.text.SimpleDateFormat(pattern, context.locale).format(Date(millis))
}

fun formatAgo(millis: Long): String =
    DateUtils.getRelativeTimeSpanString(millis, System.currentTimeMillis(), DateUtils.MINUTE_IN_MILLIS).toString()

/** Services do not get the in-app language before Android 13; this applies it to their texts. */
fun Context.localized(): Context {
    val chosen = AppCompatDelegate.getApplicationLocales()[0] ?: return this
    return createConfigurationContext(Configuration(resources.configuration).apply { setLocale(chosen) })
}
