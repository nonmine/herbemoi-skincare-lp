# Supabase セットアップ手順

## 1. プロジェクト作成

1. [Supabase](https://supabase.com/) にログイン
2. **New project** でプロジェクトを作成（リージョンは日本に近い `Tokyo` 推奨）

## 2. 認証（Auth）設定

Dashboard → **Authentication** → **Providers**

| 項目 | 設定 |
|------|------|
| Email | 有効 |
| Confirm email | 開発中は **OFF** 推奨（すぐログイン可能） |
| Google | 使う場合は Client ID / Secret を設定 |

Dashboard → **Authentication** → **URL Configuration**

| 項目 | 値（ローカル） |
|------|----------------|
| Site URL | `http://localhost:3000` |
| Redirect URLs | `http://localhost:3000/auth/callback` |

## 3. API キーを `.env` にコピー

Dashboard → **Project Settings** → **API**

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

## 4. データベース接続（Prisma）

Dashboard → **Project Settings** → **Database** → **Connection string**

- **Transaction pooler** → `DATABASE_URL`（port 6543, `?pgbouncer=true`）
- **Direct connection** → `DIRECT_URL`（port 5432）

`.env` の例（**Dashboard の URI をコピーするのが確実**）:

| 用途 | ユーザー名 | ホスト |
|------|------------|--------|
| `DATABASE_URL`（アプリ・pooler 6543） | `postgres.[PROJECT-REF]` | Dashboard の **Transaction pooler** URI をそのままコピー（`aws-0` / `aws-1` はプロジェクトにより異なる） |
| `DIRECT_URL`（`db push` 用・5432） | `postgres.[PROJECT-REF]` | Dashboard の **Session pooler** URI（IPv4 環境）または Direct URI |

パスワードに `!` などが含まれる場合は URL エンコード（`!` → `%21`）。

### テーブル作成（どちらか）

**A. 接続が通る場合**

```bash
npx prisma db push
```

**B. `P1000` 認証エラーになる場合**

1. Dashboard → **Project Settings** → **Database** でパスワードをリセットし、接続 URI を再コピーして `.env` を更新
2. または **SQL Editor** で `supabase/initial_schema.sql` を開き、内容を貼り付けて **Run**（7 テーブル: User, WeightRecord, Subscription, AiChat, AiReport, CoachMessage, Notification）
3. その後 `npx prisma generate` を実行

## 5. Google ログイン（任意）

1. [Google Cloud Console](https://console.cloud.google.com/) で OAuth クライアント作成
2. 承認済みリダイレクト URI: `https://xxxx.supabase.co/auth/v1/callback`
3. Supabase の Google プロバイダーに Client ID / Secret を入力

## 6. 動作確認

```bash
npm run check:supabase
npm run dev
```

1. http://localhost:3000/register で新規登録
2. ログイン後 `/dashboard` に遷移すること
3. Supabase Dashboard → **Authentication** → **Users** にユーザーが表示されること
4. **Table Editor** に `User` テーブル（Prisma）が作成され行が入ること

## トラブルシューティング

`npm run check:supabase` で接続を確認してください。ログイン・会員登録は **Supabase Auth のみ** を使用します。

| 症状 | 対処 |
|------|------|
| 「Supabase に接続できません」 | ダッシュボードでプロジェクトを作成または復旧し、`.env` の URL・キー・DB 接続文字列を更新 |
| ログイン成功後にプロフィール保存失敗 | `DATABASE_URL` を再コピーし `npx prisma db push` |
| 環境変数変更後も動かない | `npm run dev` を再起動 |

## アーキテクチャ

```
[ブラウザ]
   ↓ Supabase Auth（メール / Google）
[Supabase Auth セッション Cookie]
   ↓
[Next.js API] ← requireUser() で Supabase ユーザー確認
   ↓
[Prisma] → Supabase PostgreSQL（プロフィール・体重記録など）
```

- **認証**: Supabase Auth（パスワードは Supabase が管理、アプリ DB には保存しない）
- **アプリデータ**: Prisma + PostgreSQL（Supabase 上の DB）
- **User.id**: Supabase Auth の UUID と同一
