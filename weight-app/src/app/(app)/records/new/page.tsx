"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function NewRecordPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const today = new Date().toISOString().slice(0, 10);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/weight-records", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(fd.entries())),
    });
    if (!res.ok) {
      setError("保存に失敗しました");
      return;
    }
    router.push("/records");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-2xl font-bold">記録を追加</h1>
      <form onSubmit={onSubmit} className="card space-y-4">
        <div>
          <label className="label">記録日</label>
          <input name="recordDate" type="date" className="input" defaultValue={today} required />
        </div>
        <div>
          <label className="label">体重 (kg)</label>
          <input name="weight" type="number" step="0.1" className="input" required />
        </div>
        <div>
          <label className="label">体脂肪率 (%)</label>
          <input name="bodyFatPercentage" type="number" step="0.1" className="input" />
        </div>
        <div>
          <label className="label">睡眠時間</label>
          <input name="sleepHours" type="number" step="0.5" className="input" />
        </div>
        <div>
          <label className="label">体調</label>
          <input name="condition" className="input" placeholder="良い / 普通 / 疲れ気味 など" />
        </div>
        <div>
          <label className="label">食事メモ</label>
          <textarea name="mealMemo" className="input min-h-[80px]" />
        </div>
        <div>
          <label className="label">運動メモ</label>
          <textarea name="exerciseMemo" className="input min-h-[80px]" />
        </div>
        <div>
          <label className="label">メモ</label>
          <textarea name="memo" className="input min-h-[60px]" />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" className="btn-primary w-full">
          保存する
        </button>
      </form>
    </div>
  );
}
