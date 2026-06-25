import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isPremiumUser } from "@/lib/subscription";
import { generateTextWithMeta, AiServiceError, MEDICAL_DISCLAIMER, COACH_TONES } from "@/lib/openai";

const schema = z.object({ message: z.string().min(1).max(2000) });

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    if (!user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const premium = await isPremiumUser(user.id);
    if (!premium) {
      return NextResponse.json(
        { error: "AIチャットは Premium プラン限定です。/billing から登録するか、開発中は .env に ALLOW_AI_WITHOUT_PREMIUM=true を設定してください。", code: "PREMIUM_REQUIRED" },
        { status: 403 }
      );
    }

    const { message } = schema.parse(await req.json());
    const profile = await prisma.user.findUnique({
      where: { id: user.id },
      include: { weightRecords: { orderBy: { recordDate: "desc" }, take: 30 } },
    });

    const history = profile?.weightRecords
      .map((r) => `${r.recordDate.toISOString().slice(0, 10)}: ${r.weight}kg`)
      .join("\n");

    const tone = COACH_TONES[profile?.coachTone || "gentle"] || COACH_TONES.gentle;
    const system = `${tone} 体重管理の専属コーチとして回答。過度な減量・極端な食事制限は推奨しない。${MEDICAL_DISCLAIMER}`;

    const context = `ユーザー: ${profile?.name}
身長: ${profile?.height}cm / 現在: ${profile?.currentWeight}kg / 目標: ${profile?.targetWeight}kg
直近の記録:\n${history || "なし"}`;

    const fallback =
      "ご質問ありがとうございます。継続的な記録と、無理のない食事・運動のバランスが大切です。";

    const { text: aiResponse, source } = await generateTextWithMeta(
      system,
      `${context}\n\n質問: ${message}`,
      fallback
    );

    await prisma.aiChat.create({
      data: { userId: user.id, message, aiResponse },
    });

    return NextResponse.json({
      reply: aiResponse,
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
    console.error("[api/ai/chat POST]", err);
    return NextResponse.json({ error: "AIチャットの処理に失敗しました" }, { status: 500 });
  }
}
