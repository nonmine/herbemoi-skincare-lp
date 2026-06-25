import type Stripe from "stripe";
import { prisma } from "./prisma";

export type PlanType = "monthly" | "yearly";

export type FulfillResult = {
  ok: boolean;
  source: "stripe_subscription" | "customer_lookup" | "session_fallback" | "none";
  record?: Awaited<ReturnType<typeof prisma.subscription.upsert>>;
  error?: string;
  debug: {
    userId: string;
    customerId: string | null;
    subscriptionId: string | null;
    sessionStatus?: string;
    paymentStatus?: string;
    stripeStatus?: string | null;
    dbStatus?: string | null;
  };
};

export function planTypeFromPrice(
  price?: Stripe.Price | string | null
): PlanType {
  if (!price || typeof price === "string") return "monthly";
  return price.recurring?.interval === "year" ? "yearly" : "monthly";
}

export function planTypeFromSubscription(sub: Stripe.Subscription): PlanType {
  return planTypeFromPrice(sub.items.data[0]?.price);
}

/** User 行が無いと Subscription FK で失敗するため事前に保証 */
export async function ensureUserForSubscription(
  userId: string,
  email?: string | null
) {
  await prisma.user.upsert({
    where: { id: userId },
    create: {
      id: userId,
      email: email ?? `${userId}@local.invalid`,
    },
    update: {},
  });
}

export async function syncSubscriptionFromStripe(
  stripeSub: Stripe.Subscription,
  opts?: { userId?: string; planType?: PlanType }
) {
  const customerId = String(stripeSub.customer);
  const planType = opts?.planType ?? planTypeFromSubscription(stripeSub);

  const record = await prisma.subscription.findFirst({
    where: {
      OR: [
        { stripeSubscriptionId: stripeSub.id },
        { stripeCustomerId: customerId },
      ],
    },
  });

  const userId =
    opts?.userId ?? record?.userId ?? stripeSub.metadata?.userId ?? null;
  if (!userId) return null;

  await ensureUserForSubscription(userId);

  const data = {
    stripeCustomerId: customerId,
    stripeSubscriptionId: stripeSub.id,
    status: stripeSub.status,
    planType,
    currentPeriodStart: new Date(stripeSub.current_period_start * 1000),
    currentPeriodEnd: new Date(stripeSub.current_period_end * 1000),
  };

  return prisma.subscription.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  });
}

export async function syncSubscriptionByCustomerId(
  stripe: Stripe,
  customerId: string,
  subscriptionId?: string,
  userId?: string
) {
  if (subscriptionId) {
    const sub = await stripe.subscriptions.retrieve(subscriptionId);
    return syncSubscriptionFromStripe(sub, { userId });
  }
  const list = await stripe.subscriptions.list({
    customer: customerId,
    status: "all",
    limit: 1,
  });
  const sub = list.data[0];
  if (!sub) return null;
  return syncSubscriptionFromStripe(sub, { userId });
}

function sessionSubscriptionId(session: Stripe.Checkout.Session): string | null {
  const subRef = session.subscription;
  if (!subRef) return null;
  return typeof subRef === "string" ? subRef : subRef.id;
}

function sessionCustomerId(session: Stripe.Checkout.Session): string | null {
  return session.customer ? String(session.customer) : null;
}

/** Checkout 完了後に DB を Stripe と同期（Webhook 未設定のローカル開発でも Premium 反映） */
export async function fulfillCheckoutSession(
  stripe: Stripe,
  session: Stripe.Checkout.Session,
  userId: string
): Promise<FulfillResult> {
  const customerId = sessionCustomerId(session);
  const subscriptionId = sessionSubscriptionId(session);
  const plan =
    (session.metadata?.plan as PlanType | undefined) ??
    (session.metadata?.planType as PlanType | undefined) ??
    "monthly";

  const debug: FulfillResult["debug"] = {
    userId,
    customerId,
    subscriptionId,
    sessionStatus: session.status ?? undefined,
    paymentStatus: session.payment_status ?? undefined,
  };

  try {
    await ensureUserForSubscription(userId, session.customer_details?.email);

    if (subscriptionId) {
      const subRef = session.subscription;
      const stripeSub =
        subRef && typeof subRef !== "string"
          ? subRef
          : await stripe.subscriptions.retrieve(subscriptionId);

      debug.stripeStatus = stripeSub.status;
      const record = await syncSubscriptionFromStripe(stripeSub, {
        userId,
        planType: plan,
      });
      debug.dbStatus = record?.status ?? null;

      return {
        ok: Boolean(record),
        source: "stripe_subscription",
        record: record ?? undefined,
        error: record ? undefined : "subscription の DB 保存に失敗しました",
        debug,
      };
    }

    if (customerId) {
      const synced = await syncSubscriptionByCustomerId(
        stripe,
        customerId,
        undefined,
        userId
      );
      if (synced) {
        debug.stripeStatus = synced.status;
        debug.dbStatus = synced.status;
        debug.subscriptionId = synced.stripeSubscriptionId;
        return {
          ok: true,
          source: "customer_lookup",
          record: synced,
          debug,
        };
      }
    }

    const paid =
      session.payment_status === "paid" ||
      session.payment_status === "no_payment_required";
    const record = await prisma.subscription.upsert({
      where: { userId },
      create: {
        userId,
        stripeCustomerId: customerId,
        stripeSubscriptionId: subscriptionId,
        status: paid ? "active" : "inactive",
        planType: plan,
      },
      update: {
        stripeCustomerId: customerId ?? undefined,
        stripeSubscriptionId: subscriptionId ?? undefined,
        status: paid ? "active" : "inactive",
        planType: plan,
      },
    });

    debug.dbStatus = record.status;
    return {
      ok: paid,
      source: "session_fallback",
      record,
      error: paid
        ? undefined
        : `決済未完了 (payment_status=${session.payment_status})`,
      debug,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[fulfillCheckoutSession]", message, debug);
    return {
      ok: false,
      source: "none",
      error: message,
      debug,
    };
  }
}

export async function fetchStripeSubscriptionState(
  stripe: Stripe,
  customerId: string | null | undefined,
  subscriptionId?: string | null
) {
  if (!customerId && !subscriptionId) {
    return null;
  }

  try {
    if (subscriptionId) {
      const sub = await stripe.subscriptions.retrieve(subscriptionId);
      return {
        customerId: String(sub.customer),
        subscriptionId: sub.id,
        status: sub.status,
        planType: planTypeFromSubscription(sub),
        currentPeriodEnd: new Date(sub.current_period_end * 1000).toISOString(),
        metadataUserId: sub.metadata?.userId ?? null,
      };
    }

    const list = await stripe.subscriptions.list({
      customer: customerId!,
      status: "all",
      limit: 1,
    });
    const sub = list.data[0];
    if (!sub) {
      return {
        customerId,
        subscriptionId: null,
        status: "none",
        planType: null,
        currentPeriodEnd: null,
        metadataUserId: null,
      };
    }

    return {
      customerId: String(sub.customer),
      subscriptionId: sub.id,
      status: sub.status,
      planType: planTypeFromSubscription(sub),
      currentPeriodEnd: new Date(sub.current_period_end * 1000).toISOString(),
      metadataUserId: sub.metadata?.userId ?? null,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { error: message };
  }
}
