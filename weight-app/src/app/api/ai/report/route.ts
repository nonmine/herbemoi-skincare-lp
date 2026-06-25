import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isPremiumUser } from "@/lib/subscription";
import { generateText, MEDICAL_DISCLAIMER } from "@/lib/openai";
import { isDemoMode, generateDemoReport } from "@/lib/ai-demo";
import {
  buildInsufficientRecordsReport,
  buildReportUserPrompt,
  hasEnoughRecordsForReport,
  REPORT_SYSTEM_INSTRUCTIONS,
  sanitizeAiOutput,
  summarizeWeightContext,
} from "@/lib/ai-report-context";
import { startOfWeek, endOfWeek, startOfMonth, endOfMonth } from "date-fns";

const schema = z.object({ type: z.enum(["weekly", "monthly"]) });

function formatPeriod(start: Date, end: Date): string {
  const fmt = (d: Date) =>
    d.toLocaleDateString("ja-JP", { year: "numeric", month: "long", day: "numeric" });
  return `${fmt(start)} 〜 ${fmt(end)}`;
}

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const premium = await isPremiumUser(user.id);
  if (!premium) {
    return NextResponse.json({ error: "有料プラン限定", code: "PREMIUM_REQUIRED" }, { status: 403 });
  }

  const { type } = schema.parse(await req.json());
  const now = new Date();
  const start = type === "weekly" ? startOfWeek(now, { weekStartsOn: 1 }) : startOfMonth(now);
  const end = type === "weekly" ? endOfWeek(now, { weekStartsOn: 1 }) : endOfMonth(now);

  const records = await prisma.weightRecord.findMany({
    where: { userId: user.id, recordDate: { gte: start, lte: end } },
    orderBy: { recordDate: "asc" },
  });

  const profile = await prisma.user.findUnique({
    where: { id: user.id },
    select: { height: true, currentWeight: true, targetWeight: true },
  });

  const label = type === "weekly" ? "週次" : "月次";
  const periodLabel = formatPeriod(start, end);

  let content: string;

  if (!hasEnoughRecordsForReport(records.length)) {
    content = buildInsufficientRecordsReport(label);
  } else {
    const summary = summarizeWeightContext(profile, records);
    const userPrompt = buildReportUserPrompt(profile, records, { label, periodLabel });

    const system = `あなたは体重管理アプリの専属コーチです。${label}レポートを自然な日本語で書いてください。
Markdown の見出し（##）を使い、「良かった点」「改善点」「${type === "weekly" ? "来週" : "来月"}の目標」の3つを必ず含めてください。

${REPORT_SYSTEM_INSTRUCTIONS}

${MEDICAL_DISCLAIMER}`;

    if (isDemoMode()) {
      content = generateDemoReport({
        label,
        recordCount: summary.recordCount,
        height: summary.height,
        currentWeight: summary.currentWeight,
        targetWeight: summary.targetWeight,
        trendText: summary.trendText,
      });
    } else {
      const fallback = `## ${label}レポート

${periodLabel}の記録は ${summary.recordCount} 件です。現在の体重は ${summary.currentWeight}、目標は ${summary.targetWeight} です。

${summary.trendText}

継続できている点を評価し、無理のない改善を1つ提案してください。`;

      const raw = await generateText(system, userPrompt, fallback);
      content = sanitizeAiOutput(raw);
    }
  }

  const report = await prisma.aiReport.create({
    data: {
      userId: user.id,
      reportType: type,
      content,
      startDate: start,
      endDate: end,
    },
  });

  return NextResponse.json({ report, disclaimer: MEDICAL_DISCLAIMER });
}

export async function GET() {
  const user = await requireUser();
  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized", reports: [] }, { status: 401 });
  }

  const reports = await prisma.aiReport.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return NextResponse.json({ reports });
}
