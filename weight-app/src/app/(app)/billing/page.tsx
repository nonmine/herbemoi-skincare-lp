"use client";

import { Suspense } from "react";
import { BillingPageContent } from "./BillingPageContent";

export default function BillingPage() {
  return (
    <Suspense fallback={<p className="p-4 text-slate-600">読み込み中…</p>}>
      <BillingPageContent />
    </Suspense>
  );
}
