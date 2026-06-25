"use client";

import { useEffect, useState } from "react";
import { PremiumGate } from "@/components/PremiumGate";
import { AiDisclaimer } from "@/components/AiDisclaimer";

export default function CoachPage() {
  const [isPremium, setIsPremium] = useState(false);
  const [todayMessage, setTodayMessage] = useState<string | null>(null);
  const [messages, setMessages] = useState<{ type: string; content: string; createdAt: string }[]>([]);
  const [tone, setTone] = useState("gentle");

  useEffect(() => {
    fetch("/api/subscription")
      .then((r) => r.json())
      .then((d) => setIsPremium(d.isPremium));
    fetch("/api/user/profile")
      .then((r) => r.json())
      .then((p) => setTone(p.coachTone || "gentle"));
  }, []);

  useEffect(() => {
    if (!isPremium) return;
    fetch("/api/coach/messages")
      .then((r) => r.json())
      .then((d) => {
        setTodayMessage(d.todayMessage);
        setMessages(d.messages || []);
      });
  }, [isPremium]);

  async function saveTone(t: string) {
    setTone(t);
    await fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ coachTone: t }),
    });
  }

  return (
    <PremiumGate isPremium={isPremium}>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">専属コーチ</h1>
        <div className="card">
          <p className="text-xs font-semibold text-brand-700">今日のメッセージ</p>
          <p className="mt-2 text-lg">{todayMessage || "メッセージを準備中です…"}</p>
        </div>
        <div className="card">
          <p className="label">コーチのトーン（MVP: 2種類）</p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              className={`rounded-lg px-4 py-2 text-sm ${tone === "gentle" ? "bg-brand-600 text-white" : "border"}`}
              onClick={() => saveTone("gentle")}
            >
              優しく励ます
            </button>
            <button
              type="button"
              className={`rounded-lg px-4 py-2 text-sm ${tone === "strict" ? "bg-brand-600 text-white" : "border"}`}
              onClick={() => saveTone("strict")}
            >
              論理的・厳しめ
            </button>
          </div>
        </div>
        <ul className="space-y-2">
          {messages.map((m, i) => (
            <li key={i} className="card text-sm">
              <span className="text-xs text-slate-400">{m.type}</span>
              <p className="mt-1">{m.content}</p>
            </li>
          ))}
        </ul>
        <AiDisclaimer />
      </div>
    </PremiumGate>
  );
}
