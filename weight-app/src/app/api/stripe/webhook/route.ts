import { NextResponse } from "next/server";
import { headers } from "next/headers";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import {
  fulfillCheckoutSession,
  syncSubscriptionFromStripe,
  syncSubscriptionByCustomerId,
  type PlanType,
} from "@/lib/stripe-subscription";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!stripe) {
    return NextResponse.json({ error: "Stripe not configured" }, { status: 503 });
  }

  const body = await req.text();
  const sig = headers().get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!sig || !secret) {
    return NextResponse.json({ error: "Webhook secret missing" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId ?? session.client_reference_id;
        if (userId) {
          await fulfillCheckoutSession(stripe, session, userId);
        }
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const userId = sub.metadata?.userId;
        const plan = (sub.metadata?.plan as PlanType | undefined) ?? undefined;
        await syncSubscriptionFromStripe(sub, { userId, planType: plan });
        break;
      }

      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const record = await prisma.subscription.findFirst({
          where: { stripeSubscriptionId: sub.id },
        });
        if (record) {
          await prisma.subscription.update({
            where: { id: record.id },
            data: {
              status: "canceled",
              stripeSubscriptionId: null,
            },
          });
        }
        break;
      }

      case "invoice.paid": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer ? String(invoice.customer) : null;
        const subscriptionId = invoice.subscription
          ? String(invoice.subscription)
          : undefined;
        if (customerId) {
          await syncSubscriptionByCustomerId(stripe, customerId, subscriptionId);
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const subscriptionId = invoice.subscription
          ? String(invoice.subscription)
          : null;
        if (subscriptionId) {
          const record = await prisma.subscription.findFirst({
            where: { stripeSubscriptionId: subscriptionId },
          });
          if (record) {
            await prisma.subscription.update({
              where: { id: record.id },
              data: { status: "past_due" },
            });
          }
        }
        break;
      }

      default:
        break;
    }
  } catch (err) {
    console.error("[stripe webhook]", event.type, err);
    return NextResponse.json({ error: "Handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
