/** DB 障害時も画面を壊さないための API デフォルト */
export const FREE_SUBSCRIPTION_RESPONSE = {
  status: "free" as const,
  isPremium: false,
  featuresUnlocked: process.env.ALLOW_AI_WITHOUT_PREMIUM === "true",
  subscription: { status: "free" as const, planType: null, currentPeriodEnd: null },
  dbAvailable: false,
};

export const EMPTY_GOALS_RESPONSE = {
  profile: null,
  progress: null,
  dbAvailable: false,
};

export const EMPTY_RECORDS_RESPONSE = {
  records: [] as unknown[],
  dbAvailable: false,
};

export function isDbConnectionError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    msg.includes("tenant") ||
    msg.includes("connect") ||
    msg.includes("database") ||
    msg.includes("p1001") ||
    msg.includes("p1000") ||
    msg.includes("econnrefused")
  );
}
