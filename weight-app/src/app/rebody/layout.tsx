import type { Metadata } from "next";
import "./rebody.css";

export const metadata: Metadata = {
  title: "Re:body — デザインプロトタイプ",
  description: "体重管理アプリ Re:body のUIデザイン確認用",
};

export default function RebodyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
