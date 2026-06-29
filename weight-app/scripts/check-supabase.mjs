import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

function loadEnv() {
  const envPath = resolve(process.cwd(), ".env");
  if (!existsSync(envPath)) {
    console.error("❌ .env が見つかりません。.env.example をコピーして設定してください。");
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
const anonKey = get(env, "NEXT_PUBLIC_SUPABASE_ANON_KEY");

console.log("Supabase 接続チェック\n");

if (!url) {
  console.error("❌ NEXT_PUBLIC_SUPABASE_URL が未設定です");
  process.exit(1);
}

if (!anonKey) {
  console.error("❌ NEXT_PUBLIC_SUPABASE_ANON_KEY が未設定です");
  process.exit(1);
}

let host;
try {
  host = new URL(url).hostname;
  console.log(`URL: ${url}`);
} catch {
  console.error("❌ NEXT_PUBLIC_SUPABASE_URL の形式が不正です");
  process.exit(1);
}

try {
  const res = await fetch(`${url}/auth/v1/health`, {
    headers: { apikey: anonKey },
    signal: AbortSignal.timeout(10000),
  });

  if (res.ok) {
    console.log("✅ Supabase 認証 API に接続できました");
    console.log("\n次のステップ: npm run dev で起動し、/register から登録を試してください。");
    process.exit(0);
  }

  console.error(`❌ Supabase は応答しましたがエラーです (HTTP ${res.status})`);
  console.error("   API キー（anon / publishable）が正しいか確認してください。");
  process.exit(1);
} catch (err) {
  console.error(`❌ ${host} に接続できません`);
  console.error(`   ${err.message ?? err}`);
  console.error("\n対処:");
  console.error("  1. https://supabase.com/dashboard でプロジェクトを作成（または復旧）");
  console.error("  2. Project Settings → API から URL と anon キーを .env にコピー");
  console.error("  3. Project Settings → Database から DATABASE_URL / DIRECT_URL を更新");
  console.error("  4. npx prisma db push を実行");
  console.error("  5. npm run dev を再起動");
  console.error("\n詳細: supabase/SETUP.md");
  process.exit(1);
}
