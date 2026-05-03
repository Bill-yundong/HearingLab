import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HearingLab - 助听设备个性化调优系统",
  description: "基于 Next.js + TypeScript 打造，通过实时声学反馈优化助听设备的个性化调优体验",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="font-sans">{children}</body>
    </html>
  );
}
