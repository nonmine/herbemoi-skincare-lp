/** API 未使用・残高不足時のローカルデモ応答 */

function extractQuestion(userPrompt: string): string {  const m = userPrompt.match(/質問:\s*([\s\S]+)$/);
  return (m?.[1] ?? userPrompt).trim();
}

export function isDemoMode(): boolean {
  const value = process.env.AI_DEMO_MODE?.trim().toLowerCase();
  return value === "true" || value === "1";
}

export function shouldFallbackToDemo(err: unknown): boolean {
  if (isDemoMode()) return false;
  if (process.env.AI_DEMO_FALLBACK !== "true") return false;
  const status = (err as { status?: number }).status;
  return status === 402 || status === 401 || status === 429;
}

type ReportDemoInput = {
  label: string;
  recordCount: number;
  height: string;
  currentWeight: string;
  targetWeight: string;
  trendText: string;
};

/** 週次・月次レポート用のデモ回答（自然な日本語） */
export function generateDemoReport(input: ReportDemoInput): string {
  const periodWord = input.label === "週次" ? "今週" : "今月";

  return `## ${input.label}レポート

${periodWord}は体重を ${input.recordCount} 件記録できています。身長 ${input.height}、現在 ${input.currentWeight}、目標 ${input.targetWeight} です。

${input.trendText}

### 良かった点
- 記録を続けられていること自体が、改善の第一歩です
- 毎日同じタイミングで測れている日は、データの信頼性が高まります

### 改善点
- 食事や睡眠のメモも一緒に残すと、体重が動かない理由が見つけやすくなります
- 体調が優れない日は、無理に運動量を増やさず記録だけでも十分です

### ${input.label === "週次" ? "来週" : "来月"}の目標
- まずは「週5日、同じ時間に体重を記録する」を目標にしましょう
- 小さな改善を1つだけ選び、2週間続けてみてください

※ 現在デモモードのサンプル回答です。`;
}

export function generateDemoResponse(userPrompt: string): string {
  if (userPrompt.includes("レポートを書いてください") || userPrompt.includes("【期間】")) {
    return generateDemoReport({
      label: userPrompt.includes("月次") ? "月次" : "週次",
      recordCount: Number(userPrompt.match(/記録件数】(\d+)件/)?.[1] ?? 0) || 3,
      height: userPrompt.match(/【身長】(.+)/)?.[1]?.split("\n")[0] ?? "未設定",
      currentWeight: userPrompt.match(/【現在の体重】(.+)/)?.[1]?.split("\n")[0] ?? "未設定",
      targetWeight: userPrompt.match(/【目標体重】(.+)/)?.[1]?.split("\n")[0] ?? "未設定",
      trendText:
        userPrompt.split("【体重の推移】")[1]?.trim().split("\n\n上記")[0]?.trim() ||
        "記録が増えると、推移の分析がしやすくなります。",
    });
  }

  const q = extractQuestion(userPrompt).toLowerCase();
  const original = extractQuestion(userPrompt);

  if (/減(ら|り)|落ち|停滞|プラトー|横ばい/.test(q)) {
    return `「${original}」についてですね。

体重がなかなか減らないときは、次の3点を見直してみましょう。

1. **記録の精度** — 食事量・間食・飲み物（カロリー飲料）をメモに残す
2. **睡眠とストレス** — 7時間前後の睡眠と、無理のない運動量
3. **ペース** — 週0.3〜0.5kg程度が健康的な目安です

2週間、同じ条件で記録を続けてからまた相談してください。小さな変化も大切なサインです。`;
  }

  if (/食事|食べ|カロリー|間食|ダイエット|糖質/.test(q)) {
    return `食事についてのご相談ですね。

無理な制限より、**続けられる改善**が結果につながります。

- たんぱく質（卵・豆腐・魚・鶏むね）を毎食意識する
- 野菜を先に食べて満腹感を得る
- おやつは「完全禁止」より「量とタイミング」を決める

今の生活リズムに合わせて、1つだけ変えてみるのがおすすめです。`;
  }

  if (/運動|筋トレ|ウォーキング|歩|ジム/.test(q)) {
    return `運動についてですね。

体重管理では **週150分程度の中強度**（速歩きなど）が目安です。いきなりハードな運動より、

- 1日10分の散歩から始める
- 階段・一駅歩きなど日常に組み込む
- 筋トレは週2回、大きな筋肉（脚・背中）から

体が痛い場合は無理せず、まずは記録を続けることも立派な一歩です。`;
  }

  if (/分析|推移|グラフ|記録|データ|週|月/.test(q)) {
    return `記録データの見方についてですね。

- **週単位**で見ると、日々のブレが平均化されて傾向が分かりやすいです
- 体重だけでなく、睡眠・食事メモも一緒に振り返ると原因が見えやすくなります
- 1週間で大きく変わらなくても、1ヶ月の流れで改善していることがよくあります

「グラフ」画面で週・月の推移を確認し、良かった日の共通点をメモしてみてください。`;
  }

  if (/目標|理想|何キロ|いつまで/.test(q)) {
    return `目標設定についてですね。

- 現在体重から **5〜10%** 程度を中間目標にすると達成しやすいです
- 期限は「イベント」より「習慣が定着する期間（8〜12週）」基準も有効です
- 「設定」画面で目標体重・期限を更新できます

完璧より、**毎日記録を続けること**を最優先にしましょう。`;
  }

  if (/モチベ|続か|やる気|挫折|サボ/.test(q)) {
    return `続けることへの不安、よく分かります。

- 目標は「毎日完璧」ではなく「週5日記録できたら成功」に下げる
- 体重が増えた日も責めず、「原因メモ」だけ残す
- 1日休んでも、次の日に戻れば十分

Re:body は「やさしく続ける」がコンセプトです。小さな一歩を積み重ねましょう。`;
  }

  return `ご質問ありがとうございます。

体重管理は **記録 → 振り返り → 小さな調整** の繰り返しが大切です。今のご質問「${original}」について、まずは1週間、体重・食事・睡眠を同じ形式で記録してみてください。

具体的な数値（現在体重・目標・直近の推移）が分かると、より詳しいアドバイスができます。「グラフ」や「記録」画面のデータを見ながら、また気軽に相談してください。

※ 現在デモモードで応答しています。DeepSeek API にチャージすると、より個別化された回答が得られます。`;
}
