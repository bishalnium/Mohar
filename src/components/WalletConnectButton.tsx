"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { createPublicClient, defineChain, formatEther, http } from "viem";
import { WalletWalkthroughModal } from "./WalletWalkthroughModal";
import { Magnet } from "./reactbits";

const celoSepoliaChain = defineChain({
  id: 11142220,
  name: "Celo Sepolia",
  nativeCurrency: { name: "CELO", symbol: "CELO", decimals: 18 },
  rpcUrls: { default: { http: ["https://forno.celo-sepolia.celo-testnet.org"] } },
  testnet: true,
});

const celoMainnetChain = defineChain({
  id: 42220,
  name: "Celo",
  nativeCurrency: { name: "CELO", symbol: "CELO", decimals: 18 },
  rpcUrls: { default: { http: ["https://forno.celo.org"] } },
});

interface EthereumProvider {
  isMiniPay?: boolean;
  isMetaMask?: boolean;
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, cb: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, cb: (...args: unknown[]) => void) => void;
}

interface WalletConnectButtonProps {
  targetNetwork: "sepolia" | "mainnet";
}

const CHAIN_CONFIG = {
  sepolia: {
    chainIdDec: 11142220,
    chainIdHex: "0xaa044c",
    chainName: "Celo Sepolia Testnet",
    rpcUrl: "https://forno.celo-sepolia.celo-testnet.org",
    explorerUrl: "https://celo-sepolia.blockscout.com",
    viemChain: celoSepoliaChain,
  },
  mainnet: {
    chainIdDec: 42220,
    chainIdHex: "0xa4ec",
    chainName: "Celo Mainnet",
    rpcUrl: "https://forno.celo.org",
    explorerUrl: "https://celoscan.io",
    viemChain: celoMainnetChain,
  },
} as const;

const STORAGE_KEY = "mohar_wallet_disconnected";

