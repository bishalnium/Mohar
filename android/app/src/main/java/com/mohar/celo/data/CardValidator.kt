package com.mohar.celo.data

import java.util.Calendar

enum class CardBrand(val label: String) {
    VISA("Visa"),
    MASTERCARD("Mastercard"),
    AMEX("Amex"),
    RUPAY("RuPay"),
    DISCOVER("Discover"),
    VAULT_TOKEN("Vault Token"),
    UNKNOWN("Card"),
}

data class CardValidationResult(
    val valid: Boolean,
    val brand: CardBrand,
    val error: String?,
)

data class FieldValidationResult(
    val valid: Boolean,
    val error: String?,
)

object CardValidator {
    private val MC_REGEX = Regex("^(5[1-5]|222[1-9]|22[3-9]\\d|2[3-6]\\d{2}|27[01]\\d|2720)")
    private val RUPAY_REGEX = Regex("^(60|6521|6522|81|82|508)")
    private val DISCOVER_REGEX = Regex("^(6011|65|64[4-9])")
    private val EXPIRY_REGEX = Regex("^(\\d{2})/(\\d{2})$")

    fun isVaultToken(value: String): Boolean = value.trim().startsWith("av_")

    fun detectBrand(raw: String): CardBrand {
        if (isVaultToken(raw)) return CardBrand.VAULT_TOKEN
        val digits = raw.filter { it.isDigit() }
        if (digits.isEmpty()) return CardBrand.UNKNOWN
        if (digits.startsWith("34") || digits.startsWith("37")) return CardBrand.AMEX
        if (digits.startsWith("4")) return CardBrand.VISA
        if (MC_REGEX.containsMatchIn(digits)) {
            return CardBrand.MASTERCARD
        }
        if (RUPAY_REGEX.containsMatchIn(digits)) {
            return CardBrand.RUPAY
        }
        if (DISCOVER_REGEX.containsMatchIn(digits)) {
            return CardBrand.DISCOVER
        }
        return CardBrand.UNKNOWN
    }

    fun formatCardNumber(raw: String): String {
        if (raw.trim().startsWith("av_")) return raw.trim()
        val digits = raw.filter { it.isDigit() }
        val brand = detectBrand(digits)
        if (brand == CardBrand.AMEX) {
            val t = digits.take(15)
            return listOf(t.take(4), t.drop(4).take(6), t.drop(10).take(5))
                .filter { it.isNotEmpty() }
                .joinToString(" ")
        }
        return digits.take(16).chunked(4).joinToString(" ")
    }

    fun passesLuhn(digits: String): Boolean {
        if (digits.length < 13 || !digits.all { it.isDigit() }) return false
        var sum = 0
        var shouldDouble = false
        for (i in digits.length - 1 downTo 0) {
            var d = digits[i].digitToInt()
            if (shouldDouble) {
                d *= 2
                if (d > 9) d -= 9
            }
            sum += d
            shouldDouble = !shouldDouble
        }
        return sum % 10 == 0
    }

    fun validateCardNumber(raw: String): CardValidationResult {
        if (isVaultToken(raw)) return CardValidationResult(true, CardBrand.VAULT_TOKEN, null)
        val digits = raw.filter { it.isDigit() }
        val brand = detectBrand(digits)
        if (digits.isEmpty()) return CardValidationResult(false, brand, null)

        val expected = if (brand == CardBrand.AMEX) 15 else 16
        if (digits.length < expected) {
            return CardValidationResult(false, brand, "Enter $expected digits (${digits.length}/$expected)")
        }
        if (!passesLuhn(digits)) {
            return CardValidationResult(false, brand, "Invalid card number (Luhn check failed)")
        }
        return CardValidationResult(true, brand, null)
    }

    fun formatExpiry(raw: String): String {
        if (raw.trim().startsWith("av_")) return raw.trim()
        val digits = raw.filter { it.isDigit() }.take(4)
        return if (digits.length <= 2) digits else "${digits.take(2)}/${digits.drop(2)}"
    }

    fun validateExpiry(
        raw: String,
        currentYear: Int = Calendar.getInstance().get(Calendar.YEAR),
        currentMonth: Int = Calendar.getInstance().get(Calendar.MONTH) + 1,
    ): FieldValidationResult {
        if (isVaultToken(raw)) return FieldValidationResult(true, null)
        val trimmed = raw.trim()
        if (trimmed.isEmpty()) return FieldValidationResult(false, null)

        val match = EXPIRY_REGEX.matchEntire(trimmed)
            ?: return FieldValidationResult(false, "Use MM/YY")
        val month = match.groupValues[1].toInt()
        val year = 2000 + match.groupValues[2].toInt()
        if (month !in 1..12) return FieldValidationResult(false, "Month must be 01–12")
        if (year < currentYear || (year == currentYear && month < currentMonth)) {
            return FieldValidationResult(false, "Card is expired")
        }
        if (year > currentYear + 15) return FieldValidationResult(false, "Check expiry year")
        return FieldValidationResult(true, null)
    }

    fun formatCvv(raw: String, brand: CardBrand): String {
        if (raw.trim().startsWith("av_")) return raw.trim()
        val maxLen = if (brand == CardBrand.AMEX) 4 else 3
        return raw.filter { it.isDigit() }.take(maxLen)
    }

    fun validateCvv(raw: String, brand: CardBrand): FieldValidationResult {
        if (isVaultToken(raw)) return FieldValidationResult(true, null)
        val digits = raw.filter { it.isDigit() }
        if (digits.isEmpty()) return FieldValidationResult(false, null)
        val req = if (brand == CardBrand.AMEX) 4 else 3
        return if (digits.length == req) {
            FieldValidationResult(true, null)
        } else {
            FieldValidationResult(false, "Enter $req digits")
        }
    }
}
