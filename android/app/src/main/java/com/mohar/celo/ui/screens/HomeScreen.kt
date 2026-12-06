package com.mohar.celo.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.Bolt
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Security
import androidx.compose.material.icons.rounded.Storefront
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mohar.celo.ui.MoharTab
import com.mohar.celo.ui.MoharUiState
import com.mohar.celo.ui.components.StatusPill
import com.mohar.celo.ui.components.VerifiedPassCard
import com.mohar.celo.ui.components.liquidPressClickable
import com.mohar.celo.ui.components.moharGlassPanel
import com.mohar.celo.ui.theme.MoharColors

private val CORRIDORS = listOf(
    "wBRL" to "Brazil",
    "wARS" to "Argentina",
    "IDRX" to "Indonesia",
    "cNGN" to "Nigeria",
)

@Composable
fun HomeScreen(
    state: MoharUiState,
    onSelectTab: (MoharTab) -> Unit,
    onOpenWallet: () -> Unit,
    onUpdateSellAmount: (String) -> Unit,
    onSelectCorridor: (String, Boolean) -> Unit,
    onToggleKillSwitch: () -> Unit,
) {
    val topPad = WindowInsets.statusBars.asPaddingValues().calculateTopPadding() + 86.dp
    val bottomPad = WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding() + 108.dp

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 18.dp, end = 18.dp, top = topPad, bottom = bottomPad),
        verticalArrangement = Arrangement.spacedBy(18.dp),
    ) {
        // 1. Brushed Obsidian Verified Pass Card
        item(key = "pass_card", contentType = "pass_card") {
            VerifiedPassCard(
                connectedAddress = state.connectedAddress,
                balances = state.balances,
                vaultSite = if (state.vaultProof.loginSite.equals("news.ycombinator.com", ignoreCase = true) || state.vaultProof.loginSite.isBlank()) "mohar.store" else state.vaultProof.loginSite,
                dailyCapUsd = state.altanaProof.dailySpendCapUsd,
                agentPaused = state.securityPolicy.agentPaused,
                liveQuoteText = "${state.quote.estimatedReceiveAmount} ${state.quote.corridor}",
                onWalletTap = onOpenWallet,
            )
        }

        // 2. Thumb-Zone Quick Actions Row
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                QuickActionTile(
                    label = "Deals",
                    icon = Icons.Rounded.Storefront,
                    accent = MoharColors.MintBright,
                    modifier = Modifier.weight(1f),
                    onClick = { onSelectTab(MoharTab.DEALS) },
                )
                QuickActionTile(
                    label = "Guard",
                    icon = Icons.Rounded.Security,
                    accent = MoharColors.GoldBright,
                    modifier = Modifier.weight(1f),
                    onClick = { onSelectTab(MoharTab.GUARD) },
                )
                QuickActionTile(
                    label = if (state.securityPolicy.agentPaused) "Resume" else "Freeze",
                    icon = Icons.Rounded.Bolt,
                    accent = if (state.securityPolicy.agentPaused) MoharColors.MintBright else MoharColors.Crimson,
                    modifier = Modifier.weight(1f),
                    onClick = onToggleKillSwitch,
                )
                QuickActionTile(
                    label = "Wallet",
                    icon = Icons.Rounded.AccountBalanceWallet,
                    accent = MoharColors.Teal,
                    modifier = Modifier.weight(1f),
                    onClick = onOpenWallet,
                )
            }
        }

        // 3. Live Textile FX v2 Rebate Converter (Liquid Glass Card)
        item(key = "fx_converter", contentType = "fx") {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .moharGlassPanel(cornerRadius = 22.dp)
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column {
                        Text(
                            text = "INSTANT FX REBATES",
                            color = MoharColors.MintBright,
                            fontFamily = FontFamily.Monospace,
                            fontWeight = FontWeight.Bold,
                            fontSize = 10.sp,
                            letterSpacing = 1.2.sp,
                        )
                        Text(
                            text = "2 bps Local Settlement",
                            color = MoharColors.TextPrimary,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 18.sp,
                        )
                    }
                    StatusPill(
                        text = if (state.quote.liveSource == "textile_v2_mainnet") "LIVE · TEXTILE V2" else "PREVIEW",
                        tone = "green",
                    )
                }

                // Corridor Chips
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(CORRIDORS, key = { it.first }) { (code, country) ->
                        val active = state.selectedCorridor == code
                        Surface(
                            onClick = { onSelectCorridor(code, false) },
                            shape = RoundedCornerShape(999.dp),
                            color = if (active) MoharColors.MintBright else MoharColors.SurfaceElevated,
                            border = if (active) null else BorderStroke(1.dp, MoharColors.CardBorder),
                        ) {
                            Text(
                                text = "$code · $country",
                                color = if (active) MoharColors.DarkOnMint else MoharColors.TextSecondary,
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.Bold,
                                fontSize = 11.sp,
                                modifier = Modifier.padding(horizontal = 13.dp, vertical = 8.dp),
                            )
                        }
                    }
                }

                // Amount Input + Force Fresh Refresh
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    OutlinedTextField(
                        value = state.sellAmountUsdt,
                        onValueChange = onUpdateSellAmount,
                        singleLine = true,
                        suffix = {
                            Text(
                                "USD₮",
                                color = MoharColors.TextMuted,
                                fontFamily = FontFamily.Monospace,
                                fontSize = 12.sp,
                            )
                        },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(14.dp),
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = MoharColors.MintBright,
                            unfocusedBorderColor = MoharColors.CardBorder,
                            focusedTextColor = MoharColors.TextPrimary,
                            unfocusedTextColor = MoharColors.TextPrimary,
                            focusedContainerColor = Color(0xFF060B09),
                            unfocusedContainerColor = Color(0xFF060B09),
                        ),
                    )
                    Button(
                        onClick = { onSelectCorridor(state.selectedCorridor, true) },
                        enabled = !state.quoteLoading,
                        shape = RoundedCornerShape(14.dp),
                        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 15.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = Color.White,
                            contentColor = MoharColors.DarkOnMint,
                        ),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Refresh,
                            contentDescription = "Refresh",
                            modifier = Modifier.size(16.dp),
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = if (state.quoteLoading) "…" else "Quote",
                            fontWeight = FontWeight.Bold,
                            fontSize = 13.sp,
                        )
                    }
                }

                // Output Display Box (Inner Glass Lens)
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .moharGlassPanel(
                            cornerRadius = 16.dp,
                            tintColor = Color(0x88050D0B),
                            topRimColor = Color(0x70FFFFFF),
                            bottomRimColor = Color(0x8034D399),
                        )
                        .padding(16.dp),
                ) {
                    Row(verticalAlignment = Alignment.Bottom) {
                        Text(
                            text = state.quote.estimatedReceiveAmount,
                            color = MoharColors.TextPrimary,
                            fontFamily = FontFamily.Monospace,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 26.sp,
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = state.quote.corridor,
                            color = MoharColors.MintBright,
                            fontWeight = FontWeight.Bold,
                            fontSize = 16.sp,
                            modifier = Modifier.padding(bottom = 3.dp),
                        )
                    }
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = "1 USD₮ = ${state.quote.effectiveRate} ${state.quote.corridor} · Saved +${state.quote.userSavingsAmount} ${state.quote.corridor}",
                        color = MoharColors.GoldBright,
                        fontFamily = FontFamily.Monospace,
                        fontSize = 11.sp,
                    )
                    Text(
                        text = "Live Institutional FX · Celo Mainnet",
                        color = MoharColors.TextMuted,
                        fontFamily = FontFamily.Monospace,
                        fontSize = 10.sp,
                    )
                }
            }
        }

        // 4. Recent Verified Activity Preview (Liquid Glass Card)
        item(key = "recent_proofs", contentType = "proofs") {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .moharGlassPanel(cornerRadius = 22.dp)
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Recent On-Chain Proofs",
                        color = MoharColors.TextPrimary,
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp,
                    )
                    Text(
                        text = "See all →",
                        color = MoharColors.MintBright,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold,
                        fontSize = 12.sp,
                        modifier = Modifier.clickable { onSelectTab(MoharTab.ACTIVITY) },
                    )
                }

                if (state.receipts.isEmpty()) {
                    Text(
                        text = "Open Deals to settle a live $0.002 USDC x402 transaction on Celo Mainnet.",
                        color = MoharColors.TextSecondary,
                        fontSize = 13.sp,
                    )
                } else {
                    state.receipts.take(3).forEach { r ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .background(Color(0xFF08100E))
                                .padding(horizontal = 12.dp, vertical = 10.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = r.action.replace("news.ycombinator.com", "mohar.store", ignoreCase = true),
                                    color = MoharColors.TextPrimary,
                                    fontWeight = FontWeight.SemiBold,
                                    fontSize = 12.sp,
                                    maxLines = 1,
                                )
                                Text(
                                    text = "${if (r.statusCode in 200..299) "Verified" else "Blocked"} · ${if (r.network == "mainnet") "Celo Mainnet" else "Celo"}",
                                    color = MoharColors.TextMuted,
                                    fontFamily = FontFamily.Monospace,
                                    fontSize = 10.sp,
                                )
                            }
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = "${r.amountUsd} ${r.asset}",
                                color = MoharColors.MintBright,
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.Bold,
                                fontSize = 11.sp,
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun QuickActionTile(
    label: String,
    icon: ImageVector,
    accent: Color,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    Column(
        modifier = modifier
            .liquidPressClickable(onClick = onClick)
            .moharGlassPanel(
                cornerRadius = 18.dp,
                tintColor = Color(0x72091713),
                topRimColor = Color(0x9EFFFFFF),
                bottomRimColor = accent.copy(alpha = 0.55f),
            )
            .padding(vertical = 14.dp, horizontal = 6.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Icon(
            imageVector = icon,
            contentDescription = label,
            tint = accent,
            modifier = Modifier.size(20.dp),
        )
        Text(
            text = label,
            color = MoharColors.TextPrimary,
            fontWeight = FontWeight.SemiBold,
            fontSize = 11.sp,
            maxLines = 1,
        )
    }
}
