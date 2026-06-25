"use client";

import { useState } from "react";
import { PremiumIcon } from "@/components/PremiumIcon";
import { AmbientOrbs } from "./GlassOrbs";
import { NAV_ICONS } from "./NavIcons";
import { SubscriptionScreen } from "./SubscriptionScreen";
import {
  HomeScreen,
  RecordScreen,
  HistoryScreen,
  SettingsScreen,
} from "./screens";

/** 下部ナビに表示するタブ */
export type NavTab = "home" | "record" | "report" | "settings";

type AppTab = NavTab | "premium";

const NAV_TABS: {
  id: NavTab;
  label: string;
  title: string;
  subtitle?: string;
}[] = [
  { id: "home", label: "ホーム", title: "Re:body", subtitle: "おはよう、さくらさん" },
  { id: "record", label: "記録", title: "体重を記録", subtitle: "今日のからだを、やさしく残す" },
  { id: "report", label: "レポート", title: "週間レポート", subtitle: "あなたの変化を振り返る" },
  { id: "settings", label: "設定", title: "設定", subtitle: "アプリを自分好みに" },
];

const PAGE_META: Record<AppTab, { title: string; subtitle?: string }> = {
  home: { title: "Re:body", subtitle: "おはよう、さくらさん" },
  record: { title: "体重を記録", subtitle: "今日のからだを、やさしく残す" },
  report: { title: "週間レポート", subtitle: "あなたの変化を振り返る" },
  settings: { title: "設定", subtitle: "アプリを自分好みに" },
  premium: { title: "Re:body premium", subtitle: "サブスクリプション" },
};

function NavButtons({
  tab,
  onSelect,
  variant,
}: {
  tab: AppTab;
  onSelect: (t: NavTab) => void;
  variant: "bottom" | "side";
}) {
  return (
    <>
      {NAV_TABS.map((t) => {
        const Icon = NAV_ICONS[t.id];
        const isActive = tab === t.id;
        return (
          <button
            key={t.id}
            type="button"
            className={`rb-nav__item rb-nav__item--${variant} ${isActive ? "rb-nav__item--active" : ""}`}
            onClick={() => onSelect(t.id)}
            aria-current={isActive ? "page" : undefined}
          >
            <span className="rb-nav__icon">
              <Icon />
            </span>
            <span className="rb-nav__label">{t.label}</span>
          </button>
        );
      })}
    </>
  );
}

export function RebodyApp() {
  const [tab, setTab] = useState<AppTab>("home");
  const meta = PAGE_META[tab];

  function selectNav(next: NavTab) {
    setTab(next);
  }

  return (
    <>
      <p className="rb-preview-badge">Re:body · レスポンシブ</p>
      <div className="rb-root">
        <div className="rb-shell" role="application" aria-label="Re:body アプリ">
          <AmbientOrbs />

          <aside className="rb-sidebar" aria-label="サイドメニュー">
            <div className="rb-sidebar__brand">
              <PremiumIcon size={48} />
              <span className="rb-sidebar__logo">Re:body</span>
              <span className="rb-sidebar__tagline">やさしく、続ける</span>
            </div>
            <nav className="rb-sidebar__nav">
              <NavButtons tab={tab} onSelect={selectNav} variant="side" />
            </nav>
          </aside>

          <div className="rb-main">
            <header className="rb-header">
              <h1 className="rb-header__title">{meta.title}</h1>
              {meta.subtitle && <p className="rb-header__sub">{meta.subtitle}</p>}
            </header>

            <main className="rb-content" key={tab}>
              <div className="rb-content__inner">
                {tab === "home" && (
                  <HomeScreen
                    onOpenPremium={() => setTab("premium")}
                    onOpenRecord={() => setTab("record")}
                    onOpenWeeklyReport={() => setTab("report")}
                  />
                )}
                {tab === "record" && <RecordScreen />}
                {tab === "report" && <HistoryScreen />}
                {tab === "premium" && <SubscriptionScreen />}
                {tab === "settings" && (
                  <SettingsScreen onOpenPremium={() => setTab("premium")} />
                )}
              </div>
            </main>
          </div>

          <nav className="rb-nav rb-nav--bottom" aria-label="メインナビゲーション">
            <NavButtons tab={tab} onSelect={selectNav} variant="bottom" />
          </nav>
        </div>
      </div>
    </>
  );
}
