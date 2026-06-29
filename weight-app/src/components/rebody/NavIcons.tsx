import { CreditCard, Pencil, Settings, Sparkles } from "lucide-react";

type NavIconProps = { className?: string };

export function NavIconHome({ className }: NavIconProps) {
  return (
    <svg className={className} width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-5.5H9V20.5H5.5A1.5 1.5 0 0 1 4 19v-8.5Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function NavIconRecord({ className }: NavIconProps) {
  return <Pencil className={className} size={24} strokeWidth={1.9} aria-hidden />;
}

export function NavIconReport({ className }: NavIconProps) {
  return (
    <svg className={className} width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M6 20V10M12 20V4M18 20v-6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M4 20h16"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function NavIconCoach({ className }: NavIconProps) {
  return <Sparkles className={className} size={24} strokeWidth={1.9} aria-hidden />;
}

export function NavIconBilling({ className }: NavIconProps) {
  return <CreditCard className={className} size={24} strokeWidth={1.9} aria-hidden />;
}

export function NavIconSettings({ className }: NavIconProps) {
  return <Settings className={className} size={24} strokeWidth={1.9} aria-hidden />;
}

export const NAV_ICONS = {
  home: NavIconHome,
  record: NavIconRecord,
  report: NavIconReport,
  coach: NavIconCoach,
  billing: NavIconBilling,
  settings: NavIconSettings,
} as const;

export type NavTab = keyof typeof NAV_ICONS;
