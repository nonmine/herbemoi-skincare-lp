import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isPremiumUser } from "@/lib/subscription";
import { generateText, MEDICAL_DISCLAIMER } from "@/lib/openai";
import { isDemoMode } from "@/lib/ai-demo";
import {
  buildReportUserPrompt,
  hasEnoughRecordsForReport,
  INSUFFICIENT_RECORDS_MESSAGE,
  REPORT_SYSTEM_INSTRUCTIONS,
  sanitizeAiOutput,
  summarizeWeightContext,
} from "@/lib/ai-report-context";
import { subDays } from "date-fns";

export async function GET() {
  const user = await requireUser();
  if (!user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const premium = await isPremiumUser(user.id);
  if (!premium) {
    return NextResponse.json({ error: "有料プラン限定", code: "PREMIUM_REQUIRED" }, { status: 403 });
  }

  const records = await prisma.weightRecord.findMany({
    where: { userId: user.id, recordDate: { gte: subDays(new Date(), 30) } },
    orderBy: { recordDate: "asc" },
  });

  const profile = await prisma.user.findUnique({
    where: { id: user.id },
    select: { height: true, currentWeight: true, targetWeight: true },
  });

  if (!hasEnoughRecordsForReport(records.length)) {
    return NextResponse.json({
      analysis: INSUFFICIENT_RECORDS_MESSAGE,
      disclaimer: MEDICAL_DISCLAIMER,
    });
  }

  const summary = summarizeWeightContext(profile, records);
  const userPrompt = buildReportUserPrompt(profile, records, {
    label: "体重分析",
    periodLabel: "直近30日",
  });

  const system = `体重管理データを分析し、傾向・良かった点・改善点を自然な日本語の箇条書きで簡潔にまとめてください。

${REPORT_SYSTEM_INSTRUCTIONS}

${MEDICAL_DISCLAIMER}`;

  const fallback = `直近30日で ${summary.recordCount} 件の記録があります。現在 ${summary.currentWeight}、目標 ${summary.targetWeight} です。

${summary.trendText}

継続できている点を評価し、無理のないペースで目標に向かいましょう。`;

  let analysis: string;
  if (isDemoMode()) {
    analysis = fallback;
  } else {
    analysis = sanitizeAiOutput(await generateText(system, userPrompt, fallback));
  }

  return NextResponse.json({ analysis, disclaimer: MEDICAL_DISCLAIMER });
}
