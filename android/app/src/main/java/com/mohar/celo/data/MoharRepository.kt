package com.mohar.celo.data

import androidx.compose.runtime.Immutable
import com.mohar.celo.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.math.BigDecimal
import java.math.BigInteger
import java.math.RoundingMode
import java.util.concurrent.TimeUnit

@Immutable
data class CeloBalances(
    val celoFormatted: String,
    val usdcFormatted: String,
)

class MoharRepository(
    private val baseUrlProvider: () -> String = { BuildConfig.API_BASE_URL },
) {
    private val json = Json {
        ignoreUnknownKeys = true
        isLenient = true
        coerceInputValues = true
    }

    private val client = OkHttpClient.Builder()
        .connectTimeout(12, TimeUnit.SECONDS)
        .readTimeout(25, TimeUnit.SECONDS)
        .writeTimeout(15, TimeUnit.SECONDS)
        .build()

    private val jsonMedia = "application/json; charset=utf-8".toMediaType()

    private fun apiUrl(path: String): String = "${baseUrlProvider().trimEnd('/')}$path"

    suspend fun fetchStats(): Result<StatsResponse> = withContext(Dispatchers.IO) {
        runCatching {
            val req = Request.Builder().url(apiUrl("/api/stats")).get().build()
            client.newCall(req).execute().use { res ->
                val body = res.body?.string().orEmpty()
                check(res.isSuccessful) { "Stats HTTP ${res.code}" }
                json.decodeFromString<StatsResponse>(body)
            }
        }
    }

    suspend fun fetchSecurityPolicy(): Result<SecurityPolicyDto> = withContext(Dispatchers.IO) {
        runCatching {
            val req = Request.Builder().url(apiUrl("/api/security/policy")).get().build()
            client.newCall(req).execute().use { res ->
                val body = res.body?.string().orEmpty()
                check(res.isSuccessful) { "Policy HTTP ${res.code}" }
                json.decodeFromString<SecurityPolicyDto>(body)
            }
        }
    }

    suspend fun setKillSwitch(paused: Boolean): Result<KillSwitchResponse> = withContext(Dispatchers.IO) {
        runCatching {
            val payload = buildJsonObject { put("paused", paused) }.toString()
            val req = Request.Builder()
                .url(apiUrl("/api/security/killswitch"))
                .post(payload.toRequestBody(jsonMedia))
                .build()
            client.newCall(req).execute().use { res ->
                val body = res.body?.string().orEmpty()
                check(res.isSuccessful) { "KillSwitch HTTP ${res.code}" }
                json.decodeFromString<KillSwitchResponse>(body)
            }
        }
    }

    suspend fun evaluatePolicy(
        dealId: String,
        targetDomain: String,
        requestedSpendUsd: Double,
    ): Result<PolicyEvaluationDto> = withContext(Dispatchers.IO) {
        runCatching {
            val payload = buildJsonObject {
                put("dealId", dealId)
                put("targetDomain", targetDomain)
                put("requestedSpendUsd", requestedSpendUsd)
                put("humanVerified", true)
            }.toString()
            val req = Request.Builder()
                .url(apiUrl("/api/security/evaluate"))
                .post(payload.toRequestBody(jsonMedia))
                .build()
            client.newCall(req).execute().use { res ->
                val body = res.body?.string().orEmpty()
                json.decodeFromString<PolicyEvaluationDto>(body)
            }
        }
    }

    suspend fun fetchCorridorQuote(
        corridor: String,
        sellAmountUsdt: String,
        forceFresh: Boolean = false,
    ): Result<CorridorQuoteDto> = withContext(Dispatchers.IO) {
        runCatching {
            val payload = buildJsonObject {
                put("corridor", corridor)
                put("sellAmountUsdt", sellAmountUsdt)
                put("forceFresh", forceFresh)
            }.toString()
            val req = Request.Builder()
                .url(apiUrl("/api/corridors/quote"))
                .post(payload.toRequestBody(jsonMedia))
                .build()
            client.newCall(req).execute().use { res ->
                val body = res.body?.string().orEmpty()
                check(res.isSuccessful) { "Quote HTTP ${res.code}" }
                json.decodeFromString<CorridorQuoteDto>(body)
            }
        }
    }

    suspend fun runGateScenario(
        scenario: String,
        dealId: String,
    ): Result<GateDemoResponse> = withContext(Dispatchers.IO) {
        runCatching {
            val payload = buildJsonObject {
                put("scenario", scenario)
                put("dealId", dealId)
            }.toString()
            val req = Request.Builder()
                .url(apiUrl("/api/demo/gate"))
                .post(payload.toRequestBody(jsonMedia))
                .build()
            client.newCall(req).execute().use { res ->
                val body = res.body?.string().orEmpty()
                json.decodeFromString<GateDemoResponse>(body)
            }
        }
    }

    suspend fun checkOrRegisterWallet(address: String): Result<WalletCheckResponse> =
        withContext(Dispatchers.IO) {
            runCatching {
                val payload = buildJsonObject { put("address", address) }.toString()
                val req = Request.Builder()
                    .url(apiUrl("/api/wallets/check"))
                    .post(payload.toRequestBody(jsonMedia))
                    .build()
                client.newCall(req).execute().use { res ->
                    val body = res.body?.string().orEmpty()
                    check(res.isSuccessful) { "WalletCheck HTTP ${res.code}" }
                    json.decodeFromString<WalletCheckResponse>(body)
                }
            }
        }

    suspend fun markWalkthroughComplete(address: String): Result<Unit> =
        withContext(Dispatchers.IO) {
            runCatching {
                val payload = buildJsonObject {
                    put("address", address)
                    put("completed", true)
                }.toString()
                val req = Request.Builder()
                    .url(apiUrl("/api/wallets/walkthrough"))
                    .post(payload.toRequestBody(jsonMedia))
                    .build()
                client.newCall(req).execute().close()
            }
        }

    suspend fun fetchPendingApprovals(): Result<PendingApprovalsResponse> =
        withContext(Dispatchers.IO) {
            runCatching {
                val req = Request.Builder().url(apiUrl("/api/approvals/pending")).get().build()
                client.newCall(req).execute().use { res ->
                    val body = res.body?.string().orEmpty()
                    check(res.isSuccessful) { "Approvals HTTP ${res.code}" }
                    json.decodeFromString<PendingApprovalsResponse>(body)
                }
            }
        }

    suspend fun decideApproval(
        approvalId: String,
        approved: Boolean,
        freezeAgent: Boolean,
        biometricAuthType: String,
        deviceModel: String,
    ): Result<DecideApprovalResponse> = withContext(Dispatchers.IO) {
        runCatching {
            val payload = buildJsonObject {
                put("approved", approved)
                put("freezeAgent", freezeAgent)
                put("biometricAuthType", biometricAuthType)
                put("deviceModel", deviceModel)
            }.toString()
            val req = Request.Builder()
                .url(apiUrl("/api/approvals/$approvalId/decide"))
                .post(payload.toRequestBody(jsonMedia))
                .build()
            client.newCall(req).execute().use { res ->
                val body = res.body?.string().orEmpty()
                check(res.isSuccessful) { "DecideApproval HTTP ${res.code}" }
                json.decodeFromString<DecideApprovalResponse>(body)
            }
        }
    }

    /**
     * Reads live CELO and USDC balances directly from Celo Sepolia JSON-RPC (no backend required).
     */
    suspend fun fetchCeloOnChainBalances(address: String): Result<CeloBalances> =
        withContext(Dispatchers.IO) {
            runCatching {
                val cleanAddr = address.trim().removePrefix("0x").lowercase().padStart(64, '0')
                val usdcCallData = "0x70a08231$cleanAddr"
                val (celoHex, usdcHex) = coroutineScope {
                    val celoDef = async { rpcCall("eth_getBalance", """["$address","latest"]""") }
                    val usdcDef = async {
                        rpcCall(
                            "eth_call",
                            """[{"to":"${BuildConfig.CELO_SEPOLIA_USDC}","data":"$usdcCallData"},"latest"]"""
                        )
                    }
                    celoDef.await() to usdcDef.await()
                }

                val celoWei = BigInteger(celoHex.removePrefix("0x").ifEmpty { "0" }, 16)
                val usdcAtomic = BigInteger(usdcHex.removePrefix("0x").ifEmpty { "0" }, 16)

                val celoDec = BigDecimal(celoWei).divide(BigDecimal.TEN.pow(18), 3, RoundingMode.DOWN)
                val usdcDec = BigDecimal(usdcAtomic).divide(BigDecimal.TEN.pow(6), 2, RoundingMode.DOWN)

                CeloBalances(
                    celoFormatted = celoDec.toPlainString(),
                    usdcFormatted = usdcDec.toPlainString(),
                )
            }
        }

    private fun rpcCall(method: String, rawParamsJson: String): String {
        val bodyStr = """{"jsonrpc":"2.0","id":1,"method":"$method","params":$rawParamsJson}"""
        val req = Request.Builder()
            .url(BuildConfig.CELO_SEPOLIA_RPC)
            .post(bodyStr.toRequestBody(jsonMedia))
            .build()
        client.newCall(req).execute().use { res ->
            val raw = res.body?.string().orEmpty()
            val obj = json.decodeFromString<JsonObject>(raw)
            return obj["result"]?.jsonPrimitive?.content ?: "0x0"
        }
    }
}
