"use client";

import { useEffect, useState } from "react";

export default function AdminPage() {
  const [data, setData] = useState<{
    stats?: { userCount: number; premiumCount: number; chatCount: number };
    users?: { name: string | null; email: string; subscription?: { status: string } | null }[];
    error?: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/admin/stats")
      .then((r) => r.json())
      .then(setData);
  }, []);

  if (data?.error) {
    return <p className="text-red-600">管理者権限が必要です</p>;
  }

  if (!data?.stats) return <p>読み込み中…</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">管理画面</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card">
          <p className="text-xs text-slate-500">ユーザー数</p>
          <p className="text-2xl font-bold">{data.stats.userCount}</p>
        </div>
        <div className="card">
          <p className="text-xs text-slate-500">有料会員</p>
          <p className="text-2xl font-bold">{data.stats.premiumCount}</p>
        </div>
        <div className="card">
          <p className="text-xs text-slate-500">AIチャット数</p>
          <p className="text-2xl font-bold">{data.stats.chatCount}</p>
        </div>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="p-2">名前</th>
              <th className="p-2">メール</th>
              <th className="p-2">サブスク</th>
            </tr>
          </thead>
          <tbody>
            {data.users?.map((u, i) => (
              <tr key={i} className="border-b">
                <td className="p-2">{u.name || "—"}</td>
                <td className="p-2">{u.email}</td>
                <td className="p-2">{u.subscription?.status || "inactive"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
