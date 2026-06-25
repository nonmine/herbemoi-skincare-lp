import { differenceInDays, subDays } from "date-fns";
import { prisma } from "./prisma";
import { generateText, COACH_TONES, MEDICAL_DISCLAIMER } from "./openai";

type CoachContext = {
  name: string;
  tone: string;
  currentWeight: number;
  targetWeight: number;
  streakDays: number;
  recentChange: number;
  daysSinceLastRecord: number;
  latestMeal?: string;
  latestExercise?: string;
};

function buildContext(userId: string): Promise<CoachContext | null> {
  return prisma.user
    .findUnique({
      where: { id: userId },
      include: {
        weightRecords: { orderBy: { recordDate: "desc" }, take: 14 },
      },
    })
    .then((user) => {
      if (!user) return null;
      const records = user.weightRecords;
      const latest = records[0];
      const weekAgo = records.find(
        (r) => differenceInDays(new Date(), r.recordDate) >= 6
      );
      const recentChange =
        latest && weekAgo ? Math.round((latest.weight - weekAgo.weight) * 10) / 10 : 0;
      const daysSinceLastRecord = latest
        ? differenceInDays(new Date(), latest.recordDate)
        : 99;

      let streakDays = 0;
      const today = new Date();
      for (let i = 0; i < 30; i++) {
        const d = subDays(today, i);
        const found = records.some(
          (r) => r.recordDate.toDateString() === d.toDateString()
        );
        if (found) streakDays++;
        else if (i > 0) break;
      }

      return {
        name: user.name || "あなた",
        tone: user.coachTone || "gentle",
        currentWeight: latest?.weight ?? user.currentWeight ?? 0,
        targetWeight: user.targetWeight ?? 0,
        streakDays,
        recentChange,
        daysSinceLastRecord,
        latestMeal: latest?.mealMemo ?? undefined,
        latestExercise: latest?.exerciseMemo ?? undefined,
      };
    });
}

export async function generateCoachMessage(
  userId: string,
  type: "daily" | "stall" | "skip" | "reward" | "meal" | "exercise"
): Promise<string> {
  const ctx = await buildContext(userId);
  if (!ctx) return "記録を続けて、一緒に目標に近づきましょう。";

  const tonePrompt = COACH_TONES[ctx.tone] || COACH_TONES.gentle;
  const system = `${tonePrompt} ${MEDICAL_DISCLAIMER} 150字以内で日本語。`;

  const prompts: Record<string, string> = {
    daily: `${ctx.name}さんへ毎日の応援メッセージ。継続${ctx.streakDays}日、体重${ctx.currentWeight}kg、目標${ctx.targetWeight}kg。`,
    stall: `体重変化が停滞気味（直近7日${ctx.recentChange}kg）。励ましと習慣継続を伝える停滞期メッセージ。`,
    skip: `${ctx.daysSinceLastRecord}日記録なし。責めずに記録を促すメッセージ。`,
    reward: `継続${ctx.streakDays}日または目標に近づいていることを祝うメッセージ。残り${Math.max(0, ctx.currentWeight - ctx.targetWeight).toFixed(1)}kg。`,
    meal: `食事メモ: ${ctx.latestMeal || "なし"}。改善のヒントを1つ、優しく。`,
    exercise: `運動メモ: ${ctx.latestExercise || "なし"}。無理のない運動提案を1つ。`,
  };

  const fallback: Record<string, string> = {
    daily: "今日も0.1kgの積み重ねが大切です。焦らず、一緒に続けましょう。",
    stall: "停滞期は変化の前触れです。数字より習慣を信じて続けましょう。",
    skip: "少し間が空いても大丈夫。今日の記録からまた一緒に進みましょう。",
    reward: "継続できています。自分をねぎらう時間も大切です。",
    meal: "バランスの良い食事を意識して、無理のない範囲で続けましょう。",
    exercise: "今日は15分の散歩から始めてみましょう。",
  };

  return generateText(system, prompts[type], fallback[type]);
}

export async function detectAndCreateCoachMessages(userId: string) {
  const ctx = await buildContext(userId);
  if (!ctx) return;

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const existingToday = await prisma.coachMessage.findFirst({
    where: { userId, createdAt: { gte: todayStart }, type: "daily" },
  });

  if (!existingToday) {
    const content = await generateCoachMessage(userId, "daily");
    await prisma.coachMessage.create({
      data: { userId, type: "daily", content },
    });
  }

  if (ctx.daysSinceLastRecord >= 3) {
    const skipMsg = await prisma.coachMessage.findFirst({
      where: {
        userId,
        type: "skip",
        createdAt: { gte: subDays(new Date(), 2) },
      },
    });
    if (!skipMsg) {
      const content = await generateCoachMessage(userId, "skip");
      await prisma.coachMessage.create({
        data: { userId, type: "skip", content },
      });
    }
  }

  if (Math.abs(ctx.recentChange) < 0.2 && ctx.streakDays >= 5) {
    const stallMsg = await prisma.coachMessage.findFirst({
      where: {
        userId,
        type: "stall",
        createdAt: { gte: subDays(new Date(), 7) },
      },
    });
    if (!stallMsg) {
      const content = await generateCoachMessage(userId, "stall");
      await prisma.coachMessage.create({
        data: { userId, type: "stall", content },
      });
    }
  }

  if (ctx.streakDays > 0 && ctx.streakDays % 7 === 0) {
    const content = await generateCoachMessage(userId, "reward");
    await prisma.coachMessage.create({
      data: { userId, type: "reward", content },
    });
  }
}
