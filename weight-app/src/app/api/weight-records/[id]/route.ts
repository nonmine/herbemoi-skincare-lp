import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calcBmi } from "@/lib/bmi";

const schema = z.object({
  weight: z.coerce.number().positive().optional(),
  bodyFatPercentage: z.coerce.number().optional().nullable(),
  recordDate: z.string().optional(),
  memo: z.string().optional().nullable(),
  sleepHours: z.coerce.number().optional().nullable(),
  mealMemo: z.string().optional().nullable(),
  exerciseMemo: z.string().optional().nullable(),
  condition: z.string().optional().nullable(),
});

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const user = await requireUser();
  if (!user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const existing = await prisma.weightRecord.findFirst({
    where: { id: params.id, userId: user.id },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const data = schema.parse(body);
  const profile = await prisma.user.findUnique({ where: { id: user.id } });
  const weight = data.weight ?? existing.weight;
  const bmi = profile?.height ? calcBmi(weight, profile.height) : existing.bmi;

  const record = await prisma.weightRecord.update({
    where: { id: params.id },
    data: {
      ...data,
      recordDate: data.recordDate ? new Date(data.recordDate) : undefined,
      bmi,
    },
  });

  return NextResponse.json(record);
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const user = await requireUser();
  if (!user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const existing = await prisma.weightRecord.findFirst({
    where: { id: params.id, userId: user.id },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.weightRecord.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
