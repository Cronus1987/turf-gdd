package com.turfgdd.app.ui

import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.dynamicDarkColorScheme
import androidx.compose.material3.dynamicLightColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight

private val Light = lightColorScheme(
    primary = Color(0xFF2E6B30), onPrimary = Color.White,
    primaryContainer = Color(0xFFB1F1A9), onPrimaryContainer = Color(0xFF002204),
    secondary = Color(0xFF52634F), onSecondary = Color.White,
    secondaryContainer = Color(0xFFD5E8CF), onSecondaryContainer = Color(0xFF101F0F),
    tertiary = Color(0xFF38656A), onTertiary = Color.White,
    tertiaryContainer = Color(0xFFBCEBF0), onTertiaryContainer = Color(0xFF002023),
    background = Color(0xFFF7FBF1), onBackground = Color(0xFF181D17),
    surface = Color(0xFFF7FBF1), onSurface = Color(0xFF181D17),
    surfaceVariant = Color(0xFFDEE5D8), onSurfaceVariant = Color(0xFF424940),
    surfaceContainerLowest = Color.White, surfaceContainerLow = Color(0xFFF1F5EB),
    surfaceContainer = Color(0xFFEBF0E5), surfaceContainerHigh = Color(0xFFE6EADF),
    surfaceContainerHighest = Color(0xFFE0E4DA),
    outline = Color(0xFF72796F), outlineVariant = Color(0xFFC2C9BD),
    error = Color(0xFFBA1A1A),
)

private val Dark = darkColorScheme(
    primary = Color(0xFF96D68F), onPrimary = Color(0xFF00390A),
    primaryContainer = Color(0xFF145219), onPrimaryContainer = Color(0xFFB1F1A9),
    secondary = Color(0xFFB9CCB4), onSecondary = Color(0xFF253423),
    secondaryContainer = Color(0xFF3B4B38), onSecondaryContainer = Color(0xFFD5E8CF),
    tertiary = Color(0xFFA0CFD4), onTertiary = Color(0xFF00363B),
    tertiaryContainer = Color(0xFF1F4D52), onTertiaryContainer = Color(0xFFBCEBF0),
    background = Color(0xFF10140F), onBackground = Color(0xFFE0E4DA),
    surface = Color(0xFF10140F), onSurface = Color(0xFFE0E4DA),
    surfaceVariant = Color(0xFF424940), onSurfaceVariant = Color(0xFFC2C9BD),
    surfaceContainerLowest = Color(0xFF0B0F0A), surfaceContainerLow = Color(0xFF181D17),
    surfaceContainer = Color(0xFF1C211B), surfaceContainerHigh = Color(0xFF272B25),
    surfaceContainerHighest = Color(0xFF31362F),
    outline = Color(0xFF8C9388), outlineVariant = Color(0xFF424940),
    error = Color(0xFFFFB4AB),
)

/** Chart / status colours that read well in both themes. */
object Palette {
    val forecast = Color(0xFF2E7D32)
    val normal = Color(0xFF8D6E63)
    val actual = Color(0xFF1565C0)
    val hot = Color(0xFFE53935)
    val cold = Color(0xFF1E88E5)
    val soil = Color(0xFF8D6E63)
    val rain = Color(0xFF039BE5)
    val irrigation = Color(0xFF00ACC1)
    val warn = Color(0xFFF9A825)
    val danger = Color(0xFFD84315)
}

@Composable
fun TurfTheme(themeMode: Int, dynamic: Boolean, content: @Composable () -> Unit) {
    val dark = when (themeMode) { 1 -> false; 2 -> true; else -> isSystemInDarkTheme() }
    val ctx = LocalContext.current
    // The clock and battery icons follow the app's theme, which can differ from the phone's.
    SideEffect {
        (ctx as? android.app.Activity)?.window?.let { w -> androidx.core.view.WindowCompat.getInsetsController(w, w.decorView).run { isAppearanceLightStatusBars = !dark; isAppearanceLightNavigationBars = !dark } }
    }
    val scheme = when {
        dynamic && Build.VERSION.SDK_INT >= 31 -> if (dark) dynamicDarkColorScheme(ctx) else dynamicLightColorScheme(ctx)
        dark -> Dark
        else -> Light
    }
    val base = Typography()
    val typo = base.copy(
        headlineLarge = base.headlineLarge.copy(fontWeight = FontWeight.SemiBold),
        headlineMedium = base.headlineMedium.copy(fontWeight = FontWeight.SemiBold),
        titleLarge = base.titleLarge.copy(fontWeight = FontWeight.SemiBold),
        titleMedium = base.titleMedium.copy(fontWeight = FontWeight.SemiBold),
    )
    MaterialTheme(colorScheme = scheme, typography = typo, content = content)
}
