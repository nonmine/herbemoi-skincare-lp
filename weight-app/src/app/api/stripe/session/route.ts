import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getSubscription, hasActiveSubscription } from "@/lib/subscription";
import { stripe } from "@/lib/stripe";
import {
  fulfillCheckoutSession,
  syncSubscriptionByCustomerId,
} from "@/lib/stripe-subscription";

/** Checkout 成功ページ用: セッション確認 + DB 同期 */
export async function GET(req: Request) {
  const user = await requireUser();
  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!stripe) {
    return NextResponse.json({ error: "Stripe not configured" }, { status: 503 });
  }

  const sessionId = new URL(req.url).searchParams.get("session_id");
  if (!sessionId) {
    return NextResponse.json({ error: "session_id required" }, { status: 400 });
  }

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["subscription"],
    });

    const ownerId = session.metadata?.userId ?? session.client_reference_id;
    if (ownerId && ownerId !== user.id) {
      return NextResponse.json(
        {
          error: "この決済セッションは別のアカウントのものです。ログイン中のユーザーと一致しません。",
          debug: {
            loggedInUserId: user.id,
            sessionUserId: ownerId,
          },
        },
        { status: 403 }
      );
    }

    let syncResult = null;
    if (session.status === "complete") {
      syncResult = await fulfillCheckoutSession(stripe, session, user.id);
      if (!syncResult.ok) {
        return NextResponse.json(
          {
            error: syncResult.error ?? "DB 同期に失敗しました",
            status: session.status,
            paymentStatus: session.payment_status,
            sync: syncResult,
            isPremium: await hasActiveSubscription(user.id),
          },
          { status: 502 }
        );
      }
    }

    const isPremium = await hasActiveSubscription(user.id);

    return NextResponse.json({
      status: session.status,
      paymentStatus: session.payment_status,
      customerEmail: session.customer_details?.email ?? user.email,
      isPremium,
      sync: syncResult,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[api/stripe/session GET]", message);
    return NextResponse.json(
      { error: `Stripe セッション取得に失敗: ${message}` },
      { status: 500 }
    );
  }
}

/** 手動再同期: session_id 指定またはログインユーザーの Stripe customer から同期 */
export async function POST(req: Request) {
  const user = await requireUser();
  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!stripe) {
    return NextResponse.json({ error: "Stripe not configured" }, { status: 503 });
  }

  let sessionId: string | undefined;
  try {
    const body = await req.json().catch(() => ({}));
    sessionId = typeof body?.session_id === "string" ? body.session_id : undefined;
  } catch {
    // empty body is ok
  }

  try {
    if (sessionId) {
      const session = await stripe.checkout.sessions.retrieve(sessionId, {
        expand: ["subscription"],
      });
      const ownerId = session.metadata?.userId ?? session.client_reference_id;
      if (ownerId && ownerId !== user.id) {
        return NextResponse.json(
          {
            error: "session_id がログイン中ユーザーと一致しません",
            debug: { loggedInUserId: user.id, sessionUserId: ownerId },
          },
          { status: 403 }
        );
      }
      const syncResult = await fulfillCheckoutSession(stripe, session, user.id);
      return NextResponse.json({
        isPremium: await hasActiveSubscription(user.id),
        sync: syncResult,
      });
    }

    const sub = await getSubscription(user.id);
    if (!sub?.stripeCustomerId) {
      return NextResponse.json(
        {
          error: "Stripe 顧客 ID がありません。先に Checkout で登録してください。",
        },
        { status: 400 }
      );
    }

    const record = await syncSubscriptionByCustomerId(
      stripe,
      sub.stripeCustomerId,
      sub.stripeSubscriptionId ?? undefined,
      user.id
    );

    if (!record) {
      return NextResponse.json(
        { error: "Stripe 上に有効なサブスクリプションが見つかりません" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      isPremium: await hasActiveSubscription(user.id),
      sync: { ok: true, source: "customer_lookup", record },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[api/stripe/session POST]", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
