import React from "react";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pt-[112px] sm:px-8 md:pt-[92px] lg:px-12">
      <div className="h-1 w-40 animate-pulse rounded-full bg-emerald-400/50" />
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="h-64 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.03] lg:col-span-7" />
        <div className="h-64 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.03] lg:col-span-5" />
      </div>
    </div>
  );
}
