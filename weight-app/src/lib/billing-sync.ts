import { prisma } from "./prisma";
import { stripe } from "./stripe";
import {
  ensureUserForSubscription,
  syncSubscriptionByCustomerId,
} from "./stripe-subscription";

/** Stripe 上の契約状態を DB に反映（課金画面・Checkout 前に呼ぶ） */
export async function refreshUserSubscription(
  userId: string,
  email?: string | null
) {
  await ensureUserForSubscription(userId, email);

  if (!stripe) {
    return prisma.subscription.findUnique({ where: { userId } });
  }

  const sub = await prisma.subscription.findUnique({ where: { userId } });
  if (!sub?.stripeCustomerId) {
    return sub;
  }

  try {
    await syncSubscriptionByCustomerId(
      stripe,
      sub.stripeCustomerId,
      sub.stripeSubscriptionId ?? undefined,
      userId
    );
  } catch (err) {
    console.error("[refreshUserSubscription]", err);
  }

  return prisma.subscription.findUnique({ where: { userId } });
}
