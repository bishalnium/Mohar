package com.mohar.celo.ui.components

import android.graphics.RenderEffect
import android.graphics.RuntimeShader
import android.graphics.Shader
import android.os.Build
import androidx.activity.compose.BackHandler
import androidx.annotation.RequiresApi
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.detectVerticalDragGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ReceiptLong
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Security
import androidx.compose.material.icons.rounded.Storefront
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ShaderBrush
import androidx.compose.ui.graphics.asComposeRenderEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.layer.GraphicsLayer
import androidx.compose.ui.graphics.layer.drawLayer
import androidx.compose.ui.graphics.rememberGraphicsLayer
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.util.VelocityTracker
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.layout.positionInRoot
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mohar.celo.ui.MoharTab
import com.mohar.celo.ui.theme.MoharColors
import kotlinx.coroutines.launch
import kotlin.math.abs
import kotlin.math.roundToInt

/**
 * Provides the shared GPU [GraphicsLayer] capturing the live Mohar backdrop so EVERY popup/sheet
 * and floating bar in the app refracts & blurs the real content behind it in the same HardwareRenderer.
 */
val LocalMoharBackdrop = compositionLocalOf<GraphicsLayer?> { null }

/**
 * Single-pass AGSL Liquid Glass Shader (Lens Refraction + Chromatic RGB Dispersion + Vibrancy Boost).
 */
private const val LIQUID_LENS_AGSL = """
uniform shader content;
uniform float2 size;
uniform float cornerRadius;
uniform float refractionHeight;
uniform float refractionAmount;
uniform float depthEffect;
uniform float chromaticAberration;
uniform float saturation;

float sdRoundedRect(float2 coord, float2 halfSize, float radius) {
    float2 q = abs(coord) - (halfSize - float2(radius));
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
}

float2 gradSdRoundedRect(float2 coord, float2 halfSize, float radius) {
    float2 q = abs(coord) - (halfSize - float2(radius));
    if (q.x >= 0.0 || q.y >= 0.0) {
        return sign(coord) * normalize(max(q, float2(1e-5)));
    } else {
        float gradX = step(q.y, q.x);
        return sign(coord) * float2(gradX, 1.0 - gradX);
    }
}

float circleMap(float x) {
    return 1.0 - sqrt(max(0.0, 1.0 - x * x));
}

half4 boostVibrancy(half4 c) {
    half luma = dot(c.rgb, half3(0.299, 0.587, 0.114));
    return half4(clamp(mix(half3(luma), c.rgb, half(saturation)), half3(0.0), half3(1.0)), c.a);
}

half4 main(float2 coord) {
    float2 halfSize = size * 0.5;
    float2 centered = coord - halfSize;
    float radius = min(cornerRadius, min(halfSize.x, halfSize.y));

    float sd = sdRoundedRect(centered, halfSize, radius);
    if (-sd >= refractionHeight) {
        return boostVibrancy(content.eval(coord));
    }
    sd = min(sd, 0.0);

    float d = circleMap(1.0 - (-sd / max(refractionHeight, 1e-4))) * refractionAmount;
    float gradRadius = min(radius * 1.45, min(halfSize.x, halfSize.y));
    float2 radialDir = centered / max(length(centered), 1e-4);
    float2 grad = normalize(gradSdRoundedRect(centered, halfSize, gradRadius) + depthEffect * radialDir);

    float2 refracted = clamp(coord + d * grad, float2(1.0), size - float2(1.0));

    if (chromaticAberration <= 0.001) {
        return boostVibrancy(content.eval(refracted));
    }

    float dispIntensity = chromaticAberration * (0.35 + 0.65 * abs((centered.x * centered.y) / max(halfSize.x * halfSize.y, 1.0)));
    float2 disp = d * grad * dispIntensity * 0.65;

    half4 r = content.eval(clamp(refracted + disp, float2(1.0), size - float2(1.0)));
    half4 g = content.eval(refracted);
    half4 b = content.eval(clamp(refracted - disp, float2(1.0), size - float2(1.0)));
    return boostVibrancy(half4(r.r, g.g, b.b, max(g.a, (r.a + b.a) * 0.5)));
}
"""

/**
 * AGSL 45-degree Specular Glass Rim Shader (bright top-left caustic + soft bottom-right inner reflection).
 */
