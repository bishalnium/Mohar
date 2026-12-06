package com.mohar.celo.ui.components

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.State
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.layer.GraphicsLayer
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mohar.celo.ui.theme.MoharColors

private val PillShape = RoundedCornerShape(999.dp)

/**
 * Exact mobile counterpart to the Mohar webpage's AuroraCanvas + FloatingWatermarks:
 * 1. Top-Right: ZK Human Verification Shield + Biometric Fingerprint Arcs (Self Agent ID)
 * 2. Mid-Left: Scoped Smart Treasury Session Key (Altana)
 * 3. Mid-Right: Global Currency FX Exchange Orbit `$ ⇄ ₹` (Textile FX — slow continuous 95s rotation!)
 * 4. Bottom-Left: Zero-Secret Credential Vault Enclave Padlock (Agent Vault)
 *
 * 120 FPS Zero-Allocation Architecture:
 * Every symbol's Paths, Brushes, and Strokes are built ONCE inside [drawWithCache].
 * Animation values are read ONLY inside GPU [graphicsLayer] lambdas -> ZERO recomposition,
 * ZERO per-frame allocations, pure GPU matrix transforms that live-refract through Liquid Glass!
 */
@Composable
fun MoharAuroraBackground(modifier: Modifier = Modifier) {
    val density = LocalDensity.current
    val transition = rememberInfiniteTransition(label = "moharWatermarks")

    // Exact webpage slow hypnotic cadences (15s–95s) kept as State<Float> so this composable NEVER recomposes!
    val shieldFloat = transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 9000, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "shieldFloat",
    )
    val keyFloat = transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 8500, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "keyFloat",
    )
    val fxBob = transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 7500, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "fxBob",
    )
    val fxSpin = transition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 95000, easing = LinearEasing),
            repeatMode = RepeatMode.Restart,
        ),
        label = "fxSpin",
    )
    val vaultFloat = transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 10500, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "vaultFloat",
    )
    val auroraDrift = transition.animateFloat(
        initialValue = -1f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 14000, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "auroraDrift",
    )

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(MoharColors.Obsidian)
    ) {
        // Layer A: Static cached base aurora + subtle emerald architectural micro-grid (0 per-frame work)
        Spacer(
            modifier = Modifier
                .fillMaxSize()
                .drawWithCache {
                    val w = size.width
                    val h = size.height

                    val c1 = Offset(w * 0.18f, h * 0.14f)
                    val r1 = w * 0.92f
                    val glow1 = Brush.radialGradient(
                        colors = listOf(Color(0x6610B981), Color(0x2610B981), Color.Transparent),
                        center = c1,
                        radius = r1,
                    )

                    val c2 = Offset(w * 0.86f, h * 0.44f)
                    val r2 = w * 0.78f
                    val glow2 = Brush.radialGradient(
                        colors = listOf(Color(0x4634D399), Color(0x182DD4BF), Color.Transparent),
                        center = c2,
                        radius = r2,
                    )

                    val c3 = Offset(w * 0.34f, h * 0.84f)
                    val r3 = w * 0.76f
                    val glow3 = Brush.radialGradient(
                        colors = listOf(Color(0x36D4A853), Color(0x1610B981), Color.Transparent),
                        center = c3,
                        radius = r3,
                    )

                    val gridStep = 40.dp.toPx()
                    val gridPath = Path().apply {
                        var x = 0f
                        while (x <= w) {
                            moveTo(x, 0f)
                            lineTo(x, h)
                            x += gridStep
                        }
                        var y = 0f
                        while (y <= h) {
                            moveTo(0f, y)
                            lineTo(w, y)
                            y += gridStep
                        }
                    }
                    val gridStroke = Stroke(width = 0.65.dp.toPx())

                    onDrawBehind {
                        drawCircle(brush = glow1, radius = r1, center = c1)
                        drawCircle(brush = glow2, radius = r2, center = c2)
                        drawCircle(brush = glow3, radius = r3, center = c3)
                        drawPath(gridPath, color = Color(0x1034D399), style = gridStroke)
                    }
                }
        )

        // Layer B: Gently breathing emerald aurora orb (cached once, GPU-translated only!)
        Spacer(
            modifier = Modifier
                .align(Alignment.TopCenter)
                .size(340.dp)
                .graphicsLayer {
                    val d = auroraDrift.value
                    translationX = with(density) { (d * 34f).dp.toPx() }
                    translationY = with(density) { (d * 18f).dp.toPx() }
                }
                .drawWithCache {
                    val r = size.width * 0.5f
                    val center = Offset(r, r)
                    val orb = Brush.radialGradient(
                        colors = listOf(Color(0x3434D399), Color(0x1210B981), Color.Transparent),
                        center = center,
                        radius = r,
                    )
                    onDrawBehind {
                        drawCircle(brush = orb, radius = r, center = center)
                    }
                }
        )

        // Symbol 1 (Top-Right): ZK Human Identity Verification Shield + Biometric Fingerprint (Self Agent ID)
        ZkShieldWatermark(
            floatState = shieldFloat,
            modifier = Modifier
                .align(Alignment.TopEnd)
                .offset(x = 36.dp, y = 76.dp)
                .size(250.dp),
        )

        // Symbol 2 (Mid-Left): Scoped Smart Treasury Session Key (Altana)
        TreasuryKeyWatermark(
            floatState = keyFloat,
            modifier = Modifier
                .align(Alignment.CenterStart)
                .offset(x = (-24).dp, y = (-58).dp)
                .size(210.dp),
        )

        // Symbol 3 (Mid-Right): Global Stablecoin FX Exchange Orbit ($ ⇄ ₹ — Textile FX)
        FxOrbitWatermark(
            bobState = fxBob,
            spinState = fxSpin,
            modifier = Modifier
                .align(Alignment.CenterEnd)
                .offset(x = 28.dp, y = 88.dp)
                .size(230.dp),
        )

        // Symbol 4 (Bottom-Left): Zero-Secret Credential Vault Enclave Lock (Agent Vault)
        VaultEnclaveLockWatermark(
            floatState = vaultFloat,
            modifier = Modifier
                .align(Alignment.BottomStart)
                .offset(x = (-28).dp, y = (-42).dp)
                .size(235.dp),
        )
    }
}

