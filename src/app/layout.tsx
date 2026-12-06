import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { AuroraCanvas, ClickSpark, FloatingWatermarks } from "@/components/reactbits";
import { getActiveNetwork } from "@/config/networks";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mohar — Verified Human Commerce for Autonomous Agents",
  description:
    "Human-backed AI agents unlock regional member pricing and instant local-currency rebates without ever seeing passwords, credit cards, or treasury keys.",
  icons: {
    icon: "/favicon.svg",
  },
  openGraph: {
    title: "Mohar — Verified Human Commerce for Autonomous Agents",
    description:
      "Sybil-proof member pricing, zero-secret checkout, scoped smart treasuries, and instant local-currency rebates.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const net = getActiveNetwork();

  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&family=JetBrains+Mono:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@600;700&family=Syne:wght@600;700;800&display=swap"
        />
      </head>
      <body className="min-h-screen bg-[#060B09] text-[#F4F7F6] antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        <ClickSpark>
          <div className="relative min-h-screen overflow-x-clip bg-[#060B09]">
            {/* Persistent Living Emerald Aurora + Personalized Moving Mohar Watermarks */}
            <div className="pointer-events-none fixed inset-0 z-0">
              <AuroraCanvas className="opacity-100" />
              <div className="obsidian-grid absolute inset-0 opacity-65" />
              <div className="absolute inset-0 bg-gradient-to-b from-emerald-950/20 via-transparent to-[#060B09]/85" />
            </div>
            <FloatingWatermarks />

            {/* Persistent Fixed 50% Translucent Navbar (Never unmounts or jumps across routes) */}
            <Navbar networkLabel={net.label} networkKey={net.key} />

            <div className="relative z-10">{children}</div>
          </div>
        </ClickSpark>
      </body>
    </html>
  );
}
