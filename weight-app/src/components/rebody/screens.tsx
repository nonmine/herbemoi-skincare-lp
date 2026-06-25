"use client";

import { useState } from "react";
import { PremiumIcon } from "@/components/PremiumIcon";
import { CardBubbles, GlowSphere } from "./GlassOrbs";
import { IconBarChart, IconPlus } from "./HomeIcons";

const MOOD_CHIPS = ["いつも通り", "調子いい", "ちょい疲れ", "外食した", "運動した"];
const MOCK_HISTORY = [
  {
    month: "2026年5月",
    items: [
      { day: 22, weekday: "木", weight: 58.2, note: "朝食後", change: -0.2, dir: "down" as const },
      { day: 21, weekday: "水", weight: 58.4, note: "いつも通り", change: 0, dir: "flat" as const },
      { day: 20, weekday: "火", weight: 58.4, note: "運動した", change: -0.3, dir: "down" as const },
      { day: 19, weekday: "月", weight: 58.7, note: "", change: 0.1, dir: "up" as const },
    ],
  },
  {
    month: "2026年4月",
    items: [
      { day: 30, weekday: "水", weight: 58.6, note: "月末チェック", change: -0.4, dir: "down" as const },
      { day: 28, weekday: "月", weight: 59.0, note: "", change: 0.2, dir: "up" as const },
    ],
  },
];

export function HomeScreen({
  onOpenPremium,
  onOpenRecord,
  onOpenWeeklyReport,
}: {
  onOpenPremium?: () => void;
  onOpenRecord?: () => void;
  onOpenWeeklyReport?: () => void;
}) {
  return (
    <div className="rb-page rb-page--home">
      <section className="rb-home-hero rb-hero-glass">
        <div className="rb-hero-glass__glow" aria-hidden />
        <GlowSphere />

        <div className="rb-home-hero__inner">
          <div className="rb-home-hero__top">
            <div className="rb-home-hero__weight-block">
              <span className="rb-label">今日の体重</span>
              <div className="rb-home-hero__weight-row">
                <span className="rb-hero-weight__value rb-hero-weight__value--home">58.2</span>
                <span className="rb-hero-weight__unit">kg</span>
              </div>
              <span className="rb-hero-weight__delta rb-hero-weight__delta--compact">
                ▼ 0.2 kg
              </span>
            </div>
          </div>

          <div className="rb-home-hero__chart-block">
            <span className="rb-label">今週の推移</span>
            <div className="rb-chart-placeholder rb-chart-placeholder--home" aria-hidden />
          </div>

          <div className="rb-home-hero__footer">
            <div className="rb-home-hero__goals">
              <span className="rb-home-goal-pill">
                目標まで <strong>0.2</strong> kg
              </span>
              <span className="rb-home-goal-pill rb-home-goal-pill--soft">連続 7日</span>
            </div>

            <div className="rb-home-hero__fabs">
              <button
                type="button"
                className="rb-fab"
                onClick={onOpenRecord}
                aria-label="今日の体重を記録"
              >
                <span className="rb-fab__circle rb-fab__circle--primary">
                  <IconPlus />
                </span>
                <span className="rb-fab__label">記録</span>
              </button>
              <button
                type="button"
                className="rb-fab"
                onClick={onOpenWeeklyReport}
                aria-label="週間レポートを見る"
              >
                <span className="rb-fab__circle rb-fab__circle--chart">
                  <IconBarChart />
                </span>
                <span className="rb-fab__label">週間</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <p className="rb-home-tip">
        <strong>あと 0.2 kg</strong>で今月の目標。無理せず、今日もえらいです ✨
      </p>

      <button
        type="button"
        className="rb-premium-banner rb-premium-banner--compact"
        onClick={onOpenPremium}
      >
        <PremiumIcon size={40} />
        <div className="rb-premium-banner__text">
          <span className="rb-premium-banner__title">Re:body premium</span>
          <span className="rb-premium-banner__sub">AIコーチ・分析レポート</span>
        </div>
        <span className="rb-premium-banner__arrow">›</span>
      </button>
    </div>
  );
}

