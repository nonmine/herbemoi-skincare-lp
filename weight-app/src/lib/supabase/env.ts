/** Next.js は process.env.NEXT_PUBLIC_* を静的参照のときだけクライアントに埋め込む */
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

const SETUP_HINT =
  "https://supabase.com/dashboard/project/zcsvizvsmvplxehpgpyx/settings/api";

export function getSupabaseUrl(): string {
  if (!SUPABASE_URL) {
    throw new Error(
      `環境変数 NEXT_PUBLIC_SUPABASE_URL が未設定です。.env に Supabase の Project URL を設定し、dev サーバーを再起動してください。 ${SETUP_HINT}`
    );
  }
  return SUPABASE_URL;
}

export function getSupabaseAnonKey(): string {
  if (!SUPABASE_ANON_KEY) {
    throw new Error(
      `環境変数 NEXT_PUBLIC_SUPABASE_ANON_KEY が未設定です。.env に anon（publishable）キーを設定し、dev サーバーを再起動してください。 ${SETUP_HINT}`
    );
  }
  return SUPABASE_ANON_KEY;
}
