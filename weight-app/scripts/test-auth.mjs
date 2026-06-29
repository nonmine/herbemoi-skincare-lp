import { readFileSync, existsSync } from "fs";
import { resolve } from "path";
import { createClient } from "@supabase/supabase-js";

function loadEnv() {
  const envPath = resolve(process.cwd(), ".env");
  if (!existsSync(envPath)) {
    console.error("❌ .env が見つかりません");
    process.exit(1);
  }
  return readFileSync(envPath, "utf8");
}

function get(env, name) {
  const m = env.match(new RegExp(`^${name}=(.*)$`, "m"));
  if (!m) return null;
  let v = m[1].trim();
  if (
    (v.startsWith('"') && v.endsWith('"')) ||
    (v.startsWith("'") && v.endsWith("'"))
  ) {
    v = v.slice(1, -1);
  }
  return v;
}

const env = loadEnv();
const url = get(env, "NEXT_PUBLIC_SUPABASE_URL")?.replace(/\/$/, "");
const key = get(env, "NEXT_PUBLIC_SUPABASE_ANON_KEY");
const testEmail = `auth-test-${Date.now()}@example.com`;
const testPassword = "TestPass123!";

if (!url || !key) {
  console.error("❌ NEXT_PUBLIC_SUPABASE_URL / ANON_KEY が未設定です");
  process.exit(1);
}

console.log("Supabase Auth テスト\n");
console.log(`URL: ${url}`);
console.log(`Key: ${key.slice(0, 20)}...`);

const supabase = createClient(url, key);

const signUp = await supabase.auth.signUp({
  email: testEmail,
  password: testPassword,
});

if (signUp.error) {
  console.error("\n❌ signUp 失敗:", signUp.error.message);
  console.error("   status:", signUp.error.status);
  console.error("   code:", signUp.error.code);
} else {
  console.log("\n✅ signUp 成功");
  console.log("   session:", signUp.data.session ? "あり" : "なし（メール確認が必要な可能性）");
  console.log("   user:", signUp.data.user?.id ?? "なし");
}

const signIn = await supabase.auth.signInWithPassword({
  email: testEmail,
  password: testPassword,
});

if (signIn.error) {
  console.error("\n❌ signIn 失敗:", signIn.error.message);
  console.error("   status:", signIn.error.status);
  console.error("   code:", signIn.error.code);

  if (signIn.error.message.includes("Email not confirmed")) {
    console.error("\n💡 Supabase Dashboard → Authentication → Providers → Email");
    console.error("   「Confirm email」を OFF にするとすぐログインできます。");
  }
  if (signIn.error.message.toLowerCase().includes("invalid") && signIn.error.message.toLowerCase().includes("jwt")) {
    console.error("\n💡 publishable キーでエラーになる場合:");
    console.error("   Dashboard → API → Legacy anon key (eyJ...) を NEXT_PUBLIC_SUPABASE_ANON_KEY に設定してください。");
  }
  process.exit(1);
}

console.log("\n✅ signIn 成功");
console.log("   user:", signIn.data.user?.email);
process.exit(0);
