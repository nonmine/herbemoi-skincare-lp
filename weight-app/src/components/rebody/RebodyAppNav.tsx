"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RebodyIcon } from "@/components/RebodyIcon";
import { PremiumIcon } from "@/components/PremiumIcon";
import { fetchJson } from "@/lib/fetch-json";
import { createClient } from "@/lib/supabase/client";
import { NAV_ICONS, type NavTab } from "./NavIcons";

const MAIN_NAV: {
  id: NavTab;
  label: string;
  href: string;
  mobileLabel?: string;
  premium?: boolean;
}[] = [
  { id: "home", label: "ホーム", href: "/dashboard" },
  { id: "record", label: "記録", href: "/records" },
  { id: "report", label: "レポート", href: "/graphs" },
  { id: "coach", label: "AIコーチ", href: "/coach", premium: true },
  { id: "billing", label: "サブスクリプション", mobileLabel: "プラン", href: "/billing" },
];

const MOBILE_NAV: NavTab[] = ["home", "record", "report", "coach", "settings"];

function isActive(pathname: string, id: NavTab) {
  switch (id) {
    case "home":
      return pathname === "/dashboard";
    case "record":
      return pathname.startsWith("/records");
    case "report":
      return pathname.startsWith("/graphs") || pathname.startsWith("/ai-reports");
    case "coach":
      return pathname.startsWith("/coach");
    case "billing":
      return pathname.startsWith("/billing");
    case "settings":
      return pathname === "/settings";
    default:
      return false;
  }
}

function NavLink({
  id,
  label,
  href,
  pathname,
  variant,
  premium,
}: {
  id: NavTab;
  label: string;
  href: string;
  pathname: string;
  variant: "bottom" | "side";
  premium?: boolean;
}) {
  const Icon = NAV_ICONS[id];
  const active = isActive(pathname, id);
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
      {premium && variant === "side" && (
        <PremiumIcon size={14} className="rb-nav__premium" />
      )}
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

  const settingsActive = isActive(pathname, "settings");
  const SettingsIcon = NAV_ICONS.settings;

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
              premium={item.premium}
            />
          ))}
        </nav>
        <div className="rb-sidebar__footer">
          <Link
            href="/settings"
            className={`rb-sidebar__footer-settings ${settingsActive ? "rb-sidebar__footer-settings--active" : ""}`}
          >
            <span className="rb-sidebar__footer-icon">
              <SettingsIcon />
            </span>
            <span>設定</span>
          </Link>
          <button type="button" className="rb-sidebar__footer-logout" onClick={logout}>
            ログアウト
          </button>
        </div>
      </aside>

      <nav className="rb-nav rb-nav--bottom" aria-label="メインナビゲーション">
        {MOBILE_NAV.map((id) => {
          const item =
            id === "settings"
              ? { id, label: "設定", href: "/settings" as const }
              : MAIN_NAV.find((n) => n.id === id)!;
          return (
            <NavLink
              key={item.id}
              id={item.id}
              label={"mobileLabel" in item && item.mobileLabel ? item.mobileLabel : item.label}
              href={item.href}
              pathname={pathname}
              variant="bottom"
              premium={"premium" in item ? item.premium : undefined}
            />
          );
        })}
      </nav>
    </>
  );
}
