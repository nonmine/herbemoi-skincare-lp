"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { format } from "date-fns";
import { normalizeWeightRecords, type WeightRecordsResponse } from "@/lib/weight-records";

type WR = {
  id: string;
  weight: number;
  bodyFatPercentage?: number | null;
  bmi?: number | null;
  recordDate: string;
  condition?: string | null;
};

export default function RecordsPage() {
  const [records, setRecords] = useState<WR[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const safeRecords = Array.isArray(records) ? records : [];

  useEffect(() => {
    fetch("/api/weight-records")
      .then(async (res) => {
        const data = (await res.json()) as WeightRecordsResponse;
        setRecords(normalizeWeightRecords(data) as WR[]);
        if (!res.ok && data.error) setLoadError(data.error);
        else setLoadError(null);
      })
      .catch(() => {
        setRecords([]);
        setLoadError("記録の読み込みに失敗しました");
      });
  }, []);

  async function remove(id: string) {
    if (!confirm("削除しますか？")) return;
    await fetch(`/api/weight-records/${id}`, { method: "DELETE" });
    setRecords((prev) => prev.filter((r) => r.id !== id));
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">体重記録</h1>
        <Link href="/records/new" className="btn-primary">
          新規記録
        </Link>
      </div>
      {loadError && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {loadError}
        </div>
      )}
      <ul className="space-y-3">
        {safeRecords.map((r) => (
          <li key={r.id} className="card flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-bold">{format(new Date(r.recordDate), "yyyy/MM/dd")}</p>
              <p className="text-sm text-slate-600">
                {r.weight} kg
                {r.bodyFatPercentage != null && ` · 体脂肪 ${r.bodyFatPercentage}%`}
                {r.bmi != null && ` · BMI ${r.bmi}`}
              </p>
            </div>
            <button type="button" className="text-sm text-red-600" onClick={() => remove(r.id)}>
              削除
            </button>
          </li>
        ))}
        {safeRecords.length === 0 && (
          <p className="text-center text-slate-500">まだ記録がありません</p>
        )}
      </ul>
    </div>
  );
}