private const val SPECULAR_RIM_AGSL = """
uniform float2 size;
uniform float cornerRadius;
layout(color) uniform half4 topLeftColor;
layout(color) uniform half4 bottomRightColor;
uniform float angle;
uniform float falloff;

float2 gradSdRoundedRect(float2 coord, float2 halfSize, float radius) {
    float2 q = abs(coord) - (halfSize - float2(radius));
    if (q.x >= 0.0 || q.y >= 0.0) {
        return sign(coord) * normalize(max(q, float2(1e-5)));
    } else {
        float gradX = step(q.y, q.x);
        return sign(coord) * float2(gradX, 1.0 - gradX);
    }
}

half4 main(float2 coord) {
    float2 halfSize = size * 0.5;
    float2 centered = coord - halfSize;
    float radius = min(cornerRadius, min(halfSize.x, halfSize.y));
    float gradRadius = min(radius * 1.4, min(halfSize.x, halfSize.y));
    float2 grad = gradSdRoundedRect(centered, halfSize, gradRadius);
    float2 lightDir = float2(cos(angle), sin(angle));
    float d = dot(grad, -lightDir);
    float topSpec = pow(max(0.0, d), falloff);
    float bottomGlow = pow(max(0.0, -d), falloff * 1.35);
    return topLeftColor * topSpec + bottomRightColor * bottomGlow;
}
"""

private data class DockTabSpec(
    val tab: MoharTab,
    val icon: ImageVector,
)

private val LIQUID_DOCK_TABS = listOf(
    DockTabSpec(MoharTab.HOME, Icons.Rounded.Home),
    DockTabSpec(MoharTab.DEALS, Icons.Rounded.Storefront),
    DockTabSpec(MoharTab.GUARD, Icons.Rounded.Security),
    DockTabSpec(MoharTab.ACTIVITY, Icons.AutoMirrored.Rounded.ReceiptLong),
)

private val DockOuterShape = CircleShape
private val GlassTopHighlightBrush = Brush.verticalGradient(
    colors = listOf(Color(0x2BFFFFFF), Color(0x06FFFFFF), Color(0x1434D399))
)
private val CardGlassSheenBrush = Brush.verticalGradient(
    colors = listOf(Color(0x22FFFFFF), Color(0x05FFFFFF), Color(0x1234D399))
)
private val PillCausticBrush = Brush.verticalGradient(
    colors = listOf(Color(0x58FFFFFF), Color(0x12FFFFFF), Color(0x2210B981))
)

@RequiresApi(Build.VERSION_CODES.TIRAMISU)
private fun buildCachedGlassRenderEffect(
    shader: RuntimeShader?,
    widthPx: Float,
    heightPx: Float,
    cornerRadiusPx: Float,
    blurRadiusPx: Float,
    refractionHeightPx: Float,
    refractionAmountPx: Float,
    depthEffect: Float,
    chromaticAberration: Float,
    saturation: Float = 1.35f,
): androidx.compose.ui.graphics.RenderEffect {
    val blurEffect = if (blurRadiusPx > 0.5f) {
        RenderEffect.createBlurEffect(blurRadiusPx, blurRadiusPx, Shader.TileMode.CLAMP)
    } else {
        null
    }

    if (shader == null || refractionAmountPx <= 0.5f) {
        return (blurEffect ?: RenderEffect.createOffsetEffect(0f, 0f)).asComposeRenderEffect()
    }

    shader.setFloatUniform("size", widthPx.coerceAtLeast(2f), heightPx.coerceAtLeast(2f))
    shader.setFloatUniform("cornerRadius", cornerRadiusPx)
    shader.setFloatUniform("refractionHeight", refractionHeightPx)
    shader.setFloatUniform("refractionAmount", -abs(refractionAmountPx))
    shader.setFloatUniform("depthEffect", depthEffect)
    shader.setFloatUniform("chromaticAberration", chromaticAberration)
    shader.setFloatUniform("saturation", saturation)

    val lens = RenderEffect.createRuntimeShaderEffect(shader, "content")
    val combined = if (blurEffect != null) RenderEffect.createChainEffect(lens, blurEffect) else lens
    return combined.asComposeRenderEffect()
}

/**
 * Uniform tactile spring press bounce for Liquid Glass tiles, cards, chips, and buttons.
 */
