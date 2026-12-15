import type { Metadata } from "next";
import Script from "next/script";
import { Nanum_Myeongjo, Noto_Sans_KR, Noto_Serif_KR } from "next/font/google";

import { SiteFooter } from "@/components/site-footer";

import "./globals.css";

const noto = Noto_Sans_KR({
  subsets: ["latin"],
  variable: "--font-noto",
  weight: ["400", "500", "600", "700"],
});

const myeongjo = Nanum_Myeongjo({
  subsets: ["latin"],
  variable: "--font-myeongjo",
  weight: ["400", "700"],
});

const notoSerif = Noto_Serif_KR({
  subsets: ["latin"],
  variable: "--font-noto-serif",
  weight: "700",
});

export const metadata: Metadata = {
  title: "성경나눔장소",
  description: "말씀을 묵상하고 공동체와 나누는 곳",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className={`${noto.variable} ${myeongjo.variable} ${notoSerif.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col font-sans">
        <Script id="theme-init" strategy="beforeInteractive">
          {`(function(){try{if(localStorage.getItem('theme')==='dark')document.documentElement.classList.add('dark');}catch(e){}})();`}
        </Script>
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