/**
 * Symbol 1 — Matches webpage FloatingWatermarks.tsx: ZK Human Verification Shield + Biometric Fingerprint.
 */
@Composable
private fun ZkShieldWatermark(
    floatState: State<Float>,
    modifier: Modifier = Modifier,
) {
    val density = LocalDensity.current
    Spacer(
        modifier = modifier
            .graphicsLayer {
                val t = floatState.value
                translationY = with(density) { (t * 22f).dp.toPx() }
                translationX = with(density) { (t * -14f).dp.toPx() }
                rotationZ = -2f + t * 5f
            }
            .drawWithCache {
                val sx = size.width / 320f
                val sy = size.height / 320f
                fun px(x: Float) = x * sx
                fun py(y: Float) = y * sy

                val outerShield = Path().apply {
                    moveTo(px(160f), py(26f))
                    lineTo(px(266f), py(70f))
                    lineTo(px(266f), py(152f))
                    cubicTo(px(266f), py(220f), px(220f), py(272f), px(160f), py(296f))
                    cubicTo(px(100f), py(272f), px(54f), py(220f), px(54f), py(152f))
                    lineTo(px(54f), py(70f))
                    close()
                }
                val innerShield = Path().apply {
                    moveTo(px(160f), py(54f))
                    lineTo(px(240f), py(88f))
                    lineTo(px(240f), py(150f))
                    cubicTo(px(240f), py(203f), px(205f), py(245f), px(160f), py(266f))
                    cubicTo(px(115f), py(245f), px(80f), py(203f), px(80f), py(150f))
                    lineTo(px(80f), py(88f))
                    close()
                }
                val fpOuter = Path().apply {
                    moveTo(px(126f), py(146f))
                    cubicTo(px(126f), py(127f), px(141f), py(112f), px(160f), py(112f))
                    cubicTo(px(179f), py(112f), px(194f), py(127f), px(194f), py(146f))
                    cubicTo(px(194f), py(176f), px(184f), py(196f), px(168f), py(212f))
                }
                val fpMid = Path().apply {
                    moveTo(px(142f), py(148f))
                    cubicTo(px(142f), py(138f), px(150f), py(130f), px(160f), py(130f))
                    cubicTo(px(170f), py(130f), px(178f), py(138f), px(178f), py(148f))
                    cubicTo(px(178f), py(168f), px(171f), py(184f), px(156f), py(198f))
                }
                val fpCore = Path().apply {
                    moveTo(px(158f), py(148f))
                    cubicTo(px(158f), py(164f), px(154f), py(176f), px(144f), py(188f))
                }
                val fpLeft = Path().apply {
                    moveTo(px(114f), py(166f))
                    cubicTo(px(116f), py(186f), px(126f), py(202f), px(140f), py(214f))
                }

                val strokeMain = Stroke(width = 1.7.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round)
                val strokeDashed = Stroke(
                    width = 1.3.dp.toPx(),
                    pathEffect = PathEffect.dashPathEffect(floatArrayOf(6.dp.toPx(), 7.dp.toPx())),
                )
                val strokeFp = Stroke(width = 1.8.dp.toPx(), cap = StrokeCap.Round)

                onDrawBehind {
                    drawPath(outerShield, color = Color(0x0E10B981))
                    drawPath(outerShield, color = Color(0x4734D399), style = strokeMain)
                    drawPath(innerShield, color = Color(0x4CD4A853), style = strokeDashed)
                    drawPath(fpOuter, color = Color(0x4734D399), style = strokeFp)
                    drawPath(fpMid, color = Color(0x4734D399), style = strokeFp)
                    drawPath(fpCore, color = Color(0x5CD4A853), style = strokeFp)
                    drawPath(fpLeft, color = Color(0x4034D399), style = strokeMain)
                }
            }
    )
}

