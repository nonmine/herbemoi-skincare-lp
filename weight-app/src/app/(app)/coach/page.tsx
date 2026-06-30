"use client";

import { PremiumIcon } from "@/components/PremiumIcon";
import { CoachChatPanel } from "@/components/CoachChatPanel";
import { AiDisclaimer } from "@/components/AiDisclaimer";

export default function CoachPage() {
  return (
    <div className="rb-coach-page mx-auto flex max-w-2xl flex-col gap-4">
      <div className="flex items-start gap-3">
        <PremiumIcon size={32} />
        <div>
          <h1 className="text-2xl font-bold">AIコーチ</h1>
          <p className="mt-1 text-sm text-slate-600">
            体重管理・食事・運動・継続について相談できます。返答は Premium 限定です。
          </p>
        </div>
      </div>

      <AiDisclaimer />

      <CoachChatPanel showDisclaimer={false} />

      <p className="text-center text-xs text-slate-500">
        AI は DeepSeek を使用しています。記録データを踏まえてアドバイスします。
      </p>
    </div>
  );
}
