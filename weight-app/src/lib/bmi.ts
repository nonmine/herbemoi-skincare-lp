export function calcBmi(weightKg: number, heightCm: number): number {
  if (heightCm <= 0) return 0;
  const h = heightCm / 100;
  return Math.round((weightKg / (h * h)) * 10) / 10;
}

export function bmiLabel(bmi: number): string {
  if (bmi < 18.5) return "低体重";
  if (bmi < 25) return "普通体重";
  if (bmi < 30) return "肥満（1度）";
  return "肥満（2度以上）";
}
