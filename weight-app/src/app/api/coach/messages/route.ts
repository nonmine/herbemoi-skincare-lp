import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isPremiumUser } from "@/lib/subscription";
import { detectAndCreateCoachMessages } from "@/lib/coach";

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
  const streak = await prisma.weightRecord.groupBy({
    by: ["recordDate"],
    where: { userId: user.id },
  });

  return NextResponse.json({
    todayMessage: today?.content ?? null,
    messages,
    streakDays: streak.length,
  });
}
