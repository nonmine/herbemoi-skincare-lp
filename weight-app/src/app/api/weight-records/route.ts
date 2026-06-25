import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calcBmi } from "@/lib/bmi";
import { detectAndCreateCoachMessages } from "@/lib/coach";
import { EMPTY_RECORDS_RESPONSE, isDbConnectionError } from "@/lib/api-defaults";

const schema = z.object({
  weight: z.coerce.number().positive(),
  bodyFatPercentage: z.coerce.number().optional(),
  recordDate: z.string(),
  memo: z.string().optional(),
  sleepHours: z.coerce.number().optional(),
  mealMemo: z.string().optional(),
  exerciseMemo: z.string().optional(),
  condition: z.string().optional(),
});

export async function GET(req: Request) {
  const user = await requireUser();
  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized", records: [] }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    const records = await prisma.weightRecord.findMany({
      where: {
        userId: user.id,
        ...(from && to
          ? {
              recordDate: {
                gte: new Date(from),
                lte: new Date(to),
              },
            }
          : {}),
      },
      orderBy: { recordDate: "desc" },
    });

    return NextResponse.json({ records, dbAvailable: true });
  } catch (err) {
    console.error("[api/weight-records GET]", err);
    return NextResponse.json({
      ...EMPTY_RECORDS_RESPONSE,
      warning: isDbConnectionError(err)
        ? "database_unavailable"
        : "fetch_failed",
    });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    if (!user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const data = schema.parse(body);

    const profile = await prisma.user.findUnique({ where: { id: user.id } });
    const bmi = profile?.height ? calcBmi(data.weight, profile.height) : null;

    const record = await prisma.weightRecord.create({
      data: {
        userId: user.id,
        weight: data.weight,
        bodyFatPercentage: data.bodyFatPercentage,
        bmi,
        recordDate: new Date(data.recordDate),
        memo: data.memo,
        sleepHours: data.sleepHours,
        mealMemo: data.mealMemo,
        exerciseMemo: data.exerciseMemo,
        condition: data.condition,
      },
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { currentWeight: data.weight },
    });

    const premium = await import("@/lib/subscription").then((m) =>
      m.isPremiumUser(user.id)
    );
    if (premium) {
      await detectAndCreateCoachMessages(user.id);
    }

    return NextResponse.json(record);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "入力内容を確認してください" }, { status: 400 });
    }
    console.error("[api/weight-records POST]", err);
    return NextResponse.json({ error: "保存に失敗しました" }, { status: 500 });
  }
}