export function RecordScreen() {
  const [mood, setMood] = useState("いつも通り");

  return (
    <div className="rb-page rb-page--record">
      <div className="rb-record-grid">
      <div className="rb-record-grid__main">
      <div className="rb-date-row">
        <span className="rb-date-row__text">2026年5月22日（木）</span>
        <span style={{ fontSize: 18, opacity: 0.7 }}>📅</span>
      </div>

      <div className="rb-input-hero">
        <span className="rb-label">体重</span>
        <div className="rb-input-hero__field">
          <input
            className="rb-input-hero__input"
            type="text"
            inputMode="decimal"
            placeholder="58.2"
            defaultValue="58.2"
            aria-label="体重"
          />
          <span className="rb-input-hero__unit">kg</span>
        </div>
      </div>
      </div>

      <div className="rb-record-grid__side rb-stack">
      <div className="rb-field-group">
        <label className="rb-field-group__label">体脂肪率（任意）</label>
        <div className="rb-slider-row">
          <span style={{ fontSize: 13, color: "var(--rb-text-muted)" }}>18%</span>
          <input type="range" className="rb-slider" min={10} max={40} defaultValue={22} aria-label="体脂肪率" />
          <span style={{ fontSize: 13, fontWeight: 600, color: "var(--rb-brown)" }}>22%</span>
        </div>
      </div>

      <div className="rb-field-group">
        <span className="rb-field-group__label">今日の気分</span>
        <div className="rb-chips">
          {MOOD_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              className={`rb-chip ${mood === chip ? "rb-chip--selected" : ""}`}
              onClick={() => setMood(chip)}
            >
              {chip}
            </button>
          ))}
        </div>
      </div>

      <div className="rb-field-group">
        <label className="rb-field-group__label" htmlFor="rb-memo">
          メモ
        </label>
        <textarea
          id="rb-memo"
          className="rb-textarea"
          placeholder="食事や体調など、ひとこと残せます"
          rows={3}
        />
      </div>
      </div>

      <div className="rb-btn-row rb-record-grid__actions">
        <button type="button" className="rb-btn rb-btn--primary">
          記録を保存する
        </button>
        <button type="button" className="rb-btn rb-btn--ghost">
          キャンセル
        </button>
      </div>
      </div>
    </div>
  );
}

export function HistoryScreen() {
  return (
    <div className="rb-page rb-page--history">
      <div className="rb-filter-row">
        {["すべて", "1週間", "1ヶ月", "3ヶ月"].map((f, i) => (
          <button key={f} type="button" className={`rb-chip ${i === 0 ? "rb-chip--selected" : ""}`}>
            {f}
          </button>
        ))}
      </div>

      <article className="rb-card rb-card--split">
        <div className="rb-card__glass-top" style={{ minHeight: 72, paddingBottom: 16 }}>
          <CardBubbles size="sm" />
        </div>
        <div className="rb-card__solid-bottom">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div className="rb-label">平均体重（30日）</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--rb-brown)", marginTop: 4 }}>
                58.5 <span style={{ fontSize: 14, fontWeight: 500 }}>kg</span>
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div className="rb-label">合計変化</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: "#5a7356", marginTop: 4 }}>-1.2 kg</div>
            </div>
          </div>
        </div>
      </article>

      <div className="rb-history-list">
      {MOCK_HISTORY.map((group) => (
        <section key={group.month} className="rb-history-month">
          <h3 className="rb-month-label">{group.month}</h3>
          <div className="rb-history-month__items">
          {group.items.map((item) => (
            <article key={`${group.month}-${item.day}`} className="rb-history-item">
              <div className="rb-history-item__date">
                <div className="rb-history-item__day">{item.day}</div>
                <div className="rb-history-item__weekday">{item.weekday}</div>
              </div>
              <div className="rb-history-item__body">
                <div className="rb-history-item__weight">
                  {item.weight} <span style={{ fontSize: 13, fontWeight: 500 }}>kg</span>
                </div>
                {item.note && <div className="rb-history-item__note">{item.note}</div>}
              </div>
              <span className={`rb-history-item__change rb-history-item__change--${item.dir}`}>
                {item.change === 0 ? "±0" : `${item.dir === "down" ? "▼" : "▲"} ${Math.abs(item.change)}`}
              </span>
            </article>
          ))}
          </div>
        </section>
      ))}
      </div>
    </div>
  );
}

