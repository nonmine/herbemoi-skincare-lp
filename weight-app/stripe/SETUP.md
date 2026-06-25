# Stripe サブスクリプション設定（Re:body）

[Stripe Checkout（ホスト型）](https://docs.stripe.com/billing/subscriptions/build-subscriptions?platform=web&ui=stripe-hosted) で月額・年額の Premium プランを販売します。

アプリの表示価格（UI）: **月額 ¥500 / 年額 ¥5,000**  
実際の請求額は Stripe ダッシュボードで作成した Price の金額になります（UI と揃えて作成してください）。

## 1. ダッシュボードで商品と価格を作る

1. [Stripe ダッシュボード（テスト）](https://dashboard.stripe.com/test/products) → **商品を追加**
2. 商品名: `Re:body Premium` など
3. **価格を追加**（2つ）:
   - **月額**: ¥500 / 月、繰り返し = 毎月
   - **年額**: ¥5,000 / 年、繰り返し = 毎年
4. 各価格の **Price ID**（`price_...`）をコピー

## 2. API キーを `.env` に設定

```env
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
STRIPE_PRICE_MONTHLY="price_..."
STRIPE_PRICE_YEARLY="price_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
```

公開鍵は将来 Embedded Checkout 用。ホスト型 Checkout だけなら必須ではありません。

## 3. カスタマーポータル

[請求 → カスタマーポータル（テスト）](https://dashboard.stripe.com/test/settings/billing/portal)

- 支払い方法の更新を有効化
- サブスクリプションのキャンセル（即時 / 期間終了時）を必要に応じて有効化

アプリの **課金** 画面から `/api/stripe/portal` 経由でポータルへ遷移します。

## 4. Webhook（ローカル開発）

[Stripe CLI](https://docs.stripe.com/stripe-cli) をインストールし、ログイン後:

```bash
npm run stripe:listen
# または
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

表示される `whsec_...` を `STRIPE_WEBHOOK_SECRET` に貼り付け、**dev サーバーを再起動**します。

本番では Dashboard → **開発者 → Webhook** でエンドポイントを追加:

- URL: `https://あなたのドメイン/api/stripe/webhook`
- イベント（最低限）:
  - `checkout.session.completed`
  - `customer.subscription.created`
  - `customer.subscription.updated`
  - `customer.subscription.deleted`
  - `invoice.paid`
  - `invoice.payment_failed`

## 5. 動作確認

1. `npm run dev` でアプリ起動
2. ログイン → **課金**（`/billing`）
3. 月額 or 年額 → Stripe Checkout（テストカード `4242 4242 4242 4242`）
4. 成功後 `/billing/success` → ダッシュボード
5. AI チャット等 Premium 機能が使えること、Webhook のイベントが Dashboard に届くことを確認

## プレミアム判定

DB の `Subscription.status` が `active` または `trialing` のとき Premium です。  
決済失敗時は `invoice.payment_failed` で `past_due` になり、Premium は解除されます。
