package com.mohar.celo.ui.screens

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mohar.celo.BuildConfig
import com.mohar.celo.data.ReceiptDto
import com.mohar.celo.ui.MoharUiState
import com.mohar.celo.ui.components.LiquidGlassOverlaySheet
import com.mohar.celo.ui.components.StatusPill
import com.mohar.celo.ui.components.liquidPressClickable
import com.mohar.celo.ui.components.moharGlassPanel
import com.mohar.celo.ui.theme.MoharColors

private val ACTIVITY_FILTERS = listOf("All", "Settlements", "Treasury", "Vault")

private fun formatTrackBadge(track: String): String = when (track) {
    "self_agent_id" -> "SETTLEMENT"
    "altana" -> "TREASURY"
    "agent_vault" -> "VAULT"
    "textile_fx" -> "FX REBATE"
    else -> "VERIFIED"
}

private fun sanitizeCustomerText(text: String): String =
    text.replace("news.ycombinator.com", "mohar.store", ignoreCase = true)

@Composable
fun ActivityScreen(
    state: MoharUiState,
    onRefresh: () -> Unit,
    onOpenReceipt: (ReceiptDto) -> Unit,
) {
    var filter by remember { mutableStateOf("All") }
    val topPad = WindowInsets.statusBars.asPaddingValues().calculateTopPadding() + 86.dp
    val bottomPad = WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding() + 108.dp

    val filtered = remember(state.receipts, filter) {
        state.receipts.filter { r ->
            when (filter) {
                "Settlements" -> r.track == "self_agent_id" || r.track == "textile_fx"
                "Treasury" -> r.track == "altana"
                "Vault" -> r.track == "agent_vault"
                else -> true
            }
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 18.dp, end = 18.dp, top = topPad, bottom = bottomPad),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item(key = "activity_header", contentType = "header") {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column {
                    Text(
                        text = "ON-CHAIN AUDIT LEDGER",
                        color = MoharColors.MintBright,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold,
                        fontSize = 10.sp,
                        letterSpacing = 1.4.sp,
                    )
                    Text(
                        text = "Activity & Proofs",
                        color = MoharColors.TextPrimary,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 24.sp,
                    )
                }
                Surface(
                    onClick = onRefresh,
                    shape = RoundedCornerShape(999.dp),
                    color = MoharColors.SurfaceElevated,
                    border = BorderStroke(1.dp, MoharColors.MintBorder),
                ) {
                    Text(
                        text = if (state.refreshing) "Syncing…" else "Refresh",
                        color = MoharColors.MintBright,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold,
                        fontSize = 11.sp,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp),
                    )
                }
            }
        }

        // Filter Chips
        item(key = "filter_chips", contentType = "filters") {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(ACTIVITY_FILTERS, key = { it }) { item ->
                    val active = filter == item
                    Surface(
                        onClick = { filter = item },
                        shape = RoundedCornerShape(999.dp),
                        color = if (active) MoharColors.MintBright else MoharColors.Surface,
                        border = if (active) null else BorderStroke(1.dp, MoharColors.CardBorder),
                    ) {
                        Text(
                            text = item,
                            color = if (active) MoharColors.DarkOnMint else MoharColors.TextSecondary,
                            fontFamily = FontFamily.Monospace,
                            fontWeight = FontWeight.Bold,
                            fontSize = 11.sp,
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 7.dp),
                        )
                    }
                }
            }
        }

        // Bank-Statement Style Liquid Glass Receipt Cards
        items(filtered, key = { it.id }, contentType = { "receipt" }) { r ->
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .liquidPressClickable { onOpenReceipt(r) }
                    .moharGlassPanel(cornerRadius = 18.dp)
                    .padding(14.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(
                    modifier = Modifier.weight(1f),
                    verticalArrangement = Arrangement.spacedBy(3.dp),
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        StatusPill(
                            text = formatTrackBadge(r.track),
                            tone = if (r.statusCode in 200..299) "green" else "gold",
                        )
                        Text(
                            text = if (r.statusCode in 200..299) "Verified" else "Blocked",
                            color = MoharColors.TextMuted,
                            fontFamily = FontFamily.Monospace,
                            fontSize = 10.sp,
                        )
                    }
                    Text(
                        text = sanitizeCustomerText(r.action),
                        color = MoharColors.TextPrimary,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 13.sp,
                        maxLines = 2,
                    )
                    if (r.txHash != null) {
                        Text(
                            text = "TX ${r.txHash.take(12)}…${r.txHash.takeLast(6)}",
                            color = MoharColors.MintBright,
                            fontFamily = FontFamily.Monospace,
                            fontSize = 10.sp,
                        )
                    }
                }
                Spacer(modifier = Modifier.width(10.dp))
                Column(horizontalAlignment = Alignment.End) {
                    Text(
                        text = "${r.amountUsd} ${r.asset}",
                        color = MoharColors.TextPrimary,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold,
                        fontSize = 12.sp,
                    )
                    Text(
                        text = "Details →",
                        color = MoharColors.TextMuted,
                        fontFamily = FontFamily.Monospace,
                        fontSize = 10.sp,
                    )
                }
            }
        }
    }
}

@Composable
fun ReceiptDetailBottomSheet(
    receipt: ReceiptDto?,
    onDismiss: () -> Unit,
) {
    val context = LocalContext.current

    LiquidGlassOverlaySheet(
        visible = receipt != null,
        onDismiss = onDismiss,
    ) {
        val current = receipt ?: return@LiquidGlassOverlaySheet
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "Settlement Receipt",
                    color = MoharColors.TextPrimary,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 19.sp,
                )
                StatusPill(
                    text = if (current.statusCode in 200..299) "VERIFIED" else "BLOCKED",
                    tone = if (current.statusCode in 200..299) "green" else "red",
                )
            }

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .moharGlassPanel(cornerRadius = 16.dp, tintColor = Color(0x6E050D0B))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                ReceiptDetailRow("Action", sanitizeCustomerText(current.action))
                ReceiptDetailRow("Amount", "${current.amountUsd} ${current.asset}")
                ReceiptDetailRow("Account", current.actorLabel)
                ReceiptDetailRow("Network", if (current.network == "mainnet") "Celo Mainnet" else "Celo")
                if (current.note.isNotBlank()) {
                    ReceiptDetailRow("Verification", sanitizeCustomerText(current.note))
                }
            }

            current.txHash?.let { hash ->
                val url = current.explorerUrl ?: "${BuildConfig.EXPLORER_BASE_URL}/tx/$hash"
                Button(
                    onClick = {
                        runCatching {
                            context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                        }
                    },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = MoharColors.MintBright,
                        contentColor = MoharColors.DarkOnMint,
                    ),
                ) {
                    Text(
                        text = "Open Transaction on Celoscan ↗",
                        fontWeight = FontWeight.ExtraBold,
                    )
                }
            }

            Spacer(modifier = Modifier.height(6.dp))
        }
    }
}

@Composable
private fun ReceiptDetailRow(label: String, value: String) {
    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Text(
            text = label.uppercase(),
            color = MoharColors.TextMuted,
            fontFamily = FontFamily.Monospace,
            fontSize = 9.sp,
        )
        Text(
            text = value,
            color = MoharColors.TextPrimary,
            fontFamily = FontFamily.Monospace,
            fontSize = 12.sp,
        )
    }
}
