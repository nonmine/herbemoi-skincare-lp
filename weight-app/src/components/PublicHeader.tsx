"use client";

import Link from "next/link";

export function PublicHeader({
  showAuth = true,
}: {
  showAuth?: boolean;
}) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4">
        <Link href="/" className="text-xl font-bold text-brand-700">
          FitLog
        </Link>
        <div className="flex items-center gap-2">
          {showAuth && (
            <>
              <Link href="/login" className="btn-secondary">
                ログイン
              </Link>
              <Link href="/register" className="btn-primary">
                無料で始める
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
