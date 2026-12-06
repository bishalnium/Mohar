package com.mohar.celo.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mohar.celo.data.CeloBalances
import com.mohar.celo.ui.theme.MoharColors

private val PassCardShape = RoundedCornerShape(24.dp)
private val MiniCardShape = RoundedCornerShape(14.dp)
private val FooterBarShape = RoundedCornerShape(12.dp)

// Hoisted brushes (0 per-recomposition allocations) — uniform smoked-emerald Liquid Glass
private val PassCardBgBrush = Brush.linearGradient(
    colors = listOf(
        Color(0x88102820),
        Color(0x70081411),
        Color(0x84162316),
    )
)

/**
 * Native Liquid Glass obsidian-emerald Mohar Verified Pass card with AGSL 45° specular rim & press spring.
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
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .liquidPressClickable(onClick = onWalletTap)
            .moharGlassPanel(
                cornerRadius = 24.dp,
                tintColor = Color(0x66091713),
                topRimColor = Color(0xB8FFFFFF),
                bottomRimColor = Color(0x88D4A853),
                strokeWidth = 1.4.dp,
            )
            .background(PassCardBgBrush)
            .padding(20.dp),
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    MoharSealMark(sizeDp = 26)
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "MOHAR PASS",
                        color = MoharColors.TextPrimary,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold,
                        fontSize = 12.sp,
                        letterSpacing = 1.4.sp,
                    )
                }
                StatusPill(
                    text = if (agentPaused) "PAUSED · 423" else "PASS ACTIVE",
                    tone = if (agentPaused) "red" else "green",
                )
            }

            // Live On-Chain Celo Balances or Connect Prompt
            Column {
                Text(
                    text = if (connectedAddress != null) "LIVE ON-CHAIN CELO BALANCE" else "ZK HUMAN-VERIFIED COMMERCE",
                    color = MoharColors.TextMuted,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 10.sp,
                    letterSpacing = 1.sp,
                )
                Spacer(modifier = Modifier.height(4.dp))
                if (connectedAddress != null && balances != null) {
                    Row(verticalAlignment = Alignment.Bottom) {
                        Text(
                            text = "${balances.usdcFormatted} USDC",
                            color = MoharColors.TextPrimary,
                            fontFamily = FontFamily.Monospace,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 26.sp,
                        )
                        Spacer(modifier = Modifier.width(10.dp))
                        Text(
                            text = "${balances.celoFormatted} CELO",
                            color = MoharColors.MintBright,
                            fontFamily = FontFamily.Monospace,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 13.sp,
                            modifier = Modifier.padding(bottom = 3.dp),
                        )
                    }
                } else {
                    Text(
                        text = if (connectedAddress != null) "Syncing Celo RPC…" else "Tap to connect Celo wallet",
                        color = MoharColors.TextPrimary,
                        fontWeight = FontWeight.Bold,
                        fontSize = 20.sp,
                    )
                }
            }

            // Vault + Treasury Mini Cards
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .clip(MiniCardShape)
                        .background(Color(0x58000000))
                        .border(1.dp, MoharColors.CardBorder, MiniCardShape)
                        .padding(12.dp),
                ) {
                    Column {
                        Text(
                            text = "VAULT ENCLAVE",
                            color = MoharColors.TextMuted,
                            fontFamily = FontFamily.Monospace,
                            fontSize = 9.sp,
                        )
                        Spacer(modifier = Modifier.height(3.dp))
                        Text(
                            text = "Blackout Active",
                            color = MoharColors.MintBright,
                            fontWeight = FontWeight.Bold,
                            fontSize = 12.sp,
                        )
                        Text(
                            text = vaultSite,
                            color = MoharColors.TextMuted,
                            fontFamily = FontFamily.Monospace,
                            fontSize = 10.sp,
                            maxLines = 1,
                        )
                    }
                }

                Box(
                    modifier = Modifier
                        .weight(1f)
                        .clip(MiniCardShape)
                        .background(Color(0x58000000))
                        .border(1.dp, MoharColors.CardBorder, MiniCardShape)
                        .padding(12.dp),
                ) {
                    Column {
                        Text(
                            text = "TREASURY CAP",
                            color = MoharColors.TextMuted,
                            fontFamily = FontFamily.Monospace,
                            fontSize = 9.sp,
                        )
                        Spacer(modifier = Modifier.height(3.dp))
                        Text(
                            text = "$$dailyCapUsd / day",
                            color = MoharColors.GoldBright,
                            fontFamily = FontFamily.Monospace,
                            fontWeight = FontWeight.Bold,
                            fontSize = 12.sp,
                        )
                        Text(
                            text = "1-tx revoke ready",
                            color = MoharColors.TextMuted,
                            fontFamily = FontFamily.Monospace,
                            fontSize = 10.sp,
                            maxLines = 1,
                        )
                    }
                }
            }

            // Instant FX Footer Bar
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(FooterBarShape)
                    .background(Color(0x2210B981))
                    .border(1.dp, Color(0x4434D399), FooterBarShape)
                    .padding(horizontal = 12.dp, vertical = 9.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "Live Textile FX (2 bps)",
                    color = MoharColors.TextSecondary,
                    fontSize = 11.sp,
                )
                Text(
                    text = liveQuoteText,
                    color = MoharColors.TextPrimary,
                    fontFamily = FontFamily.Monospace,
                    fontWeight = FontWeight.Bold,
                    fontSize = 12.sp,
                )
            }
        }
    }
}
