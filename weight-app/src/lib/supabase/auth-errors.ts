import type { AuthError } from "@supabase/supabase-js";

export function isAuthConnectionError(error: AuthError | Error | null | undefined): boolean {
  if (!error) return false;
  const msg = (error.message ?? "").toLowerCase();
  const status = "status" in error ? (error as AuthError).status : undefined;
  return (
    status === 0 ||
    msg.includes("fetch failed") ||
    msg.includes("failed to fetch") ||
    msg.includes("networkerror") ||
    msg.includes("network request failed") ||
    msg.includes("enotfound") ||
    msg.includes("getaddrinfo") ||
    msg.includes("could not be resolved")
  );
}

export function getAuthErrorMessage(error: AuthError | Error | null | undefined): string {
  if (!error) {
    return "メールアドレスまたはパスワードが正しくありません";
  }

  if (isAuthConnectionError(error)) {
    return "認証サーバー（Supabase）に接続できません。.env の NEXT_PUBLIC_SUPABASE_URL が正しいか、Supabase プロジェクトが有効か確認してください（supabase/SETUP.md 参照）。";
  }

  const msg = error.message ?? "";
  if (msg.includes("Invalid login credentials")) {
    return "メールアドレスまたはパスワードが正しくありません。未登録の場合は先に会員登録してください。";
  }
  if (msg.includes("Email not confirmed")) {
    return "メールアドレスの確認が完了していません。受信メールのリンクを開くか、Supabase で「Confirm email」を OFF にしてください。";
  }
  if (msg.includes("rate limit") || msg.includes("over_email")) {
    return "メール送信の上限に達しました。しばらく待ってから再度お試しください。";
  }
  if (msg.includes("User already registered")) {
    return "このメールアドレスは既に登録されています";
  }
  if (msg.includes("Password should be at least")) {
    return "パスワードは8文字以上にしてください";
  }
  if (msg.includes("Unable to validate email address")) {
    return "メールアドレスの形式が正しくありません";
  }

  return msg || "認証に失敗しました";
}