/**
 * Symbol 2 — Matches webpage FloatingWatermarks.tsx: Scoped Smart Treasury Session Key (Altana).
 */
@Composable
private fun TreasuryKeyWatermark(
    floatState: State<Float>,
    modifier: Modifier = Modifier,
) {
    val density = LocalDensity.current
    Spacer(
        modifier = modifier
            .graphicsLayer {
                val t = floatState.value
                translationY = with(density) { (t * 24f).dp.toPx() }
                rotationZ = -4f + t * 9f
            }
            .drawWithCache {
                val sx = size.width / 260f
                val sy = size.height / 260f
                fun px(x: Float) = x * sx
                fun py(y: Float) = y * sy

                val bowCenter = Offset(px(94f), py(130f))
                val bowOuterR = px(42f)
                val bowInnerR = px(16f)
                val shaftPath = Path().apply {
                    moveTo(px(136f), py(130f))
                    lineTo(px(228f), py(130f))
                    moveTo(px(188f), py(130f))
                    lineTo(px(188f), py(154f))
                    moveTo(px(212f), py(130f))
                    lineTo(px(212f), py(148f))
                }
                val strokeKey = Stroke(width = 2.0.dp.toPx(), cap = StrokeCap.Round)
                val strokeInner = Stroke(width = 1.6.dp.toPx())

                onDrawBehind {
                    drawCircle(color = Color(0x10D4A853), radius = bowOuterR, center = bowCenter)
                    drawCircle(color = Color(0x4AD4A853), radius = bowOuterR, center = bowCenter, style = strokeKey)
                    drawCircle(color = Color(0x5234D399), radius = bowInnerR, center = bowCenter, style = strokeInner)
                    drawPath(shaftPath, color = Color(0x4AD4A853), style = strokeKey)
                }
            }
    )
}

