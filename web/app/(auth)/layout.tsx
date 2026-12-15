import Image from "next/image";
import Link from "next/link";

import { Scrollbar } from "@/components/scrollbar";
import { SessionProvider } from "@/components/session";

/** 로그인·가입·프로필 입력: 숲 배경 위 카드 하나 (예전 로그인 화면) */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <main className="square relative flex min-h-dvh items-start justify-center overflow-hidden px-4 pb-12 pt-[min(7rem,14vh)]">
        <div className="pointer-events-none absolute inset-0">
          <Image src="/login_background_img.jpg" alt="" fill priority sizes="100vw" className="object-cover object-center" />
          <div className="absolute inset-0 bg-black/20" aria-hidden />
        </div>
        <div className="relative flex w-full max-w-sm flex-col gap-5 border border-line/80 bg-surface/85 p-6 shadow-lg shadow-ink/5 backdrop-blur-sm">
          <Link href="/" className="flex flex-col items-center gap-3">
            <span className="flex size-14 items-center justify-center overflow-hidden rounded-2xl border border-line/60 bg-surface">
              <Image src="/logo.png" alt="" width={56} height={56} priority className="size-full object-contain p-1.5" />
            </span>
            <span className="font-display text-2xl text-ink">성경나눔장소</span>
          </Link>
          {children}
        </div>
      </main>
      <Scrollbar />
    </SessionProvider>
  );
}
