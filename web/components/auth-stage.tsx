"use client";

import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";

/**
 * 첫 화면(랜딩). 처음엔 오른쪽에 큰 로고만 있고, 누르면 로고가 왼쪽으로 가며 오른쪽에 로그인 상자가 나온다.
 * 가입·비밀번호 찾기·프로필 입력은 상자가 열린 채로 시작한다. 움직임은 CSS transition만 쓴다.
 */
export function AuthStage({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const params = useSearchParams();
  // 다른 화면에서 로그인이 필요해 넘어온 경우(?next=)도 바로 연다.
  const [open, setOpen] = useState(pathname !== "/login" || params.has("next"));
  const ease = "duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]";

  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-6xl flex-col items-center justify-center gap-8 px-5 py-12 lg:flex-row lg:gap-0">
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={open}
        aria-label="로그인 열기"
        className={`group flex flex-col items-center gap-4 text-white transition-transform lg:w-1/2 lg:items-start lg:pl-[8%] ${ease} ${
          open ? "cursor-default lg:translate-x-0" : "cursor-pointer lg:translate-x-full"
        }`}
      >
        <Image
          src="/logo.png"
          alt=""
          width={160}
          height={160}
          priority
          className={`object-contain drop-shadow-[0_6px_24px_rgba(0,0,0,0.25)] transition-all ${ease} ${open ? "size-20 lg:size-28" : "size-32 group-hover:scale-105 lg:size-40"}`}
        />
        <span className={`font-display leading-tight drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)] transition-all ${ease} ${open ? "text-3xl lg:text-5xl" : "text-4xl lg:text-6xl"}`}>
          성경나눔장소
        </span>
        <span
          className={`flex items-center gap-2 text-base font-semibold tracking-wide text-white/90 transition-all duration-300 ${
            open ? "invisible opacity-0" : "translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 pointer-coarse:translate-y-0 pointer-coarse:opacity-100"
          }`}
        >
          로그인
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </button>

      <div
        className={`w-full max-w-md transition-all lg:w-1/2 lg:max-w-none lg:pl-10 ${ease} ${
          open ? "translate-y-0 opacity-100 lg:translate-x-0" : "pointer-events-none invisible h-0 translate-y-6 overflow-hidden opacity-0 lg:h-auto lg:translate-x-12 lg:translate-y-0 lg:overflow-visible"
        }`}
        aria-hidden={!open}
      >
        <div className="mx-auto w-full max-w-md bg-surface p-8 shadow-2xl sm:p-10">{children}</div>
      </div>
    </div>
  );
}
