import type { Metadata } from "next";

export const metadata: Metadata = { title: "천국 거래소" };

export default function ExchangeLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <style>{"footer{display:none!important}"}</style>
      {children}
    </>
  );
}