/**
 * Symbol 3 — Matches webpage FloatingWatermarks.tsx: Global FX Orbit Ring + Exchange Arrows + `$ ⇄ ₹`.
 */
@Composable
private fun FxOrbitWatermark(
    bobState: State<Float>,
    spinState: State<Float>,
    modifier: Modifier = Modifier,
) {
    val density = LocalDensity.current
    Box(
        modifier = modifier.graphicsLayer {
            translationY = with(density) { (bobState.value * -20f).dp.toPx() }
        },
        contentAlignment = Alignment.Center,
    ) {
        // Slowly spinning outer dashed orbit + dual gold/teal exchange arrows (95s full turn)
        Spacer(
            modifier = Modifier
                .fillMaxSize()
                .graphicsLayer {
                    rotationZ = spinState.value
                }
                .drawWithCache {
                    val sx = size.width / 300f
                    val sy = size.height / 300f
                    fun px(x: Float) = x * sx
                    fun py(y: Float) = y * sy

                    val center = Offset(px(150f), py(150f))
                    val orbitR = px(118f)
                    val arcRect = Rect(px(56f), py(56f), px(244f), py(244f))

                    val topRightArc = Path().apply {
                        addArc(arcRect, -90f, 90f)
                    }
                    val topRightArrow = Path().apply {
                        moveTo(px(234f), py(140f))
                        lineTo(px(244f), py(152f))
                        lineTo(px(254f), py(140f))
                    }
                    val bottomLeftArc = Path().apply {
                        addArc(arcRect, 90f, 90f)
                    }
                    val bottomLeftArrow = Path().apply {
                        moveTo(px(46f), py(160f))
                        lineTo(px(56f), py(148f))
                        lineTo(px(66f), py(160f))
                    }

                    val strokeDashed = Stroke(
                        width = 1.4.dp.toPx(),
                        pathEffect = PathEffect.dashPathEffect(floatArrayOf(9.dp.toPx(), 9.dp.toPx())),
                    )
                    val strokeArc = Stroke(width = 2.0.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round)

                    onDrawBehind {
                        drawCircle(color = Color(0x3D2DD4BF), radius = orbitR, center = center, style = strokeDashed)
                        drawPath(topRightArc, color = Color(0x5CD4A853), style = strokeArc)
                        drawPath(topRightArrow, color = Color(0x5CD4A853), style = strokeArc)
                        drawPath(bottomLeftArc, color = Color(0x4A2DD4BF), style = strokeArc)
                        drawPath(bottomLeftArrow, color = Color(0x4A2DD4BF), style = strokeArc)
                    }
                }
        )

        // Centered `$⇄₹` monospace emblem (keeps upright legibility while gently bobbing)
        Text(
            text = "$⇄₹",
            color = Color(0x422DD4BF),
            fontFamily = FontFamily.Monospace,
            fontWeight = FontWeight.Bold,
            fontSize = 30.sp,
            letterSpacing = 1.sp,
        )
    }
}

/**
 * Symbol 4 — Matches webpage FloatingWatermarks.tsx: Zero-Secret Vault Enclave Padlock (Agent Vault).
 */