export function WalletConnectButton({ targetNetwork }: WalletConnectButtonProps) {
  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [celoBalance, setCeloBalance] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [walkthroughOpen, setWalkthroughOpen] = useState(false);
  const [walletNumber, setWalletNumber] = useState(1);
  const [returnToApp, setReturnToApp] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("returnToApp") === "1") {
      setReturnToApp(true);
      const eth = getProvider();
      if (eth) {
        (eth.request({ method: "eth_requestAccounts" }) as Promise<string[]>)
          .then((accs) => {
            if (accs && accs[0]) {
              setAddress(accs[0]);
              window.location.href = `mohar://wallet?address=${encodeURIComponent(accs[0])}`;
            }
          })
          .catch(() => {});
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const target = CHAIN_CONFIG[targetNetwork];
  const wrongChain = chainId !== null && chainId !== target.chainIdDec;

  async function registerAndCheckWalkthrough(addr: string) {
    try {
      const res = await fetch("/api/wallets/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: addr }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          shouldShowWalkthrough?: boolean;
          uniqueWalletsCount?: number;
        };
        if (typeof data.uniqueWalletsCount === "number") {
          setWalletNumber(data.uniqueWalletsCount);
        }
        if (data.shouldShowWalkthrough) {
          setWalkthroughOpen(true);
        }
      }
    } catch {
      // Non-blocking onboarding check
    }
  }

  async function handleCompleteWalkthrough() {
    setWalkthroughOpen(false);
    if (!address) return;
    fetch("/api/wallets/walkthrough", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address, completed: true }),
    }).catch(() => {});
  }

  function getProvider(): EthereumProvider | undefined {
    if (typeof window === "undefined") return undefined;
    return (window as unknown as { ethereum?: EthereumProvider }).ethereum;
  }

  async function refreshBalance(addr: string) {
    try {
      const pc = createPublicClient({
        chain: target.viemChain,
        transport: http(target.rpcUrl),
      });
      const bal = await pc.getBalance({ address: addr as `0x${string}` });
      setCeloBalance(Number(formatEther(bal)).toFixed(3));
    } catch {
      setCeloBalance(null);
    }
  }

  useEffect(() => {
    const eth = getProvider();
    if (!eth) return;

    const wasDisconnected =
      typeof window !== "undefined" && window.sessionStorage.getItem(STORAGE_KEY) === "1";

    if (!wasDisconnected) {
      Promise.all([
        eth.request({ method: "eth_accounts" }) as Promise<string[]>,
        eth.request({ method: "eth_chainId" }) as Promise<string>,
      ])
        .then(([accounts, cidHex]) => {
          if (accounts && accounts[0]) {
            setAddress(accounts[0]);
            setChainId(Number.parseInt(cidHex, 16));
            refreshBalance(accounts[0]);
            registerAndCheckWalkthrough(accounts[0]);
          }
        })
        .catch(() => {});
    }

    const onAccountsChanged = (accs: unknown) => {
      const list = Array.isArray(accs) ? (accs as string[]) : [];
      if (list[0]) {
        setAddress(list[0]);
        refreshBalance(list[0]);
        registerAndCheckWalkthrough(list[0]);
      } else {
        setAddress(null);
        setCeloBalance(null);
      }
    };

    const onChainChanged = (cidHex: unknown) => {
      if (typeof cidHex === "string") {
        setChainId(Number.parseInt(cidHex, 16));
      }
    };

    eth.on?.("accountsChanged", onAccountsChanged);
    eth.on?.("chainChanged", onChainChanged);
    return () => {
      eth.removeListener?.("accountsChanged", onAccountsChanged);
      eth.removeListener?.("chainChanged", onChainChanged);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetNetwork]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  async function switchOrAddCeloChain(eth: EthereumProvider) {
    try {
      await eth.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: target.chainIdHex }],
      });
      setChainId(target.chainIdDec);
    } catch (err: unknown) {
      const code = (err as { code?: number })?.code;
      if (code === 4902) {
        await eth.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: target.chainIdHex,
              chainName: target.chainName,
              nativeCurrency: { name: "CELO", symbol: "CELO", decimals: 18 },
              rpcUrls: [target.rpcUrl],
              blockExplorerUrls: [target.explorerUrl],
            },
          ],
        });
        setChainId(target.chainIdDec);
      }
    }
  }

  async function handleConnect() {
    setErrorMsg(null);
    const eth = getProvider();
    if (!eth) {
      setErrorMsg("Install MetaMask, Rabby, or MiniPay to connect a Celo wallet.");
      setMenuOpen(true);
      return;
    }

    setConnecting(true);
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
      const accounts = (await eth.request({ method: "eth_requestAccounts" })) as string[];
      if (accounts[0]) {
        setAddress(accounts[0]);
        const cidHex = (await eth.request({ method: "eth_chainId" })) as string;
        const parsedCid = Number.parseInt(cidHex, 16);
        setChainId(parsedCid);
        if (parsedCid !== target.chainIdDec) {
          await switchOrAddCeloChain(eth).catch(() => {});
        }
        await refreshBalance(accounts[0]);
        await registerAndCheckWalkthrough(accounts[0]);
        if (returnToApp) {
          window.location.href = `mohar://wallet?address=${encodeURIComponent(accounts[0])}`;
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Wallet connection rejected";
      setErrorMsg(msg);
      setMenuOpen(true);
    } finally {
      setConnecting(false);
    }
  }

  async function handleDisconnect() {
    window.sessionStorage.setItem(STORAGE_KEY, "1");
    const eth = getProvider();
    if (eth) {
      try {
        await eth.request({
          method: "wallet_revokePermissions",
          params: [{ eth_accounts: {} }],
        });
      } catch {
        // Older providers don't support EIP-2255 revokePermissions; session disconnect handles UI state.
      }
    }
    setAddress(null);
    setChainId(null);
    setCeloBalance(null);
    setMenuOpen(false);
    setErrorMsg(null);
  }

  function handleCopy() {
    if (!address) return;
    navigator.clipboard?.writeText(address).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  const shortAddr = address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "";

  return (
    <div ref={containerRef} className="relative">
      {address ? (
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-xs font-semibold transition ${
            wrongChain
              ? "border-[#D4A853]/50 bg-[#D4A853]/15 text-[#F0CF89]"
              : "border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:border-emerald-300/70 hover:bg-emerald-500/20"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              wrongChain ? "bg-[#D4A853]" : "bg-emerald-400 shadow-[0_0_8px_#34d399]"
            }`}
          />
          <span>{shortAddr}</span>
          {celoBalance && <span className="hidden text-white/75 sm:inline">{celoBalance} CELO</span>}
        </button>
      ) : (
        <Magnet strength={0.18}>
          <button
            type="button"
            onClick={handleConnect}
            disabled={connecting}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-400 to-teal-300 px-4 py-1.5 text-xs font-bold text-[#06110D] shadow-[0_0_24px_rgba(16,185,129,0.35)] transition hover:brightness-110 disabled:opacity-60"
          >
            <span>{connecting ? "Connecting…" : "Connect Wallet"}</span>
          </button>
        </Magnet>
      )}

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="absolute right-0 top-12 z-50 w-72 rounded-2xl border border-white/[0.12] bg-[#0B1214]/95 p-4 shadow-[0_24px_64px_rgba(0,0,0,0.75)] backdrop-blur-xl"
          >
            {address ? (
              <div className="space-y-3">
                <div className="border-b border-white/[0.08] pb-3">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#7F8F8A]">
                    Connected Celo Wallet
                  </p>
                  <p className="mt-1 font-mono text-xs font-semibold text-white">{shortAddr}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-emerald-300">
                    {celoBalance !== null ? `${celoBalance} CELO` : "Balance syncing…"} ·{" "}
                    {wrongChain ? `Chain ${chainId}` : target.chainName}
                  </p>
                </div>

                {wrongChain && (
                  <button
                    type="button"
                    onClick={async () => {
                      const eth = getProvider();
                      if (eth) await switchOrAddCeloChain(eth).catch(() => {});
                    }}
                    className="w-full rounded-xl border border-[#D4A853]/45 bg-[#D4A853]/15 py-2 font-mono text-xs font-semibold text-[#F0CF89] transition hover:bg-[#D4A853]/25"
                  >
                    Switch to {target.chainName}
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="rounded-xl border border-white/[0.12] bg-white/[0.04] py-2 font-mono text-xs text-[#CBD5D2] transition hover:border-emerald-400/40 hover:text-white"
                  >
                    {copied ? "Copied ✓" : "Copy Address"}
                  </button>
                  <a
                    href={`${target.explorerUrl}/address/${address}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.04] py-2 font-mono text-xs text-emerald-300 transition hover:border-emerald-400/40"
                  >
                    Explorer ↗
                  </a>
                </div>

                {returnToApp && (
                  <a
                    href={`mohar://wallet?address=${encodeURIComponent(address)}`}
                    className="block w-full rounded-xl bg-emerald-400 py-2 text-center font-mono text-xs font-extrabold text-[#06110D] transition hover:bg-emerald-300"
                  >
                    Return Wallet to Mohar App ↗
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setWalkthroughOpen(true);
                  }}
                  className="w-full rounded-xl border border-emerald-400/30 bg-emerald-500/10 py-2 font-mono text-xs font-semibold text-emerald-200 transition hover:border-emerald-400/60 hover:bg-emerald-500/20"
                >
                  Replay Feature Walkthrough
                </button>

                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="w-full rounded-xl border border-rose-500/35 bg-rose-500/10 py-2 font-mono text-xs font-semibold text-rose-300 transition hover:border-rose-400/60 hover:bg-rose-500/20"
                >
                  Disconnect Wallet
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs leading-relaxed text-[#CBD5D2]">
                  {errorMsg || "Connect MetaMask, Rabby, or MiniPay on Celo."}
                </p>
                <div className="flex items-center justify-between gap-2">
                  <a
                    href="https://metamask.io/download/"
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-xs text-emerald-300 underline underline-offset-4"
                  >
                    Get MetaMask ↗
                  </a>
                  <button
                    type="button"
                    onClick={() => setMenuOpen(false)}
                    className="font-mono text-xs text-[#7F8F8A] hover:text-white"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <WalletWalkthroughModal
        open={walkthroughOpen}
        walletAddress={address || ""}
        walletNumber={walletNumber}
        onComplete={handleCompleteWalkthrough}
      />
    </div>
  );
}
