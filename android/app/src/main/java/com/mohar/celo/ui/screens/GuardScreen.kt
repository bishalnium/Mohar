package com.mohar.celo.ui.screens

import androidx.compose.animation.animateColorAsState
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
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mohar.celo.ui.MoharUiState
import com.mohar.celo.ui.components.StatusPill
import com.mohar.celo.ui.components.moharGlassPanel
import com.mohar.celo.ui.theme.MoharColors

private val VAULT_MODES = listOf(false to "Orient", true to "Blackout")
private val GuardCardShape = RoundedCornerShape(22.dp)

@Composable
fun GuardScreen(
    state: MoharUiState,
    onToggleKillSwitch: () -> Unit,
    onEvaluateRule: (String, String, Double) -> Unit,
    onToggleVaultPreview: (Boolean) -> Unit,
) {
    val topPad = WindowInsets.statusBars.asPaddingValues().calculateTopPadding() + 86.dp
    val bottomPad = WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding() + 108.dp

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 18.dp, end = 18.dp, top = topPad, bottom = bottomPad),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item(key = "guard_header", contentType = "header") {
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                    text = "SECURITY & POLICY CONTROL",
                    color = MoharColors.Gold,
                    fontFamily = FontFamily.Monospace,
                    fontWeight = FontWeight.Bold,
                    fontSize = 10.sp,
                    letterSpacing = 1.4.sp,
                )
                Text(
                    text = "Autonomous Policy Guard",
                    color = MoharColors.TextPrimary,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 24.sp,
                )
            }
        }

        // 1. Isolated Tactile Shared Emergency Kill-Switch Card (does not recompose whole LazyColumn)
        item(key = "kill_switch", contentType = "kill_switch") {
            KillSwitchCard(
                paused = state.securityPolicy.agentPaused,
                dailyCapUsd = state.securityPolicy.dailyCapUsd,
                busy = state.killSwitchBusy,
                onToggleKillSwitch = onToggleKillSwitch,
            )
        }

        // 2. 5-Stage Autonomous Deal Sniper Evaluator (Liquid Glass)
        item(key = "policy_verifier", contentType = "policy") {
            val dealId = state.deals.firstOrNull()?.id ?: "deal-dev-pack"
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
                        text = "5-Stage Policy Verifier",
                        color = MoharColors.TextPrimary,
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp,
                    )
                    state.policyEvaluation?.let { ev ->
                        StatusPill(
                            text = if (ev.approved) "APPROVED · 200" else "BLOCKED · ${ev.httpStatus}",
                            tone = if (ev.approved) "green" else "red",
                        )
                    } ?: StatusPill(text = "HMAC-SHA256", tone = "muted")
                }

                // 3 One-Tap Security Test Scenarios
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Button(
                        onClick = { onEvaluateRule(dealId, "news.ycombinator.com", 3.50) },
                        enabled = !state.policyEvaluating,
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(12.dp),
                        contentPadding = PaddingValues(vertical = 10.dp, horizontal = 6.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = MoharColors.MintSoft,
                            contentColor = MoharColors.MintBright,
                        ),
                    ) {
                        Text("Safe $3.50", fontFamily = FontFamily.Monospace, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    }
                    Button(
                        onClick = { onEvaluateRule(dealId, "evil-phish-login.xyz", 2.00) },
                        enabled = !state.policyEvaluating,
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(12.dp),
                        contentPadding = PaddingValues(vertical = 10.dp, horizontal = 6.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = MoharColors.CrimsonSoft,
                            contentColor = Color(0xFFFDA4AF),
                        ),
                    ) {
                        Text("Phishing", fontFamily = FontFamily.Monospace, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    }
                    Button(
                        onClick = { onEvaluateRule(dealId, "mohar.store", 12.00) },
                        enabled = !state.policyEvaluating,
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(12.dp),
                        contentPadding = PaddingValues(vertical = 10.dp, horizontal = 6.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = MoharColors.GoldSoft,
                            contentColor = MoharColors.GoldBright,
                        ),
                    ) {
                        Text("Over $12", fontFamily = FontFamily.Monospace, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    }
                }

                state.policyEvaluation?.let { ev ->
                    Column(verticalArrangement = Arrangement.spacedBy(7.dp)) {
                        ev.steps.forEach { step ->
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(if (step.passed) Color(0x1410B981) else Color(0x1EF43F5E))
                                    .border(
                                        1.dp,
                                        if (step.passed) Color(0x3334D399) else Color(0x55F43F5E),
                                        RoundedCornerShape(12.dp),
                                    )
                                    .padding(horizontal = 12.dp, vertical = 9.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = step.label,
                                        color = MoharColors.TextPrimary,
                                        fontWeight = FontWeight.SemiBold,
                                        fontSize = 12.sp,
                                    )
                                    Text(
                                        text = step.detail,
                                        color = MoharColors.TextSecondary,
                                        fontSize = 11.sp,
                                    )
                                }
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(
                                    text = if (step.passed) "PASS" else "DENY",
                                    color = if (step.passed) MoharColors.MintBright else Color(0xFFFDA4AF),
                                    fontFamily = FontFamily.Monospace,
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 11.sp,
                                )
                            }
                        }

                        Text(
                            text = "HMAC Digest: ${ev.integrityHash}",
                            color = MoharColors.MintBright,
                            fontFamily = FontFamily.Monospace,
                            fontSize = 11.sp,
                            modifier = Modifier.padding(top = 4.dp),
                        )
                    }
                } ?: Text(
                    text = "Tap any test above to verify Anti-Phishing host blocking, Altana spend caps, live Textile FX triggers, and HMAC-SHA256 signing.",
                    color = MoharColors.TextSecondary,
                    fontSize = 12.sp,
                )
            }
        }

        // 3. Agent Vault Enclave Privacy Toggle (Liquid Glass)
        item(key = "vault_enclave", contentType = "vault") {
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
                        text = "Agent Vault Enclave",
                        color = MoharColors.TextPrimary,
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp,
                    )
                    Row(
                        modifier = Modifier
                            .clip(RoundedCornerShape(999.dp))
                            .background(Color(0xFF060B09))
                            .border(1.dp, MoharColors.CardBorder, RoundedCornerShape(999.dp))
                            .padding(3.dp),
                    ) {
                        VAULT_MODES.forEach { (isBlackout, label) ->
                            val selected = state.vaultPreviewBlackout == isBlackout
                            Text(
                                text = label,
                                color = if (selected) MoharColors.DarkOnMint else MoharColors.TextSecondary,
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.Bold,
                                fontSize = 10.sp,
                                modifier = Modifier
                                    .clip(RoundedCornerShape(999.dp))
                                    .background(if (selected) MoharColors.MintBright else Color.Transparent)
                                    .clickable { onToggleVaultPreview(isBlackout) }
                                    .padding(horizontal = 10.dp, vertical = 5.dp),
                            )
                        }
                    }
                }

                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(Color(0xFF050908))
                        .border(1.dp, MoharColors.CardBorder, RoundedCornerShape(14.dp))
                        .padding(14.dp),
                ) {
                    if (state.vaultPreviewBlackout) {
                        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text(
                                text = "ENCLAVE BLACKOUT ACTIVE",
                                color = MoharColors.MintBright,
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.Bold,
                                fontSize = 11.sp,
                            )
                            Text(
                                text = "Target: ${state.vaultProof.loginSite} · DOM Snapshot: ${state.vaultProof.snapshotBlockedReason ?: "sensitive_data_blocked"}",
                                color = MoharColors.TextSecondary,
                                fontFamily = FontFamily.Monospace,
                                fontSize = 11.sp,
                            )
                        }
                    } else {
                        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text(
                                text = "PRE-FILL ORIENTATION READ SURFACE",
                                color = MoharColors.GoldBright,
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.Bold,
                                fontSize = 11.sp,
                            )
                            Text(
                                text = "Agent locates login inputs before av_* mock tokens enter the proxy enclave.",
                                color = MoharColors.TextSecondary,
                                fontSize = 12.sp,
                            )
                        }
                    }
                }
            }
        }

        // 4. Altana Scoped Treasury Card (Liquid Glass)
        item(key = "altana_treasury", contentType = "altana") {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .moharGlassPanel(
                        cornerRadius = 22.dp,
                        bottomRimColor = Color(0x70D4A853),
                    )
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Altana Smart Treasury",
                        color = MoharColors.TextPrimary,
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp,
                    )
                    StatusPill(text = "NON-CUSTODIAL", tone = "gold")
                }
                Text(
                    text = "Session Cap: $0.05 / $${state.altanaProof.dailySpendCapUsd} USDC",
                    color = MoharColors.TextSecondary,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 12.sp,
                )
                LinearProgressIndicator(
                    progress = { 0.14f },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(7.dp)
                        .clip(RoundedCornerShape(999.dp)),
                    color = MoharColors.MintBright,
                    trackColor = Color(0x18FFFFFF),
                )
                Text(
                    text = "Over-cap test: ${state.altanaProof.negativePolicyTest?.errorCode ?: "spend_limit_exceeded"} · Revoked key valid: ${state.altanaProof.revokeDemo?.keyValidAfterRevoke ?: false}",
                    color = MoharColors.TextMuted,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 10.sp,
                )
            }
        }
    }
}

