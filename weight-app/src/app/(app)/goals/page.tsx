"use client";

import { useEffect, useState } from "react";

export default function GoalsPage() {
  const [targetWeight, setTargetWeight] = useState("");
  const [targetDeadline, setTargetDeadline] = useState("");
  const [progress, setProgress] = useState<{
    remaining?: number;
    progressPercent?: number;
    predictedDate?: string | null;
    onTrack?: boolean | null;
  }>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/goals")
      .then((r) => r.json())
      .then((d) => {
        if (d.profile?.targetWeight) setTargetWeight(String(d.profile.targetWeight));
        if (d.profile?.targetDeadline)
          setTargetDeadline(d.profile.targetDeadline.slice(0, 10));
        setProgress(d.progress || {});
      });
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/goals", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetWeight, targetDeadline }),
    });
    setSaved(true);
    const d = await fetch("/api/goals").then((r) => r.json());
    setProgress(d.progress || {});
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-2xl font-bold">目標設定</h1>
      <div className="card grid grid-cols-2 gap-4 text-center">
        <div>
          <p className="text-xs text-slate-500">達成率</p>
          <p className="text-2xl font-bold">{progress.progressPercent ?? 0}%</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">残り</p>
          <p className="text-2xl font-bold">{progress.remaining ?? "—"} kg</p>
        </div>
      </div>
      {progress.predictedDate && (
        <p className="text-sm text-slate-600">
          達成予測日: {new Date(progress.predictedDate).toLocaleDateString("ja-JP")}
        </p>
      )}
      <form onSubmit={save} className="card space-y-4">
        <div>
          <label className="label">目標体重 (kg)</label>
          <input
            className="input"
            type="number"
            step="0.1"
            value={targetWeight}
            onChange={(e) => setTargetWeight(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label">目標期限</label>
          <input
            className="input"
            type="date"
            value={targetDeadline}
            onChange={(e) => setTargetDeadline(e.target.value)}
          />
        </div>
        <button type="submit" className="btn-primary w-full">
          保存
        </button>
        {saved && <p className="text-center text-sm text-brand-700">保存しました</p>}
      </form>
    </div>
  );
}
