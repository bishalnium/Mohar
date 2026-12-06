export interface CountryEntry {
  code: string;
  name: string;
  cities: string[];
}

export const COUNTRIES: CountryEntry[] = [
  {
    code: "IN",
    name: "India",
    cities: [
      "Bengaluru",
      "Mumbai",
      "New Delhi",
      "Kolkata",
      "Hyderabad",
      "Chennai",
      "Pune",
      "Kochi",
      "Ahmedabad",
      "Jaipur",
      "Guwahati",
      "Gurugram",
      "Noida",
      "Chandigarh",
      "Indore",
      "Surat",
      "Bhubaneswar",
    ],
  },
  {
    code: "BR",
    name: "Brazil",
    cities: [
      "Sao Paulo",
      "Rio de Janeiro",
      "Brasilia",
      "Belo Horizonte",
      "Curitiba",
      "Porto Alegre",
      "Salvador",
      "Florianopolis",
      "Recife",
    ],
  },
  {
    code: "AR",
    name: "Argentina",
    cities: ["Buenos Aires", "Cordoba", "Rosario", "Mendoza", "La Plata", "Mar del Plata"],
  },
  {
    code: "ID",
    name: "Indonesia",
    cities: ["Jakarta", "Surabaya", "Bandung", "Denpasar", "Yogyakarta", "Medan", "Semarang"],
  },
  {
    code: "NG",
    name: "Nigeria",
    cities: ["Lagos", "Abuja", "Port Harcourt", "Ibadan", "Kano", "Enugu"],
  },
  {
    code: "CO",
    name: "Colombia",
    cities: ["Bogota", "Medellin", "Cali", "Cartagena", "Barranquilla"],
  },
  {
    code: "US",
    name: "United States",
    cities: [
      "San Francisco",
      "New York",
      "Austin",
      "Seattle",
      "Miami",
      "Los Angeles",
      "Chicago",
      "Boston",
      "Denver",
    ],
  },
  {
    code: "GB",
    name: "United Kingdom",
    cities: ["London", "Manchester", "Edinburgh", "Birmingham", "Bristol", "Oxford", "Cambridge"],
  },
  {
    code: "DE",
    name: "Germany",
    cities: ["Berlin", "Munich", "Hamburg", "Frankfurt", "Cologne", "Stuttgart"],
  },
  {
    code: "FR",
    name: "France",
    cities: ["Paris", "Lyon", "Marseille", "Toulouse", "Bordeaux", "Nice"],
  },
  {
    code: "SG",
    name: "Singapore",
    cities: ["Singapore"],
  },
  {
    code: "AE",
    name: "United Arab Emirates",
    cities: ["Dubai", "Abu Dhabi", "Sharjah"],
  },
  {
    code: "CA",
    name: "Canada",
    cities: ["Toronto", "Vancouver", "Montreal", "Ottawa", "Calgary"],
  },
  {
    code: "AU",
    name: "Australia",
    cities: ["Sydney", "Melbourne", "Brisbane", "Perth", "Adelaide"],
  },
  {
    code: "JP",
    name: "Japan",
    cities: ["Tokyo", "Osaka", "Kyoto", "Yokohama", "Fukuoka"],
  },
  {
    code: "KR",
    name: "South Korea",
    cities: ["Seoul", "Busan", "Incheon", "Daegu"],
  },
  {
    code: "KE",
    name: "Kenya",
    cities: ["Nairobi", "Mombasa", "Kisumu"],
  },
  {
    code: "GH",
    name: "Ghana",
    cities: ["Accra", "Kumasi"],
  },
  {
    code: "ZA",
    name: "South Africa",
    cities: ["Cape Town", "Johannesburg", "Durban", "Pretoria"],
  },
  {
    code: "MX",
    name: "Mexico",
    cities: ["Mexico City", "Guadalajara", "Monterrey", "Puebla"],
  },
  {
    code: "PH",
    name: "Philippines",
    cities: ["Manila", "Cebu City", "Davao City", "Makati"],
  },
  {
    code: "VN",
    name: "Vietnam",
    cities: ["Ho Chi Minh City", "Hanoi", "Da Nang"],
  },
  {
    code: "NL",
    name: "Netherlands",
    cities: ["Amsterdam", "Rotterdam", "Utrecht", "Eindhoven"],
  },
  {
    code: "ES",
    name: "Spain",
    cities: ["Madrid", "Barcelona", "Valencia", "Seville"],
  },
  {
    code: "IT",
    name: "Italy",
    cities: ["Milan", "Rome", "Turin", "Florence", "Bologna"],
  },
  {
    code: "CH",
    name: "Switzerland",
    cities: ["Zurich", "Geneva", "Basel", "Zug", "Bern"],
  },
  {
    code: "TR",
    name: "Turkey",
    cities: ["Istanbul", "Ankara", "Izmir"],
  },
  {
    code: "PK",
    name: "Pakistan",
    cities: ["Karachi", "Lahore", "Islamabad"],
  },
  {
    code: "BD",
    name: "Bangladesh",
    cities: ["Dhaka", "Chattogram", "Sylhet"],
  },
  {
    code: "LK",
    name: "Sri Lanka",
    cities: ["Colombo", "Kandy", "Galle"],
  },
  {
    code: "NP",
    name: "Nepal",
    cities: ["Kathmandu", "Pokhara", "Lalitpur"],
  },
];

