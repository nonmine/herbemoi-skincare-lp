import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await requireUser();
  if (!user?.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [userCount, premiumCount, chatCount] = await Promise.all([
    prisma.user.count(),
    prisma.subscription.count({ where: { status: { in: ["active", "trialing"] } } }),
    prisma.aiChat.count(),
  ]);

  const users = await prisma.user.findMany({
    take: 50,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      subscription: { select: { status: true, planType: true } },
    },
  });

  return NextResponse.json({
    stats: { userCount, premiumCount, chatCount },
    users,
  });
}