fun Modifier.liquidPressClickable(
    enabled: Boolean = true,
    onClick: () -> Unit,
): Modifier = composed {
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.965f else 1f,
        animationSpec = spring(dampingRatio = 0.62f, stiffness = 750f),
        label = "liquidPressScale",
    )
    this
        .graphicsLayer {
            scaleX = scale
            scaleY = scale
        }
        .clickable(
            interactionSource = interactionSource,
            indication = null,
            enabled = enabled,
            onClick = onClick,
        )
}

/**
 * Uniform 120 FPS Liquid Glass Panel modifier for ALL scrolling cards, tiles, chips, and inner blocks.
 * Uses the exact same translucent smoked-emerald glass tint, top caustic sheen, and AGSL 45° specular
 * glass rim as the Top Bar, Floating Dock, and Popups — with zero extra offscreen blur passes so
 * LazyColumn scrolling stays silky smooth!
 */
@Composable
fun Modifier.moharGlassPanel(
    cornerRadius: Dp = 22.dp,
    tintColor: Color = MoharColors.GlassSurface,
    topRimColor: Color = Color(0x94FFFFFF),
    bottomRimColor: Color = Color(0x5834D399),
    strokeWidth: Dp = 1.25.dp,
): Modifier {
    val density = LocalDensity.current
    val shape = remember(cornerRadius) { RoundedCornerShape(cornerRadius) }
    val rimShader = remember {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) RuntimeShader(SPECULAR_RIM_AGSL) else null
    }
    var lastSize by remember { mutableStateOf(IntSize.Zero) }
    var lastColors by remember { mutableStateOf(0 to 0) }
    var cachedRimBrush by remember { mutableStateOf<ShaderBrush?>(null) }

    return this
        .clip(shape)
        .drawBehind {
            val w = size.width
            val h = size.height
            if (w <= 2f || h <= 2f) return@drawBehind
            val intSize = IntSize(w.roundToInt(), h.roundToInt())
            val cornerPx = with(density) { cornerRadius.toPx() }.coerceAtMost(minOf(w, h) * 0.5f)
            val cr = CornerRadius(cornerPx, cornerPx)

            // Uniform translucent obsidian-emerald glass fill + top caustic reflection
            drawRoundRect(color = tintColor, cornerRadius = cr)
            drawRoundRect(brush = CardGlassSheenBrush, cornerRadius = cr)

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && rimShader != null) {
                val colorPair = topRimColor.toArgb() to bottomRimColor.toArgb()
                if (intSize != lastSize || colorPair != lastColors) {
                    lastSize = intSize
                    lastColors = colorPair
                    rimShader.setFloatUniform("size", w, h)
                    rimShader.setFloatUniform("cornerRadius", cornerPx)
                    rimShader.setColorUniform("topLeftColor", colorPair.first)
                    rimShader.setColorUniform("bottomRightColor", colorPair.second)
                    rimShader.setFloatUniform("angle", 0.7854f)
                    rimShader.setFloatUniform("falloff", 1.75f)
                    cachedRimBrush = ShaderBrush(rimShader)
                }
                cachedRimBrush?.let { rim ->
                    drawRoundRect(
                        brush = rim,
                        cornerRadius = cr,
                        style = Stroke(width = strokeWidth.toPx()),
                        blendMode = BlendMode.Plus,
                    )
                }
            } else {
                drawRoundRect(
                    color = topRimColor.copy(alpha = 0.25f),
                    cornerRadius = cr,
                    style = Stroke(width = 1.dp.toPx()),
                )
            }
        }
}

/**
 * Live backdrop-sampling Liquid Glass surface modifier (used for the Top Bar, Floating Dock,
 * and ALL Floating Liquid Glass Popups/Sheets!).
 * Captures the real scrolling [backdropLayer] behind this surface and applies cached GPU
 * Blur -> AGSL Lens Refraction + Chromatic Dispersion + 45° Specular Rim.
 */