@Composable
private fun VaultEnclaveLockWatermark(
    floatState: State<Float>,
    modifier: Modifier = Modifier,
) {
    val density = LocalDensity.current
    Spacer(
        modifier = modifier
            .graphicsLayer {
                val t = floatState.value
                translationY = with(density) { (t * -24f).dp.toPx() }
                translationX = with(density) { (t * 18f).dp.toPx() }
                rotationZ = 2f - t * 5f
            }
            .drawWithCache {
                val sx = size.width / 320f
                val sy = size.height / 320f
                fun px(x: Float) = x * sx
                fun py(y: Float) = y * sy

                val shackle = Path().apply {
                    moveTo(px(112f), py(136f))
                    lineTo(px(112f), py(102f))
                    cubicTo(px(112f), py(75.5f), px(133.5f), py(54f), px(160f), py(54f))
                    cubicTo(px(186.5f), py(54f), px(208f), py(75.5f), px(208f), py(102f))
                    lineTo(px(208f), py(136f))
                }
                val bodyTopLeft = Offset(px(74f), py(136f))
                val bodySize = Size(px(172f), py(130f))
                val bodyRadius = CornerRadius(px(26f), py(26f))

                val innerTopLeft = Offset(px(98f), py(162f))
                val innerSize = Size(px(124f), py(78f))
                val innerRadius = CornerRadius(px(14f), py(14f))

                val keyCenter = Offset(px(160f), py(196f))
                val keyR = px(14f)
                val keySlotStart = Offset(px(160f), py(210f))
                val keySlotEnd = Offset(px(160f), py(226f))

                val strokeShackle = Stroke(width = 2.0.dp.toPx(), cap = StrokeCap.Round)
                val strokeBody = Stroke(width = 1.8.dp.toPx())
                val strokeDashed = Stroke(
                    width = 1.3.dp.toPx(),
                    pathEffect = PathEffect.dashPathEffect(floatArrayOf(6.dp.toPx(), 6.dp.toPx())),
                )

                onDrawBehind {
                    drawPath(shackle, color = Color(0x4710B981), style = strokeShackle)
                    drawRoundRect(
                        color = Color(0x0E10B981),
                        topLeft = bodyTopLeft,
                        size = bodySize,
                        cornerRadius = bodyRadius,
                    )
                    drawRoundRect(
                        color = Color(0x4734D399),
                        topLeft = bodyTopLeft,
                        size = bodySize,
                        cornerRadius = bodyRadius,
                        style = strokeBody,
                    )
                    drawRoundRect(
                        color = Color(0x4FD4A853),
                        topLeft = innerTopLeft,
                        size = innerSize,
                        cornerRadius = innerRadius,
                        style = strokeDashed,
                    )
                    drawCircle(color = Color(0x4D34D399), radius = keyR, center = keyCenter, style = strokeBody)
                    drawLine(
                        color = Color(0x4D34D399),
                        start = keySlotStart,
                        end = keySlotEnd,
                        strokeWidth = 2.1.dp.toPx(),
                        cap = StrokeCap.Round,
                    )
                }
            }
    )
}

@Composable
fun MoharSealMark(sizeDp: Int = 34) {
    Spacer(
        modifier = Modifier
            .size(sizeDp.dp)
            .drawWithCache {
                val w = size.width
                val h = size.height
                val cr = CornerRadius(w * 0.28f, h * 0.28f)
                val rimBrush = Brush.linearGradient(listOf(MoharColors.MintBright, MoharColors.Gold))
                val rimStroke = Stroke(width = 1.6.dp.toPx())
                val diamondStroke = Stroke(width = 1.8.dp.toPx())
                val path = Path().apply {
                    moveTo(w * 0.5f, h * 0.20f)
                    lineTo(w * 0.76f, h * 0.50f)
                    lineTo(w * 0.5f, h * 0.80f)
                    lineTo(w * 0.24f, h * 0.50f)
                    close()
                }
                val center = Offset(w * 0.5f, h * 0.5f)
                onDrawBehind {
                    drawRoundRect(color = Color(0xFF0D1715), cornerRadius = cr)
                    drawRoundRect(brush = rimBrush, cornerRadius = cr, style = rimStroke)
                    drawPath(path, color = Color(0x3010B981))
                    drawPath(path, color = MoharColors.MintBright, style = diamondStroke)
                    drawCircle(color = MoharColors.GoldBright, radius = w * 0.10f, center = center)
                }
            }
    )
}

