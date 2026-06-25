import { PREMIUM_ICON_PATH } from "@/components/PremiumIcon";

/** 無料プラン（標準）のアプリアイコン */
export const FREE_ICON_PATH = "/rebody-app-icon.png";

type RebodyIconProps = {
  /** true = premium アイコン、false = 無料プランアイコン */
  isPremium?: boolean;
  size?: number;
  className?: string;
  priority?: boolean;
};

/** Re:body アプリアイコン（プランに応じて無料 / premium を切り替え） */
export function RebodyIcon({
  isPremium = false,
  size = 80,
  className = "",
  priority = false,
}: RebodyIconProps) {
  const src = isPremium ? PREMIUM_ICON_PATH : FREE_ICON_PATH;
  const alt = isPremium ? "Re:body premium" : "Re:body";

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      className={`rebody-icon ${className}`.trim()}
      style={{
        width: size,
        height: size,
        objectFit: "contain",
        display: "block",
        background: "transparent",
      }}
      decoding={priority ? "sync" : "async"}
      fetchPriority={priority ? "high" : undefined}
    />
  );
}
