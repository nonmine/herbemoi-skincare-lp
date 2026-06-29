import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseAnonKey, getSupabaseUrl } from "./env";

export function createClient() {
  // dev では .env 変更後も古い URL がキャッシュされないよう singleton を無効化
  return createBrowserClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    isSingleton: process.env.NODE_ENV === "production",
  });
}
