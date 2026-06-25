import type { Metadata } from "next";
import { Noto_Sans_JP } from "next/font/google";
import "./globals.css";
import { FREE_ICON_PATH } from "@/components/RebodyIcon";

const noto = Noto_Sans_JP({ subsets: ["latin"], weight: ["400", "500", "700"] });

export const metadata: Metadata = {
  title: "Re:body — 体重管理アプリ",
  description: "体重・食事・運動を記録し、AIコーチが継続をサポート",
  icons: {
    icon: FREE_ICON_PATH,
    apple: FREE_ICON_PATH,
  },
};

/** 以前のダークモード設定をクリアし、常にライト表示にする */
const forceLightScript = `(function(){try{document.documentElement.classList.remove('dark');localStorage.removeItem('fitlog-theme');}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <head>
        <script dangerouslySetInnerHTML={{ __html: forceLightScript }} />
      </head>
      <body className={`${noto.className} antialiased`}>{children}</body>
    </html>
  );
}
