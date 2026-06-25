export type FetchJsonResult<T> =
  | { ok: true; data: T; status: number }
  | { ok: false; error: string; status: number; data?: T };

/** fetch → response.ok 確認 → 空レスポンス安全に JSON 解析 */
export async function fetchJson<T>(
  url: string,
  init?: RequestInit
): Promise<FetchJsonResult<T>> {
  try {
    const res = await fetch(url, { credentials: "same-origin", ...init });
    const text = await res.text();

    if (!text.trim()) {
      return {
        ok: false,
        error: res.ok ? "空のレスポンスです" : `HTTP ${res.status}`,
        status: res.status,
      };
    }

    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      return {
        ok: false,
        error: "JSONの解析に失敗しました",
        status: res.status,
      };
    }

    if (!res.ok) {
      const message =
        typeof data === "object" &&
        data !== null &&
        "error" in data &&
        typeof (data as { error: unknown }).error === "string"
          ? (data as { error: string }).error
          : `HTTP ${res.status}`;
      return { ok: false, error: message, status: res.status, data: data as T };
    }

    return { ok: true, data: data as T, status: res.status };
  } catch {
    return { ok: false, error: "通信エラーです", status: 0 };
  }
}