@Composable
fun Modifier.liquidGlassSurface(
    backdropLayer: GraphicsLayer?,
    cornerRadius: Dp,
    blurRadius: Dp = 9.dp,
    refractionHeight: Dp = 16.dp,
    refractionAmount: Dp = 15.dp,
    chromaticAberration: Float = 0.4f,
    tintColor: Color = Color(0x5A081512),
    topRimColor: Color = Color(0xA8FFFFFF),
    bottomRimColor: Color = Color(0x5834D399),
): Modifier {
    val density = LocalDensity.current
    val glassLayer = rememberGraphicsLayer()
    var posInRoot by remember { mutableStateOf(Offset.Zero) }
    var lastSize by remember { mutableStateOf(IntSize.Zero) }
    var cachedRimBrush by remember { mutableStateOf<ShaderBrush?>(null) }

    val lensShader = remember {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) RuntimeShader(LIQUID_LENS_AGSL) else null
    }
    val rimShader = remember {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) RuntimeShader(SPECULAR_RIM_AGSL) else null
    }
    val shape = remember(cornerRadius) { RoundedCornerShape(cornerRadius) }

    return this
        .onGloballyPositioned { coords ->
            val p = coords.positionInRoot()
            if (p != posInRoot) posInRoot = p
        }
        .clip(shape)
        .drawBehind {
            val w = size.width
            val h = size.height
            if (w <= 2f || h <= 2f) return@drawBehind
            val intSize = IntSize(w.roundToInt(), h.roundToInt())
            val cornerPx = with(density) { cornerRadius.toPx() }.coerceAtMost(minOf(w, h) * 0.5f)

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && backdropLayer != null) {
                if (intSize != lastSize) {
                    lastSize = intSize
                    val blurPx = with(density) { blurRadius.toPx() }
                    val refH = with(density) { refractionHeight.toPx() }
                    val refA = with(density) { refractionAmount.toPx() }

                    glassLayer.renderEffect = buildCachedGlassRenderEffect(
                        shader = if (refA > 0.5f) lensShader else null,
                        widthPx = w,
                        heightPx = h,
                        cornerRadiusPx = cornerPx,
                        blurRadiusPx = blurPx,
                        refractionHeightPx = refH,
                        refractionAmountPx = refA,
                        depthEffect = 0.14f,
                        chromaticAberration = chromaticAberration,
                    )

                    if (rimShader != null) {
                        rimShader.setFloatUniform("size", w, h)
                        rimShader.setFloatUniform("cornerRadius", cornerPx)
                        rimShader.setColorUniform("topLeftColor", topRimColor.toArgb())
                        rimShader.setColorUniform("bottomRightColor", bottomRimColor.toArgb())
                        rimShader.setFloatUniform("angle", 0.7854f)
                        rimShader.setFloatUniform("falloff", 1.75f)
                        cachedRimBrush = ShaderBrush(rimShader)
                    }
                }

                glassLayer.record(size = intSize) {
                    translate(left = -posInRoot.x, top = -posInRoot.y) {
                        drawLayer(backdropLayer)
                    }
                }
                drawLayer(glassLayer)
            } else {
                drawRoundRect(color = Color(0xCC0A1412), cornerRadius = CornerRadius(cornerPx, cornerPx))
            }

            drawRoundRect(color = tintColor, cornerRadius = CornerRadius(cornerPx, cornerPx))
            drawRoundRect(brush = GlassTopHighlightBrush, cornerRadius = CornerRadius(cornerPx, cornerPx))

            val rim = cachedRimBrush
            if (rim != null) {
                drawRoundRect(
                    brush = rim,
                    cornerRadius = CornerRadius(cornerPx, cornerPx),
                    style = Stroke(width = 1.4.dp.toPx()),
                    blendMode = BlendMode.Plus,
                )
            } else {
                drawRoundRect(
                    color = topRimColor.copy(alpha = 0.25f),
                    cornerRadius = CornerRadius(cornerPx, cornerPx),
                    style = Stroke(width = 1.dp.toPx()),
                )
            }
        }
}

/**
 * In-window True Liquid Glass Popup Sheet (replaces opaque Material ModalBottomSheet across the ENTIRE app!).
 * Lives inside the same HardwareRenderer window as [LocalMoharBackdrop], so EVERY popup
 * (Wallet, Onboarding Tour, Deal Checkout, Receipt Details) genuinely blurs & refracts the live app
 * behind it with jelly-spring slide-in, swipe-down-to-dismiss, and Back button handling!
 */
