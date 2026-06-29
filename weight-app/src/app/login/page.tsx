"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, Suspense } from "react";
import { createClient } from "@/lib/supabase/client";
import { getAuthErrorMessage } from "@/lib/supabase/auth-errors";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") || "/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        setError(getAuthErrorMessage(authError));
        return;
      }

      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        setError("ログインに成功しましたがセッションを取得できませんでした。ページを再読み込みしてください。");
        return;
      }

      await fetch("/api/user/bootstrap", { method: "POST", body: JSON.stringify({}) });
      router.push(redirect);
      router.refresh();
    } catch (err) {
      setError(getAuthErrorMessage(err instanceof Error ? err : new Error(String(err))));
    } finally {
      setLoading(false);
    }
  }

  async function googleLogin() {
    setError("");
    try {
      const origin = window.location.origin;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(redirect)}`,
        },
      });
      if (oauthError) {
        setError(getAuthErrorMessage(oauthError));
      }
    } catch (err) {
      setError(getAuthErrorMessage(err instanceof Error ? err : new Error(String(err))));
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="card w-full max-w-md">
        <h1 className="text-2xl font-bold">ログイン</h1>
        {searchParams.get("registered") && (
          <p className="mt-2 text-sm text-brand-700">登録完了。ログインしてください。</p>
        )}
        {searchParams.get("confirm") && (
          <p className="mt-2 text-sm text-amber-700">
            確認メールを送信しました。メール内のリンクを開いてからログインしてください。
          </p>
        )}
        {searchParams.get("error") === "auth" && (
          <p className="mt-2 text-sm text-red-600">
            認証に失敗しました。もう一度お試しください。
          </p>
        )}
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="label" htmlFor="email">
              メールアドレス
            </label>
            <input
              id="email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="password">
              パスワード
            </label>
            <input
              id="password"
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? "ログイン中…" : "ログイン"}
          </button>
        </form>
        <button type="button" className="btn-secondary mt-3 w-full" onClick={googleLogin}>
          Googleでログイン
        </button>
        <p className="mt-4 text-center text-sm text-slate-600">
          <Link href="/register" className="font-semibold text-brand-700">
            新規登録
          </Link>
        </p>
        <p className="mt-2 text-center">
          <Link href="/" className="text-sm text-slate-500">
            トップへ
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">読み込み中…</div>}>
      <LoginForm />
    </Suspense>
  );
}
