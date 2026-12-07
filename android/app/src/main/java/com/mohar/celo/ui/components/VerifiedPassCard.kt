package com.mohar.celo.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mohar.celo.data.CeloBalances
import com.mohar.celo.ui.theme.MoharColors

private val MetalCardShape = RoundedCornerShape(22.dp)
private val ChipShape = RoundedCornerShape(6.dp)
private val FooterBarShape = RoundedCornerShape(14.dp)

// Hoisted brushed obsidian-titanium metallic gradients (0 per-recomposition allocations)
private val MetalRimBrush = Brush.linearGradient(
    colors = listOf(
        Color(0x66FFFFFF),
        Color(0x55D4A853),
        Color(0x4434D399),
    )
)

private val MetalSurfaceBrush = Brush.linearGradient(
    colors = listOf(
        Color(0xFF182228),
        Color(0xFF0B1015),
        Color(0xFF0D1916),
    )
)

private val SpecularSheenBrush = Brush.linearGradient(
    colors = listOf(
        Color.Transparent,
        Color(0x16FFFFFF),
        Color(0x18D4A853),
        Color.Transparent,
    )
)

private val GoldChipBrush = Brush.linearGradient(
    colors = listOf(
        Color(0xFFF3D899),
        Color(0xFFC9993E),
        Color(0xFF8E6822),
    )
)

/**
 * Physical ISO/IEC 7810 ID-1 (1.586:1) Brushed Obsidian-Titanium Mohar Metal Card
 * with drawn champagne-gold 6-pad EMV chip, contactless NFC arcs, embossed card number,
 * and interlocking emerald-gold Celo network rings.
 */
