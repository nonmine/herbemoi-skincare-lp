import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthUser, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calcBmi } from "@/lib/bmi";

const schema = z.object({
  name: z.string().min(1).optional(),
  age: z.coerce.number().optional(),
  gender: z.string().optional(),
  height: z.coerce.number().optional(),
  currentWeight: z.coerce.number().optional(),
  targetWeight: z.coerce.number().optional(),
  targetDeadline: z.string().optional(),
  activityLevel: z.string().optional(),
  dietPurpose: z.string().optional(),
});

export async function POST(req: Request) {
  const auth = await getAuthUser();
  if (!auth) {
    return NextResponse.json({ error: "ログインが必要です" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const data = schema.parse(body);

    const bmi =
      data.currentWeight && data.height
        ? calcBmi(data.currentWeight, data.height)
        : undefined;

    const user = await prisma.user.upsert({
      where: { id: auth.id },
      create: {
        id: auth.id,
        email: auth.email,
        name: data.name ?? auth.name,
        age: data.age,
        gender: data.gender,
        height: data.height,
        currentWeight: data.currentWeight,
        targetWeight: data.targetWeight,
        targetDeadline: data.targetDeadline ? new Date(data.targetDeadline) : undefined,
        activityLevel: data.activityLevel,
        dietPurpose: data.dietPurpose,
      },
      update: {
        name: data.name,
        age: data.age,
        gender: data.gender,
        height: data.height,
        currentWeight: data.currentWeight,
        targetWeight: data.targetWeight,
        targetDeadline: data.targetDeadline ? new Date(data.targetDeadline) : undefined,
        activityLevel: data.activityLevel,
        dietPurpose: data.dietPurpose,
      },
    });

    await prisma.subscription.upsert({
      where: { userId: auth.id },
      create: { userId: auth.id, status: "inactive" },
      update: {},
    });

    if (data.currentWeight) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const existing = await prisma.weightRecord.findFirst({
        where: { userId: auth.id, recordDate: { gte: today } },
      });
      if (!existing) {
        await prisma.weightRecord.create({
          data: {
            userId: auth.id,
            weight: data.currentWeight,
            bmi: bmi ?? null,
            recordDate: new Date(),
            memo: "初回登録時の体重",
          },
        });
      }
    }

    return NextResponse.json({ ok: true, database: true, user });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: "入力内容を確認してください" }, { status: 400 });
    }
    console.error("[api/user/bootstrap]", e);
    return NextResponse.json({
      ok: true,
      database: false,
      warning: "データベースに接続できないため、プロフィールは後で保存されます。",
    });
  }
}

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const profile = await prisma.user.findUnique({ where: { id: user.id } });
  return NextResponse.json(profile);
}
