import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isPremiumUser } from "@/lib/subscription";

const schema = z.object({
  name: z.string().optional(),
  age: z.coerce.number().optional(),
  gender: z.string().optional(),
  height: z.coerce.number().optional(),
  activityLevel: z.string().optional(),
  dietPurpose: z.string().optional(),
  coachTone: z.enum(["gentle", "strict"]).optional(),
});

export async function GET() {
  const user = await requireUser();
  if (!user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const profile = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      name: true,
      email: true,
      isAdmin: true,
      age: true,
      gender: true,
      height: true,
      currentWeight: true,
      targetWeight: true,
      targetDeadline: true,
      activityLevel: true,
      dietPurpose: true,
      coachTone: true,
    },
  });

  return NextResponse.json({
    ...profile,
    isAdmin: user.isAdmin || profile?.isAdmin,
  });
}

export async function PATCH(req: Request) {
  const user = await requireUser();
  if (!user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const data = schema.parse(await req.json());

  if (data.coachTone !== undefined) {
    const premium = await isPremiumUser(user.id);
    if (!premium) {
      return NextResponse.json(
        { error: "コーチ設定は Premium プラン限定です", code: "PREMIUM_REQUIRED" },
        { status: 403 }
      );
    }
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data,
  });

  return NextResponse.json(updated);
}
