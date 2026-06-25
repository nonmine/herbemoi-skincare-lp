import { NextResponse } from "next/server";
import {
  getStripeEnvStatus,
  isStripeConfigured,
  isStripeMonthlyReady,
  isStripeYearlyReady,
  isStripeWebhookConfigured,
  logStripeEnvStatusOnce,
  stripeMonthlyIssues,
  stripeSetupIssues,
  stripeYearlyIssues,
} from "@/lib/stripe";

/** Stripe 環境変数の読み込み状態（値は返さない） */
export async function GET() {
  logStripeEnvStatusOnce();

  const env = getStripeEnvStatus();

  return NextResponse.json({
    env,
    stripeConfigured: isStripeConfigured(),
    monthlyCheckoutReady: isStripeMonthlyReady(),
    yearlyCheckoutReady: isStripeYearlyReady(),
    webhookConfigured: isStripeWebhookConfigured(),
    setupIssues: stripeSetupIssues(),
    monthlyIssues: stripeMonthlyIssues(),
    yearlyIssues: stripeYearlyIssues(),
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
    hint:
      "環境変数変更後は dev サーバーを再起動してください。.env は package.json と同じ weight-app フォルダに置きます。",
  });
}
