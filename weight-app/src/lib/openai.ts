import OpenAI from "openai";
import {
  generateDemoResponse,
  isDemoMode,
  shouldFallbackToDemo,
} from "./ai-demo";

export { isDemoMode, shouldFallbackToDemo, generateDemoResponse, generateDemoReport } from "./ai-demo";

/** DeepSeek API（OpenAI互換）— サーバー側のみ */
const apiKey = process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY;
const baseURL = process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com";
const model = process.env.DEEPSEEK_MODEL || "deepseek-chat";

export const llm = apiKey ? new OpenAI({ apiKey, baseURL }) : null;

/** @deprecated llm を使用 */
export const openai = llm;

export type AiSource = "deepseek" | "demo";

export function isAiConfigured(): boolean {
  return Boolean(apiKey) || isDemoMode();
}

export const MEDICAL_DISCLAIMER =
  "本アプリのAIアドバイスは医療行為ではありません。体調不良や持病がある場合は、医師や専門家に相談してください。";

export const COACH_TONES: Record<string, string> = {
  gentle:
    "あなたは優しく励ます専属コーチです。過度な減量や極端な食事制限は推奨しません。",
  strict:
    "あなたは論理的で厳しめの専属コーチです。過度な減量や極端な食事制限は推奨しません。",
};

export class AiServiceError extends Error {
  code: string;
  status: number;

  constructor(message: string, code: string, status = 503) {
    super(message);
    this.name = "AiServiceError";
    this.code = code;
    this.status = status;
  }
}

function mapAiError(err: unknown): AiServiceError {
  const apiErr = err as { status?: number; message?: string };
  const status = apiErr.status ?? 503;

  if (status === 402) {
    return new AiServiceError(
      "DeepSeek の残高が不足しています。https://platform.deepseek.com でチャージするか、AI_DEMO_MODE=true でデモ応答を使えます。",
      "INSUFFICIENT_BALANCE",
      402
    );
  }
  if (status === 401) {
    return new AiServiceError(
      "DeepSeek API キーが無効です。.env の DEEPSEEK_API_KEY を確認してください。",
      "INVALID_API_KEY",
      401
    );
  }
  if (status === 429) {
    return new AiServiceError(
      "DeepSeek の利用上限に達しました。しばらくしてから再試行してください。",
      "RATE_LIMIT",
      429
    );
  }

  return new AiServiceError(
    "AI の応答生成に失敗しました。しばらくしてから再試行してください。",
    "AI_ERROR",
    status
  );
}

export type GenerateTextResult = {
  text: string;
  source: AiSource;
};

export async function generateTextWithMeta(
  system: string,
  user: string,
  fallback: string
): Promise<GenerateTextResult> {
  if (isDemoMode()) {
    return { text: generateDemoResponse(user), source: "demo" };
  }

  if (!llm) {
    if (process.env.AI_DEMO_FALLBACK === "true") {
      return { text: generateDemoResponse(user), source: "demo" };
    }
    throw new AiServiceError(
      "DEEPSEEK_API_KEY が未設定です。.env にキーを追加するか AI_DEMO_MODE=true を設定してください。",
      "NOT_CONFIGURED",
      503
    );
  }

  try {
    const res = await llm.chat.completions.create({
      model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      max_tokens: 800,
      temperature: 0.7,
    });
    const text = res.choices[0]?.message?.content?.trim();
    if (!text) {
      throw new AiServiceError("AI から空の応答が返りました。", "EMPTY_RESPONSE", 502);
    }
    return { text, source: "deepseek" };
  } catch (err) {
    if (err instanceof AiServiceError) {
      if (shouldFallbackToDemo(err)) {
        return { text: generateDemoResponse(user), source: "demo" };
      }
      throw err;
    }
    if (process.env.NODE_ENV === "development") {
      console.error("[DeepSeek]", err);
    }
    if (shouldFallbackToDemo(err)) {
      return { text: generateDemoResponse(user), source: "demo" };
    }
    throw mapAiError(err);
  }
}

/** 後方互換: 文字列のみ返す */
export async function generateText(
  system: string,
  user: string,
  fallback: string
): Promise<string> {
  const result = await generateTextWithMeta(system, user, fallback);
  return result.text;
}
