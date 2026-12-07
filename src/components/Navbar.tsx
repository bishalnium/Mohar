"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { MoharLogo } from "./MoharLogo";
import { WalletConnectButton } from "./WalletConnectButton";

interface NavbarProps {
  networkLabel: string;
  networkKey?: "sepolia" | "mainnet";
}

/**
 * Persistent top navigation bar mounted once in RootLayout.
 * Uses optimistic active pill state so clicks feel instantaneous (0ms feedback),
 * locked 3-column grid so the pill never shifts horizontally, and 50% frosted translucency on scroll.
 */
export function Navbar({ networkLabel, networkKey = "mainnet" }: NavbarProps) {
  const pathname = usePathname();
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [isMiniPay, setIsMiniPay] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Clear optimistic pending target once the actual pathname updates
  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  useEffect(() => {
    const eth = (window as unknown as { ethereum?: { isMiniPay?: boolean } }).ethereum;
    if (eth?.isMiniPay) {
      setIsMiniPay(true);
    }

    function onScroll() {
      setScrolled(window.scrollY > 14);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navItems = [
    { href: "/", label: "Overview" },
    { href: "/store", label: "Storefront" },
    { href: "/proof", label: "Activity" },
  ];

  const activePath = pendingHref || pathname;
  const compactNetwork = networkLabel.includes("Sepolia") ? "Celo Sepolia" : "Celo Mainnet";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-emerald-400/20 bg-[#060C0A]/50 shadow-[0_12px_36px_rgba(0,0,0,0.4)] backdrop-blur-xl"
          : "border-b border-white/[0.08] bg-[#060B09]/65 backdrop-blur-md"
      }`}
    >
      {/* Subtle top progress indicator while a route is transitioning */}
      {pendingHref && pendingHref !== pathname && (
        <motion.div
          initial={{ scaleX: 0.15, opacity: 1 }}
          animate={{ scaleX: 0.85, opacity: 1 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="absolute inset-x-0 top-0 h-[2px] origin-left bg-gradient-to-r from-emerald-400 via-teal-300 to-[#D4A853]"
        />
      )}

      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-[1fr_auto] items-center gap-4 px-4 py-3.5 sm:px-8 md:grid-cols-[1fr_auto_1fr] lg:px-12">
        {/* Left: Logo */}
        <div className="flex items-center justify-start">
          <Link
            href="/"
            prefetch
            onClick={() => {
              if (pathname !== "/") setPendingHref("/");
            }}
            className="focus:outline-none"
          >
            <MoharLogo size={34} />
          </Link>
        </div>

        {/* Center: Permanently centered smooth-sliding segmented pill */}
        <nav
          className="hidden items-center gap-1 rounded-full border border-white/[0.12] bg-black/30 p-1 backdrop-blur-md md:flex"
          aria-label="Primary navigation"
        >
          {navItems.map((item) => {
            const active = activePath === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch
                onClick={() => {
                  if (pathname !== item.href) setPendingHref(item.href);
                }}
                className={`relative rounded-full px-4 py-1.5 text-sm font-medium transition-colors duration-200 ${
                  active ? "text-[#06110D]" : "text-[#A7B8B2] hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="persistent-nav-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 z-0 rounded-full bg-gradient-to-r from-emerald-400 to-teal-300 shadow-[0_0_18px_rgba(16,185,129,0.45)]"
                  />
                )}
                <span className="relative z-10 font-semibold">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right: Network + Wallet Connect/Disconnect */}
        <div className="flex items-center justify-end gap-2.5">
          {isMiniPay && (
            <span className="rounded-full border border-[#D4A853]/40 bg-[#D4A853]/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#F0CF89]">
              MiniPay
            </span>
          )}
          <a
            href="/downloads/mohar-android.apk"
            download="Mohar-Android.apk"
            title="Download Native 120 FPS Android Biometric Co-Signer APK"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D4A853]/35 bg-[#D4A853]/12 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#F0CF89] transition hover:border-[#D4A853]/65 hover:bg-[#D4A853]/22"
          >
            <svg
              aria-hidden="true"
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="5" y="2" width="14" height="20" rx="2.5" />
              <line x1="12" y1="18" x2="12.01" y2="18" />
            </svg>
            <span className="hidden sm:inline">Android App</span>
            <span className="sm:hidden">APK</span>
          </a>
          <span className="hidden items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/12 px-3 py-1.5 font-mono text-[11px] font-medium text-emerald-200 lg:inline-flex">
            <span className="relative flex h-2 w-2">
              <span className="beacon-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            {compactNetwork}
          </span>
          <WalletConnectButton targetNetwork={networkKey} />
        </div>
      </div>

      {/* Mobile pill bar */}
      <div className="flex items-center justify-center gap-1.5 border-t border-white/[0.06] px-4 py-2 md:hidden">
        {navItems.map((item) => {
          const active = activePath === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch
              onClick={() => {
                if (pathname !== item.href) setPendingHref(item.href);
              }}
              className={`relative rounded-full px-3.5 py-1 text-xs font-medium transition ${
                active ? "text-[#06110D]" : "text-[#A7B8B2] hover:text-white"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="persistent-mobile-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 z-0 rounded-full bg-emerald-400"
                />
              )}
              <span className="relative z-10 font-semibold">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </header>
  );
}
