"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
      <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto" />
      <h1 className="text-2xl font-semibold">Beklenmeyen Bir Hata Oluştu</h1>
      <p className="text-sm text-[color:var(--text-secondary)]">
        {error.message || "Veri yüklenirken bir sorun yaşandı. Lütfen tekrar deneyin."}
      </p>
      <div className="flex justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0071e3] text-white text-xs font-semibold cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Tekrar Dene
        </button>
        <Link href="/" className="px-4 py-2.5 rounded-xl surface-card text-xs font-semibold">
          Ana Sayfaya Dön
        </Link>
      </div>
    </div>
  );
}
