import Link from "next/link";
import { PublicHeader } from "@/components/PublicHeader";

export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-b from-white via-emerald-50/80 to-emerald-100/60">
      <div
        className="pointer-events-none absolute -left-24 top-32 h-72 w-72 rounded-full bg-emerald-200/40 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-16 top-64 h-80 w-80 rounded-full bg-teal-200/30 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute bottom-40 left-1/3 h-64 w-64 rounded-full bg-emerald-100/50 blur-3xl"
        aria-hidden
      />

      <PublicHeader />

      <section className="relative mx-auto max-w-5xl px-4 py-16 text-center md:py-28">
        <p className="inline-block rounded-full border border-emerald-200/80 bg-white/70 px-4 py-1.5 text-sm font-semibold tracking-wide text-emerald-700 shadow-sm backdrop-blur-sm">
          ✨ 体重管理を、やさしく続ける
        </p>
        <h1 className="mt-6 text-3xl font-bold leading-tight text-emerald-950 md:text-5xl">
          あなた専属の
          <span className="bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent">
            AIコーチ
          </span>
          と、
          <br className="hidden md:block" />
          続けられる健康習慣を。
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-emerald-900/70">
          記録・分析・アドバイスまで、
          <br className="hidden md:block" />
          一つのアプリで完結。
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link
            href="/register"
            className="btn-primary rounded-full px-8 py-3.5 text-base shadow-lg shadow-emerald-500/25 transition hover:-translate-y-0.5 hover:bg-emerald-600 hover:shadow-emerald-500/35"
          >
            無料登録
          </Link>
          <Link
            href="/pricing"
            className="btn-secondary rounded-full border-emerald-200/80 bg-white/90 px-8 py-3.5 text-base text-emerald-800 shadow-md backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-white hover:shadow-lg"
          >
            料金を見る
          </Link>
        </div>
        <p className="mt-8 text-xs leading-relaxed text-emerald-800/50">
          本サービスは医療行為を目的としません。体調に不安がある場合は専門家にご相談ください。
        </p>
      </section>

      <section className="relative border-t border-emerald-100/80 bg-white/50 py-16 backdrop-blur-sm">
        <div className="mx-auto grid max-w-5xl gap-6 px-4 md:grid-cols-3">
          {[
            { t: "記録", d: "体重・体脂肪・BMI・食事・運動・睡眠を日々記録" },
            { t: "可視化", d: "週・月・年のグラフで変化を把握" },
            { t: "AIサポート", d: "有料プランでチャット・分析・コーチメッセージ" },
          ].map((f) => (
            <div
              key={f.t}
              className="card rounded-3xl border-emerald-100/80 bg-white/90 p-6 text-left shadow-md shadow-emerald-900/5 transition hover:-translate-y-1 hover:shadow-lg hover:shadow-emerald-900/10"
            >
              <h3 className="font-bold text-emerald-800">{f.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-emerald-900/65">{f.d}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