@Composable
fun VerifiedPassCard(
    connectedAddress: String?,
    balances: CeloBalances?,
    vaultSite: String,
    dailyCapUsd: String,
    agentPaused: Boolean,
    liveQuoteText: String,
    onWalletTap: () -> Unit,
) {
    val cardNumberText = if (connectedAddress != null && connectedAddress.length >= 10) {
        val clean = connectedAddress.removePrefix("0x").uppercase()
        "4222  0289  ${clean.take(4)}  ${clean.takeLast(4)}"
    } else {
        "4222  0289  1601  9680"
    }

    val balanceSubtitle = when {
        connectedAddress != null && balances != null ->
            "${balances.usdcFormatted} USDC · ${balances.celoFormatted} CELO"
        connectedAddress != null ->
            "SYNCING CELO MAINNET…"
        else ->
            "TAP TO CONNECT WALLET"
    }

    Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        // True 1.586:1 Physical Luxury Metal Card
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .aspectRatio(1.586f)
                .liquidPressClickable(onClick = onWalletTap)
                .clip(MetalCardShape)
                .background(MetalRimBrush)
                .padding(1.3.dp)
                .clip(RoundedCornerShape(20.7.dp))
                .background(MetalSurfaceBrush),
        ) {
            // Micro-brushed grain, guilloché concentric rings & diagonal metallic reflection
            Canvas(modifier = Modifier.fillMaxSize()) {
                // Horizontal brushed titanium grain
                var y = 0f
                while (y < size.height) {
                    drawLine(
                        color = Color(0x07FFFFFF),
                        start = Offset(0f, y),
                        end = Offset(size.width, y),
                        strokeWidth = 1f,
                    )
                    y += 3.5f
                }
                // Delicate banknote guilloché concentric arcs on right half
                val center = Offset(size.width * 0.86f, size.height * 0.56f)
                for (i in 0..6) {
                    val radius = size.height * (0.24f + i * 0.11f)
                    drawCircle(
                        color = if (i % 2 == 0) Color(0x1E34D399) else Color(0x1AD4A853),
                        radius = radius,
                        center = center,
                        style = Stroke(width = 1.2f),
                    )
                }
            }

            // Soft diagonal specular glint
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(SpecularSheenBrush),
            )

            // Physical Card Content Hierarchy
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(horizontal = 20.dp, vertical = 18.dp),
                verticalArrangement = Arrangement.SpaceBetween,
            ) {
                // Row 1: Brand Mark + Contactless NFC + Active Pill
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        MoharSealMark(sizeDp = 24)
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "MOHAR",
                            color = MoharColors.TextPrimary,
                            fontFamily = FontFamily.SansSerif,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 15.sp,
                            letterSpacing = 1.2.sp,
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = "METAL",
                            color = Color(0x99CBD5D2),
                            fontFamily = FontFamily.Monospace,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 9.sp,
                            letterSpacing = 1.5.sp,
                        )
                    }

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        // Contactless NFC arcs
                        Canvas(modifier = Modifier.size(16.dp)) {
                            val stroke = Stroke(width = 1.6.dp.toPx())
                            for (i in 0..2) {
                                val r = size.width * (0.32f + i * 0.24f)
                                drawArc(
                                    color = Color(0xAAFFFFFF),
                                    startAngle = -42f,
                                    sweepAngle = 84f,
                                    useCenter = false,
                                    topLeft = Offset(size.width * 0.12f - r * 0.25f, (size.height - r) / 2f),
                                    size = Size(r, r),
                                    style = stroke,
                                )
                            }
                        }
                        StatusPill(
                            text = if (agentPaused) "PAUSED" else "ACTIVE",
                            tone = if (agentPaused) "red" else "green",
                        )
                    }
                }

                // Row 2: Authentic Champagne-Gold 6-Pad EMV Chip + Vault Seal
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Box(
                        modifier = Modifier
                            .width(44.dp)
                            .height(32.dp)
                            .clip(ChipShape)
                            .background(GoldChipBrush)
                            .border(0.9.dp, Color(0xBBF3D792), ChipShape),
                    ) {
                        Canvas(modifier = Modifier.fillMaxSize()) {
                            val line = Color(0xAA5A3F11)
                            val sw = 1.dp.toPx()
                            drawRoundRect(
                                color = line,
                                topLeft = Offset(size.width * 0.32f, size.height * 0.22f),
                                size = Size(size.width * 0.36f, size.height * 0.56f),
                                cornerRadius = CornerRadius(3.dp.toPx(), 3.dp.toPx()),
                                style = Stroke(width = sw),
                            )
                            drawLine(line, Offset(0f, size.height * 0.35f), Offset(size.width * 0.32f, size.height * 0.35f), sw)
                            drawLine(line, Offset(0f, size.height * 0.65f), Offset(size.width * 0.32f, size.height * 0.65f), sw)
                            drawLine(line, Offset(size.width * 0.68f, size.height * 0.35f), Offset(size.width, size.height * 0.35f), sw)
                            drawLine(line, Offset(size.width * 0.68f, size.height * 0.65f), Offset(size.width, size.height * 0.65f), sw)
                            drawLine(line, Offset(size.width * 0.5f, 0f), Offset(size.width * 0.5f, size.height * 0.22f), sw)
                            drawLine(line, Offset(size.width * 0.5f, size.height * 0.78f), Offset(size.width * 0.5f, size.height), sw)
                        }
                    }

                    Text(
                        text = if (vaultSite.isNotBlank()) "ZERO-SECRET VAULT" else "SELF ZK SEAL",
                        color = Color(0xCC34D399),
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 9.5.sp,
                        letterSpacing = 1.4.sp,
                    )
                }

                // Row 3: Embossed 4-Group Spaced Card Number
                Text(
                    text = cardNumberText,
                    color = Color(0xFFF0F6F4),
                    fontFamily = FontFamily.Monospace,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 18.sp,
                    letterSpacing = 2.4.sp,
                    maxLines = 1,
                )

                // Row 4: Classic Cardholder + Daily Cap + Overlapping Network Rings
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.Bottom,
                ) {
                    Column(modifier = Modifier.weight(1.4f)) {
                        Text(
                            text = "CARDHOLDER · SELF #289",
                            color = Color(0xFF8A9994),
                            fontFamily = FontFamily.Monospace,
                            fontSize = 8.sp,
                            letterSpacing = 1.2.sp,
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = balanceSubtitle,
                            color = MoharColors.TextPrimary,
                            fontFamily = FontFamily.Monospace,
                            fontWeight = FontWeight.Bold,
                            fontSize = 11.sp,
                            maxLines = 1,
                        )
                    }

                    Column(modifier = Modifier.padding(horizontal = 8.dp)) {
                        Text(
                            text = "DAILY CAP",
                            color = Color(0xFF8A9994),
                            fontFamily = FontFamily.Monospace,
                            fontSize = 8.sp,
                            letterSpacing = 1.2.sp,
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = "$$dailyCapUsd",
                            color = MoharColors.GoldBright,
                            fontFamily = FontFamily.Monospace,
                            fontWeight = FontWeight.Bold,
                            fontSize = 12.sp,
                        )
                    }

                    // Dual Overlapping Emerald-Gold Holographic Rings
                    Column(horizontalAlignment = Alignment.End) {
                        Box(modifier = Modifier.width(34.dp).height(20.dp)) {
                            Box(
                                modifier = Modifier
                                    .size(20.dp)
                                    .clip(CircleShape)
                                    .background(Color(0xCC34D399)),
                            )
                            Box(
                                modifier = Modifier
                                    .offset(x = 12.dp)
                                    .size(20.dp)
                                    .clip(CircleShape)
                                    .background(Color(0xCCD4A853)),
                            )
                        }
                        Text(
                            text = "CELO",
                            color = Color(0xFF8A9994),
                            fontFamily = FontFamily.Monospace,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 7.5.sp,
                            letterSpacing = 1.4.sp,
                        )
                    }
                }
            }
        }

        // Sleek Floating Live FX Strip Beneath the Physical Card
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clip(FooterBarShape)
                .background(Color(0xCC0B1115))
                .border(1.dp, Color(0x3334D399), FooterBarShape)
                .padding(horizontal = 14.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "Live Textile FX · 2 bps",
                color = MoharColors.TextSecondary,
                fontFamily = FontFamily.Monospace,
                fontSize = 10.5.sp,
            )
            Text(
                text = liveQuoteText,
                color = MoharColors.MintBright,
                fontFamily = FontFamily.Monospace,
                fontWeight = FontWeight.Bold,
                fontSize = 11.5.sp,
            )
        }
    }
}
