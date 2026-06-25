"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RebodyIcon } from "@/components/RebodyIcon";
import { fetchJson } from "@/lib/fetch-json";
import { createClient } from "@/lib/supabase/client";
import { NAV_ICONS, type NavTab } from "./NavIcons";

const MAIN_NAV: { id: NavTab; label: string; href: string }[] = [
  { id: "home", label: "ホーム", href: "/dashboard" },
  { id: "record", label: "記録", href: "/records" },
  { id: "report", label: "レポート", href: "/graphs" },
  { id: "billing", label: "サブスクリプション", href: "/billing" },
  { id: "settings", label: "設定", href: "/settings" },
];

function isActive(pathname: string, href: string, id: NavTab) {
  if (id === "home") return pathname === "/dashboard";
  if (id === "record") return pathname.startsWith("/records");
  if (id === "report") return pathname === "/graphs" || pathname.startsWith("/ai-reports");
  if (id === "billing") return pathname.startsWith("/billing");
  if (id === "settings") return pathname === "/settings";
  return pathname.startsWith(href);
}

function NavLink({
  id,
  label,
  href,
  pathname,
  variant,
}: {
  id: NavTab;
  label: string;
  href: string;
  pathname: string;
  variant: "bottom" | "side";
}) {
  const Icon = NAV_ICONS[id];
  const active = isActive(pathname, href, id);
  return (
    <Link
      href={href}
      className={`rb-nav__item rb-nav__item--${variant} ${active ? "rb-nav__item--active" : ""}`}
      aria-current={active ? "page" : undefined}
    >
      <span className="rb-nav__icon">
        <Icon />
      </span>
      <span className="rb-nav__label">{label}</span>
    </Link>
  );
}

export function RebodyAppNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [isPremium, setIsPremium] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? null);
    });
    fetchJson<{ isPremium?: boolean }>("/api/subscription").then((res) => {
      if (res.ok) setIsPremium(res.data.isPremium === true);
    });
  }, [supabase]);

  async function logout() {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <>
      <aside className="rb-sidebar" aria-label="サイドメニュー">
        <div className="rb-sidebar__brand">
          <RebodyIcon isPremium={isPremium} size={44} priority />
          <span className="rb-sidebar__logo">Re:body</span>
          <span className="rb-sidebar__tagline">{email || "やさしく、続ける"}</span>
        </div>
        <nav className="rb-sidebar__nav">
          {MAIN_NAV.map((item) => (
            <NavLink
              key={item.id}
              id={item.id}
              label={item.label}
              href={item.href}
              pathname={pathname}
              variant="side"
            />
          ))}
        </nav>
        <button type="button" className="rb-sidebar__logout" onClick={logout}>
          ログアウト
        </button>
      </aside>

      <nav className="rb-nav rb-nav--bottom" aria-label="メインナビゲーション">
        {MAIN_NAV.map((item) => (
          <NavLink
            key={item.id}
            id={item.id}
            label={item.label}
            href={item.href}
            pathname={pathname}
            variant="bottom"
          />
        ))}
      </nav>
    </>
  );
}