@Composable
fun LiquidGlassOverlaySheet(
    visible: Boolean,
    onDismiss: () -> Unit,
    content: @Composable ColumnScope.() -> Unit,
) {
    val backdropLayer = LocalMoharBackdrop.current
    val scope = rememberCoroutineScope()
    val dragOffsetY = remember { Animatable(0f) }
    val screenHeightDp = LocalConfiguration.current.screenHeightDp.dp

    if (visible) {
        BackHandler(onBack = onDismiss)
    }

    Box(modifier = Modifier.fillMaxSize()) {
        // Frosted obsidian scrim
        AnimatedVisibility(
            visible = visible,
            enter = fadeIn(animationSpec = spring(stiffness = Spring.StiffnessMediumLow)),
            exit = fadeOut(animationSpec = spring(stiffness = Spring.StiffnessMedium)),
        ) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color(0x70020705))
                    .clickable(
                        interactionSource = remember { MutableInteractionSource() },
                        indication = null,
                        onClick = onDismiss,
                    )
            )
        }

        // Floating Refracting Liquid Glass Sheet
        AnimatedVisibility(
            visible = visible,
            modifier = Modifier.align(Alignment.BottomCenter),
            enter = slideInVertically(
                initialOffsetY = { it },
                animationSpec = spring(dampingRatio = 0.80f, stiffness = 460f),
            ) + fadeIn(spring(stiffness = 500f)),
            exit = slideOutVertically(
                targetOffsetY = { it },
                animationSpec = spring(dampingRatio = 0.92f, stiffness = 520f),
            ) + fadeOut(spring(stiffness = 600f)),
        ) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .navigationBarsPadding()
                    .imePadding()
                    .padding(horizontal = 10.dp, vertical = 10.dp)
                    .graphicsLayer {
                        translationY = dragOffsetY.value.coerceAtLeast(0f)
                    }
                    .heightIn(max = screenHeightDp * 0.86f)
                    .liquidGlassSurface(
                        backdropLayer = backdropLayer,
                        cornerRadius = 30.dp,
                        blurRadius = 14.dp,
                        refractionHeight = 20.dp,
                        refractionAmount = 18.dp,
                        chromaticAberration = 0.45f,
                        tintColor = Color(0x88071410),
                        topRimColor = Color(0xC8FFFFFF),
                        bottomRimColor = Color(0x7034D399),
                    )
                    .clickable(
                        interactionSource = remember { MutableInteractionSource() },
                        indication = null,
                        onClick = {}, // Consume taps inside sheet
                    ),
            ) {
                Column(modifier = Modifier.fillMaxWidth()) {
                    // Draggable glowing Liquid Glass pill handle
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .pointerInput(onDismiss) {
                                detectVerticalDragGestures(
                                    onDragEnd = {
                                        if (dragOffsetY.value > 180f) {
                                            scope.launch {
                                                dragOffsetY.snapTo(0f)
                                            }
                                            onDismiss()
                                        } else {
                                            scope.launch {
                                                dragOffsetY.animateTo(
                                                    0f,
                                                    spring(dampingRatio = 0.72f, stiffness = 500f),
                                                )
                                            }
                                        }
                                    },
                                    onDragCancel = {
                                        scope.launch { dragOffsetY.animateTo(0f) }
                                    },
                                    onVerticalDrag = { _, dragAmount ->
                                        scope.launch {
                                            val next = (dragOffsetY.value + dragAmount).coerceAtLeast(0f)
                                            dragOffsetY.snapTo(next)
                                        }
                                    },
                                )
                            }
                            .padding(top = 12.dp, bottom = 6.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Box(
                            modifier = Modifier
                                .width(44.dp)
                                .height(4.5.dp)
                                .clip(CircleShape)
                                .background(Color(0x66E2FFF5))
                        )
                    }

                    content()
                }
            }
        }
    }
}

/**
 * Authentic Apple iOS 26 / Kyant0-style Liquid Glass Floating Dock locked to 120 FPS:
 * - Fixed stale-capture bug via [rememberUpdatedState] so tapping Home from Deals/Guard/Activity
 *   works 100% reliably every single time!
 * - Supports both crisp tapping AND smooth dragging across all 4 tabs with haptic ticks & jelly spring!
 */
