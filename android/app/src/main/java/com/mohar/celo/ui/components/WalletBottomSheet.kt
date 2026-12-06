package com.mohar.celo.ui.components

import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mohar.celo.BuildConfig
import com.mohar.celo.data.CeloBalances
import com.mohar.celo.ui.theme.MoharColors

private val WALLET_ADDRESS_REGEX = Regex("^0x[a-fA-F0-9]{40}$")

private enum class MobileWalletBrand { METAMASK, VALORA, MINIPAY }

private fun buildMetaMaskDappDeepLink(): String {
    val hostPath = BuildConfig.API_BASE_URL
        .removePrefix("https://")
        .removePrefix("http://")
        .trimEnd('/')
    return "metamask://dapp/$hostPath/?returnToApp=1"
}

@Composable
fun WalletBottomSheet(
    visible: Boolean,
    connectedAddress: String?,
    balances: CeloBalances?,
    onConnectAddress: (String) -> Unit,
    onDisconnect: () -> Unit,
    onReplayTour: () -> Unit,
    onDismiss: () -> Unit,
) {
    val context = LocalContext.current
    var customAddress by remember { mutableStateOf("") }

    fun launchDeepLink(uriStr: String, label: String) {
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(uriStr)).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        runCatching { context.startActivity(intent) }.onFailure {
            Toast.makeText(
                context,
                "$label not installed — connect a Celo wallet or paste your 0x address below.",
                Toast.LENGTH_SHORT,
            ).show()
        }
    }

    fun pasteFromClipboard() {
        val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
        val clipText = cm?.primaryClip?.getItemAt(0)?.coerceToText(context)?.toString()?.trim().orEmpty()
        if (WALLET_ADDRESS_REGEX.matches(clipText)) {
            customAddress = clipText
            onConnectAddress(clipText)
            Toast.makeText(context, "Connected wallet from clipboard!", Toast.LENGTH_SHORT).show()
        } else if (clipText.isNotBlank()) {
            customAddress = clipText
            Toast.makeText(context, "Pasted text is not a 0x… EVM address.", Toast.LENGTH_SHORT).show()
        } else {
            Toast.makeText(context, "Clipboard is empty — copy your 0x address from MetaMask first.", Toast.LENGTH_SHORT).show()
        }
    }

    LiquidGlassOverlaySheet(
        visible = visible,
        onDismiss = onDismiss,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = if (connectedAddress != null) "Connected Celo Wallet" else "Connect Celo Wallet",
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 20.sp,
                    color = MoharColors.TextPrimary,
                )
                StatusPill(
                    text = if (connectedAddress != null) "MAINNET LIVE" else "CELO MAINNET",
                    tone = "green",
                )
            }

            if (connectedAddress != null) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(MoharColors.SurfaceElevated)
                        .border(1.dp, MoharColors.MintBorder, RoundedCornerShape(16.dp))
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Text(
                        text = connectedAddress,
                        color = MoharColors.TextPrimary,
                        fontFamily = FontFamily.Monospace,
                        fontSize = 12.sp,
                    )
                    Text(
                        text = if (balances != null) {
                            "${balances.usdcFormatted} USDC  ·  ${balances.celoFormatted} CELO"
                        } else {
                            "Reading Celo Mainnet balances…"
                        },
                        color = MoharColors.MintBright,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold,
                        fontSize = 14.sp,
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    OutlinedButton(
                        onClick = {
                            launchDeepLink(
                                "${BuildConfig.EXPLORER_BASE_URL}/address/$connectedAddress",
                                "Browser",
                            )
                        },
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, MoharColors.CardBorder),
                    ) {
                        Text("Celoscan ↗", color = MoharColors.MintBright, fontSize = 12.sp)
                    }
                    OutlinedButton(
                        onClick = {
                            onDismiss()
                            onReplayTour()
                        },
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, MoharColors.MintBorder),
                    ) {
                        Text("Replay Tour", color = MoharColors.TextPrimary, fontSize = 12.sp)
                    }
                }

                Button(
                    onClick = onDisconnect,
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = MoharColors.CrimsonSoft,
                        contentColor = Color(0xFFFDA4AF),
                    ),
                ) {
                    Text("Disconnect Wallet", fontWeight = FontWeight.Bold)
                }
            } else {
                Text(
                    text = "Tap MetaMask, Valora, or MiniPay to connect on Celo Mainnet, or paste your 0x address:",
                    color = MoharColors.TextSecondary,
                    fontSize = 13.sp,
                )

                // Mobile Wallet Brand Tiles with Recognizable Vector Logos
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    WalletBrandTile(
                        brand = MobileWalletBrand.METAMASK,
                        title = "MetaMask",
                        subtitle = "Auto-return",
                        modifier = Modifier.weight(1f),
                        onClick = { launchDeepLink(buildMetaMaskDappDeepLink(), "MetaMask Mobile") },
                    )
                    WalletBrandTile(
                        brand = MobileWalletBrand.VALORA,
                        title = "Valora",
                        subtitle = "Celo Wallet",
                        modifier = Modifier.weight(1f),
                        onClick = { launchDeepLink("celo://wallet", "Valora") },
                    )
                    WalletBrandTile(
                        brand = MobileWalletBrand.MINIPAY,
                        title = "MiniPay",
                        subtitle = "Opera Celo",
                        modifier = Modifier.weight(1f),
                        onClick = { launchDeepLink("https://minipay.opera.com", "MiniPay") },
                    )
                }

                Text(
                    text = "OR PASTE YOUR CELO MAINNET ADDRESS",
                    color = MoharColors.TextMuted,
                    fontFamily = FontFamily.Monospace,
                    fontWeight = FontWeight.Bold,
                    fontSize = 10.sp,
                )

                // Custom 0x Address Entry + 1-Tap Clipboard Paste
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    OutlinedTextField(
                        value = customAddress,
                        onValueChange = { customAddress = it },
                        placeholder = {
                            Text(
                                "Paste 0x… address",
                                color = MoharColors.TextMuted,
                                fontSize = 12.sp,
                            )
                        },
                        singleLine = true,
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(12.dp),
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = MoharColors.MintBright,
                            unfocusedBorderColor = MoharColors.CardBorder,
                            focusedTextColor = MoharColors.TextPrimary,
                            unfocusedTextColor = MoharColors.TextPrimary,
                        ),
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    OutlinedButton(
                        onClick = { pasteFromClipboard() },
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, MoharColors.CardBorder),
                    ) {
                        Text("Paste", color = MoharColors.TextPrimary, fontSize = 12.sp)
                    }
                    Spacer(modifier = Modifier.width(6.dp))
                    Button(
                        onClick = { onConnectAddress(customAddress) },
                        enabled = WALLET_ADDRESS_REGEX.matches(customAddress.trim()),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = MoharColors.Gold,
                            contentColor = MoharColors.DarkOnMint,
                        ),
                    ) {
                        Text("Use", fontWeight = FontWeight.Bold)
                    }
                }
            }

            Spacer(modifier = Modifier.height(6.dp))
        }
    }
}

