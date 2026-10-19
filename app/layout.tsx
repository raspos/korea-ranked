import type { Metadata } from "next";
import { ThemeProvider } from "next-themes";
import "./globals.css";

export const metadata: Metadata = {
  title: "국뽕의 과학 — 대한민국은 세계 몇 등? | KOREA, RANKED.",
  description:
    "우리가 생각하는 대한민국과 숫자가 보여주는 대한민국은 얼마나 다를까? 경제부터 반도체, 출산율, 노동시간, R&D까지 세계 공식 통계(World Bank, OECD, UN, WIPO, IOC)로 탐색하는 인터랙티브 데이터 저널리즘 플랫폼.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body className="antialiased min-h-screen flex flex-col" suppressHydrationWarning>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
