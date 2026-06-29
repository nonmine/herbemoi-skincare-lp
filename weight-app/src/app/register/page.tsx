"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getAuthErrorMessage } from "@/lib/supabase/auth-errors";

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email"));
    const password = String(fd.get("password"));
    const name = String(fd.get("name"));

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });

      if (signUpError) {
        setError(getAuthErrorMessage(signUpError));
        return;
      }

      if (data.session) {
        const profile = Object.fromEntries(
          Array.from(fd.entries()).filter(([k]) => k !== "email" && k !== "password")
        );
      const boot = await fetch("/api/user/bootstrap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      if (!boot.ok) {
        const j = await boot.json().catch(() => ({}));
        setError(j.error || "プロフィール保存に失敗しました");
        return;
      }
        router.push("/dashboard");
        router.refresh();
        return;
      }

      router.push("/login?confirm=1&registered=1");
    } catch (err) {
      setError(getAuthErrorMessage(err instanceof Error ? err : new Error(String(err))));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen justify-center px-4 py-10">
      <div className="card w-full max-w-lg">
        <h1 className="text-2xl font-bold">新規登録</h1>
        <p className="mt-2 text-xs text-slate-500">
          認証は Supabase で行います。メール確認が有効な場合は確認後にログインしてください。
        </p>
        <form onSubmit={onSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label">名前</label>
            <input name="name" className="input" required />
          </div>
          <div className="sm:col-span-2">
            <label className="label">メール</label>
            <input name="email" type="email" className="input" required />
          </div>
          <div className="sm:col-span-2">
            <label className="label">パスワード（8文字以上）</label>
            <input name="password" type="password" className="input" minLength={8} required />
          </div>
          <div>
            <label className="label">年齢</label>
            <input name="age" type="number" className="input" />
          </div>
          <div>
            <label className="label">性別</label>
            <select name="gender" className="input">
              <option value="">選択</option>
              <option value="female">女性</option>
              <option value="male">男性</option>
              <option value="other">その他</option>
            </select>
          </div>
          <div>
            <label className="label">身長(cm)</label>
            <input name="height" type="number" step="0.1" className="input" />
          </div>
          <div>
            <label className="label">現在の体重(kg)</label>
            <input name="currentWeight" type="number" step="0.1" className="input" />
          </div>
          <div>
            <label className="label">目標体重(kg)</label>
            <input name="targetWeight" type="number" step="0.1" className="input" />
          </div>
          <div>
            <label className="label">目標期限</label>
            <input name="targetDeadline" type="date" className="input" />
          </div>
          <div className="sm:col-span-2">
            <label className="label">活動量</label>
            <select name="activityLevel" className="input">
              <option value="low">少ない</option>
              <option value="normal">普通</option>
              <option value="high">多い</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label">目的</label>
            <select name="dietPurpose" className="input">
              <option value="lose">減量</option>
              <option value="maintain">維持</option>
              <option value="gain">増量</option>
            </select>
          </div>
          {error && <p className="sm:col-span-2 text-sm text-red-600">{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary sm:col-span-2">
            {loading ? "登録中…" : "登録する"}
          </button>
        </form>
        <p className="mt-4 text-center text-sm">
          <Link href="/login" className="text-brand-700">
            ログインはこちら
          </Link>
        </p>
      </div>
    </div>
  );
}
