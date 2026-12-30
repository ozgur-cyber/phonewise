import React from "react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
      <p className="font-mono-num text-sm text-[#0071e3] font-semibold">404</p>
      <h1 className="text-2xl font-semibold">Aradığınız Sayfa Bulunamadı</h1>
      <p className="text-sm text-[color:var(--text-secondary)]">
        İstediğiniz telefon modeli veya rehber kaldırılmış ya da adresi değişmiş olabilir.
      </p>
      <div className="flex justify-center gap-3 pt-2">
        <Link href="/telefonlar" className="px-4 py-2.5 rounded-xl bg-[#0071e3] text-white text-xs font-semibold">
          Tüm Telefonlara Git
        </Link>
        <Link href="/" className="px-4 py-2.5 rounded-xl surface-card text-xs font-semibold">
          Ana Sayfa
        </Link>
      </div>
    </div>
  );
}