export function SettingsScreen({ onOpenPremium }: { onOpenPremium?: () => void }) {
  const [reminder, setReminder] = useState(true);
  const [weeklyReport, setWeeklyReport] = useState(true);

  return (
    <div className="rb-page rb-page--settings">
      <div className="rb-settings-layout">
      <button
        type="button"
        className="rb-premium-banner rb-settings-layout__premium"
        onClick={onOpenPremium}
      >
        <PremiumIcon size={56} />
        <div className="rb-premium-banner__text">
          <span className="rb-premium-banner__title">Re:body premium</span>
          <span className="rb-premium-banner__sub">サブスクリプションの管理</span>
        </div>
        <span className="rb-premium-banner__arrow">›</span>
      </button>

      <div className="rb-card rb-profile rb-settings-layout__profile">
        <div className="rb-avatar" aria-hidden>
          🌸
        </div>
        <div>
          <div className="rb-profile__name">さくら</div>
          <div className="rb-profile__meta">目標 58.0 kg · 身長 162 cm</div>
        </div>
      </div>

      <div className="rb-settings-layout__groups">
      <div className="rb-settings-group">
        <h3 className="rb-settings-group__title">アカウント</h3>
        <div className="rb-settings-list">
          <button type="button" className="rb-settings-row">
            <span className="rb-settings-row__left">
              <span className="rb-settings-row__icon">🎯</span>
              目標体重を変更
            </span>
            <span className="rb-settings-row__chevron">›</span>
          </button>
          <button type="button" className="rb-settings-row">
            <span className="rb-settings-row__left">
              <span className="rb-settings-row__icon">📏</span>
              身長・プロフィール
            </span>
            <span className="rb-settings-row__chevron">›</span>
          </button>
        </div>
      </div>

      <div className="rb-settings-group">
        <h3 className="rb-settings-group__title">通知</h3>
        <div className="rb-settings-list">
          <div className="rb-settings-row" style={{ cursor: "default" }}>
            <span className="rb-settings-row__left">
              <span className="rb-settings-row__icon">🔔</span>
              毎朝の記録リマインド
            </span>
            <button
              type="button"
              className={`rb-toggle ${reminder ? "rb-toggle--on" : ""}`}
              onClick={() => setReminder(!reminder)}
              aria-pressed={reminder}
              aria-label="リマインド通知"
            >
              <span className="rb-toggle__knob" />
            </button>
          </div>
          <div className="rb-settings-row" style={{ cursor: "default" }}>
            <span className="rb-settings-row__left">
              <span className="rb-settings-row__icon">📊</span>
              週間レポート
            </span>
            <button
              type="button"
              className={`rb-toggle ${weeklyReport ? "rb-toggle--on" : ""}`}
              onClick={() => setWeeklyReport(!weeklyReport)}
              aria-pressed={weeklyReport}
              aria-label="週間レポート"
            >
              <span className="rb-toggle__knob" />
            </button>
          </div>
        </div>
      </div>

      <div className="rb-settings-group">
        <h3 className="rb-settings-group__title">その他</h3>
        <div className="rb-settings-list">
          <button type="button" className="rb-settings-row">
            <span className="rb-settings-row__left">
              <span className="rb-settings-row__icon">💬</span>
              フィードバックを送る
            </span>
            <span className="rb-settings-row__chevron">›</span>
          </button>
          <button type="button" className="rb-settings-row">
            <span className="rb-settings-row__left">
              <span className="rb-settings-row__icon">📄</span>
              利用規約・プライバシー
            </span>
            <span className="rb-settings-row__chevron">›</span>
          </button>
          <button type="button" className="rb-settings-row">
            <span className="rb-settings-row__left">
              <span className="rb-settings-row__icon" style={{ background: "transparent", border: "none", boxShadow: "none" }}>
                🚪
              </span>
              <span style={{ color: "var(--rb-brown-light)" }}>ログアウト</span>
            </span>
          </button>
        </div>
      </div>

      </div>

      <p className="rb-settings-footer">
        Re:body · ガラス × テック デザイン
      </p>
      </div>
    </div>
  );
}
