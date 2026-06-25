import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { refreshUserSubscription } from "@/lib/billing-sync";
import {
  getSubscription,
  hasActiveSubscription,
  isPremiumUser,
} from "@/lib/subscription";
import {
  getStripeEnvStatus,
  isStripeConfigured,
  isStripeMonthlyReady,
  isStripeYearlyReady,
  isStripeWebhookConfigured,
  logStripeEnvStatusOnce,
  stripe,
  stripeMonthlyIssues,
  stripeSetupIssues,
  stripeYearlyIssues,
} from "@/lib/stripe";
import { fetchStripeSubscriptionState } from "@/lib/stripe-subscription";
import { isAiConfigured } from "@/lib/openai";
import { isDemoMode } from "@/lib/ai-demo";
import { FREE_SUBSCRIPTION_RESPONSE } from "@/lib/api-defaults";

const ACTIVE_STATUSES = ["active", "trialing"];

function freeSubscriptionPayload() {
  return {
    ...FREE_SUBSCRIPTION_RESPONSE,
    aiConfigured: isAiConfigured(),
    aiDemoMode: isDemoMode(),
    aiDevFree: process.env.ALLOW_AI_WITHOUT_PREMIUM === "true",
    stripeConfigured: isStripeConfigured(),
    stripeEnv: getStripeEnvStatus(),
    monthlyCheckoutReady: isStripeMonthlyReady(),
    yearlyCheckoutReady: isStripeYearlyReady(),
    stripeWebhookConfigured: isStripeWebhookConfigured(),
    stripeSetupIssues: stripeSetupIssues(),
    stripeMonthlyIssues: stripeMonthlyIssues(),
    stripeYearlyIssues: stripeYearlyIssues(),
  };
}

export async function GET() {
  logStripeEnvStatusOnce();

  const user = await requireUser();
  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized", ...freeSubscriptionPayload() }, { status: 401 });
  }

  try {
    try {
      await refreshUserSubscription(user.id, user.email);
    } catch (err) {
      console.error("[api/subscription] refresh failed:", err);
    }

    const sub = await getSubscription(user.id);
    const subscriptionActive = await hasActiveSubscription(user.id);
    const featuresUnlocked = await isPremiumUser(user.id);
    const stripeConfigured = isStripeConfigured();

    let stripeState: Awaited<ReturnType<typeof fetchStripeSubscriptionState>> = null;
    if (stripe && sub?.stripeCustomerId) {
      try {
        stripeState = await fetchStripeSubscriptionState(
          stripe,
          sub.stripeCustomerId,
          sub.stripeSubscriptionId
        );
      } catch (err) {
        console.error("[api/subscription] stripe state:", err);
        stripeState = {
          error: err instanceof Error ? err.message : "Stripe 状態の取得に失敗",
        };
      }
    }

    const stripeActive =
      stripeState &&
      !("error" in stripeState) &&
      stripeState.status !== "none" &&
      ACTIVE_STATUSES.includes(stripeState.status);

    const status =
      subscriptionActive && sub?.status
        ? sub.status
        : "free";

    return NextResponse.json({
      status,
      isPremium: subscriptionActive,
      featuresUnlocked,
      aiConfigured: isAiConfigured(),
      aiDemoMode: isDemoMode(),
      aiDevFree: process.env.ALLOW_AI_WITHOUT_PREMIUM === "true",
      stripeConfigured,
      stripeEnv: getStripeEnvStatus(),
      monthlyCheckoutReady: isStripeMonthlyReady(),
      yearlyCheckoutReady: isStripeYearlyReady(),
      stripeWebhookConfigured: isStripeWebhookConfigured(),
      stripeSetupIssues: stripeSetupIssues(),
      stripeMonthlyIssues: stripeMonthlyIssues(),
      stripeYearlyIssues: stripeYearlyIssues(),
      dbAvailable: true,
      subscription: sub
        ? {
            status: subscriptionActive ? sub.status : "free",
            planType: sub.planType,
            currentPeriodEnd: sub.currentPeriodEnd,
            hasBillingAccount: Boolean(sub.stripeCustomerId),
            stripeCustomerId: sub.stripeCustomerId,
            stripeSubscriptionId: sub.stripeSubscriptionId,
          }
        : { status: "free" as const, planType: null, currentPeriodEnd: null },
      debug: {
        userId: user.id,
        email: user.email,
        db: sub
          ? {
              status: sub.status,
              planType: sub.planType,
              stripeCustomerId: sub.stripeCustomerId,
              stripeSubscriptionId: sub.stripeSubscriptionId,
              updatedAt: sub.updatedAt.toISOString(),
            }
          : null,
        stripe: stripeState,
        mismatch:
          stripeState &&
          !("error" in stripeState) &&
          sub &&
          stripeState.metadataUserId &&
          stripeState.metadataUserId !== user.id
            ? "Stripe metadata.userId がログインユーザーと一致しません"
            : stripeActive && !subscriptionActive
              ? "Stripe は active ですが DB が未同期です（「購入状態を更新」を試してください）"
              : !stripeActive && subscriptionActive
                ? "DB は active ですが Stripe と不一致です（購入状態を更新またはポータルを確認）"
                : null,
      },
    });
  } catch (err) {
    console.error("[api/subscription GET]", err);
    return NextResponse.json({
      ...freeSubscriptionPayload(),
      warning: "database_unavailable",
    });
  }
}
