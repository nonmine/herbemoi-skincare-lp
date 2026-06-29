"use client";

import Link from "next/link";
import { RebodyIcon } from "@/components/RebodyIcon";

export function PremiumGate({ children, isPremium }: { children: React.ReactNode; isPremium: boolean }) {
  if (isPremium) return <>{children}</>;
  return (
    <div className="card overflow-hidden border-pink-200/70 bg-gradient-to-br from-pink-50/80 to-white text-center">
      <div className="flex justify-center pt-2">
        <RebodyIcon isPremium={false} size={72} />
      </div>
      <p className="mt-2 font-serif text-lg font-semibold text-slate-800">
        Re:body <span className="text-sm font-normal tracking-widest text-amber-600">premium</span>
      </p>
      <p className="mt-2 px-4 text-sm text-slate-600">
        AIチャット・専属コーチは premium プランでご利用いただけます。レポートは無料です。
      </p>
      <Link href="/billing" className="btn-primary mx-auto mb-5 mt-4 inline-flex">
        premium に登録する
      </Link>
    </div>
  );
}