@Composable
private fun WalletBrandTile(
    brand: MobileWalletBrand,
    title: String,
    subtitle: String,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    Surface(
        onClick = onClick,
        modifier = modifier,
        shape = RoundedCornerShape(16.dp),
        color = MoharColors.SurfaceElevated,
        border = BorderStroke(1.dp, MoharColors.CardBorder),
    ) {
        Column(
            modifier = Modifier.padding(vertical = 12.dp, horizontal = 8.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Box(
                modifier = Modifier
                    .size(34.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(Color(0x22FFFFFF)),
                contentAlignment = Alignment.Center,
            ) {
                WalletBrandLogo(brand = brand, modifier = Modifier.size(24.dp))
            }
            Text(
                text = title,
                color = MoharColors.TextPrimary,
                fontWeight = FontWeight.Bold,
                fontSize = 12.sp,
            )
            Text(
                text = subtitle,
                color = MoharColors.TextMuted,
                fontFamily = FontFamily.Monospace,
                fontSize = 10.sp,
            )
        }
    }
}

@Composable
private fun WalletBrandLogo(brand: MobileWalletBrand, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        when (brand) {
            MobileWalletBrand.METAMASK -> {
                // Iconic geometric orange fox head
                val outerFox = Path().apply {
                    moveTo(w * 0.14f, h * 0.14f)
                    lineTo(w * 0.44f, h * 0.34f)
                    lineTo(w * 0.56f, h * 0.34f)
                    lineTo(w * 0.86f, h * 0.14f)
                    lineTo(w * 0.90f, h * 0.58f)
                    lineTo(w * 0.50f, h * 0.88f)
                    lineTo(w * 0.10f, h * 0.58f)
                    close()
                }
                drawPath(outerFox, color = Color(0xFFF6851B))
                val lowerSnout = Path().apply {
                    moveTo(w * 0.24f, h * 0.56f)
                    lineTo(w * 0.50f, h * 0.88f)
                    lineTo(w * 0.76f, h * 0.56f)
                    lineTo(w * 0.50f, h * 0.66f)
                    close()
                }
                drawPath(lowerSnout, color = Color(0xFFCD6116))
                drawCircle(color = Color(0xFF161616), radius = w * 0.065f, center = Offset(w * 0.50f, h * 0.80f))
            }

            MobileWalletBrand.VALORA -> {
                // Celo / Valora interlocking green & gold rings
                val stroke = Stroke(width = w * 0.13f)
                drawCircle(
                    color = Color(0xFFFBCC5C),
                    radius = w * 0.28f,
                    center = Offset(w * 0.60f, h * 0.42f),
                    style = stroke,
                )
                drawCircle(
                    color = Color(0xFF35D07F),
                    radius = w * 0.28f,
                    center = Offset(w * 0.40f, h * 0.58f),
                    style = stroke,
                )
            }

            MobileWalletBrand.MINIPAY -> {
                // MiniPay emerald shield with lightning bolt
                val shield = Path().apply {
                    moveTo(w * 0.50f, h * 0.08f)
                    lineTo(w * 0.86f, h * 0.24f)
                    lineTo(w * 0.80f, h * 0.68f)
                    lineTo(w * 0.50f, h * 0.92f)
                    lineTo(w * 0.20f, h * 0.68f)
                    lineTo(w * 0.14f, h * 0.24f)
                    close()
                }
                drawPath(shield, color = Color(0xFF10B981))
                val bolt = Path().apply {
                    moveTo(w * 0.54f, h * 0.24f)
                    lineTo(w * 0.34f, h * 0.54f)
                    lineTo(w * 0.50f, h * 0.54f)
                    lineTo(w * 0.44f, h * 0.78f)
                    lineTo(w * 0.66f, h * 0.46f)
                    lineTo(w * 0.50f, h * 0.46f)
                    close()
                }
                drawPath(bolt, color = Color(0xFF05120D))
            }
        }
    }
}
