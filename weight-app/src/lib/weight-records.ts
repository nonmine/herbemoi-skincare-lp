/** GET /api/weight-records のレスポンスを常に配列に正規化 */
export type WeightRecordsResponse = {
  records?: unknown;
  error?: string;
  warning?: string;
  dbAvailable?: boolean;
};

export function normalizeWeightRecords(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object" && "records" in data) {
    const records = (data as WeightRecordsResponse).records;
    return Array.isArray(records) ? records : [];
  }
  return [];
}

export type AiReportsResponse = {
  reports?: unknown;
  error?: string;
};

export function normalizeAiReports(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object" && "reports" in data) {
    const reports = (data as AiReportsResponse).reports;
    return Array.isArray(reports) ? reports : [];
  }
  return [];
}
