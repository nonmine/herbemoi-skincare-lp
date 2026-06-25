import { prisma } from "./prisma";

export const ACTIVE_SUBSCRIPTION_STATUSES = ["active", "trialing"] as const;
const ACTIVE_STATUSES: string[] = [...ACTIVE_SUBSCRIPTION_STATUSES];

/** DB 上の契約状態のみ（課金画面・Checkout 判定用） */
export async function hasActiveSubscription(userId: string): Promise<boolean> {
  const sub = await prisma.subscription.findUnique({ where: { userId } });
  if (!sub) return false;
  return ACTIVE_STATUSES.includes(sub.status);
}

/** Premium 機能の利用可否（開発用 bypass 含む） */
export async function isPremiumUser(userId: string): Promise<boolean> {
  if (process.env.ALLOW_AI_WITHOUT_PREMIUM === "true") return true;
  return hasActiveSubscription(userId);
}

export async function getSubscription(userId: string) {
  return prisma.subscription.findUnique({ where: { userId } });
}
