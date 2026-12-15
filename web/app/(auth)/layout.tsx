import Image from "next/image";

import { Scrollbar } from "@/components/scrollbar";
import { SessionProvider } from "@/components/session";

/** 첫 화면(랜딩) + 로그인·가입·프로필 입력: 하늘 배경, 왼쪽 로고, 오른쪽 상자 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <main className="square relative min-h-dvh overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <Image src="/landing-church-hd.webp" alt="" fill priority sizes="100vw" className="object-cover object-center" />
          <div className="absolute inset-0 bg-black/15" aria-hidden />
        </div>
        <div className="relative mx-auto flex min-h-dvh w-full max-w-6xl flex-col items-center justify-center gap-10 px-5 py-12 lg:flex-row lg:gap-0">
          <div className="flex flex-col items-center gap-1 text-center text-white lg:w-1/2 lg:-translate-x-[60px] xl:-translate-x-[160px]">
            {/* 로고 그림 아래 투명 여백을 줄여 글자와 붙인다 */}
            <Image src="/logo.png" alt="" width={200} height={200} priority className="-mb-[19px] size-[115px] object-contain drop-shadow-[0_6px_24px_rgba(0,0,0,0.25)] lg:-mb-[26px] lg:size-[166px]" />
            <span className="font-display text-[23px] leading-tight drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)] lg:text-[32px]">성경나눔장소</span>
          </div>
          <div className="w-full max-w-md lg:flex lg:w-1/2 lg:max-w-none lg:justify-center xl:translate-x-[80px]">
            <div className="w-full max-w-md bg-surface p-8 shadow-2xl sm:p-10" style={{ borderRadius: 6 }}>{children}</div>
          </div>
        </div>
      </main>
      <Scrollbar />
    </SessionProvider>
  );
}
