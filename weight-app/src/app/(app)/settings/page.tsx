"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { fetchJson } from "@/lib/fetch-json";
import { createClient } from "@/lib/supabase/client";

export default function SettingsPage() {
  const router = useRouter();
  const supabase = createClient();
  const [name, setName] = useState("");
  const [coachTone, setCoachTone] = useState("gentle");
  const [saved, setSaved] = useState(false);
  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    fetch("/api/user/profile")
      .then((r) => r.json())
      .then((p) => {
        setName(p.name || "");
        setCoachTone(p.coachTone || "gentle");
      });
    fetchJson<{ isPremium?: boolean }>("/api/subscription").then((res) => {
      if (res.ok) setIsPremium(res.data.isPremium === true);
    });
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, coachTone }),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-2xl font-bold">設定</h1>

      <section className="card space-y-3">
        <h2 className="font-semibold">サブスクリプション</h2>
        <p className="text-sm text-slate-600">
          {isPremium
            ? "Premium 契約中です。解約・プラン変更はサブスクリプションから行えます。"
            : "Premium に登録すると AIコーチが使えます。レポート（グラフ・分析）は無料です。"}
        </p>
        <Link href="/billing" className="btn-primary flex min-h-[48px] w-full items-center justify-center">
          {isPremium ? "契約の管理・解約" : "Premium に登録する"}
        </Link>
      </section>

      <form onSubmit={save} className="card space-y-4">
        <div>
          <label className="label">表示名</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="label">コーチのトーン（Premium）</label>
          <select className="input" value={coachTone} onChange={(e) => setCoachTone(e.target.value)}>
            <option value="gentle">優しく励ます</option>
            <option value="strict">論理的・厳しめ</option>
          </select>
        </div>
        <button type="submit" className="btn-primary w-full">
          保存
        </button>
        {saved && <p className="text-center text-sm text-brand-700">保存しました</p>}
      </form>
      <p className="text-xs text-slate-500">
        メール・Webプッシュ通知の詳細設定は今後のバージョンで追加予定です（MVPではアプリ内通知・コーチメッセージを中心に実装）。
      </p>

      <button
        type="button"
        className="w-full py-2 text-center text-xs text-slate-500 hover:text-slate-700 md:hidden"
        onClick={async () => {
          await supabase.auth.signOut();
          router.push("/");
          router.refresh();
        }}
      >
        ログアウト
      </button>
    </div>
  );
}
