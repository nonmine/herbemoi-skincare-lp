"use client";

import { useEffect, useMemo, useState } from "react";
import { subDays, subMonths, subYears } from "date-fns";
import { WeightChart } from "@/components/WeightChart";
import { ReportAiSection } from "@/components/ReportAiSection";
import { normalizeWeightRecords } from "@/lib/weight-records";
import type { WeightRecordsResponse } from "@/lib/weight-records";

type WR = {
  weight: number;
  bodyFatPercentage?: number | null;
  bmi?: number | null;
  recordDate: string;
};

const PERIODS = [
  { key: "7d", label: "1週間", days: 7 },
  { key: "1m", label: "1ヶ月", months: 1 },
  { key: "3m", label: "3ヶ月", months: 3 },
  { key: "6m", label: "6ヶ月", months: 6 },
  { key: "1y", label: "1年", years: 1 },
  { key: "all", label: "全期間" },
] as const;

export default function GraphsPage() {
  const [records, setRecords] = useState<WR[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [period, setPeriod] = useState<(typeof PERIODS)[number]["key"]>("1m");
  const [mode, setMode] = useState<"weight" | "bodyFat" | "bmi">("weight");
  const [targetWeight, setTargetWeight] = useState<number | null>(null);

  const safeRecords = Array.isArray(records) ? records : [];

  useEffect(() => {
    fetch("/api/weight-records")
      .then(async (res) => {
        const data = (await res.json()) as WeightRecordsResponse;
        const list = normalizeWeightRecords(data) as WR[];
        setRecords(list);
        if (!res.ok && data.error) setLoadError(data.error);
        else setLoadError(null);
      })
      .catch(() => {
        setRecords([]);
        setLoadError("記録の読み込みに失敗しました");
      });
    fetch("/api/goals")
      .then((r) => r.json())
      .then((d) => setTargetWeight(d.profile?.targetWeight ?? null));
  }, []);

  const filtered = useMemo(() => {
    const now = new Date();
    let from: Date | null = null;
    const p = PERIODS.find((x) => x.key === period);
    if (p && "days" in p) from = subDays(now, p.days);
    if (p && "months" in p) from = subMonths(now, p.months);
    if (p && "years" in p) from = subYears(now, p.years);

    return safeRecords
      .filter((r) => !from || new Date(r.recordDate) >= from)
      .map((r) => ({
        date: r.recordDate.slice(0, 10),
        weight: r.weight,
        bodyFat: r.bodyFatPercentage,
        bmi: r.bmi,
      }));
  }, [safeRecords, period]);

  const weekChange =
    safeRecords.length >= 2
      ? Math.round(
          (safeRecords[0].weight - safeRecords[Math.min(6, safeRecords.length - 1)].weight) * 10
        ) / 10
      : null;

  return (
    <div className="min-w-0 max-w-full space-y-6 overflow-x-hidden">
      <h1 className="text-2xl font-bold">レポート</h1>

      <section className="rb-report-section space-y-4">
        <h2 className="text-lg font-bold">体重グラフ</h2>
        {loadError && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            {loadError}
          </div>
        )}
        <div className="rb-report-toolbar">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              className={`max-w-full rounded-full px-3.5 py-1.5 text-sm transition ${
                period === p.key
                  ? "border border-sky-300 bg-gradient-to-r from-sky-200/90 to-indigo-200/80 text-sky-900 shadow-sm"
                  : "border border-sky-100 bg-white/70 text-slate-600 hover:bg-sky-50/70"
              }`}
              onClick={() => setPeriod(p.key)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="rb-report-toolbar">
          {(["weight", "bodyFat", "bmi"] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={`max-w-full rounded-full px-3.5 py-1.5 text-sm transition ${
                mode === m
                  ? "border border-indigo-200 bg-gradient-to-r from-indigo-100 to-sky-100 text-indigo-700 shadow-sm"
                  : "border border-sky-100 bg-white/70 text-slate-600 hover:bg-sky-50/70"
              }`}
              onClick={() => setMode(m)}
            >
              {m === "weight" ? "体重" : m === "bodyFat" ? "体脂肪" : "BMI"}
            </button>
          ))}
        </div>
        {weekChange != null && (
          <p className="text-sm text-slate-600">
            直近7日の変化: {weekChange > 0 ? "+" : ""}
            {weekChange} kg
          </p>
        )}
        <div className="card rb-chart-wrap border-sky-100/80 bg-white/72">
          {safeRecords.length === 0 ? (
            <p className="py-12 text-center text-slate-500">まだ記録がありません</p>
          ) : filtered.length > 0 ? (
            <WeightChart data={filtered} targetWeight={targetWeight} mode={mode} />
          ) : (
            <p className="py-12 text-center text-slate-500">この期間のデータがありません</p>
          )}
        </div>
      </section>

      <ReportAiSection />
    </div>
  );
}
