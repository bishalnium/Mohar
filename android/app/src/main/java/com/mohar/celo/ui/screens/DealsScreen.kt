package com.mohar.celo.ui.screens

import android.content.Intent
import android.net.Uri
import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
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
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mohar.celo.BuildConfig
import com.mohar.celo.R
import com.mohar.celo.data.CardValidator
import com.mohar.celo.data.GateDemoResponse
import com.mohar.celo.data.GeoDirectory
import com.mohar.celo.data.MerchantDealDto
import com.mohar.celo.ui.MoharUiState
import com.mohar.celo.ui.components.LiquidGlassOverlaySheet
import com.mohar.celo.ui.components.StatusPill
import com.mohar.celo.ui.components.liquidPressClickable
import com.mohar.celo.ui.components.moharGlassPanel
import com.mohar.celo.ui.theme.MoharColors
import kotlin.math.roundToInt

private val DealCardShape = RoundedCornerShape(22.dp)
private val DealScrimBrush = Brush.verticalGradient(
    listOf(Color.Transparent, Color(0xCC0A1512))
)
private val SHEET_MODES = listOf("x402" to "Live x402 Gate", "card" to "Secretless Checkout")

@Composable
fun DealsScreen(
    state: MoharUiState,
    dealBitmaps: Map<Int, ImageBitmap> = emptyMap(),
    onOpenDeal: (MerchantDealDto) -> Unit,
) {
    val topPad = WindowInsets.statusBars.asPaddingValues().calculateTopPadding() + 86.dp
    val bottomPad = WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding() + 108.dp

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 18.dp, end = 18.dp, top = topPad, bottom = bottomPad),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item(key = "deals_header", contentType = "header") {
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                    text = "VERIFIED MEMBER MARKETPLACE",
                    color = MoharColors.MintBright,
                    fontFamily = FontFamily.Monospace,
                    fontWeight = FontWeight.Bold,
                    fontSize = 10.sp,
                    letterSpacing = 1.4.sp,
                )
                Text(
                    text = "Regional deals protected from bot farms",
                    color = MoharColors.TextPrimary,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 24.sp,
                    lineHeight = 29.sp,
                )
                Text(
                    text = "Tap any merchant listing to slide up x402 micro-checkout or secretless Vault card checkout.",
                    color = MoharColors.TextSecondary,
                    fontSize = 13.sp,
                )
            }
        }

        items(state.deals, key = { it.id }, contentType = { "deal_card" }) { deal ->
            val listNum = deal.listPriceUsd.toDoubleOrNull() ?: 20.0
            val verNum = deal.verifiedPriceUsd.toDoubleOrNull() ?: 10.0
            val savePct = (((listNum - verNum) / listNum) * 100.0).roundToInt().coerceAtLeast(1)
            val drawableRes = when {
                deal.id.contains("dev") -> R.drawable.dark_infra
                deal.id.contains("sao") -> R.drawable.dark_coffee
                else -> R.drawable.dark_studio
            }
            val predecoded = dealBitmaps[drawableRes]

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .liquidPressClickable { onOpenDeal(deal) }
                    .moharGlassPanel(cornerRadius = 22.dp),
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(165.dp)
                ) {
                    if (predecoded != null) {
                        Image(
                            bitmap = predecoded,
                            contentDescription = deal.title,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize(),
                        )
                    } else {
                        Image(
                            painter = painterResource(id = drawableRes),
                            contentDescription = deal.title,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize(),
                        )
                    }
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .background(DealScrimBrush)
                    )
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        StatusPill(text = deal.category.uppercase(), tone = "muted")
                        StatusPill(text = "SAVE $savePct%", tone = "green")
                    }
                }

                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Text(
                        text = "${deal.merchant} · ${deal.city}",
                        color = MoharColors.TextMuted,
                        fontFamily = FontFamily.Monospace,
                        fontSize = 11.sp,
                    )
                    Text(
                        text = deal.title,
                        color = MoharColors.TextPrimary,
                        fontWeight = FontWeight.Bold,
                        fontSize = 17.sp,
                    )
                    Text(
                        text = deal.summary,
                        color = MoharColors.TextSecondary,
                        fontSize = 12.sp,
                        lineHeight = 18.sp,
                    )

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(top = 6.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Row(verticalAlignment = Alignment.Bottom) {
                            Text(
                                text = "$${deal.verifiedPriceUsd}",
                                color = MoharColors.TextPrimary,
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.ExtraBold,
                                fontSize = 22.sp,
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = "$${deal.listPriceUsd}",
                                color = MoharColors.TextMuted,
                                fontFamily = FontFamily.Monospace,
                                fontSize = 12.sp,
                                textDecoration = TextDecoration.LineThrough,
                                modifier = Modifier.padding(bottom = 3.dp),
                            )
                        }
                        StatusPill(
                            text = "+${deal.rebateUsdt} ${deal.corridorCurrency}",
                            tone = "gold",
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun DealCheckoutBottomSheet(
    deal: MerchantDealDto?,
    loadingScenario: String?,
    lastGateResult: GateDemoResponse?,
    onRunGateScenario: (String, String) -> Unit,
    onDismiss: () -> Unit,
) {
    val context = LocalContext.current
    val haptics = LocalHapticFeedback.current
    var sheetMode by remember(deal?.id) { mutableStateOf("x402") }

    // Secretless Checkout State with strict ISO-7812 Luhn + Geo autocomplete
    var fullName by remember(deal?.id) { mutableStateOf("") }
    var country by remember(deal?.id) { mutableStateOf("IN") }
    var street by remember(deal?.id) { mutableStateOf("") }
    var city by remember(deal?.id) { mutableStateOf("") }
    var cardNum by remember(deal?.id) { mutableStateOf("") }
    var expiry by remember(deal?.id) { mutableStateOf("") }
    var cvv by remember(deal?.id) { mutableStateOf("") }
    var localOrderId by remember(deal?.id) { mutableStateOf<String?>(null) }

    val matchedCountry = remember(country) { GeoDirectory.matchCountry(country) }
    val countrySuggestions = remember(country) { GeoDirectory.filterCountries(country) }
    val citySuggestions = remember(matchedCountry, country, city) {
        GeoDirectory.filterCities(matchedCountry?.code ?: country, city)
    }

    val cardCheck = remember(cardNum) { CardValidator.validateCardNumber(cardNum) }
    val expiryCheck = remember(expiry) { CardValidator.validateExpiry(expiry) }
    val cvvCheck = remember(cvv, cardCheck.brand) { CardValidator.validateCvv(cvv, cardCheck.brand) }
    val checkoutReady = fullName.trim().length >= 2 &&
        country.trim().length >= 2 &&
        street.trim().length >= 3 &&
        city.trim().length >= 2 &&
        cardCheck.valid &&
        expiryCheck.valid &&
        cvvCheck.valid

    val btnColor by animateColorAsState(
        targetValue = if (checkoutReady) MoharColors.MintBright else Color(0x18FFFFFF),
        label = "checkoutBtnBg",
    )

    LiquidGlassOverlaySheet(
        visible = deal != null,
        onDismiss = onDismiss,
    ) {
        val currentDeal = deal ?: return@LiquidGlassOverlaySheet
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = currentDeal.title,
                        color = MoharColors.TextPrimary,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 18.sp,
                    )
                    Text(
                        text = "$${currentDeal.verifiedPriceUsd} USD · +${currentDeal.rebateUsdt} ${currentDeal.corridorCurrency} rebate",
                        color = MoharColors.MintBright,
                        fontFamily = FontFamily.Monospace,
                        fontSize = 11.sp,
                    )
                }
            }

            // Liquid Glass Segmented Toggle: x402 Gate vs Card / Vault Checkout
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .moharGlassPanel(cornerRadius = 14.dp, tintColor = Color(0x66050D0B))
                    .padding(4.dp),
            ) {
                SHEET_MODES.forEach { (id, title) ->
                    val active = sheetMode == id
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(10.dp))
                            .background(if (active) MoharColors.MintBright else Color.Transparent)
                            .clickable { sheetMode = id }
                            .padding(vertical = 9.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            text = title,
                            color = if (active) MoharColors.DarkOnMint else MoharColors.TextSecondary,
                            fontWeight = FontWeight.Bold,
                            fontSize = 12.sp,
                        )
                    }
                }
            }

            if (sheetMode == "x402") {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        GateButton(
                            title = "Bot Check",
                            sub = "Blocks bots",
                            loading = loadingScenario == "bot_403",
                            tone = "red",
                            modifier = Modifier.weight(1f),
                            onClick = { onRunGateScenario("bot_403", currentDeal.id) },
                        )
                        GateButton(
                            title = "Member Access",
                            sub = "3/day free",
                            loading = loadingScenario == "verified_free",
                            tone = "green",
                            modifier = Modifier.weight(1f),
                            onClick = { onRunGateScenario("verified_free", currentDeal.id) },
                        )
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        GateButton(
                            title = "Anti-Sybil Cap",
                            sub = "1 per human",
                            loading = loadingScenario == "sibling_429",
                            tone = "gold",
                            modifier = Modifier.weight(1f),
                            onClick = { onRunGateScenario("sibling_429", currentDeal.id) },
                        )
                        GateButton(
                            title = "Pay $0.002 USDC",
                            sub = "Celo Mainnet",
                            loading = loadingScenario == "live_x402_paid",
                            tone = "mint",
                            modifier = Modifier.weight(1f),
                            onClick = {
                                haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                                onRunGateScenario("live_x402_paid", currentDeal.id)
                            },
                        )
                    }
                }

                lastGateResult?.let { res ->
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .moharGlassPanel(cornerRadius = 16.dp, tintColor = Color(0x70050C0A))
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text(
                                text = if (res.httpStatus in 200..299) "VERIFIED" else "BLOCKED",
                                color = MoharColors.TextMuted,
                                fontFamily = FontFamily.Monospace,
                                fontSize = 11.sp,
                            )
                            StatusPill(
                                text = res.stamp,
                                tone = when (res.httpStatus) {
                                    200 -> "green"
                                    429 -> "gold"
                                    else -> "red"
                                },
                            )
                        }
                        Text(
                            text = res.headline,
                            color = MoharColors.TextPrimary,
                            fontWeight = FontWeight.Bold,
                            fontSize = 14.sp,
                        )
                        Text(
                            text = res.detail,
                            color = MoharColors.TextSecondary,
                            fontSize = 12.sp,
                        )
                        res.receipt?.txHash?.let { hash ->
                            val explorer = res.receipt.explorerUrl ?: "${BuildConfig.EXPLORER_BASE_URL}/tx/$hash"
                            Text(
                                text = "TX ${hash.take(14)}…${hash.takeLast(6)}  Open Celoscan ↗",
                                color = MoharColors.MintBright,
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.Bold,
                                fontSize = 11.sp,
                                modifier = Modifier.clickable {
                                    runCatching {
                                        context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(explorer)))
                                    }
                                },
                            )
                        }
                    }
                }
            } else {
                if (localOrderId != null) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .moharGlassPanel(cornerRadius = 16.dp, tintColor = Color(0x70050C0A))
                            .padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        StatusPill(text = "ORDER CONFIRMED · $localOrderId", tone = "green")
                        Text(
                            text = "${currentDeal.title} — $${currentDeal.verifiedPriceUsd} USD",
                            color = MoharColors.TextPrimary,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            text = "Destination: $city, ${matchedCountry?.name ?: country} · Rebate queued: +${currentDeal.rebateUsdt} ${currentDeal.corridorCurrency}",
                            color = MoharColors.TextSecondary,
                            fontSize = 12.sp,
                        )
                        Button(
                            onClick = { localOrderId = null },
                            shape = RoundedCornerShape(12.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = MoharColors.SurfaceElevated,
                                contentColor = MoharColors.TextPrimary,
                            ),
                        ) {
                            Text("New Checkout")
                        }
                    }
                } else {
                    val fieldColors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = MoharColors.MintBright,
                        unfocusedBorderColor = MoharColors.CardBorder,
                        focusedTextColor = MoharColors.TextPrimary,
                        unfocusedTextColor = MoharColors.TextPrimary,
                        focusedContainerColor = Color(0x66050D0B),
                        unfocusedContainerColor = Color(0x52050D0B),
                    )

                    OutlinedTextField(
                        value = fullName,
                        onValueChange = { fullName = it },
                        label = { Text("Full Name", fontSize = 11.sp) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp),
                        colors = fieldColors,
                    )

                    OutlinedTextField(
                        value = country,
                        onValueChange = { country = it },
                        label = {
                            Text(
                                text = "Country (${matchedCountry?.name ?: "Type IN, BR…"})",
                                fontSize = 11.sp,
                            )
                        },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp),
                        colors = fieldColors,
                    )
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        items(countrySuggestions, key = { it.code }) { opt ->
                            Surface(
                                onClick = { country = opt.code },
                                shape = RoundedCornerShape(999.dp),
                                color = if (country.equals(opt.code, ignoreCase = true)) MoharColors.MintSoft else Color(0x5512201C),
                                border = BorderStroke(1.dp, MoharColors.CardBorder),
                            ) {
                                Text(
                                    text = "${opt.code} · ${opt.name}",
                                    color = MoharColors.TextPrimary,
                                    fontFamily = FontFamily.Monospace,
                                    fontSize = 10.sp,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                                )
                            }
                        }
                    }

                    OutlinedTextField(
                        value = street,
                        onValueChange = { street = it },
                        label = { Text("Street Address", fontSize = 11.sp) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp),
                        colors = fieldColors,
                    )

                    OutlinedTextField(
                        value = city,
                        onValueChange = { city = it },
                        label = { Text("City", fontSize = 11.sp) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp),
                        colors = fieldColors,
                    )
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        items(citySuggestions, key = { it }) { suggestion ->
                            Surface(
                                onClick = { city = suggestion },
                                shape = RoundedCornerShape(999.dp),
                                color = Color(0x5512201C),
                                border = BorderStroke(1.dp, MoharColors.CardBorder),
                            ) {
                                Text(
                                    text = suggestion,
                                    color = MoharColors.MintBright,
                                    fontSize = 11.sp,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                                )
                            }
                        }
                    }

                    OutlinedTextField(
                        value = cardNum,
                        onValueChange = { cardNum = CardValidator.formatCardNumber(it) },
                        label = {
                            Text(
                                text = "Card Number (${cardCheck.brand.label}${if (cardCheck.valid) " ✓" else ""})",
                                fontSize = 11.sp,
                            )
                        },
                        supportingText = cardCheck.error?.let { err ->
                            { Text(err, color = Color(0xFFFDA4AF), fontSize = 10.sp) }
                        },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp),
                        colors = fieldColors,
                    )

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        OutlinedTextField(
                            value = expiry,
                            onValueChange = { expiry = CardValidator.formatExpiry(it) },
                            label = { Text("MM/YY", fontSize = 11.sp) },
                            supportingText = expiryCheck.error?.let { err ->
                                { Text(err, color = Color(0xFFFDA4AF), fontSize = 10.sp) }
                            },
                            singleLine = true,
                            modifier = Modifier.weight(1f),
                            shape = RoundedCornerShape(12.dp),
                            colors = fieldColors,
                        )
                        OutlinedTextField(
                            value = cvv,
                            onValueChange = { cvv = CardValidator.formatCvv(it, cardCheck.brand) },
                            label = { Text("CVV", fontSize = 11.sp) },
                            supportingText = cvvCheck.error?.let { err ->
                                { Text(err, color = Color(0xFFFDA4AF), fontSize = 10.sp) }
                            },
                            visualTransformation = PasswordVisualTransformation(),
                            singleLine = true,
                            modifier = Modifier.weight(1f),
                            shape = RoundedCornerShape(12.dp),
                            colors = fieldColors,
                        )
                    }

                    Button(
                        onClick = {
                            if (checkoutReady) {
                                haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                                localOrderId = "MHR-${System.currentTimeMillis().toString().takeLast(6)}"
                            }
                        },
                        enabled = checkoutReady,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(999.dp),
                        contentPadding = PaddingValues(vertical = 14.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = btnColor,
                            contentColor = if (checkoutReady) MoharColors.DarkOnMint else MoharColors.TextMuted,
                            disabledContainerColor = Color(0x18FFFFFF),
                            disabledContentColor = MoharColors.TextMuted,
                        ),
                    ) {
                        Text(
                            text = if (checkoutReady) {
                                "Complete Checkout · $${currentDeal.verifiedPriceUsd} USD  Ready ✓"
                            } else {
                                "Complete Checkout · $${currentDeal.verifiedPriceUsd} USD"
                            },
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 13.sp,
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(10.dp))
        }
    }
}

@Composable
private fun GateButton(
    title: String,
    sub: String,
    loading: Boolean,
    tone: String,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    val (bg, border, titleColor) = when (tone) {
        "red" -> Triple(MoharColors.CrimsonSoft, Color(0x55F43F5E), Color(0xFFFDA4AF))
        "gold" -> Triple(MoharColors.GoldSoft, Color(0x55D4A853), MoharColors.GoldBright)
        "mint" -> Triple(Color(0x2E10B981), MoharColors.MintBright, MoharColors.MintBright)
        else -> Triple(MoharColors.MintSoft, MoharColors.MintBorder, MoharColors.TextPrimary)
    }

    Surface(
        onClick = onClick,
        enabled = !loading,
        modifier = modifier,
        shape = RoundedCornerShape(14.dp),
        color = bg,
        border = BorderStroke(1.dp, border),
    ) {
        Column(modifier = Modifier.padding(12.dp)) {
            Text(
                text = if (loading) "Running…" else title,
                color = titleColor,
                fontWeight = FontWeight.Bold,
                fontSize = 13.sp,
            )
            Text(
                text = sub,
                color = MoharColors.TextSecondary,
                fontFamily = FontFamily.Monospace,
                fontSize = 10.sp,
            )
        }
    }
}
