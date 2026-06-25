"use client";

import { useEffect, useState } from "react";
import { PremiumGate } from "@/components/PremiumGate";
import { AiDisclaimer } from "@/components/AiDisclaimer";
import { normalizeAiReports, type AiReportsResponse } from "@/lib/weight-records";

type Report = { id: string; reportType: string; content: string; createdAt: string };

export default function AiReportsPage() {
  const [isPremium, setIsPremium] = useState(false);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const safeReports = Array.isArray(reports) ? reports : [];

  useEffect(() => {
    fetch("/api/subscription")
      .then((r) => r.json())
      .then((d) => setIsPremium(d.isPremium));
  }, []);

  useEffect(() => {
    if (!isPremium) return;
    fetch("/api/ai/report")
      .then(async (res) => {
        const data = (await res.json()) as AiReportsResponse;
        setReports(normalizeAiReports(data) as Report[]);
        if (!res.ok && data.error) setLoadError(data.error);
        else setLoadError(null);
      })
      .catch(() => {
        setReports([]);
        setLoadError("レポートの読み込みに失敗しました");
      });
  }, [isPremium]);

  async function generate(type: "weekly" | "monthly") {
    setLoading(true);
    const res = await fetch("/api/ai/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type }),
    });
    const data = await res.json();
    setLoading(false);
    if (res.ok && data.report) {
      setReports((prev) => [data.report, ...(Array.isArray(prev) ? prev : [])]);
    }
  }

  return (
    <PremiumGate isPremium={isPremium}>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">AIレポート</h1>
        {loadError && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            {loadError}
          </div>
        )}
        <div className="flex gap-2">
          <button type="button" className="btn-primary" disabled={loading} onClick={() => generate("weekly")}>
            週次レポート作成
          </button>
          <button type="button" className="btn-secondary" disabled={loading} onClick={() => generate("monthly")}>
            月次レポート作成
          </button>
        </div>
        <ul className="space-y-4">
          {safeReports.map((r) => (
            <li key={r.id} className="card">
              <p className="text-xs text-slate-500">
                {r.reportType === "weekly" ? "週次" : "月次"} · {new Date(r.createdAt).toLocaleString("ja-JP")}
              </p>
              <div className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                {r.content}
              </div>
            </li>
          ))}
          {safeReports.length === 0 && !loading && (
            <p className="py-12 text-center text-slate-500">まだレポートがありません</p>
          )}
        </ul>
        <AiDisclaimer />
      </div>
    </PremiumGate>
  );
}
