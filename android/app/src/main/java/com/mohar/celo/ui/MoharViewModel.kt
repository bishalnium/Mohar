package com.mohar.celo.ui

import android.os.Build
import androidx.compose.runtime.Immutable
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.mohar.celo.BuildConfig
import com.mohar.celo.data.AltanaProofDto
import com.mohar.celo.data.BiometricApprovalDto
import com.mohar.celo.data.CeloBalances
import com.mohar.celo.data.CorridorQuoteDto
import com.mohar.celo.data.GateDemoResponse
import com.mohar.celo.data.MerchantDealDto
import com.mohar.celo.data.MoharRepository
import com.mohar.celo.data.PolicyEvaluationDto
import com.mohar.celo.data.ReceiptDto
import com.mohar.celo.data.SecurityPolicyDto
import com.mohar.celo.data.VaultProofDto
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

private val ETH_ADDRESS_REGEX = Regex("^0x[a-fA-F0-9]{40}$")

enum class MoharTab(val label: String) {
    HOME("Home"),
    DEALS("Deals"),
    GUARD("Guard"),
    ACTIVITY("Activity"),
}

@Immutable
data class MoharUiState(
    val activeTab: MoharTab = MoharTab.HOME,
    val loading: Boolean = true,
    val refreshing: Boolean = false,
    val backendOnline: Boolean = true,
    val errorBanner: String? = null,
    val networkLabel: String = "Celo Sepolia",
    val attributionTag: String = "celo_a6158fa5c21b",
    val deals: List<MerchantDealDto> = defaultDeals(),
    val receipts: List<ReceiptDto> = emptyList(),
    val uniqueWalletsCount: Int = 0,
    val vaultProof: VaultProofDto = VaultProofDto(),
    val altanaProof: AltanaProofDto = AltanaProofDto(),

    // Wallet + Synced Onboarding
    val connectedAddress: String? = null,
    val balances: CeloBalances? = null,
    val showWalletSheet: Boolean = false,
    val showOnboardingSheet: Boolean = false,
    val walletNumber: Int = 1,

    // Live FX Quote
    val selectedCorridor: String = "wBRL",
    val sellAmountUsdt: String = "5.00",
    val quote: CorridorQuoteDto = CorridorQuoteDto(),
    val quoteLoading: Boolean = false,

    // Interactive Gate / Checkout
    val gateLoadingScenario: String? = null,
    val lastGateResult: GateDemoResponse? = null,

    // Security Policy & Kill-Switch
    val securityPolicy: SecurityPolicyDto = SecurityPolicyDto(),
    val killSwitchBusy: Boolean = false,
    val policyEvaluating: Boolean = false,
    val policyEvaluation: PolicyEvaluationDto? = null,
    val vaultPreviewBlackout: Boolean = true,

    // Hardware Biometric Co-Signer Queue (Live Relay from Web / Agent Firewall)
    val pendingApproval: BiometricApprovalDto? = null,
    val approvalBusy: Boolean = false,
)

private fun defaultDeals(): List<MerchantDealDto> = listOf(
    MerchantDealDto(
        id = "deal-dev-pack",
        slug = "dev-api-pack",
        merchant = "Kochi Cloud & Telemetry Desk",
        city = "Kochi, India",
        category = "Developer Infra",
        title = "Agent RPC + Webhook Starter Pack",
        summary = "Member-only developer infra bundle with instant USD₮ → IDRX cashback for verified human agents.",
        listPriceUsd = "18.00",
        verifiedPriceUsd = "6.00",
        rebateUsdt = "1.10",
        corridorCurrency = "IDRX",
        vendorDomain = "news.ycombinator.com",
    ),
    MerchantDealDto(
        id = "deal-sao-paulo",
        slug = "sao-paulo-roast",
        merchant = "Torrefacao Vila Madalena",
        city = "Sao Paulo, Brazil",
        category = "Specialty Supply",
        title = "Single-Origin Wholesale Coffee Voucher",
        summary = "Direct wholesale voucher unlocked via Self Agent ID (1 per human) and settled in Ripio wBRL.",
        listPriceUsd = "24.00",
        verifiedPriceUsd = "11.50",
        rebateUsdt = "1.25",
        corridorCurrency = "wBRL",
        vendorDomain = "mohar.store",
    ),
    MerchantDealDto(
        id = "deal-palermo",
        slug = "palermo-studio",
        merchant = "Taller Palermo Print & Type",
        city = "Buenos Aires, Argentina",
        category = "Design Studio",
        title = "Foundry License + Print Specimen Kit",
        summary = "Independent Buenos Aires studio kit with instant Ripio wARS rebate over Textile FX.",
        listPriceUsd = "29.00",
        verifiedPriceUsd = "12.00",
        rebateUsdt = "1.50",
        corridorCurrency = "wARS",
        vendorDomain = "mohar.store",
    ),
)

