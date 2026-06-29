import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isPremiumUser } from "@/lib/subscription";
import { detectAndCreateCoachMessages, generateCoachMessage } from "@/lib/coach";

const postSchema = z.object({ action: z.literal("refresh_daily") });

export async function GET() {
  const user = await requireUser();
  if (!user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const premium = await isPremiumUser(user.id);
  if (!premium) {
    return NextResponse.json({ error: "有料プラン限定", code: "PREMIUM_REQUIRED" }, { status: 403 });
  }

  await detectAndCreateCoachMessages(user.id);

  const messages = await prisma.coachMessage.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  const today = messages.find((m) => m.type === "daily");

  return NextResponse.json({
    todayMessage: today?.content ?? null,
    messages,
  });
}

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const premium = await isPremiumUser(user.id);
  if (!premium) {
    return NextResponse.json({ error: "有料プラン限定", code: "PREMIUM_REQUIRED" }, { status: 403 });
  }

  try {
    const body = postSchema.parse(await req.json());

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    await prisma.coachMessage.deleteMany({
      where: { userId: user.id, type: "daily", createdAt: { gte: todayStart } },
    });

    const content = await generateCoachMessage(user.id, "daily");
    const message = await prisma.coachMessage.create({
      data: { userId: user.id, type: "daily", content },
    });

    return NextResponse.json({ ok: true, todayMessage: message.content });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: "入力内容を確認してください" }, { status: 400 });
    }
    console.error("[api/coach/messages POST]", e);
    return NextResponse.json({ error: "コーチへの相談に失敗しました" }, { status: 500 });
  }
}
