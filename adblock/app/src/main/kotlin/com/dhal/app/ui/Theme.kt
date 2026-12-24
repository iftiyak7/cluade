package com.dhal.app.ui

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.dhal.app.R
import com.dhal.app.data.ThemeChoice

// Neel: the indigo dye Bengal was known for. One strong colour that means "protected", on quiet cool greys;
// vermilion appears only where something was blocked.
private val Light = lightColorScheme(
    primary = Color(0xFF27389B), onPrimary = Color.White,
    primaryContainer = Color(0xFFDFE3F8), onPrimaryContainer = Color(0xFF17246E),
    secondary = Color(0xFF4B5170), onSecondary = Color.White,
    secondaryContainer = Color(0xFFDFE3F8), onSecondaryContainer = Color(0xFF17246E),
    tertiary = Color(0xFFB93A1E), onTertiary = Color.White,
    tertiaryContainer = Color(0xFFFBE3DC), onTertiaryContainer = Color(0xFF6E1D0B),
    error = Color(0xFFB3261E), onError = Color.White,
    errorContainer = Color(0xFFFBE3DC), onErrorContainer = Color(0xFF6E1D0B),
    background = Color(0xFFF3F4F8), onBackground = Color(0xFF14172B),
    surface = Color(0xFFF3F4F8), onSurface = Color(0xFF14172B),
    surfaceVariant = Color(0xFFE6E8F0), onSurfaceVariant = Color(0xFF555B75),
    surfaceContainerLowest = Color.White, surfaceContainerLow = Color.White, surfaceContainer = Color.White,
    surfaceContainerHigh = Color(0xFFEBEDF4), surfaceContainerHighest = Color(0xFFE2E5EE),
    outline = Color(0xFF7D839C), outlineVariant = Color(0xFFD9DCE6),
)

private val Dark = darkColorScheme(
    primary = Color(0xFFA9B6FF), onPrimary = Color(0xFF14205E),
    primaryContainer = Color(0xFF2A3676), onPrimaryContainer = Color(0xFFDFE3FF),
    secondary = Color(0xFFBCC2DC), onSecondary = Color(0xFF262C45),
    secondaryContainer = Color(0xFF2A3676), onSecondaryContainer = Color(0xFFDFE3FF),
    tertiary = Color(0xFFFF9A80), onTertiary = Color(0xFF4E1404),
    tertiaryContainer = Color(0xFF4A2219), onTertiaryContainer = Color(0xFFFFD9CF),
    error = Color(0xFFFFB4A8), onError = Color(0xFF5F1509),
    errorContainer = Color(0xFF4A2219), onErrorContainer = Color(0xFFFFD9CF),
    background = Color(0xFF0E1018), onBackground = Color(0xFFECEEF7),
    surface = Color(0xFF0E1018), onSurface = Color(0xFFECEEF7),
    surfaceVariant = Color(0xFF232737), onSurfaceVariant = Color(0xFFA5ABC4),
    surfaceContainerLowest = Color(0xFF0B0D14), surfaceContainerLow = Color(0xFF171A26), surfaceContainer = Color(0xFF171A26),
    surfaceContainerHigh = Color(0xFF202433), surfaceContainerHighest = Color(0xFF2A2F41),
    outline = Color(0xFF757C98), outlineVariant = Color(0xFF2C3144),
)

private val Jakarta = FontFamily(
    Font(R.font.jakarta_regular, FontWeight.Normal), Font(R.font.jakarta_medium, FontWeight.Medium),
    Font(R.font.jakarta_semibold, FontWeight.SemiBold), Font(R.font.jakarta_bold, FontWeight.Bold),
)
private val NotoBengali = FontFamily(
    Font(R.font.notobengali_regular, FontWeight.Normal), Font(R.font.notobengali_medium, FontWeight.Medium),
    Font(R.font.notobengali_semibold, FontWeight.SemiBold), Font(R.font.notobengali_bold, FontWeight.Bold),
)

/** Bengali gets taller lines so conjuncts and vowel signs are not cramped. */
private fun typography(family: FontFamily, bengali: Boolean): Typography {
    fun style(size: Int, weight: FontWeight) = TextStyle(
        fontFamily = family, fontSize = size.sp, fontWeight = weight,
        lineHeight = (size * if (bengali) 1.55f else 1.38f).sp,
    )
    return Typography(
        displayLarge = style(56, FontWeight.Bold), displayMedium = style(44, FontWeight.Bold), displaySmall = style(34, FontWeight.Bold),
        headlineLarge = style(28, FontWeight.Bold), headlineMedium = style(24, FontWeight.Bold), headlineSmall = style(21, FontWeight.SemiBold),
        titleLarge = style(19, FontWeight.SemiBold), titleMedium = style(16, FontWeight.SemiBold), titleSmall = style(14, FontWeight.SemiBold),
        bodyLarge = style(16, FontWeight.Normal), bodyMedium = style(14, FontWeight.Normal), bodySmall = style(13, FontWeight.Normal),
        labelLarge = style(14, FontWeight.SemiBold), labelMedium = style(12, FontWeight.Medium), labelSmall = style(11, FontWeight.Medium),
    )
}

private val latinType = typography(Jakarta, bengali = false)
private val bengaliType = typography(NotoBengali, bengali = true)

@Composable
fun isDark(theme: ThemeChoice): Boolean = when (theme) {
    ThemeChoice.SYSTEM -> isSystemInDarkTheme()
    ThemeChoice.LIGHT -> false
    ThemeChoice.DARK -> true
}

@Composable
fun DhalTheme(theme: ThemeChoice = ThemeChoice.SYSTEM, content: @Composable () -> Unit) {
    val bengali = LocalConfiguration.current.locales[0].language == "bn"
    MaterialTheme(
        colorScheme = if (isDark(theme)) Dark else Light,
        typography = if (bengali) bengaliType else latinType,
        shapes = Shapes(small = RoundedCornerShape(8.dp), medium = RoundedCornerShape(12.dp), large = RoundedCornerShape(18.dp)),
        content = content,
    )
}
