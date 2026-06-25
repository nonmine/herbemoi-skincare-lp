import { RebodyAppShell } from "@/components/rebody/RebodyAppShell";
import "../rebody/rebody.css";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <RebodyAppShell>{children}</RebodyAppShell>;
}
