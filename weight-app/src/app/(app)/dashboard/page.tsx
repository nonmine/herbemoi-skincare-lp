"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AiDisclaimer } from "@/components/AiDisclaimer";
import { fetchJson } from "@/lib/fetch-json";
import { normalizeWeightRecords, type WeightRecordsResponse } from "@/lib/weight-records";

type Record = { weight: number; recordDate: string; bmi?: number | null };
type Sub = {
  isPremium: boolean;
  featuresUnlocked?: boolean;
  status?: string;
  dbAvailable?: boolean;
  warning?: string;
};
type GoalsResponse = {
  progress?: { remaining?: number; progressPercent?: number } | null;
  dbAvailable?: boolean;
  warning?: string;
};

export default function DashboardPage() {
  const [records, setRecords] = useState<Record[]>([]);
  const [sub, setSub] = useState<Sub>({ isPremium: false, status: "free" });
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [coachMessage, setCoachMessage] = useState<string | null>(null);
  const [goal, setGoal] = useState<{ remaining?: number; progressPercent?: number }>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dbHint, setDbHint] = useState(false);

  useEffect(() => {
    async function load() {
      const [recordsRes, subRes, goalsRes] = await Promise.all([
        fetchJson<WeightRecordsResponse & { dbAvailable?: boolean; warning?: string }>(
          "/api/weight-records"
        ),
        fetchJson<Sub>("/api/subscription"),
        fetchJson<GoalsResponse>("/api/goals"),
      ]);

      let authError: string | null = null;

      if (recordsRes.ok) {
        setRecords(normalizeWeightRecords(recordsRes.data) as Record[]);
      } else if (recordsRes.status === 401) {
        authError = "ログインが必要です。再ログインしてください。";
        setRecords([]);
      } else {
        setRecords(normalizeWeightRecords(recordsRes.data) as Record[]);
      }

      if (subRes.ok) {
        setSub(subRes.data);
      } else if (subRes.status === 401) {
        authError = "ログインが必要です。再ログインしてください。";
        setSub({ isPremium: false, status: "free" });
      } else {
        setSub({ isPremium: false, status: "free" });
      }

      if (goalsRes.ok) {
        setGoal(goalsRes.data.progress ?? {});
      } else if (goalsRes.status === 401) {
        authError = "ログインが必要です。再ログインしてください。";
        setGoal({});
      } else {
        setGoal({});
      }

      const dbUnavailable =
        recordsRes.data?.dbAvailable === false ||
        subRes.data?.dbAvailable === false ||
        goalsRes.data?.dbAvailable === false ||
        recordsRes.data?.warning === "database_unavailable" ||
        subRes.data?.warning === "database_unavailable" ||
        goalsRes.data?.warning === "database_unavailable";

      setDbHint(Boolean(dbUnavailable && !authError));
      setLoadError(authError);
    }

    load().catch(() => {
      setRecords([]);
      setSub({ isPremium: false, status: "free" });
      setGoal({});
      setLoadError(null);
      setDbHint(true);
    });
  }, []);

  const featuresUnlocked = sub.featuresUnlocked === true || sub.isPremium;

  useEffect(() => {
    if (!featuresUnlocked) return;
    fetchJson<{ analysis?: string }>("/api/ai/analyze")
      .then((res) => {
        if (res.ok) setAnalysis(res.data.analysis ?? null);
      })
      .catch(() => {});
  }, [featuresUnlocked]);

  useEffect(() => {
    if (!featuresUnlocked) return;
    fetchJson<{ todayMessage?: string | null }>("/api/coach/messages")
      .then((res) => {
        if (res.ok) setCoachMessage(res.data.todayMessage ?? null);
      })
      .catch(() => {});
  }, [featuresUnlocked]);

  const latest = records[0];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">ダッシュボード</h1>

      {loadError && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {loadError}
        </div>
      )}

      {dbHint && !loadError && (
        <div className="rounded-lg border border-sky-200 bg-sky-50/80 p-3 text-sm text-sky-900">
          クラウドDBに接続できないため、記録・目標はオフライン表示です。記録の保存には Supabase の DATABASE_URL
          設定が必要です。
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card">
          <p className="text-xs text-slate-500">最新体重</p>
          <p className="text-2xl font-bold">{latest ? `${latest.weight} kg` : "—"}</p>
        </div>
        <div className="card">
          <p className="text-xs text-slate-500">目標まで</p>
          <p className="text-2xl font-bold">
            {goal.remaining != null ? `${goal.remaining} kg` : "—"}
          </p>
        </div>
        <div className="card">
          <p className="text-xs text-slate-500">達成率</p>
          <p className="text-2xl font-bold">{goal.progressPercent ?? 0}%</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Link href="/records/new" className="btn-primary">
          今日の記録を追加
        </Link>
        <Link href="/graphs" className="btn-secondary">
          レポートを見る
        </Link>
        {!featuresUnlocked && (
          <Link href="/billing" className="btn-secondary">
            PremiumでAIサポート
          </Link>
        )}
        {featuresUnlocked && (
          <Link href="/coach" className="btn-secondary">
            AIコーチを開く
          </Link>
        )}
      </div>
      {!featuresUnlocked && (
        <div className="card border-pink-100 bg-gradient-to-br from-pink-50/60 to-white">
          <h2 className="font-bold">AIコーチ（Premium）</h2>
          <p className="mt-2 text-sm text-slate-600">
            毎日の応援メッセージと、記録に基づいた相談ができます。Premium に登録すると利用可能です。
          </p>
          <Link href="/billing" className="btn-primary mt-4 inline-flex">
            Premium に登録する
          </Link>
        </div>
      )}
      {featuresUnlocked && (
        <div className="card border-brand-100 bg-gradient-to-br from-brand-50/50 to-white">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold">AIコーチ</h2>
            <Link href="/coach" className="text-sm font-medium text-brand-700 hover:underline">
              すべて見る →
            </Link>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            {coachMessage || "コーチからのメッセージを準備中です。記録を続けるとパーソナルなアドバイスが届きます。"}
          </p>
        </div>
      )}
      {featuresUnlocked && analysis && (
        <div className="card">
          <h2 className="font-bold">AI分析（概要）</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{analysis}</p>
          <AiDisclaimer />
        </div>
      )}
    </div>
  );
}
