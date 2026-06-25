import Image from "next/image";

const ICON_SRC = "/rebody-premium-icon.png";

type PremiumIconProps = {
  size?: number;
  className?: string;
  priority?: boolean;
};

/** Re:body premium 公式アイコン */
export function PremiumIcon({ size = 80, className = "", priority = false }: PremiumIconProps) {
  return (
    <Image
      src={ICON_SRC}
      alt="Re:body premium"
      width={size}
      height={size}
      className={className}
      priority={priority}
      style={{ width: size, height: size, objectFit: "contain" }}
    />
  );
}

export const PREMIUM_ICON_PATH = ICON_SRC;