@Composable
private fun KillSwitchCard(
    paused: Boolean,
    dailyCapUsd: Double,
    busy: Boolean,
    onToggleKillSwitch: () -> Unit,
) {
    val haptics = LocalHapticFeedback.current
    val ksBg by animateColorAsState(
        targetValue = if (paused) Color(0x48F43F5E) else Color(0x460D281E),
        label = "ksBg",
    )
    val ksRim by animateColorAsState(
        targetValue = if (paused) Color(0xBBF43F5E) else Color(0x8834D399),
        label = "ksRim",
    )

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .moharGlassPanel(
                cornerRadius = 22.dp,
                tintColor = ksBg,
                topRimColor = Color(0xB3FFFFFF),
                bottomRimColor = ksRim,
                strokeWidth = 1.5.dp,
            )
            .padding(18.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "Emergency Kill-Switch",
                    color = MoharColors.TextPrimary,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 18.sp,
                )
                Text(
                    text = if (paused) {
                        "PAUSED · All checkouts return HTTP 423 across Android & Web"
                    } else {
                        "ARMED · Active within $$dailyCapUsd/day cap"
                    },
                    color = MoharColors.TextSecondary,
                    fontSize = 12.sp,
                )
            }
            Spacer(modifier = Modifier.width(12.dp))
            Switch(
                checked = paused,
                enabled = !busy,
                onCheckedChange = {
                    haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                    onToggleKillSwitch()
                },
                colors = SwitchDefaults.colors(
                    checkedThumbColor = Color.White,
                    checkedTrackColor = MoharColors.Crimson,
                    uncheckedThumbColor = MoharColors.DarkOnMint,
                    uncheckedTrackColor = MoharColors.MintBright,
                ),
            )
        }
    }
}
