/** サイトのベース URL（Checkout / Portal のリダイレクト用） */
export function getSiteUrl(): string {
  const url =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "http://localhost:3000";
  return url.replace(/\/$/, "");
}

/** スマホ実機テスト用: クライアントの origin を優先（localhost 固定を避ける） */
export function isAllowedReturnOrigin(origin: string): boolean {
  try {
    const u = new URL(origin);
    if (!/^https?:$/.test(u.protocol)) return false;

    if (process.env.NODE_ENV === "development") {
      const host = u.hostname;
      return (
        host === "localhost" ||
        host === "127.0.0.1" ||
        host.startsWith("192.168.") ||
        host.startsWith("10.") ||
        host.endsWith(".local")
      );
    }

    const configured = new URL(getSiteUrl());
    return u.origin === configured.origin;
  } catch {
    return false;
  }
}

export function resolveSiteUrl(clientOrigin?: string | null): string {
  if (clientOrigin && isAllowedReturnOrigin(clientOrigin)) {
    return clientOrigin.replace(/\/$/, "");
  }
  return getSiteUrl();
}
