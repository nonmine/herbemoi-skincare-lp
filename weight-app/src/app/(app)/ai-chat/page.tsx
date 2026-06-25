"use client";

import { useEffect, useRef, useState } from "react";
import { PremiumGate } from "@/components/PremiumGate";
import { AiDisclaimer } from "@/components/AiDisclaimer";
import { fetchJson } from "@/lib/fetch-json";

type Msg = { role: "user" | "ai"; text: string };

type SubState = {
  isPremium: boolean;
  aiConfigured?: boolean;
  aiDemoMode?: boolean;
  aiDevFree?: boolean;
};

export default function AiChatPage() {
  const [isPremium, setIsPremium] = useState(false);
  const [aiConfigured, setAiConfigured] = useState(true);
  const [aiDemoMode, setAiDemoMode] = useState(false);
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchJson<SubState>("/api/subscription").then((res) => {
      if (res.ok) {
        setIsPremium(res.data.isPremium === true || res.data.aiDevFree === true);
        setAiConfigured(res.data.aiConfigured !== false);
        setAiDemoMode(res.data.aiDemoMode === true);
      }
    });
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const text = input.trim();
    setInput("");
    setMsgs((m) => [...m, { role: "user", text }]);
    setLoading(true);

    const res = await fetchJson<{ reply?: string; source?: string }>("/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text }),
    });

    setLoading(false);
    if (!res.ok) {
      setMsgs((m) => [...m, { role: "ai", text: res.error || "エラーが発生しました" }]);
      return;
    }
    setMsgs((m) => [...m, { role: "ai", text: res.data.reply ?? "（応答なし）" }]);
  }

  return (
    <PremiumGate isPremium={isPremium}>
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold">AIチャット</h1>

        {aiDemoMode && (
          <p className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
            デモモードで動作中です（外部 API 不使用）。DeepSeek にチャージすると本格的な AI 応答に切り替わります。
          </p>
        )}

        {!aiConfigured && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            DEEPSEEK_API_KEY が未設定です。.env に追加して dev サーバーを再起動してください。
          </p>
        )}

        <div className="card flex max-h-[min(52dvh,480px)] min-h-[240px] flex-col overflow-hidden p-0">
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {msgs.length === 0 && (
            <p className="text-sm text-slate-500">
              例: 「最近体重が減らない理由を教えて」「今週の体重変化を分析して」
            </p>
          )}
          {msgs.map((m, i) => (
            <div
              key={i}
              className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm ${
                m.role === "user" ? "ml-auto bg-brand-600 text-white" : "bg-slate-100"
              }`}
            >
              {m.text}
            </div>
          ))}
          {loading && <p className="text-sm text-slate-400">考え中…</p>}
          <div ref={bottomRef} />
          </div>
        </div>
        <form onSubmit={send} className="flex gap-2">
          <input
            className="input flex-1"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="相談内容を入力"
            disabled={!aiConfigured}
          />
          <button type="submit" className="btn-primary" disabled={loading || !aiConfigured}>
            送信
          </button>
        </form>
        <AiDisclaimer />
      </div>
    </PremiumGate>
  );
}
