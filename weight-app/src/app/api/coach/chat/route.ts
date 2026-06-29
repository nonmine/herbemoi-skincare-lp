import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isPremiumUser } from "@/lib/subscription";
import { isDemoMode, generateCoachDemoResponse } from "@/lib/coach-demo";
import {
  generateTextWithMeta,
  AiServiceError,
  MEDICAL_DISCLAIMER,
  COACH_TONES,
} from "@/lib/openai";

const schema = z.object({ message: z.string().min(1).max(2000) });

const COACH_SYSTEM_BASE = `あなたは体重管理アプリの専属AIコーチです。ユーザーの記録を踏まえ、次のテーマについて実用的で前向きなアドバイスを日本語で返してください。
- 体重管理（記録の習慣、目標への進め方、減量ペース）
- 食事（バランス、外食・間食への対処）
- 運動（無理のない量、日常への組み込み方）
- 継続（モチベーション維持、停滞期の乗り越え方）

疾病の診断・治療の指示・薬の推奨は行わない。極端な食事制限や過度な減量は推奨しない。
${MEDICAL_DISCLAIMER}`;

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    if (!user?.id) {
      return NextResponse.json({ error: "ログインが必要です" }, { status: 401 });
    }

    const { message } = schema.parse(await req.json());

    const profile = await prisma.user.findUnique({
      where: { id: user.id },
      include: { weightRecords: { orderBy: { recordDate: "desc" }, take: 14 } },
    });

    if (isDemoMode()) {
      const reply = generateCoachDemoResponse(message, {
        name: profile?.name,
        currentWeight: profile?.currentWeight,
        targetWeight: profile?.targetWeight,
        recordCount: profile?.weightRecords.length ?? 0,
      });

      try {
        await prisma.aiChat.create({
          data: { userId: user.id, message, aiResponse: reply },
        });
      } catch {
        // デモ時は DB 保存失敗でも返答は返す
      }

      return NextResponse.json({
        reply,
        source: "demo",
        disclaimer: MEDICAL_DISCLAIMER,
      });
    }

    const premium = await isPremiumUser(user.id);
    if (!premium) {
      return NextResponse.json(
        {
          error: "AIコーチの返答は Premium プラン限定です。",
          code: "PREMIUM_REQUIRED",
        },
        { status: 403 }
      );
    }

    const history = profile?.weightRecords
      .map((r) => {
        const date = r.recordDate.toISOString().slice(0, 10);
        const extras = [r.mealMemo, r.exerciseMemo].filter(Boolean).join(" / ");
        return extras ? `${date}: ${r.weight}kg（${extras}）` : `${date}: ${r.weight}kg`;
      })
      .join("\n");

    const tone = COACH_TONES[profile?.coachTone || "gentle"] || COACH_TONES.gentle;
    const system = `${tone}\n${COACH_SYSTEM_BASE}`;

    const context = `ユーザー: ${profile?.name ?? "あなた"}
身長: ${profile?.height ?? "—"}cm / 現在: ${profile?.currentWeight ?? "—"}kg / 目標: ${profile?.targetWeight ?? "—"}kg
直近の体重記録:
${history || "（まだ記録がありません）"}`;

    const fallback =
      "ご質問ありがとうございます。記録を続けながら、食事・運動・休息のバランスを意識して、無理のないペースで目標に向かいましょう。";

    const { text: reply, source } = await generateTextWithMeta(
      system,
      `${context}\n\n相談内容: ${message}`,
      fallback
    );

    await prisma.aiChat.create({
      data: { userId: user.id, message, aiResponse: reply },
    });

    return NextResponse.json({
      reply,
      source,
      disclaimer: MEDICAL_DISCLAIMER,
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "入力内容を確認してください" }, { status: 400 });
    }
    if (err instanceof AiServiceError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    console.error("[api/coach/chat POST]", err);
    return NextResponse.json({ error: "AIコーチの応答に失敗しました" }, { status: 500 });
  }
}
