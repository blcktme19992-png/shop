import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "收銀台中台",
  description: "多網站共用收銀台與管理後台",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-Hant" className="h-full">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
