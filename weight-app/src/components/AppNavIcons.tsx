import {
  BarChart3,
  CreditCard,
  Home,
  LineChart,
  Pencil,
  Settings,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

const iconProps = { size: 20, strokeWidth: 1.9, "aria-hidden": true as const };

export const APP_NAV_ICONS = {
  home: Home,
  records: Pencil,
  graphs: LineChart,
  report: BarChart3,
  coach: Sparkles,
  billing: CreditCard,
  settings: Settings,
} satisfies Record<string, LucideIcon>;

export function AppNavIcon({
  icon,
  className,
}: {
  icon: LucideIcon;
  className?: string;
}) {
  const Icon = icon;
  return <Icon className={className} {...iconProps} />;
}
