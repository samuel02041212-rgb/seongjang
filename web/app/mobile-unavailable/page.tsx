import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "모바일 준비 중 — 성경나눔장소",
  robots: { index: false, follow: false },
};

export default function MobileUnavailablePage() {
  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center px-6 text-center">
      <p className="max-w-sm text-base leading-relaxed text-ink">
        모바일은 아직 준비중입니다. pc를 이용해 주세요.
      </p>
    </div>
  );
}
