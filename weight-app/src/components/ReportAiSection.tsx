"use client";

import { useEffect, useState } from "react";
import { AiDisclaimer } from "@/components/AiDisclaimer";
import { normalizeAiReports, type AiReportsResponse } from "@/lib/weight-records";

type Report = { id: string; reportType: string; content: string; createdAt: string };

export function ReportAiSection() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const safeReports = Array.isArray(reports) ? reports : [];

  useEffect(() => {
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
  }, []);

  async function generate(type: "weekly" | "monthly") {
    setLoading(true);
    setLoadError(null);
    const res = await fetch("/api/ai/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type }),
    });
    const data = await res.json();
    setLoading(false);
    if (res.ok && data.report) {
      setReports((prev) => [data.report, ...(Array.isArray(prev) ? prev : [])]);
    } else if (data.error) {
      setLoadError(data.error);
    }
  }

  return (
    <section className="rb-report-section space-y-4 border-t border-slate-200/80 pt-8">
      <div>
        <h2 className="text-lg font-bold">AI分析レポート</h2>
        <p className="mt-1 text-sm text-slate-600">
          記録をもとに週次・月次の振り返りを作成できます（無料）。
        </p>
      </div>

      {loadError && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {loadError}
        </div>
      )}

      <div className="rb-report-toolbar">
        <button
          type="button"
          className="btn-primary max-w-full"
          disabled={loading}
          onClick={() => generate("weekly")}
        >
          週次レポート作成
        </button>
        <button
          type="button"
          className="btn-secondary max-w-full"
          disabled={loading}
          onClick={() => generate("monthly")}
        >
          月次レポート作成
        </button>
      </div>

      <ul className="space-y-4">
        {safeReports.map((r) => (
          <li key={r.id} className="card max-w-full min-w-0">
            <p className="text-xs text-slate-500">
              {r.reportType === "weekly" ? "週次" : "月次"} ·{" "}
              {new Date(r.createdAt).toLocaleString("ja-JP")}
            </p>
            <div className="mt-2 break-words whitespace-pre-wrap text-sm leading-relaxed text-slate-700 [overflow-wrap:anywhere]">
              {r.content}
            </div>
          </li>
        ))}
        {safeReports.length === 0 && !loading && (
          <p className="py-8 text-center text-sm text-slate-500">まだレポートがありません</p>
        )}
      </ul>
      <AiDisclaimer />
    </section>
  );
}
