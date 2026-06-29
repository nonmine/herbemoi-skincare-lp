import { NextResponse } from "next/server";

/** Supabase 認証 API の接続確認（診断用） */
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/, "");
  const hasKey = Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim());

  if (!url) {
    return NextResponse.json({
      ok: false,
      issue: "missing_url",
      message: "NEXT_PUBLIC_SUPABASE_URL が未設定です。.env を確認し、dev サーバーを再起動してください。",
    });
  }

  if (!hasKey) {
    return NextResponse.json({
      ok: false,
      issue: "missing_key",
      message: "NEXT_PUBLIC_SUPABASE_ANON_KEY が未設定です。.env を確認し、dev サーバーを再起動してください。",
    });
  }

  try {
    const res = await fetch(`${url}/auth/v1/health`, {
      method: "GET",
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!.trim() },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json({
        ok: false,
        issue: "bad_response",
        message: "Supabase に接続できましたが、認証 API がエラーを返しました。API キーを確認してください。",
      });
    }

    return NextResponse.json({ ok: true });
  } catch {
    let host = "";
    try {
      host = new URL(url).hostname;
    } catch {
      host = url;
    }

    return NextResponse.json({
      ok: false,
      issue: "unreachable",
      host,
      message: `Supabase（${host}）に接続できません。ダッシュボードでプロジェクトが有効か、.env の URL・キーが正しいか確認してください（supabase/SETUP.md 参照）。`,
    });
  }
}
