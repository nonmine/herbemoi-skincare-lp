"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { PremiumIcon } from "@/components/PremiumIcon";
import { RebodyIcon } from "@/components/RebodyIcon";
import { PremiumBadge } from "@/components/PremiumBadge";
import { fetchJson } from "@/lib/fetch-json";

type StripeEnvStatus = {
  STRIPE_SECRET_KEY: boolean;
  STRIPE_PRICE_MONTHLY: boolean;
  STRIPE_PRICE_YEARLY: boolean;
  STRIPE_WEBHOOK_SECRET: boolean;
};

type SubState = {
  isPremium: boolean;
  stripeEnv?: StripeEnvStatus;
  monthlyCheckoutReady?: boolean;
  yearlyCheckoutReady?: boolean;
  stripeSetupIssues?: string[];
  subscription?: {
    status: string;
    planType?: string | null;
    currentPeriodEnd?: string | null;
    hasBillingAccount?: boolean;
    stripeCustomerId?: string | null;
  };
};

const STATUS_LABEL: Record<string, string> = {
  active: "有効",
  trialing: "トライアル中",
  past_due: "支払い遅延",
  canceled: "解約済み",
  inactive: "未契約",
};

const PREMIUM_FEATURES = [
  "AIチャットで食事・運動・停滞期の相談ができる",
  "専属コーチのメッセージで毎日の継続をサポート",
  "週次・月次の分析レポートで変化を振り返れる",
  "体重・体脂肪の傾向を見て次のアクションを提案",
];

function clientOrigin(): string | undefined {
  if (typeof window === "undefined") return undefined;
  return window.location.origin;
}

