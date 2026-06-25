export const PREMIUM_ICON_PATH = "/rebody-premium-icon.png";

type PremiumIconProps = {
  size?: number;
  className?: string;
  priority?: boolean;
};

/** Re:body premium 公式アイコン（PNG 透過をそのまま表示） */
export function PremiumIcon({ size = 80, className = "", priority = false }: PremiumIconProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={PREMIUM_ICON_PATH}
      alt="Re:body premium"
      width={size}
      height={size}
      className={`premium-icon ${className}`.trim()}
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
