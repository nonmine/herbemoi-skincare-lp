"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AiDisclaimer } from "@/components/AiDisclaimer";
import { fetchJson } from "@/lib/fetch-json";

type ChatMsg = { role: "user" | "coach"; text: string; isUpsell?: boolean };

type SubState = {
  isPremium?: boolean;
  featuresUnlocked?: boolean;
  aiConfigured?: boolean;
  aiDemoMode?: boolean;
  aiDevFree?: boolean;
};

const PREMIUM_UPSELL =
  "AIコーチの返答は Premium プラン限定です。体重・食事・運動・継続のアドバイスを受けるには、Premium にご登録ください。";

const EXAMPLE_PROMPTS = [
  "最近体重が減らないのはなぜ？",
  "外食が多い週の食事の工夫は？",
  "続けるコツを教えて",
];

export function CoachChatPanel({
  embedded = false,
  showDisclaimer = true,
}: {
  embedded?: boolean;
  showDisclaimer?: boolean;
}) {
  const [canUseCoach, setCanUseCoach] = useState(false);
  const [subReady, setSubReady] = useState(false);
  const [aiConfigured, setAiConfigured] = useState(true);
  const [aiDemoMode, setAiDemoMode] = useState(false);
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [loading, setLoading] = useState(false);
  const messagesRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLFormElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchJson<SubState>("/api/subscription")
      .then((res) => {
        if (res.ok) {
          const premium =
            res.data.featuresUnlocked === true ||
            res.data.isPremium === true ||
            res.data.aiDevFree === true;
          const demo = res.data.aiDemoMode === true;
          setCanUseCoach(premium || demo);
          setAiConfigured(res.data.aiConfigured !== false || demo);
          setAiDemoMode(demo);
        }
      })
      .finally(() => setSubReady(true));
  }, []);

  useEffect(() => {
    const el = messagesRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [msgs, loading]);

  function focusComposer() {
    window.requestAnimationFrame(() => {
      composerRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || loading || !subReady) return;

    const text = input.trim();
    setInput("");
    setMsgs((m) => [...m, { role: "user", text }]);

    if (!canUseCoach) {
      setMsgs((m) => [...m, { role: "coach", text: PREMIUM_UPSELL, isUpsell: true }]);
      return;
    }

    setLoading(true);
    const res = await fetchJson<{ reply?: string }>("/api/coach/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text }),
    });
    setLoading(false);

    if (!res.ok) {
      const isPremiumError = res.status === 403;
      setMsgs((m) => [
        ...m,
        {
          role: "coach",
          text: res.error || "エラーが発生しました",
          isUpsell: isPremiumError,
        },
      ]);
      return;
    }

    setMsgs((m) => [...m, { role: "coach", text: res.data.reply ?? "（応答なし）" }]);
  }

  function applyExample(prompt: string) {
    setInput(prompt);
  }

  const chatMaxHeightStyle = embedded
    ? ({ maxHeight: "min(40dvh, 360px)" } as const)
    : undefined;
  const inputDisabled = !subReady || (canUseCoach && !aiConfigured && !aiDemoMode);
  const sendDisabled = loading || inputDisabled;

  return (
    <div className={`rb-coach-panel ${embedded ? "space-y-3" : "space-y-4"}`}>
      {!embedded && !canUseCoach && (
        <div className="rounded-xl border border-pink-200/80 bg-gradient-to-br from-pink-50/90 to-white p-4">
          <p className="text-sm font-medium text-slate-800">Premium で AIコーチが使えます</p>
          <p className="mt-1 text-sm text-slate-600">
            画面の閲覧と入力は無料で可能です。コーチからの返答を受けるには Premium への登録が必要です。
          </p>
          <Link href="/billing" className="btn-primary mt-3 inline-flex text-sm">
            Premium に登録する
          </Link>
        </div>
      )}

      {embedded && !canUseCoach && (
        <p className="text-sm text-slate-600">
          入力は無料です。コーチからの返答は{" "}
          <Link href="/billing" className="font-medium text-brand-700 hover:underline">
            Premium
          </Link>{" "}
          限定です。
        </p>
      )}

      {aiDemoMode && (
        <p className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
          デモモードで動作中です（外部 API 不使用）。キーワードに合わせたサンプル応答を返します。
        </p>
      )}

      {canUseCoach && !aiDemoMode && !aiConfigured && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          DEEPSEEK_API_KEY が未設定です。.env に追加して dev サーバーを再起動してください。
        </p>
      )}

      <div
        className={`rb-coach-card flex min-h-[240px] flex-col overflow-hidden p-0 ${
          embedded ? "rounded-xl border border-brand-100 bg-white" : "card"
        }`}
      >
        <div
          ref={messagesRef}
          className={`rb-coach-messages flex-1 space-y-3 overflow-y-auto overscroll-y-contain p-4${
            embedded ? "" : " rb-coach-messages--page"
          }`}
          style={chatMaxHeightStyle}
        >
          {msgs.length === 0 && (
            <div className="space-y-3">
              <p className="text-sm text-slate-500">
                体重の悩み、食事、運動、続けるコツなど、なんでも相談してください。
              </p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLE_PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 hover:border-brand-300 hover:text-brand-700"
                    onClick={() => applyExample(p)}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}
          {msgs.map((m, i) => (
            <div
              key={i}
              className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                m.role === "user"
                  ? "ml-auto bg-brand-600 text-white"
                  : m.isUpsell
                    ? "border border-pink-200 bg-pink-50 text-slate-800"
                    : "bg-slate-100 text-slate-800"
              }`}
            >
              {m.text}
              {m.isUpsell && (
                <Link
                  href="/billing"
                  className="mt-2 block font-medium text-brand-700 underline-offset-2 hover:underline"
                >
                  Premium に登録する →
                </Link>
              )}
            </div>
          ))}
          {loading && <p className="text-sm text-slate-400">コーチが考え中…</p>}
          <div ref={bottomRef} />
        </div>

        <form
          ref={composerRef}
          onSubmit={send}
          className="rb-coach-composer flex gap-2 border-t border-slate-100 p-3"
        >
          <input
            className="input rb-coach-input flex-1 text-base sm:text-sm"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="相談内容を入力（例: 運動を続けるコツは？）"
            disabled={inputDisabled}
            aria-label="コーチへの相談内容"
            onFocus={focusComposer}
            enterKeyHint="send"
            autoComplete="off"
          />
          <button type="submit" className="btn-primary shrink-0" disabled={sendDisabled}>
            {!subReady ? "…" : "送信"}
          </button>
        </form>
      </div>

      {showDisclaimer && <AiDisclaimer />}
    </div>
  );
}
