# FitLog — 体重管理 Webアプリ

Next.js 14 + **Supabase Auth** + **Supabase PostgreSQL (Prisma)** の体重管理アプリです。

## 技術スタック

| 層 | 技術 |
|----|------|
| フロント | React, Next.js App Router, Tailwind CSS, Chart.js |
| 認証 | **Supabase Auth**（メール・Google OAuth） |
| DB | **Supabase PostgreSQL** + Prisma ORM |
| 決済 | Stripe |
| AI | DeepSeek API（OpenAI互換） |

## クイックスタート

### 1. Supabase プロジェクトを用意

詳細は **[supabase/SETUP.md](./supabase/SETUP.md)** を参照してください。

### 2. 環境変数

```bash
copy .env.example .env
```

`.env` に Supabase の URL・anon key・DB 接続文字列を設定します。

### 3. インストール & DB

```bash
cd weight-app
npm install
npx prisma db push
npm run dev
```

http://localhost:3000

## 主なパス

| URL | 説明 |
|-----|------|
| `/` | LP |
| `/register` | 新規登録（Supabase signUp） |
| `/login` | ログイン |
| `/auth/callback` | OAuth コールバック |
| `/dashboard` | ダッシュボード（要ログイン） |

## 認証の仕組み（変更点）

以前の **NextAuth + SQLite** から、次の構成に移行しています。

- ログイン・登録 → `supabase.auth.signInWithPassword` / `signUp`
- セッション → Supabase SSR クッキー + Middleware
- プロフィール・体重データ → Prisma（`User.id` = Supabase Auth UUID）

## Stripe サブスクリプション（Premium）

月額・年額の継続課金は **Stripe Checkout（ホスト型）** + **カスタマーポータル** + **Webhook** で連携しています。

1. [stripe/SETUP.md](./stripe/SETUP.md) の手順で商品・価格・Webhook を設定
2. `.env` に `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` / `STRIPE_PRICE_MONTHLY` / `STRIPE_PRICE_YEARLY` を設定
3. ログイン後 `/billing` から登録

ローカル Webhook:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

## 管理者

`.env` の `ADMIN_EMAILS` に登録したメールでログインすると `/admin` が利用できます。

## 注意

- 本アプリは医療行為を目的としません。
- 本番では Supabase の RLS ポリシー追加を推奨します（現在は API 側でユーザー ID を検証）。
