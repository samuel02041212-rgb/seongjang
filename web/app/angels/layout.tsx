import type { Metadata } from "next";

export const metadata: Metadata = { title: "엔젤스 플랜" };

export default function AngelsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <style>{"footer{display:none!important}"}</style>
      {children}
    </>
  );
}
