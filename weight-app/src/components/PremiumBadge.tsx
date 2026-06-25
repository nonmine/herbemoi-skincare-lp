import { PremiumIcon } from "@/components/PremiumIcon";

type PremiumBadgeProps = {
  size?: number;
  showLabel?: boolean;
  className?: string;
};

export function PremiumBadge({ size = 20, showLabel = true, className = "" }: PremiumBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-pink-50 to-rose-50 px-2 py-0.5 ring-1 ring-pink-200/80 ${className}`}
    >
      <PremiumIcon size={size} className="bg-transparent" />
      {showLabel && (
        <span className="text-[10px] font-semibold tracking-wide text-rose-900/80">
          premium
        </span>
      )}
    </span>
  );
}
