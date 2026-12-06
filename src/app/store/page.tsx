"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  formatCardNumberInput,
  formatCvvInput,
  formatExpiryInput,
  validateCardNumber,
  validateCvv,
  validateExpiry,
} from "@/lib/card-validation";
import { MERCHANT_DEALS, type MerchantDeal } from "@/lib/deals";
import {
  COUNTRIES,
  filterCountries,
  getLocalCities,
  searchRemoteCities,
  type CountryEntry,
} from "@/lib/geo";
import { ReceiptSlip } from "@/components/ReceiptSlip";
import { StampBadge } from "@/components/StampBadge";
import { Magnet, SpotlightCard } from "@/components/reactbits";

interface EntitlementConfirmation {
  orderId: string;
  licenseKey: string;
  deliverableUrl: string;
  dealTitle: string;
  totalUsd: string;
  rebateCurrency: string;
  rebateUsdt: string;
  destination: string;
}

export default function StorefrontPage() {
  const [deals, setDeals] = useState<MerchantDeal[]>(MERCHANT_DEALS);
  const [signedInUser, setSignedInUser] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");

  const [selectedDealId, setSelectedDealId] = useState(MERCHANT_DEALS[1].id);
  const [fullName, setFullName] = useState("");
  const [street1, setStreet1] = useState("");

  // Country & City Autocomplete State (Zero API keys needed!)
  const [country, setCountry] = useState("IN");
  const [countryOpen, setCountryOpen] = useState(false);
  const [city, setCity] = useState("");
  const [cityOpen, setCityOpen] = useState(false);
  const [remoteCities, setRemoteCities] = useState<
    { name: string; admin1?: string; countryCode?: string }[]
  >([]);

  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");

  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [orderConfirmed, setOrderConfirmed] = useState<EntitlementConfirmation | null>(null);

  // Self-Serve Seller Listing Form (Real Merchant Onboarding)
  const [sellerDrawerOpen, setSellerDrawerOpen] = useState(false);
  const [sellerName, setSellerName] = useState("");
  const [sellerMerchant, setSellerMerchant] = useState("");
  const [sellerTitle, setSellerTitle] = useState("");
  const [sellerListPrice, setSellerListPrice] = useState("15.00");
  const [sellerVerifiedPrice, setSellerVerifiedPrice] = useState("3.50");
  const [sellerWallet, setSellerWallet] = useState("");
  const [sellerDeliverableUrl, setSellerDeliverableUrl] = useState("");
  const [sellerCorridor, setSellerCorridor] = useState<"wARS" | "wBRL" | "IDRX" | "cNGN">("IDRX");
  const [sellerBusy, setSellerBusy] = useState(false);
  const [sellerFeedback, setSellerFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const countryBoxRef = useRef<HTMLDivElement | null>(null);
  const cityBoxRef = useRef<HTMLDivElement | null>(null);

  // Fetch merged default + real self-serve seller listings from API
  useEffect(() => {
    fetch("/api/merchants/listings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.deals && Array.isArray(data.deals) && data.deals.length > 0) {
          setDeals(data.deals);
        }
      })
      .catch(() => {});
  }, []);

  const selectedDeal = deals.find((d) => d.id === selectedDealId) || deals[0];

  const matchedCountryEntry: CountryEntry | undefined = COUNTRIES.find(
    (c) =>
      c.code.toLowerCase() === country.trim().toLowerCase() ||
      c.name.toLowerCase() === country.trim().toLowerCase()
  );

  const countrySuggestions = filterCountries(country);
  const localCitySuggestions = getLocalCities(
    matchedCountryEntry?.code || country,
    city
  );

  // Merge instant local cities + live keyless Open-Meteo city results without duplicates
  const combinedCitySuggestions = [
    ...localCitySuggestions.map((name) => ({
      name,
      sub: matchedCountryEntry?.name || "",
    })),
    ...remoteCities
      .filter(
        (rc) =>
          !localCitySuggestions.some(
            (lc) => lc.toLowerCase() === rc.name.toLowerCase()
          )
      )
      .map((rc) => ({
        name: rc.name,
        sub: [rc.admin1, rc.countryCode].filter(Boolean).join(", "),
      })),
  ].slice(0, 7);

  // Debounced live remote city suggestions (free, keyless Open-Meteo Geocoding API)
  useEffect(() => {
    if (!cityOpen || city.trim().length < 2) {
      setRemoteCities([]);
      return;
    }
    const timer = window.setTimeout(() => {
      searchRemoteCities(city, matchedCountryEntry?.code).then((list) => {
        setRemoteCities(list);
      });
    }, 220);
    return () => window.clearTimeout(timer);
  }, [city, cityOpen, matchedCountryEntry?.code]);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (countryBoxRef.current && !countryBoxRef.current.contains(e.target as Node)) {
        setCountryOpen(false);
      }
      if (cityBoxRef.current && !cityBoxRef.current.contains(e.target as Node)) {
        setCityOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const cardCheck = validateCardNumber(cardNumber);
  const expiryCheck = validateExpiry(cardExpiry);
  const cvvCheck = validateCvv(cardCvv, cardCheck.brand);

  const isCheckoutReady = Boolean(
    fullName.trim().length >= 2 &&
      country.trim().length >= 2 &&
      street1.trim().length >= 3 &&
      city.trim().length >= 2 &&
      cardCheck.valid &&
      expiryCheck.valid &&
      cvvCheck.valid
  );

  function handleMemberLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!emailInput.trim() || !passwordInput.trim()) return;
    setSignedInUser(emailInput.trim());
    setPasswordInput("");
  }

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isCheckoutReady || checkoutBusy) return;
    setCheckoutBusy(true);
    setCheckoutError(null);

    const destination = `${city.trim()}, ${
      matchedCountryEntry
        ? `${matchedCountryEntry.name} (${matchedCountryEntry.code})`
        : country.trim().toUpperCase()
    }`;

    try {
      const res = await fetch("/api/store/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dealId: selectedDeal.id,
          buyerName: fullName.trim(),
          destination,
          paymentRail: "agent_vault_card",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setCheckoutError(
          json?.error?.message || `Checkout blocked (HTTP ${res.status})`
        );
        return;
      }

      const ent = json.entitlement;
      setOrderConfirmed({
        orderId: ent.orderId,
        licenseKey: ent.licenseKey,
        deliverableUrl: ent.deliverableUrl,
        dealTitle: selectedDeal.title,
        totalUsd: selectedDeal.verifiedPriceUsd,
        rebateCurrency: selectedDeal.corridorCurrency,
        rebateUsdt: selectedDeal.rebateUsdt,
        destination,
      });
    } catch {
      setCheckoutError("Network error contacting /api/store/checkout.");
    } finally {
      setCheckoutBusy(false);
    }
  }

  async function handleCreateSellerListing(e: React.FormEvent) {
    e.preventDefault();
    setSellerBusy(true);
    setSellerFeedback(null);
    try {
      const res = await fetch("/api/merchants/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sellerName: sellerName.trim(),
          merchant: sellerMerchant.trim(),
          title: sellerTitle.trim(),
          listPriceUsd: Number(sellerListPrice),
          verifiedPriceUsd: Number(sellerVerifiedPrice),
          sellerWallet: sellerWallet.trim() || undefined,
          deliverableUrl: sellerDeliverableUrl.trim() || undefined,
          corridorCurrency: sellerCorridor,
          rebateUsdt: "0.50",
          vendorDomain: "mohar.store",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSellerFeedback({
          ok: false,
          msg: json?.error?.message || "Could not create product listing.",
        });
        return;
      }

      const created: MerchantDeal = json.listing;
      setDeals((prev) => [created, ...prev.filter((d) => d.id !== created.id)]);
      setSelectedDealId(created.id);
      setSellerFeedback({
        ok: true,
        msg: `Listed "${created.title}" live with 1-per-human Self sybil protection!`,
      });
      setSellerTitle("");
      setSellerDeliverableUrl("");
    } catch {
      setSellerFeedback({ ok: false, msg: "Failed to save listing." });
    } finally {
      setSellerBusy(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-[1440px] space-y-10 px-4 pb-16 pt-[112px] sm:px-8 md:pt-[88px] lg:px-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div className="space-y-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-emerald-400">
            Secretless Member Checkout &amp; Self-Serve Merchant Catalog
          </p>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Member Sign-In &amp; Protected Checkout
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#98A6A2]">
            Buy real indie digital products with 1-per-human Self Agent ID pricing—or list your own
            product below with instant stored license keys and zero-secret Agent Vault checkout.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setSellerDrawerOpen((v) => !v)}
            className="rounded-full border border-[#D4A853]/45 bg-[#D4A853]/12 px-4 py-2 font-mono text-xs font-semibold text-[#F0CF89] transition hover:bg-[#D4A853]/25"
          >
            {sellerDrawerOpen ? "Close Seller Form" : "+ List Your Digital Product"}
          </button>
          <StampBadge label="VAULT READY" tone="green" />
        </div>
      </div>

      {/* Collapsible Self-Serve Real Seller Onboarding Form */}
      <AnimatePresence>
        {sellerDrawerOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <SpotlightCard
              spotlightColor="rgba(212, 168, 83, 0.22)"
              className="border-[#D4A853]/30 p-6 sm:p-7"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    List a Real Digital Product (1-Per-Human Sybil Protected)
                  </h2>
                  <p className="mt-0.5 text-xs text-[#98A6A2]">
                    Persisted to Neon Postgres / Mohar Ledger · Auto-allowlisted for Agent Vault ·
                    Issues real license keys on checkout.
                  </p>
                </div>
                <StampBadge label="SELF-SERVE SELLER" tone="ochre" />
              </div>

              <form
                onSubmit={handleCreateSellerListing}
                className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
              >
                <label className="block">
                  <span className="font-mono text-[10px] uppercase text-[#7F8F8A]">
                    Your Name *
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rohan Das"
                    value={sellerName}
                    onChange={(e) => setSellerName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#06080A] px-3.5 py-2 text-sm text-white outline-none focus:border-[#D4A853]/70"
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[10px] uppercase text-[#7F8F8A]">
                    Studio / Brand *
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="e.g. PixelCraft India"
                    value={sellerMerchant}
                    onChange={(e) => setSellerMerchant(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#06080A] px-3.5 py-2 text-sm text-white outline-none focus:border-[#D4A853]/70"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="font-mono text-[10px] uppercase text-[#7F8F8A]">
                    Digital Product Title *
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Next.js SaaS Starter Kit & Prompt Pack (Regional License)"
                    value={sellerTitle}
                    onChange={(e) => setSellerTitle(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#06080A] px-3.5 py-2 text-sm text-white outline-none focus:border-[#D4A853]/70"
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[10px] uppercase text-[#7F8F8A]">
                    Global List Price (USD) *
                  </span>
                  <input
                    type="number"
                    step="0.50"
                    min="1"
                    required
                    value={sellerListPrice}
                    onChange={(e) => setSellerListPrice(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#06080A] px-3.5 py-2 font-mono text-sm text-white outline-none focus:border-[#D4A853]/70"
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[10px] uppercase text-[#7F8F8A]">
                    Verified Human Price (USD) *
                  </span>
                  <input
                    type="number"
                    step="0.10"
                    min="0.10"
                    required
                    value={sellerVerifiedPrice}
                    onChange={(e) => setSellerVerifiedPrice(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#06080A] px-3.5 py-2 font-mono text-sm text-white outline-none focus:border-emerald-400/70"
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[10px] uppercase text-[#7F8F8A]">
                    Seller Payout Wallet (0x…)
                  </span>
                  <input
                    type="text"
                    placeholder="0x… (optional)"
                    value={sellerWallet}
                    onChange={(e) => setSellerWallet(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#06080A] px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-[#D4A853]/70"
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[10px] uppercase text-[#7F8F8A]">
                    Rebate Corridor
                  </span>
                  <select
                    value={sellerCorridor}
                    onChange={(e) =>
                      setSellerCorridor(e.target.value as "wARS" | "wBRL" | "IDRX" | "cNGN")
                    }
                    className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#06080A] px-3 py-2 font-mono text-sm text-white outline-none focus:border-[#D4A853]/70"
                  >
                    <option value="IDRX">IDRX (Indonesia / APAC)</option>
                    <option value="wBRL">wBRL (Brazil)</option>
                    <option value="wARS">wARS (Argentina)</option>
                    <option value="cNGN">cNGN (Nigeria)</option>
                  </select>
                </label>

                <label className="block sm:col-span-2 lg:col-span-3">
                  <span className="font-mono text-[10px] uppercase text-[#7F8F8A]">
                    Deliverable URL (Notion / Gumroad / GitHub Release — unlocked after payment)
                  </span>
                  <input
                    type="url"
                    placeholder="https://github.com/your-org/kit/releases/latest"
                    value={sellerDeliverableUrl}
                    onChange={(e) => setSellerDeliverableUrl(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#06080A] px-3.5 py-2 font-mono text-xs text-white outline-none focus:border-[#D4A853]/70"
                  />
                </label>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={sellerBusy}
                    className="w-full rounded-xl bg-[#D4A853] py-2.5 text-xs font-extrabold text-[#070A09] transition hover:bg-[#E8C67D] disabled:opacity-50"
                  >
                    {sellerBusy ? "Publishing…" : "Publish Live Product"}
                  </button>
                </div>
              </form>

              {sellerFeedback && (
                <p
                  className={`mt-3 font-mono text-xs ${
                    sellerFeedback.ok ? "text-emerald-300" : "text-rose-300"
                  }`}
                >
                  {sellerFeedback.msg}
                </p>
              )}
            </SpotlightCard>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Member Sign-In Card */}
        <SpotlightCard className="p-6 sm:p-7 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
            <h2 className="font-display text-lg font-bold text-white">1. Member Sign-In</h2>
            <StampBadge
              label={signedInUser ? "SIGNED IN" : "GUEST"}
              tone={signedInUser ? "green" : "ink"}
            />
          </div>

          {signedInUser ? (
            <div className="mt-5 space-y-4">
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/[0.08] p-4">
                <p className="font-mono text-[11px] font-semibold uppercase text-emerald-300">
                  Active Member Session
                </p>
                <p className="mt-1 font-mono text-sm font-semibold text-white">{signedInUser}</p>
                <p className="mt-1 text-xs text-[#98A6A2]">
                  Regional member pricing and instant rebates unlocked.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSignedInUser(null)}
                className="rounded-full border border-white/[0.14] bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white transition hover:border-white/30"
              >
                Sign out
              </button>
            </div>
          ) : (
            <form onSubmit={handleMemberLogin} className="mt-5 space-y-4">
              <label className="block">
                <span className="font-mono text-[11px] font-semibold uppercase text-[#7F8F8A]">
                  Member Email or Handle
                </span>
                <input
                  id="member-email"
                  name="email"
                  type="text"
                  required
                  placeholder="buyer@example.com"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/[0.12] bg-[#06080A] px-3.5 py-2.5 text-sm text-white placeholder-[#52605C] outline-none transition focus:border-emerald-400/60"
                />
              </label>

              <label className="block">
                <span className="font-mono text-[11px] font-semibold uppercase text-[#7F8F8A]">
                  Password
                </span>
                <input
                  id="member-password"
                  name="password"
                  type="password"
                  required
                  placeholder="••••••••••••"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/[0.12] bg-[#06080A] px-3.5 py-2.5 text-sm text-white placeholder-[#52605C] outline-none transition focus:border-emerald-400/60"
                />
              </label>

              <button
                type="submit"
                className="w-full rounded-xl bg-white py-2.5 text-sm font-semibold text-[#07090B] transition hover:bg-emerald-300"
              >
                Sign in to Mohar Store
              </button>
            </form>
          )}
        </SpotlightCard>

        {/* Checkout Card */}
        <SpotlightCard
          allowOverflow
          spotlightColor={
            isCheckoutReady ? "rgba(16, 185, 129, 0.25)" : "rgba(212, 168, 83, 0.16)"
          }
          className="p-6 sm:p-7 lg:col-span-7"
        >
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
            <h2 className="font-display text-lg font-bold text-white">
              2. Verified Deal Checkout
            </h2>
            <span
              data-mohar-total={selectedDeal.verifiedPriceUsd}
              className="font-mono text-xs font-semibold text-emerald-300"
            >
              Total: ${selectedDeal.verifiedPriceUsd} USD
            </span>
          </div>

          {orderConfirmed ? (
            <div className="mt-5 space-y-4">
              <ReceiptSlip
                title={`Entitlement Unlocked · ${orderConfirmed.orderId}`}
                stampLabel="LICENSE ISSUED"
                stampTone="green"
                rows={[
                  { label: "Listing", value: orderConfirmed.dealTitle },
                  { label: "Stored License Key", value: orderConfirmed.licenseKey, mono: true },
                  { label: "Deliverable Access", value: orderConfirmed.deliverableUrl, mono: true },
                  { label: "Destination", value: orderConfirmed.destination },
                  { label: "Order Total", value: `$${orderConfirmed.totalUsd} USD`, mono: true },
                  {
                    label: "Instant Rebate Queued",
                    value: `${orderConfirmed.rebateUsdt} USD₮ → ${orderConfirmed.rebateCurrency}`,
                    mono: true,
                  },
                ]}
                footerNote="Persisted in Mohar Ledger (/api/store/checkout). Sensitive fields stay isolated inside Agent Vault."
              />
              <button
                type="button"
                onClick={() => setOrderConfirmed(null)}
                className="rounded-full border border-white/[0.14] bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white transition hover:border-emerald-400/40"
              >
                Start another checkout
              </button>
            </div>
          ) : (
            <form onSubmit={handleCheckoutSubmit} className="mt-5 space-y-4">
              <label className="block">
                <span className="font-mono text-[11px] font-semibold uppercase text-[#7F8F8A]">
                  Select Regional Deal ({deals.length} Live Listings)
                </span>
                <select
                  id="dealSelect"
                  value={selectedDealId}
                  onChange={(e) => setSelectedDealId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/[0.12] bg-[#06080A] py-2.5 pl-3.5 pr-8 text-sm font-medium text-white outline-none transition focus:border-emerald-400/60"
                >
                  {deals.map((d) => (
                    <option key={d.id} value={d.id} className="bg-[#0D1216] text-white">
                      {d.corridorCurrency} · ${d.verifiedPriceUsd} (+{d.rebateUsdt} rebate) —{" "}
                      {d.title}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="font-mono text-[11px] font-semibold uppercase text-[#7F8F8A]">
                    Full Name
                  </span>
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    required
                    placeholder="Ada Lovelace"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/[0.12] bg-[#06080A] px-3.5 py-2.5 text-sm text-white placeholder-[#52605C] outline-none transition focus:border-emerald-400/60"
                  />
                </label>

                {/* Country Code / Name Smart Autocomplete */}
                <div ref={countryBoxRef} className="relative">
                  <label className="block">
                    <span className="flex items-center justify-between font-mono text-[11px] font-semibold uppercase text-[#7F8F8A]">
                      <span>Country Code / Name</span>
                      {matchedCountryEntry && (
                        <span className="text-emerald-300">{matchedCountryEntry.name}</span>
                      )}
                    </span>
                    <input
                      id="country"
                      name="country"
                      type="text"
                      required
                      autoComplete="off"
                      placeholder="Type IN, BR, India…"
                      value={country}
                      onFocus={() => setCountryOpen(true)}
                      onChange={(e) => {
                        setCountry(e.target.value);
                        setCountryOpen(true);
                      }}
                      className="mt-1.5 w-full rounded-xl border border-white/[0.12] bg-[#06080A] px-3.5 py-2.5 font-mono text-sm text-white placeholder-[#52605C] outline-none transition focus:border-emerald-400/60"
                    />
                  </label>

                  <AnimatePresence>
                    {countryOpen && countrySuggestions.length > 0 && (
                      <motion.ul
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 4 }}
                        transition={{ duration: 0.14 }}
                        className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-56 overflow-y-auto rounded-xl border border-emerald-400/30 bg-[#0A1113]/98 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.8)] backdrop-blur-xl"
                      >
                        {countrySuggestions.map((c) => (
                          <li key={c.code}>
                            <button
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                setCountry(c.code);
                                setCountryOpen(false);
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition hover:bg-emerald-500/15"
                            >
                              <span className="font-medium text-white">{c.name}</span>
                              <span className="rounded bg-white/[0.08] px-1.5 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
                                {c.code}
                              </span>
                            </button>
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="font-mono text-[11px] font-semibold uppercase text-[#7F8F8A]">
                    Street Address
                  </span>
                  <input
                    id="street1"
                    name="street1"
                    type="text"
                    required
                    placeholder="Salt Lake Sector V"
                    value={street1}
                    onChange={(e) => setStreet1(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/[0.12] bg-[#06080A] px-3.5 py-2.5 text-sm text-white placeholder-[#52605C] outline-none transition focus:border-emerald-400/60"
                  />
                </label>

                {/* City Smart Autocomplete */}
                <div ref={cityBoxRef} className="relative">
                  <label className="block">
                    <span className="font-mono text-[11px] font-semibold uppercase text-[#7F8F8A]">
                      City
                    </span>
                    <input
                      id="city"
                      name="city"
                      type="text"
                      required
                      autoComplete="off"
                      placeholder={
                        matchedCountryEntry?.cities[0] || "Type city (e.g. Kolkata, Bengaluru…)"
                      }
                      value={city}
                      onFocus={() => setCityOpen(true)}
                      onChange={(e) => {
                        setCity(e.target.value);
                        setCityOpen(true);
                      }}
                      className="mt-1.5 w-full rounded-xl border border-white/[0.12] bg-[#06080A] px-3.5 py-2.5 text-sm text-white placeholder-[#52605C] outline-none transition focus:border-emerald-400/60"
                    />
                  </label>

                  <AnimatePresence>
                    {cityOpen && combinedCitySuggestions.length > 0 && (
                      <motion.ul
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 4 }}
                        transition={{ duration: 0.14 }}
                        className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-56 overflow-y-auto rounded-xl border border-emerald-400/30 bg-[#0A1113]/98 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.8)] backdrop-blur-xl"
                      >
                        {combinedCitySuggestions.map((item, i) => (
                          <li key={`${item.name}-${i}`}>
                            <button
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                setCity(item.name);
                                setCityOpen(false);
                              }}
                              className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition hover:bg-emerald-500/15"
                            >
                              <span className="font-medium text-white">{item.name}</span>
                              {item.sub && (
                                <span className="truncate font-mono text-[10px] text-[#7F8F8A]">
                                  {item.sub}
                                </span>
                              )}
                            </button>
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-12">
                <label className="block sm:col-span-6">
                  <span className="flex items-center justify-between font-mono text-[11px] font-semibold uppercase text-[#7F8F8A]">
                    <span>Card Number</span>
                    {cardCheck.brand !== "Unknown" && (
                      <span
                        className={
                          cardCheck.valid ? "text-emerald-300" : "text-[#E8C67D]"
                        }
                      >
                        {cardCheck.brand} {cardCheck.valid ? "✓" : ""}
                      </span>
                    )}
                  </span>
                  <input
                    id="cardNumber"
                    name="cardNumber"
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={23}
                    placeholder="4242 4242 4242 4242"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardNumberInput(e.target.value))}
                    className={`mt-1.5 w-full rounded-xl border bg-[#06080A] px-3.5 py-2.5 font-mono text-sm text-white placeholder-[#52605C] outline-none transition ${
                      cardCheck.error
                        ? "border-rose-500/60 focus:border-rose-400"
                        : cardCheck.valid
                          ? "border-emerald-400/50 focus:border-emerald-400"
                          : "border-white/[0.12] focus:border-emerald-400/60"
                    }`}
                  />
                  {cardCheck.error && (
                    <span className="mt-1 block font-mono text-[10px] text-rose-300">
                      {cardCheck.error}
                    </span>
                  )}
                </label>

                <label className="block sm:col-span-3">
                  <span className="flex items-center justify-between font-mono text-[11px] font-semibold uppercase text-[#7F8F8A]">
                    <span>Expiry</span>
                    {expiryCheck.valid && <span className="text-emerald-300">✓</span>}
                  </span>
                  <input
                    id="cardExpiry"
                    name="cardExpiry"
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={5}
                    placeholder="MM/YY"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                    className={`mt-1.5 w-full rounded-xl border bg-[#06080A] px-3.5 py-2.5 font-mono text-sm text-white placeholder-[#52605C] outline-none transition ${
                      expiryCheck.error
                        ? "border-rose-500/60 focus:border-rose-400"
                        : expiryCheck.valid
                          ? "border-emerald-400/50 focus:border-emerald-400"
                          : "border-white/[0.12] focus:border-emerald-400/60"
                    }`}
                  />
                  {expiryCheck.error && (
                    <span className="mt-1 block font-mono text-[10px] text-rose-300">
                      {expiryCheck.error}
                    </span>
                  )}
                </label>

                <label className="block sm:col-span-3">
                  <span className="flex items-center justify-between font-mono text-[11px] font-semibold uppercase text-[#7F8F8A]">
                    <span>CVV ({cardCheck.brand === "Amex" ? "4" : "3"})</span>
                    {cvvCheck.valid && <span className="text-emerald-300">✓</span>}
                  </span>
                  <input
                    id="cardCvv"
                    name="cardCvv"
                    type="password"
                    inputMode="numeric"
                    required
                    maxLength={cardCheck.brand === "Amex" ? 4 : 3}
                    placeholder={cardCheck.brand === "Amex" ? "••••" : "•••"}
                    value={cardCvv}
                    onChange={(e) =>
                      setCardCvv(formatCvvInput(e.target.value, cardCheck.brand))
                    }
                    className={`mt-1.5 w-full rounded-xl border bg-[#06080A] px-3.5 py-2.5 font-mono text-sm text-white placeholder-[#52605C] outline-none transition ${
                      cvvCheck.error
                        ? "border-rose-500/60 focus:border-rose-400"
                        : cvvCheck.valid
                          ? "border-emerald-400/50 focus:border-emerald-400"
                          : "border-white/[0.12] focus:border-emerald-400/60"
                    }`}
                  />
                  {cvvCheck.error && (
                    <span className="mt-1 block font-mono text-[10px] text-rose-300">
                      {cvvCheck.error}
                    </span>
                  )}
                </label>
              </div>

              {checkoutError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/12 px-4 py-2.5 font-mono text-xs text-rose-200">
                  {checkoutError}
                </div>
              )}

              <p className="font-mono text-[11px] text-[#7F8F8A]">
                Enforces ISO-7812 Luhn checksum, unexpired MM/YY, &amp; network CVV length (accepts
                valid test Visa <span className="text-[#CBD5D2]">4242 4242 4242 4242</span> or
                Agent Vault <span className="text-emerald-300">av_*</span> mock tokens).
              </p>

              {/* Animated Ready-State Complete Checkout Button */}
              <div className="pt-2">
                <Magnet strength={isCheckoutReady ? 0.14 : 0} className="w-full">
                  <motion.button
                    type="submit"
                    disabled={checkoutBusy}
                    animate={
                      isCheckoutReady
                        ? {
                            scale: [1, 1.018, 1],
                            boxShadow: "0 0 36px rgba(16, 185, 129, 0.48)",
                          }
                        : {
                            scale: 1,
                            boxShadow: "0 0 0px rgba(0,0,0,0)",
                          }
                    }
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className={`relative flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-full py-3.5 text-sm font-extrabold tracking-wide transition-all duration-300 disabled:opacity-60 ${
                      isCheckoutReady
                        ? "bg-gradient-to-r from-emerald-400 via-emerald-300 to-teal-300 text-[#05120D] hover:brightness-110"
                        : "border border-white/[0.14] bg-white/[0.05] text-[#98A6A2] hover:border-white/25 hover:text-white"
                    }`}
                  >
                    <span>
                      {checkoutBusy
                        ? "Issuing Real License Key…"
                        : `Complete Checkout · $${selectedDeal.verifiedPriceUsd} USD`}
                    </span>
                    {isCheckoutReady && !checkoutBusy && (
                      <motion.span
                        initial={{ opacity: 0, scale: 0.7 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="rounded-full bg-[#05120D]/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#05120D]"
                      >
                        Ready ✓
                      </motion.span>
                    )}
                  </motion.button>
                </Magnet>
              </div>
            </form>
          )}
        </SpotlightCard>
      </div>
    </main>
  );
}
