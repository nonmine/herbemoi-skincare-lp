import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true, database: "connected" });
  } catch (err) {
    console.error("[api/health]", err);
    return NextResponse.json(
      {
        ok: false,
        database: "error",
        error: "データベースに接続できません。Supabase の DATABASE_URL を確認してください。",
      },
      { status: 503 }
    );
  }
}
