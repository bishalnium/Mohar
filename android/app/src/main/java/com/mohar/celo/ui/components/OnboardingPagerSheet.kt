package com.mohar.celo.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ReceiptLong
import androidx.compose.material.icons.rounded.CurrencyExchange
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mohar.celo.ui.theme.MoharColors
import kotlinx.coroutines.launch

private data class OnboardingPage(
    val step: String,
    val title: String,
    val body: String,
    val highlight: String,
    val icon: ImageVector,
)

private val OnboardingCardBrush = Brush.linearGradient(
    listOf(Color(0xFF10221C), Color(0xFF0A1412))
)

private val PAGES = listOf(
    OnboardingPage(
        step = "01 · VERIFIED PASS",
        title = "Human-Backed Commerce",
        body = "Your connected wallet gets a privacy-preserving ZK identity status, Vault blackout protection, and live Celo USDC/CELO balances.",
        highlight = "Synced with Mohar Web & Celo smart contracts",
        icon = Icons.Rounded.VerifiedUser,
    ),
    OnboardingPage(
        step = "02 · LIVE 2 BPS FX",
        title = "Instant Local Rebates",
        body = "Convert USD₮ rebates straight into wBRL, wARS, IDRX, or cNGN using live Textile FX v2 Celo Mainnet RFQ quotes.",
        highlight = "Save 4.5%–6.2% vs legacy card FX fees",
        icon = Icons.Rounded.CurrencyExchange,
    ),
    OnboardingPage(
        step = "03 · KILL-SWITCH GUARD",
        title = "Shared Emergency Circuit Breaker",
        body = "Flip the tactile Kill-Switch on the Guard tab to immediately halt all autonomous agent checkouts with HTTP 423 across both Android & Web.",
        highlight = "5-stage Anti-Phishing & Spend-Cap Policy Engine",
        icon = Icons.Rounded.Shield,
    ),
    OnboardingPage(
        step = "04 · AUDIT TRAIL",
        title = "Bank-Statement On-Chain Proofs",
        body = "Inspect every live x402 settlement, Altana session tx, and ERC-8021 attribution tag directly in the Activity tab with 1-tap Blockscout links.",
        highlight = "This tour only appears once per new wallet",
        icon = Icons.AutoMirrored.Rounded.ReceiptLong,
    ),
)

@Composable
fun OnboardingPagerSheet(
    visible: Boolean,
    walletAddress: String?,
    walletNumber: Int,
    onComplete: () -> Unit,
) {
    val pagerState = rememberPagerState(pageCount = { PAGES.size })
    val scope = rememberCoroutineScope()

    LiquidGlassOverlaySheet(
        visible = visible && walletAddress != null,
        onDismiss = onComplete,
    ) {
        val addr = walletAddress ?: return@LiquidGlassOverlaySheet
        val shortAddr = "${addr.take(6)}…${addr.takeLast(4)}"
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                StatusPill(text = "NEW WALLET #$walletNumber · $shortAddr", tone = "green")
                TextButton(onClick = onComplete) {
                    Text("Skip", color = MoharColors.TextMuted, fontFamily = FontFamily.Monospace)
                }
            }

            HorizontalPager(state = pagerState, modifier = Modifier.fillMaxWidth()) { idx ->
                val page = PAGES[idx]
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(22.dp))
                        .background(OnboardingCardBrush)
                        .border(1.dp, MoharColors.MintBorder, RoundedCornerShape(22.dp))
                        .padding(20.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Box(
                        modifier = Modifier
                            .size(48.dp)
                            .clip(RoundedCornerShape(14.dp))
                            .background(MoharColors.MintSoft)
                            .border(1.dp, MoharColors.MintBorder, RoundedCornerShape(14.dp)),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(
                            imageVector = page.icon,
                            contentDescription = page.title,
                            tint = MoharColors.MintBright,
                            modifier = Modifier.size(26.dp),
                        )
                    }

                    Text(
                        text = page.step,
                        color = MoharColors.Gold,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold,
                        fontSize = 11.sp,
                    )
                    Text(
                        text = page.title,
                        color = MoharColors.TextPrimary,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 22.sp,
                    )
                    Text(
                        text = page.body,
                        color = MoharColors.TextSecondary,
                        fontSize = 14.sp,
                        lineHeight = 20.sp,
                    )
                    Box(
                        modifier = Modifier
                            .clip(RoundedCornerShape(10.dp))
                            .background(Color(0x1610B981))
                            .padding(horizontal = 12.dp, vertical = 8.dp),
                    ) {
                        Text(
                            text = "✓  ${page.highlight}",
                            color = MoharColors.MintBright,
                            fontFamily = FontFamily.Monospace,
                            fontSize = 11.sp,
                        )
                    }
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    repeat(PAGES.size) { i ->
                        Box(
                            modifier = Modifier
                                .height(7.dp)
                                .width(if (i == pagerState.currentPage) 22.dp else 7.dp)
                                .clip(CircleShape)
                                .background(
                                    if (i == pagerState.currentPage) MoharColors.MintBright
                                    else Color(0x33FFFFFF)
                                )
                        )
                    }
                }

                val isLast = pagerState.currentPage == PAGES.lastIndex
                Button(
                    onClick = {
                        if (isLast) {
                            onComplete()
                        } else {
                            scope.launch { pagerState.animateScrollToPage(pagerState.currentPage + 1) }
                        }
                    },
                    shape = RoundedCornerShape(999.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = MoharColors.MintBright,
                        contentColor = MoharColors.DarkOnMint,
                    ),
                ) {
                    Text(
                        text = if (isLast) "Start Exploring ✓" else "Next →",
                        fontWeight = FontWeight.Bold,
                    )
                }
            }

            Spacer(modifier = Modifier.height(6.dp))
        }
    }
}