/**
 * Floating Liquid Glass Top Header Bar.
 * Sits smoothly over scrolling content with live GPU backdrop blur + specular rim.
 */
@Composable
fun MoharTopBar(
    networkLabel: String,
    connectedAddress: String?,
    backdropLayer: GraphicsLayer,
    onWalletClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Box(
        modifier = modifier
            .fillMaxWidth()
            .statusBarsPadding()
            .padding(horizontal = 14.dp, vertical = 8.dp),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .liquidGlassSurface(
                    backdropLayer = backdropLayer,
                    cornerRadius = 24.dp,
                    blurRadius = 8.dp,
                    refractionHeight = 0.dp,
                    refractionAmount = 0.dp,
                    chromaticAberration = 0f,
                    tintColor = Color(0x58081411),
                    topRimColor = Color(0x9EFFFFFF),
                    bottomRimColor = Color(0x4D34D399),
                )
                .padding(horizontal = 14.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                MoharSealMark(sizeDp = 34)
                Spacer(modifier = Modifier.width(10.dp))
                Column {
                    Row(verticalAlignment = Alignment.Bottom) {
                        Text(
                            text = "Mohar",
                            color = MoharColors.TextPrimary,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 18.sp,
                            letterSpacing = (-0.4).sp,
                        )
                        Spacer(modifier = Modifier.width(5.dp))
                        Text(
                            text = "मुहर",
                            color = MoharColors.GoldBright,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 12.sp,
                        )
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(
                            modifier = Modifier
                                .size(6.dp)
                                .clip(CircleShape)
                                .background(MoharColors.MintBright)
                        )
                        Spacer(modifier = Modifier.width(5.dp))
                        Text(
                            text = networkLabel,
                            color = MoharColors.TextSecondary,
                            fontFamily = FontFamily.Monospace,
                            fontSize = 10.sp,
                        )
                    }
                }
            }

            // Native Wallet Pill (Connect or Connected Address)
            Surface(
                onClick = onWalletClick,
                shape = PillShape,
                color = if (connectedAddress != null) MoharColors.MintSoft else MoharColors.MintBright,
                border = if (connectedAddress != null) BorderStroke(1.dp, MoharColors.MintBorder) else null,
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 13.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(
                        imageVector = Icons.Rounded.AccountBalanceWallet,
                        contentDescription = "Wallet",
                        tint = if (connectedAddress != null) MoharColors.MintBright else MoharColors.DarkOnMint,
                        modifier = Modifier.size(15.dp),
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = if (connectedAddress != null) {
                            "${connectedAddress.take(6)}…${connectedAddress.takeLast(4)}"
                        } else {
                            "Connect"
                        },
                        color = if (connectedAddress != null) MoharColors.MintBright else MoharColors.DarkOnMint,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold,
                        fontSize = 11.sp,
                    )
                }
            }
        }
    }
}

@Composable
fun StatusPill(
    text: String,
    tone: String = "green",
) {
    val (bg, border, fg) = when (tone) {
        "red" -> Triple(MoharColors.CrimsonSoft, Color(0x66F43F5E), Color(0xFFFDA4AF))
        "gold" -> Triple(MoharColors.GoldSoft, Color(0x66D4A853), MoharColors.GoldBright)
        "muted" -> Triple(Color(0x1CFFFFFF), MoharColors.CardBorder, MoharColors.TextSecondary)
        else -> Triple(MoharColors.MintSoft, MoharColors.MintBorder, MoharColors.MintBright)
    }

    Box(
        modifier = Modifier
            .clip(PillShape)
            .background(bg)
            .border(1.dp, border, PillShape)
            .padding(horizontal = 10.dp, vertical = 4.dp),
    ) {
        Text(
            text = text,
            color = fg,
            fontFamily = FontFamily.Monospace,
            fontWeight = FontWeight.Bold,
            fontSize = 10.sp,
        )
    }
}
