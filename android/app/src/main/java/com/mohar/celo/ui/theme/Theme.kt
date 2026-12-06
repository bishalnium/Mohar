package com.mohar.celo.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

object MoharColors {
    val Obsidian = Color(0xFF050B09)
    // Uniform Liquid Glass smoked-emerald translucent surfaces across ALL cards, tiles & popups
    val GlassSurface = Color(0x6E091613)
    val GlassSurfaceElevated = Color(0x8A10211C)
    val Surface = Color(0x780A1512)
    val SurfaceElevated = Color(0x9411201C)
    val CardBorder = Color(0x30FFFFFF)
    val MintBorder = Color(0x6634D399)

    val GlassCardBorderBrush = Brush.linearGradient(
        colors = listOf(
            Color(0x4DFFFFFF),
            Color(0x18FFFFFF),
            Color(0x4434D399),
        )
    )

    val Mint = Color(0xFF10B981)
    val MintBright = Color(0xFF34D399)
    val MintSoft = Color(0x2410B981)
    val Teal = Color(0xFF2DD4BF)

    val Gold = Color(0xFFD4A853)
    val GoldBright = Color(0xFFF0CF89)
    val GoldSoft = Color(0x26D4A853)

    val Crimson = Color(0xFFF43F5E)
    val CrimsonSoft = Color(0x26F43F5E)

    val TextPrimary = Color(0xFFF4F7F6)
    val TextSecondary = Color(0xFFA7B9B3)
    val TextMuted = Color(0xFF748781)
    val DarkOnMint = Color(0xFF05120D)
}

private val MoharDarkScheme = darkColorScheme(
    primary = MoharColors.MintBright,
    onPrimary = MoharColors.DarkOnMint,
    secondary = MoharColors.Gold,
    onSecondary = MoharColors.DarkOnMint,
    background = MoharColors.Obsidian,
    onBackground = MoharColors.TextPrimary,
    surface = MoharColors.Surface,
    onSurface = MoharColors.TextPrimary,
    surfaceVariant = MoharColors.SurfaceElevated,
    onSurfaceVariant = MoharColors.TextSecondary,
    error = MoharColors.Crimson,
    outline = MoharColors.CardBorder,
)

private val MoharTypography = Typography(
    headlineLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.ExtraBold,
        fontSize = 28.sp,
        lineHeight = 33.sp,
        letterSpacing = (-0.6).sp,
    ),
    headlineMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 22.sp,
        lineHeight = 27.sp,
        letterSpacing = (-0.4).sp,
    ),
    titleLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 18.sp,
        lineHeight = 24.sp,
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 15.sp,
        lineHeight = 20.sp,
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp,
    ),
    labelMedium = TextStyle(
        fontFamily = FontFamily.Monospace,
        fontWeight = FontWeight.SemiBold,
        fontSize = 11.sp,
        letterSpacing = 0.8.sp,
    ),
)

@Composable
fun MoharTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = MoharDarkScheme,
        typography = MoharTypography,
        content = content,
    )
}
