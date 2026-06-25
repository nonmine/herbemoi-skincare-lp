import Link from "next/link";
import { PublicHeader } from "@/components/PublicHeader";

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <PublicHeader />

      <section className="mx-auto max-w-5xl px-4 py-16 text-center md:py-24">
        <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">
          体重管理を、続けやすく
        </p>
        <h1 className="mt-4 text-3xl font-bold leading-tight text-slate-900 md:text-5xl">
          記録・グラフ・目標設定に加え、
          <br className="hidden md:block" />
          AIコーチが伴走するWebアプリ
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-slate-600">
          体重・体脂肪・食事・運動・睡眠をブラウザから記録。無料プランで基本機能を利用でき、PremiumではOpenAIによる分析・チャット・専属コーチメッセージが使えます。
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link href="/register" className="btn-primary px-8 py-3 text-base">
            無料登録
          </Link>
          <Link href="/pricing" className="btn-secondary px-8 py-3 text-base">
            料金を見る
          </Link>
        </div>
        <p className="mt-6 text-xs text-slate-500">
          本サービスは医療行為を目的としません。体調に不安がある場合は専門家にご相談ください。
        </p>
      </section>

      <section className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto grid max-w-5xl gap-8 px-4 md:grid-cols-3">
          {[
            { t: "記録", d: "体重・体脂肪・BMI・食事・運動・睡眠を日々記録" },
            { t: "可視化", d: "週・月・年のグラフで変化を把握" },
            { t: "AIサポート", d: "有料プランでチャット・分析・コーチメッセージ" },
          ].map((f) => (
            <div key={f.t} className="card text-left">
              <h3 className="font-bold text-brand-800">{f.t}</h3>
              <p className="mt-2 text-sm text-slate-600">{f.d}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
