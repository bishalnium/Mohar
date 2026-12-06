package com.mohar.celo.data

import androidx.compose.runtime.Immutable

@Immutable
data class CountryOption(
    val code: String,
    val name: String,
    val cities: List<String>,
)

object GeoDirectory {
    val countries: List<CountryOption> = listOf(
        CountryOption("IN", "India", listOf("Kolkata", "Bengaluru", "Mumbai", "New Delhi", "Hyderabad", "Chennai", "Pune", "Kochi", "Guwahati", "Ahmedabad", "Jaipur")),
        CountryOption("BR", "Brazil", listOf("Sao Paulo", "Rio de Janeiro", "Brasilia", "Curitiba", "Belo Horizonte", "Porto Alegre")),
        CountryOption("AR", "Argentina", listOf("Buenos Aires", "Cordoba", "Rosario", "Mendoza", "La Plata")),
        CountryOption("ID", "Indonesia", listOf("Jakarta", "Surabaya", "Bandung", "Denpasar", "Yogyakarta")),
        CountryOption("NG", "Nigeria", listOf("Lagos", "Abuja", "Port Harcourt", "Ibadan", "Kano")),
        CountryOption("CO", "Colombia", listOf("Bogota", "Medellin", "Cali", "Cartagena")),
        CountryOption("US", "United States", listOf("San Francisco", "New York", "Austin", "Seattle", "Miami", "Chicago")),
        CountryOption("GB", "United Kingdom", listOf("London", "Manchester", "Edinburgh", "Bristol", "Oxford")),
        CountryOption("DE", "Germany", listOf("Berlin", "Munich", "Hamburg", "Frankfurt")),
        CountryOption("SG", "Singapore", listOf("Singapore")),
        CountryOption("AE", "United Arab Emirates", listOf("Dubai", "Abu Dhabi")),
        CountryOption("KE", "Kenya", listOf("Nairobi", "Mombasa")),
    )

    fun filterCountries(query: String): List<CountryOption> {
        val q = query.trim().lowercase()
        if (q.isEmpty()) return countries.take(8)
        val exact = countries.filter { it.code.lowercase() == q }
        val starts = countries.filter {
            it.code.lowercase() != q && (it.code.lowercase().startsWith(q) || it.name.lowercase().startsWith(q))
        }
        val contains = countries.filter {
            !it.code.lowercase().startsWith(q) && !it.name.lowercase().startsWith(q) && it.name.lowercase().contains(q)
        }
        return (exact + starts + contains).take(6)
    }

    fun matchCountry(query: String): CountryOption? {
        val q = query.trim().lowercase()
        return countries.firstOrNull { it.code.lowercase() == q || it.name.lowercase() == q }
    }

    fun filterCities(countryQuery: String, cityQuery: String): List<String> {
        val country = matchCountry(countryQuery)
        val pool = country?.cities ?: countries.flatMap { it.cities }
        val q = cityQuery.trim().lowercase()
        if (q.isEmpty()) return pool.take(7)
        val starts = pool.filter { it.lowercase().startsWith(q) }
        val contains = pool.filter { !it.lowercase().startsWith(q) && it.lowercase().contains(q) }
        return (starts + contains).distinct().take(7)
    }
}
