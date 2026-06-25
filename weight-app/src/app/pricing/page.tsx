import Link from "next/link";
import { PublicHeader } from "@/components/PublicHeader";

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicHeader />
      <main className="mx-auto max-w-4xl px-4 py-12">
        <h1 className="text-center text-3xl font-bold">料金プラン</h1>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <article className="card">
            <h2 className="text-lg font-bold">無料</h2>
            <p className="mt-2 text-3xl font-bold">¥0</p>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              <li>体重・体脂肪の記録</li>
              <li>グラフ・目標設定</li>
              <li>基本通知（設定画面）</li>
            </ul>
            <Link href="/register" className="btn-secondary mt-6 block text-center">
              無料で始める
            </Link>
          </article>
          <article className="card border-brand-200 ring-2 ring-brand-100">
            <h2 className="text-lg font-bold text-brand-800">Re:body premium</h2>
            <p className="mt-2 text-3xl font-bold">
              ¥500<span className="text-base font-medium text-slate-500">/月</span>
            </p>
            <p className="text-sm text-slate-500">年額 ¥5,000（お得な年払い）</p>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              <li>AIチャット相談</li>
              <li>体重推移の分析</li>
              <li>週次・月次レポート</li>
              <li>専属コーチメッセージ</li>
            </ul>
            <Link href="/billing" className="btn-primary mt-6 block text-center">
              Premiumに登録（要ログイン）
            </Link>
          </article>
        </div>
      </main>
    </div>
  );
}
