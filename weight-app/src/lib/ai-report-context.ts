/** AIレポート・分析用: プロフィール/記録を自然な日本語に整形（JSONは渡さない） */

export const MIN_RECORDS_FOR_REPORT = 3;

export const INSUFFICIENT_RECORDS_MESSAGE =
  "現在は体重記録がまだ少ないため、詳しい分析はできません。まずは1週間、毎日同じ時間に体重を記録してみましょう。記録が増えると、体重の変化や目標までのペースを分析できます。";

type ProfileLike = {
  height?: number | null;
  currentWeight?: number | null;
  targetWeight?: number | null;
};

type RecordLike = {
  recordDate: Date;
  weight: number;
};

function formatDateJa(d: Date): string {
  return d.toLocaleDateString("ja-JP", {
    month: "numeric",
    day: "numeric",
  });
}

function formatKg(value?: number | null): string {
  if (value == null || Number.isNaN(value)) return "未設定";
  return `${value}kg`;
}

function formatCm(value?: number | null): string {
  if (value == null || Number.isNaN(value)) return "未設定";
  return `${value}cm`;
}

function resolveCurrentWeight(
  profile: ProfileLike | null,
  records: RecordLike[]
): number | null {
  if (records.length > 0) return records[records.length - 1].weight;
  return profile?.currentWeight ?? null;
}

export function hasEnoughRecordsForReport(recordCount: number): boolean {
  return recordCount >= MIN_RECORDS_FOR_REPORT;
}

export function buildInsufficientRecordsReport(label: string): string {
  return `## ${label}レポート\n\n${INSUFFICIENT_RECORDS_MESSAGE}`;
}

/** レポート用の要約（デモ応答などで再利用） */
export function summarizeWeightContext(
  profile: ProfileLike | null,
  records: RecordLike[]
) {
  const current = resolveCurrentWeight(profile, records);
  let trendText = "直近の記録がありません。";
  let changeText = "";

  if (records.length === 1) {
    trendText = `${formatDateJa(records[0].recordDate)}に ${records[0].weight}kg と記録されています。`;
  } else if (records.length >= 2) {
    const first = records[0];
    const last = records[records.length - 1];
    const diff = Math.round((last.weight - first.weight) * 10) / 10;
    const diffLabel =
      diff === 0 ? "変化なし" : diff > 0 ? `${diff}kg 増加` : `${Math.abs(diff)}kg 減少`;
    changeText = `期間の変化は ${first.weight}kg から ${last.weight}kg（${diffLabel}）です。`;
    const recent = records.slice(-7);
    const lines = recent
      .map((r) => `・${formatDateJa(r.recordDate)}: ${r.weight}kg`)
      .join("\n");
    trendText = `${changeText}\n\n直近の体重推移:\n${lines}`;
  }

  return {
    height: formatCm(profile?.height),
    currentWeight: formatKg(current),
    targetWeight: formatKg(profile?.targetWeight),
    recordCount: records.length,
    trendText,
    changeText,
  };
}

/** AI に渡すユーザープロンプト（自然な日本語のみ） */
export function buildReportUserPrompt(
  profile: ProfileLike | null,
  records: RecordLike[],
  opts: { label: string; periodLabel: string }
): string {
  const s = summarizeWeightContext(profile, records);

  return `以下の情報だけを根拠に、${opts.label}レポートを書いてください。

【期間】${opts.periodLabel}
【身長】${s.height}
【現在の体重】${s.currentWeight}
【目標体重】${s.targetWeight}
【この期間の記録件数】${s.recordCount}件

【体重の推移】
${s.trendText}

上記にない数値や個人情報は推測しないでください。`;
}

export const REPORT_SYSTEM_INSTRUCTIONS = `回答は必ず自然な日本語の文章のみにしてください。
JSON、コードブロック、userId、email、null、updatedAt、createdAt などの技術用語やフィールド名は出力しないでください。
渡されたデータにない数値を作らないでください。`;

/** AI 出力から JSON や技術情報が混ざった場合に除去 */
export function sanitizeAiOutput(text: string): string {
  let s = text
    .replace(/```[\s\S]*?```/g, "")
    .replace(/^\s*[\{\[][\s\S]*?[\}\]]\s*$/gm, "")
    .replace(
      /\b(userId|email|updatedAt|createdAt|stripeCustomerId|stripeSubscriptionId)\s*[:=]\s*["']?[^"'\n]+["']?/gi,
      ""
    )
    .replace(/\bnull\b/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!s) {
    return INSUFFICIENT_RECORDS_MESSAGE;
  }
  return s;
}