export function BillingPageContent() {
  const searchParams = useSearchParams();
  const [sub, setSub] = useState<SubState>({ isPremium: false });
  const [loading, setLoading] = useState<string | null>(null);
  const [portalLoading, setPortalLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [monthlyReady, setMonthlyReady] = useState(false);
  const [yearlyReady, setYearlyReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [portalHint, setPortalHint] = useState<string | null>(null);

  const refresh = useCallback(() => {
    Promise.all([
      fetchJson<SubState>("/api/subscription"),
      fetchJson<{
        env: StripeEnvStatus;
        monthlyCheckoutReady: boolean;
        yearlyCheckoutReady: boolean;
        setupIssues: string[];
      }>("/api/stripe/config"),
    ]).then(([subRes, configRes]) => {
      if (subRes.ok) {
        setSub(subRes.data);
        setMonthlyReady(subRes.data.monthlyCheckoutReady === true);
        setYearlyReady(subRes.data.yearlyCheckoutReady === true);
      } else if (subRes.status === 401) {
        setLoadError("ログインが必要です。再ログインしてください。");
      } else {
        setLoadError(subRes.error);
      }

      if (configRes.ok) {
        setMonthlyReady(configRes.data.monthlyCheckoutReady);
        setYearlyReady(configRes.data.yearlyCheckoutReady);
      }
    });
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (searchParams.get("portal") === "1") {
      setPortalHint("Stripe から戻りました。反映に数秒かかる場合は「購入状態を更新」を押してください。");
      refresh();
    }
  }, [searchParams, refresh]);

  async function checkout(plan: "monthly" | "yearly") {
    const ready = plan === "monthly" ? monthlyReady : yearlyReady;
    if (!ready) {
      setError(plan === "monthly" ? "月額 Checkout の設定が不足しています" : "年額 Checkout の設定が不足しています");
      return;
    }

    setLoading(plan);
    setError(null);
    try {
      const res = await fetchJson<{ url?: string; error?: string; code?: string }>(
        "/api/stripe/checkout",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ plan, returnOrigin: clientOrigin() }),
        }
      );

      if (res.ok && res.data.url) {
        window.location.assign(res.data.url);
        return;
      }
      if (!res.ok && res.data?.code === "already_subscribed") {
        setError(res.error || "すでに Premium です。下の「契約の管理・解約」から操作できます。");
        refresh();
        return;
      }
      setError(!res.ok ? res.error : "決済を開始できません");
    } catch {
      setError("通信エラーです。スマホと PC で同じ URL（例: http://192.168.x.x:3000）を開いてください。");
    } finally {
      setLoading(null);
    }
  }

  async function openPortal(intent: "manage" | "cancel" = "manage") {
    setPortalLoading(true);
    setError(null);
    try {
      const res = await fetchJson<{ url?: string; hint?: string; error?: string }>(
        "/api/stripe/portal",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ returnOrigin: clientOrigin(), intent }),
        }
      );

      if (res.ok && res.data.url) {
        if (res.data.hint) setPortalHint(res.data.hint);
        window.location.assign(res.data.url);
        return;
      }
      setError(!res.ok ? res.error : "ポータルを開けません");
    } catch {
      setError("通信エラーです");
    } finally {
      setPortalLoading(false);
    }
  }

  async function resyncStripe() {
    setSyncLoading(true);
    setSyncMessage(null);
    setError(null);
    const res = await fetchJson<{ sync?: { ok?: boolean; error?: string } }>("/api/stripe/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    setSyncLoading(false);
    if (!res.ok) {
      setError(res.error || "購入状態の更新に失敗しました");
      return;
    }
    if (res.data.sync && !res.data.sync.ok) {
      setError(res.data.sync.error || "DB 同期に失敗しました");
    } else {
      setSyncMessage("購入状態を更新しました");
    }
    refresh();
  }

  const status = sub.subscription?.status ?? "inactive";
  const periodEnd = sub.subscription?.currentPeriodEnd
    ? new Date(sub.subscription.currentPeriodEnd).toLocaleDateString("ja-JP")
    : null;
  const showStripeWarning = !monthlyReady && !yearlyReady;
  const canManage =
    sub.isPremium || sub.subscription?.hasBillingAccount || Boolean(sub.subscription?.stripeCustomerId);

  return (
    <div className="rb-billing-page mx-auto max-w-lg space-y-6 pb-36 md:pb-8">
      <div className="card overflow-hidden border-pink-200/80 bg-gradient-to-br from-pink-50/90 via-white to-rose-50/50 p-6 text-center">
        <div className="mx-auto flex justify-center">
          <RebodyIcon isPremium={sub.isPremium} size={96} priority />
        </div>
        <p className="mt-3 font-serif text-2xl text-slate-800">
          <span className="text-pink-400/90">Re:</span>body
        </p>
        <p className="mt-2 text-sm text-slate-600">サブスクリプション · スマホから登録・解約</p>
      </div>

      {loadError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{loadError}</div>
      )}
      {portalHint && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">{portalHint}</div>
      )}
      {showStripeWarning && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">Stripe の設定が必要です</p>
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div>
      )}

      <div className="card">
        <p className="text-sm text-slate-600">現在のステータス</p>
        <p className="mt-1 flex items-center gap-2 text-xl font-bold">
          {sub.isPremium ? (
            <>
              <PremiumBadge size={28} />
              <span>Re:body premium</span>
            </>
          ) : (
            "無料プラン"
          )}
        </p>
        <p className="text-sm text-slate-500">
          状態: {STATUS_LABEL[status] ?? status}
          {sub.subscription?.planType &&
            ` · ${sub.subscription.planType === "yearly" ? "年額" : "月額"}`}
        </p>
        {periodEnd && sub.isPremium && (
          <p className="mt-1 text-sm text-slate-500">次回更新日: {periodEnd}</p>
        )}
      </div>

      <div className="card space-y-3">
        <p className="text-sm font-semibold text-slate-700">Premiumで使える機能</p>
        <ul className="space-y-2">
          {PREMIUM_FEATURES.map((feature) => (
            <li key={feature} className="flex items-start gap-2 text-sm text-slate-600">
              <span className="mt-0.5 text-amber-500">✦</span>
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>

      {!sub.isPremium && (
        <div className="grid gap-3 md:grid-cols-2">
          <div className="card flex h-full flex-col border-pink-200/70 bg-gradient-to-br from-white via-pink-50/50 to-rose-50/40">
            <div className="mb-3 flex items-center gap-3">
              <PremiumIcon size={38} />
              <div>
                <p className="text-sm text-slate-500">毎月更新</p>
                <p className="text-lg font-bold text-slate-800">月額プラン</p>
              </div>
            </div>
            <p className="text-3xl font-bold text-brand-700">¥500<span className="ml-1 text-sm font-medium">/ 月</span></p>
            <p className="mt-2 text-sm text-slate-500">まず試したい方向け。いつでも管理画面から解約できます。</p>
            <button
              type="button"
              className="btn-primary mt-4 min-h-[48px] w-full"
              disabled={loading !== null || !monthlyReady}
              onClick={() => checkout("monthly")}
            >
              {loading === "monthly"
                ? "移動中…"
                : monthlyReady
                  ? "月額で登録"
                  : "月額プラン準備中"}
            </button>
          </div>

          <div className="card relative flex h-full flex-col border-amber-200/80 bg-gradient-to-br from-amber-50/60 via-white to-pink-50/40">
            <span className="absolute right-3 top-3 rounded-full bg-amber-100 px-2 py-1 text-[10px] font-semibold text-amber-800">
              おすすめ
            </span>
            <div className="mb-3 flex items-center gap-3">
              <PremiumIcon size={38} />
              <div>
                <p className="text-sm text-slate-500">年1回更新</p>
                <p className="text-lg font-bold text-slate-800">年額プラン</p>
              </div>
            </div>
            <p className="text-3xl font-bold text-brand-700">¥5,000<span className="ml-1 text-sm font-medium">/ 年</span></p>
            <p className="mt-2 text-sm text-green-700">月換算で約 ¥417。月額より年間約 ¥1,000 お得。</p>
            <button
              type="button"
              className="btn-primary mt-4 min-h-[48px] w-full"
              disabled={loading !== null || !yearlyReady}
              onClick={() => checkout("yearly")}
            >
              {loading === "yearly"
                ? "移動中…"
                : yearlyReady
                  ? "年額で登録"
                  : "年額プラン準備中"}
            </button>
          </div>
        </div>
      )}

      {canManage && (
        <div className="card space-y-3">
          <p className="text-sm text-slate-600">
            解約は Stripe の公式画面で行います。期間終了までは Premium を利用できます。
          </p>
          <button
            type="button"
            className="btn-secondary min-h-[48px] w-full"
            disabled={portalLoading}
            onClick={() => openPortal("manage")}
          >
            {portalLoading ? "開いています…" : "契約を管理する"}
          </button>
          {sub.isPremium && (
            <button
              type="button"
              className="btn-secondary min-h-[48px] w-full border-red-200 text-red-800"
              disabled={portalLoading}
              onClick={() => openPortal("cancel")}
            >
              解約する
            </button>
          )}
        </div>
      )}

      {syncMessage && (
        <p className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900">{syncMessage}</p>
      )}

      <button
        type="button"
        className="btn-secondary w-full text-sm"
        disabled={syncLoading}
        onClick={resyncStripe}
      >
        {syncLoading ? "更新中…" : "購入状態を更新"}
      </button>

      <p className="text-center text-sm text-slate-500 md:hidden">
        <Link href="/settings" className="text-brand-700 underline">
          設定
        </Link>
        からもこのページへ
      </p>

      <div className="rb-billing-mobile-bar md:hidden" aria-label="サブスクリプション">
        {!sub.isPremium && monthlyReady && (
          <button
            type="button"
            className="btn-primary min-h-[48px] flex-1"
            disabled={loading !== null}
            onClick={() => checkout("monthly")}
          >
            {loading === "monthly" ? "…" : "月額で登録"}
          </button>
        )}
        {!sub.isPremium && yearlyReady && (
          <button
            type="button"
            className="btn-primary min-h-[48px] flex-1"
            disabled={loading !== null}
            onClick={() => checkout("yearly")}
          >
            {loading === "yearly" ? "…" : "年額で登録"}
          </button>
        )}
        {sub.isPremium && (
          <>
            <button
              type="button"
              className="btn-secondary min-h-[48px] flex-1"
              disabled={portalLoading}
              onClick={() => openPortal("manage")}
            >
              管理
            </button>
            <button
              type="button"
              className="btn-secondary min-h-[48px] flex-1 border-red-200 text-red-800"
              disabled={portalLoading}
              onClick={() => openPortal("cancel")}
            >
              解約
            </button>
          </>
        )}
      </div>
    </div>
  );
}