export function filterCountries(query: string): CountryEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return COUNTRIES.slice(0, 8);
  const exactCode = COUNTRIES.filter((c) => c.code.toLowerCase() === q);
  const starts = COUNTRIES.filter(
    (c) =>
      c.code.toLowerCase() !== q &&
      (c.code.toLowerCase().startsWith(q) || c.name.toLowerCase().startsWith(q))
  );
  const contains = COUNTRIES.filter(
    (c) =>
      !c.code.toLowerCase().startsWith(q) &&
      !c.name.toLowerCase().startsWith(q) &&
      c.name.toLowerCase().includes(q)
  );
  return [...exactCode, ...starts, ...contains].slice(0, 7);
}

export function getLocalCities(countryQuery: string, cityQuery: string): string[] {
  const cq = countryQuery.trim().toLowerCase();
  const matchedCountry = COUNTRIES.find(
    (c) => c.code.toLowerCase() === cq || c.name.toLowerCase() === cq
  );
  const pool = matchedCountry
    ? matchedCountry.cities
    : COUNTRIES.flatMap((c) => c.cities);

  const q = cityQuery.trim().toLowerCase();
  if (!q) return pool.slice(0, 7);
  const starts = pool.filter((city) => city.toLowerCase().startsWith(q));
  const contains = pool.filter(
    (city) => !city.toLowerCase().startsWith(q) && city.toLowerCase().includes(q)
  );
  return Array.from(new Set([...starts, ...contains])).slice(0, 7);
}

/**
 * Free, keyless city geocoding autocomplete via Open-Meteo (zero API keys required).
 */
export async function searchRemoteCities(
  query: string,
  countryCode?: string
): Promise<{ name: string; admin1?: string; countryCode?: string }[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  try {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.searchParams.set("name", q);
    url.searchParams.set("count", "8");
    url.searchParams.set("language", "en");
    url.searchParams.set("format", "json");

    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(3500) });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      results?: Array<{ name: string; admin1?: string; country_code?: string }>;
    };
    const items = json.results || [];
    const cc = countryCode?.trim().toUpperCase();
    const filtered =
      cc && cc.length === 2
        ? items.filter((i) => i.country_code?.toUpperCase() === cc)
        : items;

    const chosen = filtered.length > 0 ? filtered : items;
    return chosen.slice(0, 6).map((i) => ({
      name: i.name,
      admin1: i.admin1,
      countryCode: i.country_code,
    }));
  } catch {
    return [];
  }
}
