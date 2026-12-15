import Image from "next/image";
import { Suspense } from "react";

import { AuthStage } from "@/components/auth-stage";
import { Scrollbar } from "@/components/scrollbar";
import { SessionProvider } from "@/components/session";

/** 첫 화면(랜딩) + 로그인·가입·프로필 입력: 하늘 배경 위에 로고와 상자 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <main className="square relative min-h-dvh overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <Image src="/landing-bg.jpg" alt="" fill priority sizes="100vw" className="object-cover object-center" />
          <div className="absolute inset-0 bg-black/15" aria-hidden />
        </div>
        <Suspense>
          <AuthStage>{children}</AuthStage>
        </Suspense>
      </main>
      <Scrollbar />
    </SessionProvider>
  );
}
