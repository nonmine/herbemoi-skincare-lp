"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { PremiumIcon } from "@/components/PremiumIcon";
import { APP_NAV_ICONS, AppNavIcon } from "@/components/AppNavIcons";
import type { LucideIcon } from "lucide-react";

type NavLink = {
  href: string;
  label: string;
  mobileLabel?: string;
  premium?: boolean;
  icon: LucideIcon;
};

const links: NavLink[] = [
  { href: "/dashboard", label: "ホーム", icon: APP_NAV_ICONS.home },
  { href: "/records", label: "記録", icon: APP_NAV_ICONS.records },
  { href: "/graphs", label: "レポート", icon: APP_NAV_ICONS.report },
  { href: "/coach", label: "AIコーチ", premium: true, icon: APP_NAV_ICONS.coach },
  { href: "/billing", label: "サブスクリプション", mobileLabel: "プラン", icon: APP_NAV_ICONS.billing },
  { href: "/settings", label: "設定", icon: APP_NAV_ICONS.settings },
];

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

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
          {links.map((l) => {
            const active = isActive(pathname, l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${
                  active ? "bg-brand-50 text-brand-800" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <AppNavIcon
                  icon={l.icon}
                  className={`shrink-0 ${active ? "text-brand-700" : "text-slate-500"}`}
                />
                <span className="min-w-0 flex-1 truncate">{l.label}</span>
                {l.premium && <PremiumIcon size={16} className="shrink-0 opacity-90" />}
              </Link>
            );
          })}
          {isAdmin && (
            <Link
              href="/admin"
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
            >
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

      <nav className="fixed bottom-0 left-0 right-0 z-40 flex border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {links.map((l) => {
          const active = isActive(pathname, l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 px-0.5 py-1.5 ${
                active ? "text-brand-700" : "text-slate-500"
              }`}
            >
              <AppNavIcon icon={l.icon} className={active ? "text-brand-700" : "text-slate-400"} />
              <span className={`w-full truncate text-center text-[9px] leading-tight ${active ? "font-semibold" : ""}`}>
                {l.mobileLabel ?? l.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
