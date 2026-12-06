package com.mohar.celo

import android.content.Intent
import android.graphics.BitmapFactory
import android.os.Build
import android.os.Bundle
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.fragment.app.FragmentActivity
import androidx.compose.animation.core.spring
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.layer.drawLayer
import androidx.compose.ui.graphics.rememberGraphicsLayer
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.tooling.preview.Preview
import androidx.lifecycle.viewmodel.compose.viewModel
import com.mohar.celo.data.MerchantDealDto
import com.mohar.celo.data.ReceiptDto
import com.mohar.celo.ui.MoharTab
import com.mohar.celo.ui.MoharUiState
import com.mohar.celo.ui.MoharViewModel
import com.mohar.celo.ui.components.BiometricApprovalSheet
import com.mohar.celo.ui.components.LocalMoharBackdrop
import com.mohar.celo.ui.components.MoharAuroraBackground
import com.mohar.celo.ui.components.MoharLiquidGlassDock
import com.mohar.celo.ui.components.MoharTopBar
import com.mohar.celo.ui.components.OnboardingPagerSheet
import com.mohar.celo.ui.components.WalletBottomSheet
import com.mohar.celo.ui.screens.ActivityScreen
import com.mohar.celo.ui.screens.DealCheckoutBottomSheet
import com.mohar.celo.ui.screens.DealsScreen
import com.mohar.celo.ui.screens.GuardScreen
import com.mohar.celo.ui.screens.HomeScreen
import com.mohar.celo.ui.screens.ReceiptDetailBottomSheet
import com.mohar.celo.ui.theme.MoharTheme
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class MainActivity : FragmentActivity() {
    private val sharedViewModel: MoharViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        requestHighestRefreshRate()
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(android.graphics.Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.dark(android.graphics.Color.TRANSPARENT),
        )
        handleWalletDeepLink(intent)
        setContent {
            MoharTheme {
                val state by sharedViewModel.uiState.collectAsState()
                MoharAppRoot(
                    state = state,
                    onSelectTab = sharedViewModel::selectTab,
                    onOpenWalletSheet = sharedViewModel::openWalletSheet,
                    onConnectWallet = sharedViewModel::connectWalletAddress,
                    onDisconnectWallet = sharedViewModel::disconnectWallet,
                    onOpenOnboarding = sharedViewModel::openOnboardingSheet,
                    onCompleteOnboarding = sharedViewModel::completeOnboarding,
                    onUpdateSellAmount = sharedViewModel::updateSellAmount,
                    onSelectCorridor = sharedViewModel::selectCorridorAndQuote,
                    onRunGateScenario = sharedViewModel::runGateScenario,
                    onToggleKillSwitch = sharedViewModel::toggleKillSwitch,
                    onEvaluateRule = sharedViewModel::evaluateAutonomousRule,
                    onToggleVaultPreview = sharedViewModel::toggleVaultPreview,
                    onDecideApproval = sharedViewModel::decidePendingApproval,
                    onDismissApproval = sharedViewModel::dismissPendingApproval,
                    onRefresh = sharedViewModel::refreshAll,
                )
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleWalletDeepLink(intent)
    }

    private fun handleWalletDeepLink(incoming: Intent?) {
        val data = incoming?.data ?: return
        if (data.scheme == "mohar") {
            val addr = data.getQueryParameter("address")?.trim()
            if (!addr.isNullOrBlank()) {
                sharedViewModel.connectWalletAddress(addr)
            }
        }
    }

    /**
     * Requests the display's peak refresh rate (120Hz on Motorola Edge 60 Stylus / high-Hz phones).
     */
    private fun requestHighestRefreshRate() {
        runCatching {
            val activeDisplay = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                display
            } else {
                @Suppress("DEPRECATION")
                windowManager.defaultDisplay
            } ?: return

            val current = activeDisplay.mode
            val bestMode = activeDisplay.supportedModes
                .filter { it.physicalWidth == current.physicalWidth && it.physicalHeight == current.physicalHeight }
                .maxByOrNull { it.refreshRate }

            if (bestMode != null) {
                window.attributes = window.attributes.apply {
                    preferredDisplayModeId = bestMode.modeId
                    preferredRefreshRate = bestMode.refreshRate
                }
            }
        }
    }
}