@Composable
fun MoharLiquidGlassDock(
    activeTab: MoharTab,
    pagerPositionProvider: () -> Float,
    killSwitchPaused: Boolean,
    backdropLayer: GraphicsLayer,
    onSelect: (MoharTab) -> Unit,
    modifier: Modifier = Modifier,
) {
    val haptics = LocalHapticFeedback.current
    val density = LocalDensity.current
    val scope = rememberCoroutineScope()

    // Always read the LATEST activeTab / callbacks inside pointerInput (fixes tapping back to Home!)
    val currentActiveTab by rememberUpdatedState(activeTab)
    val currentOnSelect by rememberUpdatedState(onSelect)
    val currentPagerPosition by rememberUpdatedState(pagerPositionProvider)

    val tabCount = LIQUID_DOCK_TABS.size
    var barWidthPx by remember { mutableFloatStateOf(0f) }
    var barPosInRoot by remember { mutableStateOf(Offset.Zero) }
    var isDragging by remember { mutableStateOf(false) }

    // 120 FPS GPU-only spring states (read ONLY inside graphicsLayer / drawBehind -> ZERO recomposition!)
    val dragPosition = remember { Animatable(activeTab.ordinal.toFloat()) }
    val pressScale = remember { Animatable(0f) }
    val velocityStretch = remember { Animatable(0f) }
    val dockOverscroll = remember { Animatable(0f) }

    val pillGlassLayer = rememberGraphicsLayer()
    var lastPillSize by remember { mutableStateOf(IntSize.Zero) }
    var cachedPillRimMint by remember { mutableStateOf<ShaderBrush?>(null) }
    var cachedPillRimRed by remember { mutableStateOf<ShaderBrush?>(null) }

    val pillLensShader = remember {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) RuntimeShader(LIQUID_LENS_AGSL) else null
    }
    val pillRimShaderMint = remember {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) RuntimeShader(SPECULAR_RIM_AGSL) else null
    }
    val pillRimShaderRed = remember {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) RuntimeShader(SPECULAR_RIM_AGSL) else null
    }

    val barHeight = 66.dp
    val innerPad = 6.dp
    val innerPadPx = with(density) { innerPad.toPx() }
    val pillHeight = barHeight - innerPad * 2

    Box(
        modifier = modifier
            .fillMaxWidth()
            .navigationBarsPadding()
            .padding(horizontal = 16.dp, vertical = 10.dp),
        contentAlignment = Alignment.Center,
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(barHeight)
                .graphicsLayer {
                    translationX = dockOverscroll.value
                    val p = pressScale.value
                    scaleX = 1f + 0.015f * p
                    scaleY = 1f + 0.012f * p
                }
                .onGloballyPositioned { coords ->
                    val p = coords.positionInRoot()
                    if (p != barPosInRoot) barPosInRoot = p
                }
                .onSizeChanged { sz ->
                    barWidthPx = sz.width.toFloat()
                }
                .liquidGlassSurface(
                    backdropLayer = backdropLayer,
                    cornerRadius = 33.dp,
                    blurRadius = 9.dp,
                    refractionHeight = 18.dp,
                    refractionAmount = 16.dp,
                    chromaticAberration = 0.42f,
                    tintColor = Color(0x5E071310),
                    topRimColor = Color(0xB8FFFFFF),
                    bottomRimColor = Color(0x6634D399),
                )
                .pointerInput(tabCount) {
                    awaitEachGesture {
                        val down = awaitFirstDown(requireUnconsumed = false)
                        val usableWidth = (size.width - innerPadPx * 2f).coerceAtLeast(1f)
                        val slotW = usableWidth / tabCount
                        val tracker = VelocityTracker()
                        var dragged = false
                        var lastSnappedIdx = currentActiveTab.ordinal

                        scope.launch {
                            pressScale.animateTo(1f, spring(dampingRatio = 0.8f, stiffness = 950f))
                        }

                        var currentX = down.position.x
                        while (true) {
                            val event = awaitPointerEvent()
                            val change = event.changes.firstOrNull { it.id == down.id } ?: break
                            if (!change.pressed) {
                                val targetIdx = if (dragged) {
                                    dragPosition.value.roundToInt().coerceIn(0, tabCount - 1)
                                } else {
                                    ((currentX - innerPadPx) / slotW).toInt().coerceIn(0, tabCount - 1)
                                }
                                isDragging = false
                                val targetTab = LIQUID_DOCK_TABS[targetIdx].tab
                                val delta = targetIdx.toFloat() - currentPagerPosition()
                                if (targetTab != currentActiveTab) {
                                    haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                    currentOnSelect(targetTab)
                                    scope.launch {
                                        velocityStretch.animateTo(
                                            (delta * 0.4f).coerceIn(-0.85f, 0.85f),
                                            spring(dampingRatio = 0.55f, stiffness = 900f),
                                        )
                                        velocityStretch.animateTo(
                                            0f,
                                            spring(dampingRatio = 0.55f, stiffness = 360f),
                                        )
                                    }
                                } else {
                                    // Always ensure pager snaps cleanly even if tapped while mid-swipe
                                    currentOnSelect(targetTab)
                                    scope.launch {
                                        velocityStretch.animateTo(0f, spring(dampingRatio = 0.55f, stiffness = 360f))
                                    }
                                }
                                scope.launch {
                                    pressScale.animateTo(0f, spring(dampingRatio = 0.65f, stiffness = 420f))
                                }
                                scope.launch {
                                    dockOverscroll.animateTo(0f, spring(dampingRatio = 0.75f, stiffness = 350f))
                                }
                                break
                            }

                            val dx = change.position.x - down.position.x
                            if (!dragged && abs(dx) > 10f) {
                                dragged = true
                                isDragging = true
                            }
                            currentX = change.position.x
                            tracker.addPosition(change.uptimeMillis, change.position)

                            if (dragged) {
                                change.consume()
                                val rawIndex = ((change.position.x - innerPadPx) / slotW - 0.5f)
                                val clampedIndex = rawIndex.coerceIn(0f, (tabCount - 1).toFloat())
                                val overscroll = rawIndex - clampedIndex
                                val vx = tracker.calculateVelocity().x

                                scope.launch {
                                    dragPosition.snapTo(clampedIndex)
                                    velocityStretch.snapTo((vx / 2600f).coerceIn(-1f, 1f))
                                    dockOverscroll.snapTo((overscroll * 14f).coerceIn(-12f, 12f))
                                }

                                val hoveredIdx = clampedIndex.roundToInt().coerceIn(0, tabCount - 1)
                                if (hoveredIdx != lastSnappedIdx) {
                                    lastSnappedIdx = hoveredIdx
                                    haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                    currentOnSelect(LIQUID_DOCK_TABS[hoveredIdx].tab)
                                }
                            }
                        }
                    }
                },
        ) {
            // 1. Sliding Crystal-Clear Liquid Glass Droplet Pill
            val slotWidthDp = with(density) {
                val usable = (barWidthPx - innerPadPx * 2f).coerceAtLeast(0f)
                (usable / tabCount).toDp()
            }

            if (barWidthPx > 0f) {
                Box(
                    modifier = Modifier
                        .align(Alignment.CenterStart)
                        .padding(start = innerPad)
                        .width(slotWidthDp)
                        .height(pillHeight)
                        .graphicsLayer {
                            val usable = (barWidthPx - innerPadPx * 2f).coerceAtLeast(1f)
                            val slotW = usable / tabCount
                            val pos = if (isDragging) dragPosition.value else pagerPositionProvider()
                            translationX = pos.coerceIn(0f, (tabCount - 1).toFloat()) * slotW

                            val p = pressScale.value
                            val speed = abs(velocityStretch.value)
                            scaleX = (1f + 0.08f * p + 0.16f * speed).coerceAtMost(1.24f)
                            scaleY = (1f + 0.06f * p - 0.07f * speed).coerceIn(0.88f, 1.12f)
                        }
                        .clip(DockOuterShape)
                        .drawBehind {
                            val w = size.width
                            val h = size.height
                            if (w <= 2f || h <= 2f) return@drawBehind
                            val intSize = IntSize(w.roundToInt(), h.roundToInt())
                            val r = h * 0.5f

                            val isPausedGuard = activeTab == MoharTab.GUARD && killSwitchPaused
                            val pillTint = if (isPausedGuard) Color(0x52F43F5E) else Color(0x4634D399)

                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                                if (intSize != lastPillSize) {
                                    lastPillSize = intSize
                                    pillGlassLayer.renderEffect = buildCachedGlassRenderEffect(
                                        shader = pillLensShader,
                                        widthPx = w,
                                        heightPx = h,
                                        cornerRadiusPx = r,
                                        blurRadiusPx = 0f,
                                        refractionHeightPx = with(density) { 14.dp.toPx() },
                                        refractionAmountPx = with(density) { 16.dp.toPx() },
                                        depthEffect = 0.28f,
                                        chromaticAberration = 0.78f,
                                        saturation = 1.48f,
                                    )

                                    if (pillRimShaderMint != null) {
                                        pillRimShaderMint.setFloatUniform("size", w, h)
                                        pillRimShaderMint.setFloatUniform("cornerRadius", r)
                                        pillRimShaderMint.setColorUniform("topLeftColor", Color(0xEEFFFFFF).toArgb())
                                        pillRimShaderMint.setColorUniform("bottomRightColor", Color(0xBB6EE7B7).toArgb())
                                        pillRimShaderMint.setFloatUniform("angle", 0.7854f)
                                        pillRimShaderMint.setFloatUniform("falloff", 1.55f)
                                        cachedPillRimMint = ShaderBrush(pillRimShaderMint)
                                    }
                                    if (pillRimShaderRed != null) {
                                        pillRimShaderRed.setFloatUniform("size", w, h)
                                        pillRimShaderRed.setFloatUniform("cornerRadius", r)
                                        pillRimShaderRed.setColorUniform("topLeftColor", Color(0xEEFFFFFF).toArgb())
                                        pillRimShaderRed.setColorUniform("bottomRightColor", Color(0xBBFDA4AF).toArgb())
                                        pillRimShaderRed.setFloatUniform("angle", 0.7854f)
                                        pillRimShaderRed.setFloatUniform("falloff", 1.55f)
                                        cachedPillRimRed = ShaderBrush(pillRimShaderRed)
                                    }
                                }

                                val usable = (barWidthPx - innerPadPx * 2f).coerceAtLeast(1f)
                                val slotW = usable / tabCount
                                val currentIdx = if (isDragging) dragPosition.value else pagerPositionProvider()
                                val pillXInRoot = barPosInRoot.x + innerPadPx + currentIdx.coerceIn(0f, (tabCount - 1).toFloat()) * slotW
                                val pillYInRoot = barPosInRoot.y + innerPadPx

                                pillGlassLayer.record(size = intSize) {
                                    translate(left = -pillXInRoot, top = -pillYInRoot) {
                                        drawLayer(backdropLayer)
                                    }
                                }
                                drawLayer(pillGlassLayer)
                            }

                            drawRoundRect(color = pillTint, cornerRadius = CornerRadius(r, r))
                            drawRoundRect(brush = PillCausticBrush, cornerRadius = CornerRadius(r, r))

                            val rim = if (isPausedGuard) cachedPillRimRed else cachedPillRimMint
                            if (rim != null) {
                                drawRoundRect(
                                    brush = rim,
                                    cornerRadius = CornerRadius(r, r),
                                    style = Stroke(width = 1.6.dp.toPx()),
                                    blendMode = BlendMode.Plus,
                                )
                            } else {
                                drawRoundRect(
                                    color = if (isPausedGuard) Color(0xBBFDA4AF) else Color(0xBB6EE7B7),
                                    cornerRadius = CornerRadius(r, r),
                                    style = Stroke(width = 1.2.dp.toPx()),
                                )
                            }
                        },
                )
            }

            // 2. Fixed Equal-Width Tab Slots
            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(horizontal = innerPad),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                LIQUID_DOCK_TABS.forEach { spec ->
                    val selected = spec.tab == activeTab
                    val isPausedGuard = spec.tab == MoharTab.GUARD && killSwitchPaused
                    val tint = when {
                        selected && isPausedGuard -> Color(0xFFFFE4E6)
                        selected -> Color(0xFFF6FFFC)
                        else -> MoharColors.TextSecondary
                    }

                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxHeight(),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.Center,
                    ) {
                        Icon(
                            imageVector = spec.icon,
                            contentDescription = spec.tab.label,
                            tint = tint,
                            modifier = Modifier
                                .size(21.dp)
                                .graphicsLayer {
                                    val s = if (selected) 1.08f else 0.96f
                                    scaleX = s
                                    scaleY = s
                                },
                        )
                        Text(
                            text = spec.tab.label,
                            color = tint,
                            fontWeight = if (selected) FontWeight.ExtraBold else FontWeight.Medium,
                            fontSize = 10.sp,
                            letterSpacing = 0.2.sp,
                            maxLines = 1,
                        )
                    }
                }
            }
        }
    }
}
