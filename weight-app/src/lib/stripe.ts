import Stripe from "stripe";

function envPresent(name: string): boolean {
  const v = process.env[name];
  return Boolean(v && v.trim().length > 0);
}

export type StripeEnvStatus = {
  STRIPE_SECRET_KEY: boolean;
  STRIPE_PRICE_MONTHLY: boolean;
  STRIPE_PRICE_YEARLY: boolean;
  STRIPE_WEBHOOK_SECRET: boolean;
};

let envLogged = false;

/** 値は出さず、各変数が設定されているかのみ返す */
export function getStripeEnvStatus(): StripeEnvStatus {
  return {
    STRIPE_SECRET_KEY: envPresent("STRIPE_SECRET_KEY"),
    STRIPE_PRICE_MONTHLY: envPresent("STRIPE_PRICE_MONTHLY"),
    STRIPE_PRICE_YEARLY: envPresent("STRIPE_PRICE_YEARLY"),
    STRIPE_WEBHOOK_SECRET: envPresent("STRIPE_WEBHOOK_SECRET"),
  };
}

/** 開発時: サーバー起動後初回リクエストで true/false のみログ */
export function logStripeEnvStatusOnce(): void {
  if (envLogged) return;
  envLogged = true;
  const s = getStripeEnvStatus();
  console.log(
    "[stripe/env]",
    JSON.stringify({
      ...s,
      monthlyCheckoutReady: isStripeMonthlyReady(),
      yearlyCheckoutReady: isStripeYearlyReady(),
      cwd: process.cwd(),
    })
  );
}

export const stripe = envPresent("STRIPE_SECRET_KEY")
  ? new Stripe(process.env.STRIPE_SECRET_KEY!.trim(), {
      apiVersion: "2025-02-24.acacia",
    })
  : null;

export const PLANS = {
  monthly: process.env.STRIPE_PRICE_MONTHLY?.trim() || "",
  yearly: process.env.STRIPE_PRICE_YEARLY?.trim() || "",
} as const;

/** 月額または年額のどちらかで Checkout 可能 */
export function isStripeConfigured(): boolean {
  return isStripeMonthlyReady() || isStripeYearlyReady();
}

export function isStripeMonthlyReady(): boolean {
  return envPresent("STRIPE_SECRET_KEY") && envPresent("STRIPE_PRICE_MONTHLY");
}

export function isStripeYearlyReady(): boolean {
  return envPresent("STRIPE_SECRET_KEY") && envPresent("STRIPE_PRICE_YEARLY");
}

export function stripeSetupIssues(): string[] {
  const s = getStripeEnvStatus();
  const issues: string[] = [];
  if (!s.STRIPE_SECRET_KEY) issues.push("STRIPE_SECRET_KEY");
  if (!s.STRIPE_PRICE_MONTHLY) issues.push("STRIPE_PRICE_MONTHLY");
  if (!s.STRIPE_PRICE_YEARLY) issues.push("STRIPE_PRICE_YEARLY");
  return issues;
}

/** 月額 Checkout に最低限必要な項目の不足リスト */
export function stripeMonthlyIssues(): string[] {
  const issues: string[] = [];
  if (!envPresent("STRIPE_SECRET_KEY")) issues.push("STRIPE_SECRET_KEY");
  if (!envPresent("STRIPE_PRICE_MONTHLY")) issues.push("STRIPE_PRICE_MONTHLY");
  return issues;
}

/** 年額 Checkout に必要な項目の不足リスト */
export function stripeYearlyIssues(): string[] {
  const issues: string[] = [];
  if (!envPresent("STRIPE_SECRET_KEY")) issues.push("STRIPE_SECRET_KEY");
  if (!envPresent("STRIPE_PRICE_YEARLY")) issues.push("STRIPE_PRICE_YEARLY");
  return issues;
}

export function isStripeWebhookConfigured(): boolean {
  return envPresent("STRIPE_WEBHOOK_SECRET");
}
