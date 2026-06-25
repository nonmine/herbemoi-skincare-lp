"use client";

import { PremiumIcon } from "@/components/PremiumIcon";

const PREMIUM_FEATURES = [
  "AIチャットで体調・食事を相談",
  "体重推移の自動分析レポート",
  "専属コーチからのメッセージ",
  "週次・月次の詳細レポート",
  "広告なし・優先サポート",
];

export function SubscriptionScreen() {
  return (
    <div className="rb-page rb-page--premium">
      <section className="rb-premium-hero">
        <div className="rb-premium-hero__glow" aria-hidden />
        <div className="rb-premium-hero__icon-wrap">
          <PremiumIcon size={120} priority className="rb-premium-hero__icon" />
        </div>
        <h2 className="rb-premium-hero__brand">
          <span className="rb-premium-hero__re">Re:</span>
          <span className="rb-premium-hero__body">body</span>
        </h2>
        <p className="rb-premium-hero__tag">premium</p>
        <p className="rb-premium-hero__lead">
          やさしく続ける、あなただけのボディケア体験へ
        </p>
      </section>

      <div className="rb-premium-status rb-card">
        <span className="rb-label">現在のプラン</span>
        <p className="rb-premium-status__plan">無料プラン</p>
        <p className="rb-premium-status__hint">
          premium にアップグレードすると、下記の機能がすべて使えます
        </p>
      </div>

      <ul className="rb-premium-features">
        {PREMIUM_FEATURES.map((text) => (
          <li key={text} className="rb-premium-features__item">
            <span className="rb-premium-features__mark" aria-hidden>
              ✦
            </span>
            {text}
          </li>
        ))}
      </ul>

      <div className="rb-premium-plans">
        <article className="rb-premium-plan">
          <div className="rb-premium-plan__head">
            <PremiumIcon size={40} />
            <div>
              <h3 className="rb-premium-plan__name">月額</h3>
              <p className="rb-premium-plan__price">
                ¥500<span>/月</span>
              </p>
            </div>
          </div>
          <p className="rb-premium-plan__note">いつでも解約OK · 初月お試し可</p>
          <button type="button" className="rb-btn rb-btn--premium">
            月額で始める
          </button>
        </article>

        <article className="rb-premium-plan rb-premium-plan--featured">
          <span className="rb-premium-plan__badge">おすすめ</span>
          <div className="rb-premium-plan__head">
            <PremiumIcon size={40} />
            <div>
              <h3 className="rb-premium-plan__name">年額</h3>
              <p className="rb-premium-plan__price">
                ¥5,000<span>/年</span>
              </p>
            </div>
          </div>
          <p className="rb-premium-plan__save">月あたり約 ¥417（2ヶ月分お得）</p>
          <button type="button" className="rb-btn rb-btn--premium rb-btn--premium-solid">
            年額で始める
          </button>
        </article>
      </div>

      <p className="rb-premium-legal">
        サブスクリプションは自動更新です。解約は設定画面からいつでも可能です。
        決済は Stripe で安全に処理されます。
      </p>
    </div>
  );
}