class MoharViewModel(
    private val repo: MoharRepository = MoharRepository(),
) : ViewModel() {

    private val _uiState = MutableStateFlow(MoharUiState())
    val uiState: StateFlow<MoharUiState> = _uiState.asStateFlow()
    private val dismissedApprovalIds = mutableSetOf<String>()

    init {
        refreshAll()
        startApprovalPolling()
    }

    private fun startApprovalPolling() {
        viewModelScope.launch {
            while (isActive) {
                val res = repo.fetchPendingApprovals().getOrNull()
                if (res != null) {
                    val nextPending = res.approvals.firstOrNull {
                        it.status == "PENDING" && !dismissedApprovalIds.contains(it.id)
                    }
                    _uiState.update { st ->
                        st.copy(
                            pendingApproval = nextPending,
                            securityPolicy = res.policy ?: st.securityPolicy,
                        )
                    }
                }
                delay(2500L)
            }
        }
    }

    fun dismissPendingApproval() {
        val currentId = _uiState.value.pendingApproval?.id
        if (currentId != null) {
            dismissedApprovalIds.add(currentId)
        }
        _uiState.update { it.copy(pendingApproval = null) }
    }

    fun decidePendingApproval(approved: Boolean, freezeAgent: Boolean, authType: String) {
        val current = _uiState.value.pendingApproval ?: return
        val deviceLabel = "${Build.MANUFACTURER} ${Build.MODEL}".trim()
        viewModelScope.launch {
            _uiState.update { it.copy(approvalBusy = true) }
            val res = repo.decideApproval(
                approvalId = current.id,
                approved = approved,
                freezeAgent = freezeAgent,
                biometricAuthType = authType,
                deviceModel = deviceLabel,
            )
            dismissedApprovalIds.add(current.id)
            _uiState.update { st ->
                st.copy(
                    approvalBusy = false,
                    pendingApproval = null,
                    securityPolicy = res.getOrNull()?.policy ?: st.securityPolicy,
                )
            }
            refreshAll()
        }
    }

    fun selectTab(tab: MoharTab) {
        _uiState.update { it.copy(activeTab = tab) }
    }

    fun openWalletSheet(open: Boolean) {
        _uiState.update { it.copy(showWalletSheet = open) }
    }

    fun openOnboardingSheet(open: Boolean) {
        _uiState.update { it.copy(showOnboardingSheet = open) }
    }

    fun toggleVaultPreview(blackout: Boolean) {
        _uiState.update { it.copy(vaultPreviewBlackout = blackout) }
    }

    fun refreshAll() {
        viewModelScope.launch {
            _uiState.update { it.copy(refreshing = true, errorBanner = null) }
            val currentCorridor = _uiState.value.selectedCorridor
            val currentAmount = _uiState.value.sellAmountUsdt
            val (statsRes, policyRes, quoteRes) = coroutineScope {
                val statsDef = async { repo.fetchStats() }
                val policyDef = async { repo.fetchSecurityPolicy() }
                val quoteDef = async { repo.fetchCorridorQuote(currentCorridor, currentAmount, forceFresh = false) }
                Triple(statsDef.await(), policyDef.await(), quoteDef.await())
            }

            _uiState.update { st ->
                val stats = statsRes.getOrNull()
                st.copy(
                    loading = false,
                    refreshing = false,
                    backendOnline = statsRes.isSuccess,
                    errorBanner = if (statsRes.isFailure) "Syncing with ${BuildConfig.API_BASE_URL}…" else null,
                    networkLabel = if (stats?.network == "mainnet") "Celo Mainnet" else "Celo Sepolia",
                    attributionTag = stats?.attributionTag ?: st.attributionTag,
                    deals = stats?.deals?.takeIf { it.isNotEmpty() } ?: st.deals,
                    receipts = stats?.recentReceipts ?: st.receipts,
                    uniqueWalletsCount = stats?.uniqueWalletsCount ?: st.uniqueWalletsCount,
                    vaultProof = stats?.vaultProof ?: st.vaultProof,
                    altanaProof = stats?.altanaProof ?: st.altanaProof,
                    securityPolicy = policyRes.getOrNull() ?: st.securityPolicy,
                    quote = quoteRes.getOrNull() ?: st.quote,
                )
            }

            _uiState.value.connectedAddress?.let { refreshBalances(it) }
        }
    }

    fun updateSellAmount(value: String) {
        _uiState.update { it.copy(sellAmountUsdt = value) }
    }

    fun selectCorridorAndQuote(corridor: String, forceFresh: Boolean = false) {
        _uiState.update { it.copy(selectedCorridor = corridor, quoteLoading = true) }
        val amount = _uiState.value.sellAmountUsdt.ifBlank { "5.00" }
        viewModelScope.launch {
            val res = repo.fetchCorridorQuote(corridor, amount, forceFresh)
            _uiState.update { st ->
                st.copy(
                    quoteLoading = false,
                    quote = res.getOrNull() ?: st.quote,
                )
            }
        }
    }

    fun connectWalletAddress(address: String) {
        val clean = address.trim()
        if (!ETH_ADDRESS_REGEX.matches(clean)) return
        _uiState.update { it.copy(connectedAddress = clean, showWalletSheet = false) }
        refreshBalances(clean)

        viewModelScope.launch {
            val check = repo.checkOrRegisterWallet(clean).getOrNull()
            if (check != null) {
                _uiState.update { st ->
                    st.copy(
                        walletNumber = check.uniqueWalletsCount,
                        uniqueWalletsCount = check.uniqueWalletsCount,
                        showOnboardingSheet = check.shouldShowWalkthrough,
                    )
                }
            }
        }
    }

    fun disconnectWallet() {
        _uiState.update {
            it.copy(
                connectedAddress = null,
                balances = null,
                showWalletSheet = false,
            )
        }
    }

    fun completeOnboarding() {
        val addr = _uiState.value.connectedAddress
        _uiState.update { it.copy(showOnboardingSheet = false) }
        if (addr != null) {
            viewModelScope.launch { repo.markWalkthroughComplete(addr) }
        }
    }

    private fun refreshBalances(address: String) {
        viewModelScope.launch {
            val bal = repo.fetchCeloOnChainBalances(address).getOrNull()
            if (bal != null) {
                _uiState.update { it.copy(balances = bal) }
            }
        }
    }

    fun runGateScenario(scenario: String, dealId: String) {
        viewModelScope.launch {
            _uiState.update { it.copy(gateLoadingScenario = scenario) }
            val res = repo.runGateScenario(scenario, dealId)
            val data = res.getOrNull()
            _uiState.update { st ->
                val updatedReceipts = if (data?.receipt != null) {
                    listOf(data.receipt) + st.receipts.filterNot { it.id == data.receipt.id }
                } else {
                    st.receipts
                }
                st.copy(
                    gateLoadingScenario = null,
                    lastGateResult = data ?: st.lastGateResult,
                    receipts = updatedReceipts,
                )
            }
            _uiState.value.connectedAddress?.let { refreshBalances(it) }
        }
    }

    fun toggleKillSwitch() {
        val nextPaused = !_uiState.value.securityPolicy.agentPaused
        viewModelScope.launch {
            _uiState.update { it.copy(killSwitchBusy = true) }
            val res = repo.setKillSwitch(nextPaused)
            _uiState.update { st ->
                st.copy(
                    killSwitchBusy = false,
                    securityPolicy = res.getOrNull()?.policy ?: st.securityPolicy.copy(agentPaused = nextPaused),
                )
            }
        }
    }

    fun evaluateAutonomousRule(dealId: String, domain: String, spendUsd: Double) {
        viewModelScope.launch {
            _uiState.update { it.copy(policyEvaluating = true) }
            val res = repo.evaluatePolicy(dealId, domain, spendUsd)
            _uiState.update { st ->
                st.copy(
                    policyEvaluating = false,
                    policyEvaluation = res.getOrNull() ?: st.policyEvaluation,
                )
            }
        }
    }
}
