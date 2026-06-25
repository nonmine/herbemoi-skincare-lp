import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { refreshUserSubscription } from "@/lib/billing-sync";
import { resolveSiteUrl } from "@/lib/site-url";
import { stripe } from "@/lib/stripe";

const schema = z.object({
  returnOrigin: z.string().url().optional(),
  /** 解約フローを開きやすくする（Stripe ポータル内で解約） */
  intent: z.enum(["manage", "cancel"]).optional(),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    if (!user?.id) {
      return NextResponse.json({ error: "ログインが必要です" }, { status: 401 });
    }

    if (!stripe) {
      return NextResponse.json({ error: "Stripe not configured" }, { status: 503 });
    }

    let body: unknown = {};
    try {
      body = await req.json();
    } catch {
      // empty body OK
    }
    const parsed = schema.safeParse(body);
    const returnOrigin = parsed.success ? parsed.data.returnOrigin : undefined;
    const intent = parsed.success ? parsed.data.intent : "manage";

    await refreshUserSubscription(user.id, user.email);

    const sub = await prisma.subscription.findUnique({ where: { userId: user.id } });
    if (!sub?.stripeCustomerId) {
      return NextResponse.json(
        { error: "まだサブスクリプション登録がありません。先にプランへ加入してください。" },
        { status: 400 }
      );
    }

    const origin = resolveSiteUrl(returnOrigin);
    const returnUrl = `${origin}/billing?portal=1`;

    const portal = await stripe.billingPortal.sessions.create({
      customer: sub.stripeCustomerId,
      return_url: returnUrl,
    });

    if (!portal.url) {
      return NextResponse.json({ error: "ポータル URL を取得できませんでした" }, { status: 502 });
    }

    return NextResponse.json({
      url: portal.url,
      intent,
      hint:
        intent === "cancel"
          ? "開いた画面で「サブスクリプションをキャンセル」を選ぶと退会できます。"
          : "プラン変更・支払い方法の更新・解約ができます。",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[api/stripe/portal POST]", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
