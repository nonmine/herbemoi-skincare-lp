"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { PremiumIcon } from "@/components/PremiumIcon";

const links = [
  { href: "/dashboard", label: "ホーム" },
  { href: "/records", label: "記録" },
  { href: "/graphs", label: "グラフ" },
  { href: "/goals", label: "目標" },
  { href: "/coach", label: "コーチ", premium: true },
  { href: "/ai-chat", label: "AI相談", premium: true },
  { href: "/billing", label: "サブスクリプション" },
  { href: "/settings", label: "設定" },
];

export function AppNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? null);
    });
    fetch("/api/user/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((p) => setIsAdmin(Boolean(p?.isAdmin)))
      .catch(() => {});
  }, [supabase]);

  async function logout() {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur md:hidden">
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <Link href="/dashboard" className="text-lg font-bold text-brand-700">
            FitLog
          </Link>
          <div className="flex items-center gap-2">
            <button type="button" className="text-sm text-slate-600" onClick={logout}>
              ログアウト
            </button>
          </div>
        </div>
      </header>

      <aside className="hidden w-56 shrink-0 border-r border-slate-200 bg-white md:fixed md:inset-y-0 md:left-0 md:flex md:flex-col">
        <div className="border-b border-slate-100 p-5">
          <Link href="/dashboard" className="text-xl font-bold text-brand-700">
            FitLog
          </Link>
          <p className="mt-1 truncate text-xs text-slate-500">{email}</p>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium ${
                pathname === l.href || pathname.startsWith(l.href + "/")
                  ? "bg-brand-50 text-brand-800"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {l.label}
              {l.premium && (
                <PremiumIcon size={16} className="shrink-0 opacity-90" />
              )}
            </Link>
          ))}
          {isAdmin && (
            <Link href="/admin" className="block rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50">
              管理
            </Link>
          )}
        </nav>
        <div className="border-t border-slate-100 p-3">
          <button
            type="button"
            className="w-full rounded-lg px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50"
            onClick={logout}
          >
            ログアウト
          </button>
        </div>
      </aside>

      <nav className="fixed bottom-0 left-0 right-0 z-40 flex border-t border-slate-200 bg-white md:hidden">
        {links.slice(0, 5).map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`flex-1 py-2 text-center text-[10px] ${
              pathname.startsWith(l.href) ? "font-semibold text-brand-700" : "text-slate-500"
            }`}
          >
            {l.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
