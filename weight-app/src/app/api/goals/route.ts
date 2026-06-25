import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { computeGoalProgress } from "@/lib/goals";
import { EMPTY_GOALS_RESPONSE } from "@/lib/api-defaults";

const schema = z.object({
  targetWeight: z.coerce.number().positive(),
  targetDeadline: z.string().optional(),
  weeklyTargetKg: z.coerce.number().optional(),
  goalType: z.enum(["lose", "maintain", "gain"]).optional(),
});

export async function GET() {
  const user = await requireUser();
  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized", ...EMPTY_GOALS_RESPONSE }, { status: 401 });
  }

  try {
    const profile = await prisma.user.findUnique({
      where: { id: user.id },
      include: { weightRecords: { orderBy: { recordDate: "asc" }, take: 1 } },
    });

    if (!profile) {
      return NextResponse.json({
        profile: null,
        progress: null,
        dbAvailable: true,
      });
    }

    const startWeight =
      profile.weightRecords[0]?.weight ?? profile.currentWeight ?? 0;
    const current = profile.currentWeight ?? startWeight;
    const target = profile.targetWeight ?? current;

    const progress =
      profile.targetWeight != null
        ? computeGoalProgress(
            current,
            profile.targetWeight,
            startWeight,
            profile.targetDeadline,
            null
          )
        : null;

    return NextResponse.json({
      profile: {
        targetWeight: profile.targetWeight,
        targetDeadline: profile.targetDeadline,
        currentWeight: profile.currentWeight,
        height: profile.height,
      },
      progress,
      dbAvailable: true,
    });
  } catch (err) {
    console.error("[api/goals GET]", err);
    return NextResponse.json({
      ...EMPTY_GOALS_RESPONSE,
      warning: "database_unavailable",
    });
  }
}

export async function PUT(req: Request) {
  try {
    const user = await requireUser();
    if (!user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const data = schema.parse(body);

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        targetWeight: data.targetWeight,
        targetDeadline: data.targetDeadline ? new Date(data.targetDeadline) : null,
      },
    });

    return NextResponse.json(updated);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "入力内容を確認してください" }, { status: 400 });
    }
    console.error("[api/goals PUT]", err);
    return NextResponse.json({ error: "目標の保存に失敗しました" }, { status: 500 });
  }
}
