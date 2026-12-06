package com.mohar.celo

import com.mohar.celo.data.CardBrand
import com.mohar.celo.data.CardValidator
import com.mohar.celo.data.GeoDirectory
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class MoharLogicTest {

    @Test
    fun cardValidatorEnforcesLuhnBrandExpiryAndCvv() {
        assertEquals("4242 4242 4242 4242", CardValidator.formatCardNumber("4242424242424242"))
        val okVisa = CardValidator.validateCardNumber("4242 4242 4242 4242")
        assertTrue(okVisa.valid)
        assertEquals(CardBrand.VISA, okVisa.brand)

        assertFalse(CardValidator.validateCardNumber("4242 4242 4242 4241").valid)
        assertTrue(CardValidator.validateCardNumber("av_card_vault_mock").valid)

        assertEquals("09/29", CardValidator.formatExpiry("0929"))
        assertTrue(CardValidator.validateExpiry("09/29", 2026, 11).valid)
        assertFalse(CardValidator.validateExpiry("01/20", 2026, 11).valid)
        assertFalse(CardValidator.validateExpiry("13/29", 2026, 11).valid)

        assertTrue(CardValidator.validateCvv("123", CardBrand.VISA).valid)
        assertFalse(CardValidator.validateCvv("12", CardBrand.VISA).valid)
        assertTrue(CardValidator.validateCvv("1234", CardBrand.AMEX).valid)
        assertFalse(CardValidator.validateCvv("123", CardBrand.AMEX).valid)
    }

    @Test
    fun geoDirectoryResolvesCountryCodesAndCities() {
        val india = GeoDirectory.matchCountry("IN")
        assertEquals("India", india?.name)
        assertTrue(GeoDirectory.filterCities("IN", "Kol").contains("Kolkata"))
        assertTrue(GeoDirectory.filterCities("BR", "Sao").contains("Sao Paulo"))
    }
}
