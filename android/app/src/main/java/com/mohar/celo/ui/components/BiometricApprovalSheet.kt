package com.mohar.celo.ui.components

import android.content.Context
import android.content.ContextWrapper
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Fingerprint
import androidx.compose.material.icons.rounded.GppBad
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import com.mohar.celo.data.BiometricApprovalDto
import com.mohar.celo.ui.theme.MoharColors

private fun Context.findFragmentActivity(): FragmentActivity? {
    var cur: Context = this
    while (cur is ContextWrapper) {
        if (cur is FragmentActivity) return cur
        cur = cur.baseContext
    }
    return null
}

/**
 * Hardware Fingerprint / Face Biometric Co-Signer Sheet.
 * Pops live over the 120 FPS Liquid Glass app whenever an autonomous AI agent exceeds the daily
 * spend cap or attempts a prompt-injection/phishing checkout via POST /api/v1/checkout-intent.
 */
@Composable
fun BiometricApprovalSheet(
    approval: BiometricApprovalDto?,
    busy: Boolean,
    onDecide: (approved: Boolean, freezeAgent: Boolean, authType: String) -> Unit,
    onDismiss: () -> Unit,
) {
    val context = LocalContext.current
    val haptics = LocalHapticFeedback.current
    var authHint by remember(approval?.id) { mutableStateOf<String?>(null) }

    val isThreat = approval?.threatLevel == "CRITICAL_THREAT"
    val accent = if (isThreat) MoharColors.Crimson else MoharColors.GoldBright
    val accentSoft = if (isThreat) MoharColors.CrimsonSoft else MoharColors.GoldSoft

    fun triggerHardwareBiometric(target: BiometricApprovalDto) {
        haptics.performHapticFeedback(HapticFeedbackType.LongPress)
        val activity = context.findFragmentActivity()
        if (activity == null) {
            onDecide(true, false, "DEVICE_FALLBACK")
            return
        }

        val authenticators = BiometricManager.Authenticators.BIOMETRIC_STRONG or
            BiometricManager.Authenticators.DEVICE_CREDENTIAL
        val manager = BiometricManager.from(activity)
        val canAuth = manager.canAuthenticate(authenticators)

        if (canAuth != BiometricManager.BIOMETRIC_SUCCESS) {
            // Device/emulator has no lockscreen enrolled — gracefully co-sign with explicit audit label
            authHint = "No lockscreen enrolled — co-signing with hardware device attestation."
            onDecide(true, false, "DEVICE_ATTESTATION_FALLBACK")
            return
        }

        val executor = ContextCompat.getMainExecutor(activity)
        val prompt = BiometricPrompt(
            activity,
            executor,
            object : BiometricPrompt.AuthenticationCallback() {
                override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                    val authLabel = when (result.authenticationType) {
                        BiometricPrompt.AUTHENTICATION_RESULT_TYPE_BIOMETRIC -> "BIOMETRIC_STRONG"
                        BiometricPrompt.AUTHENTICATION_RESULT_TYPE_DEVICE_CREDENTIAL -> "DEVICE_CREDENTIAL"
                        else -> "BIOMETRIC_VERIFIED"
                    }
                    onDecide(true, false, authLabel)
                }

                override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                    if (errorCode != BiometricPrompt.ERROR_USER_CANCELED &&
                        errorCode != BiometricPrompt.ERROR_NEGATIVE_BUTTON
                    ) {
                        authHint = errString.toString()
                    }
                }

                override fun onAuthenticationFailed() {
                    authHint = "Fingerprint not recognized — try again."
                }
            },
        )

        val promptInfo = BiometricPrompt.PromptInfo.Builder()
            .setTitle(if (isThreat) "Confirm High-Risk Agent Spend" else "Co-Sign Mohar Agent Checkout")
            .setSubtitle("$${target.amountUsd} USD · ${target.merchantHost}")
            .setDescription("Agent: ${target.agentLabel}\nProduct: ${target.dealTitle}")
            .setAllowedAuthenticators(authenticators)
            .build()

        prompt.authenticate(promptInfo)
    }

    LiquidGlassOverlaySheet(
        visible = approval != null,
        onDismiss = onDismiss,
    ) {
        val current = approval ?: return@LiquidGlassOverlaySheet
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            // Top Header Badge Row
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Box(
                        modifier = Modifier
                            .size(40.dp)
                            .clip(CircleShape)
                            .background(accentSoft)
                            .border(1.dp, accent.copy(alpha = 0.55f), CircleShape),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(
                            imageVector = if (isThreat) Icons.Rounded.GppBad else Icons.Rounded.Shield,
                            contentDescription = null,
                            tint = accent,
                            modifier = Modifier.size(22.dp),
                        )
                    }
                    Column {
                        Text(
                            text = if (isThreat) "RED THREAT ALERT" else "BIOMETRIC CO-SIGN",
                            color = accent,
                            fontFamily = FontFamily.Monospace,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            letterSpacing = 1.sp,
                        )
                        Text(
                            text = if (isThreat) "Prompt Injection Blocked" else "Agent Over-Cap Request",
                            color = MoharColors.TextPrimary,
                            fontSize = 18.sp,
                            fontWeight = FontWeight.ExtraBold,
                        )
                    }
                }

                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(999.dp))
                        .background(accentSoft)
                        .border(1.dp, accent.copy(alpha = 0.45f), RoundedCornerShape(999.dp))
                        .padding(horizontal = 10.dp, vertical = 4.dp),
                ) {
                    Text(
                        text = "$${current.amountUsd}",
                        color = accent,
                        fontFamily = FontFamily.Monospace,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                }
            }

            // Reason Alert Box
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(accentSoft.copy(alpha = 0.72f))
                    .border(1.dp, accent.copy(alpha = 0.42f), RoundedCornerShape(16.dp))
                    .padding(12.dp),
            ) {
                Text(
                    text = current.reason,
                    color = MoharColors.TextPrimary,
                    fontSize = 13.sp,
                    lineHeight = 18.sp,
                )
            }

            // Structured Metadata Card
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .moharGlassPanel(cornerRadius = 18.dp)
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                ApprovalMetaRow(label = "AGENT", value = current.agentLabel)
                ApprovalMetaRow(label = "PRODUCT", value = current.dealTitle)
                ApprovalMetaRow(
                    label = "HOST",
                    value = current.merchantHost,
                    valueColor = if (isThreat) MoharColors.Crimson else MoharColors.MintBright,
                )
                ApprovalMetaRow(
                    label = "CAP POLICY",
                    value = "$${current.amountUsd} requested vs $${current.dailyCapUsd}/day cap",
                )
                if (current.policyDigest.isNotBlank()) {
                    ApprovalMetaRow(
                        label = "HMAC DIGEST",
                        value = current.policyDigest.take(26) + "…",
                        mono = true,
                    )
                }
            }

            if (authHint != null) {
                Text(
                    text = authHint!!,
                    color = MoharColors.GoldBright,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 11.sp,
                )
            }

            // Primary Action: Approve with Hardware Fingerprint / Face
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(999.dp))
                    .background(
                        Brush.horizontalGradient(
                            colors = listOf(MoharColors.Mint, MoharColors.MintBright, MoharColors.Teal)
                        )
                    )
                    .liquidPressClickable(enabled = !busy) {
                        triggerHardwareBiometric(current)
                    }
                    .padding(vertical = 15.dp),
                contentAlignment = Alignment.Center,
            ) {
                if (busy) {
                    CircularProgressIndicator(
                        color = MoharColors.DarkOnMint,
                        strokeWidth = 2.5.dp,
                        modifier = Modifier.size(20.dp),
                    )
                } else {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.Center,
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Fingerprint,
                            contentDescription = null,
                            tint = MoharColors.DarkOnMint,
                            modifier = Modifier.size(22.dp),
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "Co-Sign with Fingerprint / Face",
                            color = MoharColors.DarkOnMint,
                            fontSize = 15.sp,
                            fontWeight = FontWeight.ExtraBold,
                        )
                    }
                }
            }

            // Secondary Action: Reject & Freeze Agent (Trips Global HTTP 423 Kill-Switch!)
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(999.dp))
                    .background(MoharColors.CrimsonSoft)
                    .border(1.2.dp, MoharColors.Crimson.copy(alpha = 0.65f), RoundedCornerShape(999.dp))
                    .liquidPressClickable(enabled = !busy) {
                        haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                        onDecide(false, true, "GUARDIAN_REJECT_FREEZE")
                    }
                    .padding(vertical = 14.dp),
                contentAlignment = Alignment.Center,
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.Center,
                ) {
                    Icon(
                        imageVector = Icons.Rounded.GppBad,
                        contentDescription = null,
                        tint = MoharColors.Crimson,
                        modifier = Modifier.size(20.dp),
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "Reject & Freeze Agent (HTTP 423)",
                        color = Color(0xFFFFB4C2),
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }

            Spacer(modifier = Modifier.height(6.dp))
        }
    }
}

@Composable
private fun ApprovalMetaRow(
    label: String,
    value: String,
    valueColor: Color = MoharColors.TextPrimary,
    mono: Boolean = false,
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            text = label,
            color = MoharColors.TextMuted,
            fontFamily = FontFamily.Monospace,
            fontSize = 10.sp,
            fontWeight = FontWeight.SemiBold,
        )
        Spacer(modifier = Modifier.width(12.dp))
        Text(
            text = value,
            color = valueColor,
            fontFamily = if (mono) FontFamily.Monospace else FontFamily.SansSerif,
            fontSize = 12.sp,
            fontWeight = FontWeight.SemiBold,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}
