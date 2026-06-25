"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { PremiumBadge } from "@/components/PremiumBadge";
import { fetchJson } from "@/lib/fetch-json";

type SyncDebug = {
  ok?: boolean;
  error?: string;
  source?: string;
  debug?: {
    userId?: string;
    customerId?: string | null;
    subscriptionId?: string | null;
    dbStatus?: string | null;
    stripeStatus?: string | null;
  };
};

function SuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const [state, setState] = useState<"loading" | "complete" | "open" | "error">("loading");
  const [isPremium, setIsPremium] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncInfo, setSyncInfo] = useState<SyncDebug | null>(null);

  useEffect(() => {
    async function run() {
      if (!sessionId) {
        const res = await fetchJson<{ isPremium?: boolean; sync?: SyncDebug }>("/api/stripe/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        if (res.ok) {
          setIsPremium(res.data.isPremium === true);
          setSyncInfo(res.data.sync ?? null);
        }
        setState("complete");
        return;
      }

      const res = await fetchJson<{
        error?: string;
        status?: string;
        paymentStatus?: string;
        isPremium?: boolean;
        sync?: SyncDebug;
      }>(`/api/stripe/session?session_id=${encodeURIComponent(sessionId)}`);

      if (!res.ok) {
        setSyncError(res.error);
        setSyncInfo(res.data?.sync ?? null);
        setState("error");
        return;
      }

      setIsPremium(res.data.isPremium === true);
      setSyncInfo(res.data.sync ?? null);
      if (res.data.sync && !res.data.sync.ok) {
        setSyncError(res.data.sync.error ?? "DB 同期に失敗しました");
      }

      if (res.data.status === "complete" && res.data.paymentStatus === "paid") {
        setState("complete");
      } else if (res.data.status === "open") {
        setState("open");
      } else {
        setState("complete");
      }
    }

    run().catch(() => setState("error"));
  }, [sessionId]);

  if (state === "loading") {
    return <p className="text-slate-600">決済状況を確認しています…</p>;
  }

  if (state === "open") {
    return (
      <>
        <h1 className="text-2xl font-bold text-amber-800">決済が完了していません</h1>
        <p className="mt-4 text-slate-600">
          お支払いがキャンセルされたか、まだ処理中の可能性があります。
        </p>
        <Link href="/billing" className="btn-primary mt-6 inline-flex">
          サブスクリプションに戻る
        </Link>
      </>
    );
  }

  if (state === "error") {
    return (
      <>
        <h1 className="text-2xl font-bold text-red-800">同期に失敗しました</h1>
        <p className="mt-4 text-slate-600">{syncError ?? "決済セッションを確認できませんでした。"}</p>
        {syncInfo?.debug && (
          <pre className="mt-3 max-h-40 overflow-auto rounded bg-slate-100 p-2 text-left text-xs">
            {JSON.stringify(syncInfo.debug, null, 2)}
          </pre>
        )}
        <Link href="/billing" className="btn-secondary mt-6 inline-flex">
          購入状態を更新する
        </Link>
      </>
    );
  }

  return (
    <>
      {isPremium && (
        <div className="mb-4 flex justify-center">
          <PremiumBadge size={40} />
        </div>
      )}
      <h1 className="text-2xl font-bold text-brand-800">ご登録ありがとうございます</h1>
      <p className="mt-4 text-slate-600">
        {isPremium
          ? "Re:body premium が有効になりました。AIチャット・コーチ・レポートが利用できます。"
          : "Premium の反映には数秒かかる場合があります。反映されない場合はサブスクリプション画面の「購入状態を更新」をお試しください。"}
      </p>
      {syncInfo?.source && (
        <p className="mt-2 text-xs text-slate-500">同期: {syncInfo.source}</p>
      )}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link href="/billing" className="btn-secondary inline-flex justify-center">
          サブスクリプションで確認
        </Link>
        <Link href="/dashboard" className="btn-primary inline-flex justify-center">
          ダッシュボードへ
        </Link>
      </div>
    </>
  );
}

export default function BillingSuccessPage() {
  return (
    <div className="card mx-auto max-w-md text-center">
      <Suspense fallback={<p className="text-slate-600">読み込み中…</p>}>
        <SuccessContent />
      </Suspense>
    </div>
  );
}