@Composable
fun MoharAppRoot(
    state: MoharUiState,
    onSelectTab: (MoharTab) -> Unit,
    onOpenWalletSheet: (Boolean) -> Unit,
    onConnectWallet: (String) -> Unit,
    onDisconnectWallet: () -> Unit,
    onOpenOnboarding: (Boolean) -> Unit,
    onCompleteOnboarding: () -> Unit,
    onUpdateSellAmount: (String) -> Unit,
    onSelectCorridor: (String, Boolean) -> Unit,
    onRunGateScenario: (String, String) -> Unit,
    onToggleKillSwitch: () -> Unit,
    onEvaluateRule: (String, String, Double) -> Unit,
    onToggleVaultPreview: (Boolean) -> Unit,
    onDecideApproval: (Boolean, Boolean, String) -> Unit,
    onDismissApproval: () -> Unit,
    onRefresh: () -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val backdropLayer = rememberGraphicsLayer()

    // Pre-decode Deal artwork OFF the main thread (0ms UI jank when entering Deals!)
    val dealBitmaps by produceState<Map<Int, ImageBitmap>>(initialValue = emptyMap()) {
        value = withContext(Dispatchers.IO) {
            val resIds = listOf(
                R.drawable.dark_infra,
                R.drawable.dark_coffee,
                R.drawable.dark_studio,
            )
            val opts = BitmapFactory.Options().apply { inSampleSize = 2 }
            resIds.mapNotNull { id ->
                BitmapFactory.decodeResource(context.resources, id, opts)
                    ?.asImageBitmap()
                    ?.let { bmp -> id to bmp }
            }.toMap()
        }
    }

    // Keep ALL 4 tabs warm in memory for instant 120 FPS switching & swipe navigation
    val pagerState = rememberPagerState(
        initialPage = state.activeTab.ordinal,
        pageCount = { MoharTab.entries.size },
    )

    // Sync swipe gestures -> ViewModel activeTab (uses currentPage so dock icon & pill stay 100% in sync!)
    LaunchedEffect(pagerState) {
        snapshotFlow { pagerState.currentPage }
            .distinctUntilChanged()
            .collect { page ->
                val tab = MoharTab.entries[page]
                if (tab != state.activeTab) {
                    onSelectTab(tab)
                }
            }
    }

    // Sync programmatic tab switches (dock tap/drag or Home quick actions) -> HorizontalPager
    LaunchedEffect(state.activeTab) {
        val target = state.activeTab.ordinal
        if (pagerState.targetPage != target && pagerState.currentPage != target) {
            pagerState.animateScrollToPage(
                page = target,
                animationSpec = spring(dampingRatio = 0.86f, stiffness = 560f),
            )
        }
    }

    val openWallet = remember(onOpenWalletSheet) { { onOpenWalletSheet(true) } }
    val closeWallet = remember(onOpenWalletSheet) { { onOpenWalletSheet(false) } }
    val replayTour = remember(onOpenOnboarding) { { onOpenOnboarding(true) } }
    val selectTabAndScroll: (MoharTab) -> Unit = remember(onSelectTab, pagerState) {
        { tab ->
            onSelectTab(tab)
            scope.launch {
                if (pagerState.currentPage != tab.ordinal) {
                    pagerState.animateScrollToPage(
                        page = tab.ordinal,
                        animationSpec = spring(dampingRatio = 0.88f, stiffness = 520f),
                    )
                }
            }
        }
    }

    var activeDeal by remember { mutableStateOf<MerchantDealDto?>(null) }
    var selectedReceipt by remember { mutableStateOf<ReceiptDto?>(null) }

    CompositionLocalProvider(LocalMoharBackdrop provides backdropLayer) {
        Box(modifier = Modifier.fillMaxSize()) {
            // 1. Live Backdrop Layer: Aurora + Crisp Watermarks + 4-Tab HorizontalPager
            // Captured on GPU so TopBar, Floating Dock, AND ALL 4 Popups genuinely blur & refract live content!
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .drawWithContent {
                        backdropLayer.record {
                            this@drawWithContent.drawContent()
                        }
                        drawLayer(backdropLayer)
                    }
            ) {
                MoharAuroraBackground()

                HorizontalPager(
                    state = pagerState,
                    beyondViewportPageCount = 3,
                    modifier = Modifier.fillMaxSize(),
                ) { page ->
                    when (MoharTab.entries[page]) {
                        MoharTab.HOME -> HomeScreen(
                            state = state,
                            onSelectTab = selectTabAndScroll,
                            onOpenWallet = openWallet,
                            onUpdateSellAmount = onUpdateSellAmount,
                            onSelectCorridor = onSelectCorridor,
                            onToggleKillSwitch = onToggleKillSwitch,
                        )

                        MoharTab.DEALS -> DealsScreen(
                            state = state,
                            dealBitmaps = dealBitmaps,
                            onOpenDeal = { activeDeal = it },
                        )

                        MoharTab.GUARD -> GuardScreen(
                            state = state,
                            onToggleKillSwitch = onToggleKillSwitch,
                            onEvaluateRule = onEvaluateRule,
                            onToggleVaultPreview = onToggleVaultPreview,
                        )

                        MoharTab.ACTIVITY -> ActivityScreen(
                            state = state,
                            onRefresh = onRefresh,
                            onOpenReceipt = { selectedReceipt = it },
                        )
                    }
                }
            }

            // 2. Floating Liquid Glass Top Bar
            MoharTopBar(
                networkLabel = state.networkLabel,
                connectedAddress = state.connectedAddress,
                backdropLayer = backdropLayer,
                onWalletClick = openWallet,
                modifier = Modifier.align(Alignment.TopCenter),
            )

            // 3. Floating Apple-Style Liquid Glass Bottom Dock with Draggable Droplet Lens
            MoharLiquidGlassDock(
                activeTab = state.activeTab,
                pagerPositionProvider = { pagerState.currentPage + pagerState.currentPageOffsetFraction },
                killSwitchPaused = state.securityPolicy.agentPaused,
                backdropLayer = backdropLayer,
                onSelect = selectTabAndScroll,
                modifier = Modifier.align(Alignment.BottomCenter),
            )

            // 4. All 4 Live-Refracting Liquid Glass Popups (same HardwareRenderer window as backdropLayer!)
            WalletBottomSheet(
                visible = state.showWalletSheet,
                connectedAddress = state.connectedAddress,
                balances = state.balances,
                onConnectAddress = onConnectWallet,
                onDisconnect = onDisconnectWallet,
                onReplayTour = replayTour,
                onDismiss = closeWallet,
            )

            OnboardingPagerSheet(
                visible = state.showOnboardingSheet,
                walletAddress = state.connectedAddress,
                walletNumber = state.walletNumber,
                onComplete = onCompleteOnboarding,
            )

            DealCheckoutBottomSheet(
                deal = activeDeal,
                loadingScenario = state.gateLoadingScenario,
                lastGateResult = state.lastGateResult,
                onRunGateScenario = onRunGateScenario,
                onDismiss = { activeDeal = null },
            )

            ReceiptDetailBottomSheet(
                receipt = selectedReceipt,
                onDismiss = { selectedReceipt = null },
            )

            // 5. Hardware Fingerprint / Face Biometric Co-Signer Overlay (Live Web -> Phone Relay)
            BiometricApprovalSheet(
                approval = state.pendingApproval,
                busy = state.approvalBusy,
                onDecide = onDecideApproval,
                onDismiss = onDismissApproval,
            )
        }
    }
}

@Preview(showBackground = true, widthDp = 412, heightDp = 915)
@Composable
fun MoharHomePreview() {
    MoharTheme {
        MoharAppRoot(
            state = MoharUiState(
                connectedAddress = "0x2372bC99136BC7501dD1b6Ce409d8E42b821b3ff",
            ),
            onSelectTab = {},
            onOpenWalletSheet = {},
            onConnectWallet = {},
            onDisconnectWallet = {},
            onOpenOnboarding = {},
            onCompleteOnboarding = {},
            onUpdateSellAmount = {},
            onSelectCorridor = { _, _ -> },
            onRunGateScenario = { _, _ -> },
            onToggleKillSwitch = {},
            onEvaluateRule = { _, _, _ -> },
            onToggleVaultPreview = {},
            onDecideApproval = { _, _, _ -> },
            onDismissApproval = {},
            onRefresh = {},
        )
    }
}
