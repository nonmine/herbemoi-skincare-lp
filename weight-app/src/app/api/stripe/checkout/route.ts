import { NextResponse } from "next/server";
import { z } from "zod";
import type Stripe from "stripe";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSiteUrl, resolveSiteUrl } from "@/lib/site-url";
import { refreshUserSubscription } from "@/lib/billing-sync";
import { hasActiveSubscription } from "@/lib/subscription";
import {
  stripe,
  PLANS,
  isStripeMonthlyReady,
  isStripeYearlyReady,
  stripeMonthlyIssues,
  stripeYearlyIssues,
} from "@/lib/stripe";

const schema = z.object({
  plan: z.enum(["monthly", "yearly"]),
  returnOrigin: z.string().url().optional(),
});

function stripeErrorMessage(err: unknown): string {
  const e = err as Stripe.errors.StripeError & { message?: string };
  if (e?.message) return e.message;
  if (err instanceof Error) return err.message;
  return "Stripe でエラーが発生しました";
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    if (!user?.id || !user.email) {
      return NextResponse.json({ error: "ログインが必要です" }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "リクエスト形式が不正です" }, { status: 400 });
    }

    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "プランは monthly または yearly を指定してください" },
        { status: 400 }
      );
    }
    const { plan, returnOrigin } = parsed.data;

    if (plan === "monthly" && !isStripeMonthlyReady()) {
      return NextResponse.json(
        {
          error: `月額 Checkout に必要な設定が不足しています: ${stripeMonthlyIssues().join(", ")}`,
          missing: stripeMonthlyIssues(),
        },
        { status: 503 }
      );
    }

    if (plan === "yearly" && !isStripeYearlyReady()) {
      return NextResponse.json(
        {
          error: `年額 Checkout に必要な設定が不足しています: ${stripeYearlyIssues().join(", ")}`,
          missing: stripeYearlyIssues(),
        },
        { status: 503 }
      );
    }

    if (!stripe) {
      return NextResponse.json(
        {
          error:
            "STRIPE_SECRET_KEY が読み込めていません。.env を確認し dev サーバーを再起動してください。",
        },
        { status: 503 }
      );
    }

    await refreshUserSubscription(user.id, user.email);

    if (await hasActiveSubscription(user.id)) {
      return NextResponse.json(
        {
          error:
            "すでに Premium に加入しています。プラン変更・解約はカスタマーポータルから行えます。",
          code: "already_subscribed",
          isPremium: true,
        },
        { status: 400 }
      );
    }

    const priceId = PLANS[plan];
    if (!priceId) {
      return NextResponse.json(
        { error: "価格 ID が設定されていません" },
        { status: 503 }
      );
    }

    let sub = await prisma.subscription.findUnique({ where: { userId: user.id } });
    let customerId = sub?.stripeCustomerId;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: { userId: user.id },
      });
      customerId = customer.id;
      await prisma.subscription.upsert({
        where: { userId: user.id },
        create: { userId: user.id, stripeCustomerId: customerId, status: "inactive" },
        update: { stripeCustomerId: customerId },
      });
    }

    const origin = resolveSiteUrl(returnOrigin);
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${origin}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/billing`,
      client_reference_id: user.id,
      metadata: { userId: user.id, plan },
      subscription_data: {
        metadata: { userId: user.id, plan },
      },
      allow_promotion_codes: true,
      billing_address_collection: "auto",
    });

    if (!session.url) {
      return NextResponse.json(
        { error: "Checkout URL を取得できませんでした" },
        { status: 502 }
      );
    }

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("[api/stripe/checkout POST]", err);
    return NextResponse.json(
      { error: stripeErrorMessage(err) },
      { status: 500 }
    );
  }
}
