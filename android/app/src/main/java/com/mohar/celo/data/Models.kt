package com.mohar.celo.data

import androidx.compose.runtime.Immutable
import kotlinx.serialization.Serializable

@Immutable
@Serializable
data class MerchantDealDto(
    val id: String,
    val slug: String = "",
    val merchant: String,
    val city: String,
    val category: String,
    val title: String,
    val summary: String,
    val image: String = "",
    val listPriceUsd: String,
    val verifiedPriceUsd: String,
    val rebateUsdt: String,
    val corridorCurrency: String,
    val requiresHumanProof: Boolean = true,
    val maxClaimsPerHuman: Int = 1,
    val vendorDomain: String = "mohar.store",
)

@Immutable
@Serializable
data class ReceiptDto(
    val id: String,
    val createdAt: String = "",
    val network: String = "sepolia",
    val track: String = "self_agent_id",
    val action: String,
    val actorType: String = "builder_self_test",
    val actorLabel: String = "",
    val statusCode: Int = 200,
    val amountUsd: String = "0.00",
    val asset: String = "USDC",
    val txHash: String? = null,
    val explorerUrl: String? = null,
    val attributionTag: String? = null,
    val nullifierPrefix: String? = null,
    val note: String = "",
)

@Immutable
@Serializable
data class VaultProofDto(
    val loginSite: String = "news.ycombinator.com",
    val walletHandle: String? = null,
    val redactionMode: String = "blackout",
    val snapshotBlockedReason: String? = "sensitive_data_blocked",
)

@Serializable
data class NegativePolicyDto(
    val tested: Boolean = true,
    val errorCode: String = "spend_limit_exceeded",
    val detail: String = "",
)

@Serializable
data class RevokeDemoDto(
    val revokeTxHash: String? = null,
    val keyValidAfterRevoke: Boolean? = false,
)

@Immutable
@Serializable
data class AltanaProofDto(
    val smartWalletAddress: String? = null,
    val dailySpendCapUsd: String = "5.00",
    val inPolicyTxHash: String? = null,
    val negativePolicyTest: NegativePolicyDto? = null,
    val revokeDemo: RevokeDemoDto? = null,
)

@Serializable
data class StatsResponse(
    val network: String = "sepolia",
    val chainId: Int = 11142220,
    val attributionTag: String = "celo_a6158fa5c21b",
    val totalReceipts: Int = 0,
    val uniqueWalletsCount: Int = 0,
    val builderSelfTestsCount: Int = 0,
    val independentExternalUsersCount: Int = 0,
    val totalSettledUsd: String = "0.0000",
    val deals: List<MerchantDealDto> = emptyList(),
    val vaultProof: VaultProofDto = VaultProofDto(),
    val altanaProof: AltanaProofDto = AltanaProofDto(),
    val recentReceipts: List<ReceiptDto> = emptyList(),
)

@Immutable
@Serializable
data class CorridorQuoteDto(
    val corridor: String = "wBRL",
    val sellAmountUsdt: String = "5.00",
    val estimatedReceiveAmount: String = "28.0000",
    val effectiveRate: String = "5.6000",
    val protocolFeeBps: Int = 2,
    val userSavingsAmount: String = "1.34",
    val savingsPct: String = "4.78",
    val liveSource: String = "textile_v2_mainnet",
    val providerName: String? = "Textile FX v2 · Celo Mainnet RFQ",
)

@Immutable
@Serializable
data class GateDemoResponse(
    val scenario: String = "",
    val stamp: String = "OK",
    val httpStatus: Int = 200,
    val headline: String = "",
    val detail: String = "",
    val receipt: ReceiptDto? = null,
)

@Immutable
@Serializable
data class SecurityPolicyDto(
    val agentPaused: Boolean = false,
    val maxPerTxUsd: Double = 5.0,
    val dailyCapUsd: Double = 5.0,
    val allowlistedDomains: List<String> = emptyList(),
)

@Serializable
data class KillSwitchResponse(
    val ok: Boolean = true,
    val policy: SecurityPolicyDto = SecurityPolicyDto(),
)

@Immutable
@Serializable
data class PolicyStepDto(
    val id: String,
    val label: String,
    val passed: Boolean,
    val detail: String,
)

@Immutable
@Serializable
data class PolicyEvaluationDto(
    val approved: Boolean = false,
    val httpStatus: Int = 200,
    val summary: String = "",
    val integrityHash: String = "",
    val steps: List<PolicyStepDto> = emptyList(),
    val liveFxRate: String? = null,
    val estimatedRebate: String? = null,
)

@Serializable
data class WalletProfileDto(
    val address: String,
    val visits: Int = 1,
    val walkthroughCompleted: Boolean = false,
)

@Serializable
data class WalletCheckResponse(
    val ok: Boolean = true,
    val isNewWallet: Boolean = false,
    val shouldShowWalkthrough: Boolean = false,
    val uniqueWalletsCount: Int = 1,
    val profile: WalletProfileDto? = null,
)

@Immutable
@Serializable
data class BiometricApprovalDto(
    val id: String,
    val createdAt: String = "",
    val status: String = "PENDING",
    val dealId: String = "",
    val dealTitle: String = "",
    val merchantHost: String = "",
    val amountUsd: String = "0.00",
    val dailyCapUsd: String = "5.00",
    val reason: String = "",
    val threatLevel: String = "ELEVATED",
    val agentLabel: String = "Mohar Autonomous Buyer",
    val policyDigest: String = "",
    val corridorCurrency: String = "IDRX",
    val estimatedRebate: String = "",
    val decidedAt: String? = null,
    val biometricAuthType: String? = null,
    val deviceModel: String? = null,
    val entitlementOrderId: String? = null,
)

@Serializable
data class PendingApprovalsResponse(
    val ok: Boolean = true,
    val approvals: List<BiometricApprovalDto> = emptyList(),
    val policy: SecurityPolicyDto? = null,
)

@Serializable
data class DecideApprovalResponse(
    val ok: Boolean = true,
    val approval: BiometricApprovalDto? = null,
    val policy: SecurityPolicyDto? = null,
)
