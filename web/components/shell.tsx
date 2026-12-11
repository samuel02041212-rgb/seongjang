"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useSession } from "@/components/session";
import { Avatar, Loading, Menu } from "@/components/ui";

/** 휴대폰 브라우저면 앱 안내 (초대 링크 화면은 빼고) */
function AppNotice() {
  const pathname = usePathname();
  const [show, setShow] = useState(false);
  useEffect(() => {
    // 브라우저에서만 알 수 있는 값이라 첫 렌더 뒤에 정한다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShow(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) && !sessionStorage.getItem("app-notice"));
  }, []);
  if (!show || pathname.startsWith("/invite/")) return null;
  return (
    <div className="flex items-center gap-3 bg-accent px-4 py-2.5 text-sm text-accent-foreground">
      <span className="flex-1">휴대폰에서는 성경나눔장소 앱으로 더 편하게 쓸 수 있어요. (앱 출시 준비 중)</span>
      <button
        type="button"
        aria-label="닫기"
        onClick={() => {
          sessionStorage.setItem("app-notice", "1");
          setShow(false);
        }}
      >
        ✕
      </button>
    </div>
  );
}

const NAV = [
  { href: "/", label: "홈" },
  { href: "/me", label: "나" },
];

/** 로그인한 화면의 틀: 로그인·프로필 확인 + 위쪽 메뉴 */
export function Shell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { ready, me, refresh, signOut } = useSession();

  useEffect(() => {
    if (!ready) return;
    if (!me) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    else if (!me.profileDone) router.replace("/profile-setup");
  }, [ready, me, pathname, router]);

  // 화면을 옮길 때마다 알림 수 등을 새로 받는다.
  useEffect(() => {
    if (ready) void refresh();
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready || !me?.profileDone) return <Loading />;

  return (
    <>
      <AppNotice />
      <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4">
          <Link href="/" className="mr-4 flex items-center gap-2">
            <Image src="/logo.png" alt="" width={32} height={32} className="rounded-lg" />
            <span className="hidden font-bold sm:inline">성경나눔장소</span>
          </Link>
          <nav className="flex gap-1">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={`rounded-lg px-3 py-2 text-sm ${pathname === n.href ? "bg-accent-soft font-semibold" : "text-muted hover:text-ink"}`}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <span className="flex-1" />
          <Link href="/write" className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:brightness-95">
            ✏️ <span className="hidden sm:inline">묵상 쓰기</span>
          </Link>
          <Link href="/notifications" aria-label="알림" className="relative rounded-lg px-2 py-1 text-xl hover:bg-accent-soft">
            🔔
            {me.unreadCount ? (
              <span className="absolute -right-0.5 -top-0.5 min-w-4.5 rounded-full bg-red-500 px-1 text-center text-[11px] font-bold leading-4.5 text-white">
                {Math.min(me.unreadCount, 99)}
              </span>
            ) : null}
          </Link>
          <Menu
            label="내 메뉴"
            trigger={<Avatar user={me} size={32} />}
            items={[
              { label: "내 묵상", onClick: () => router.push("/me") },
              { label: "북마크", onClick: () => router.push("/bookmarks") },
              ...(me.role === "USER" ? [] : [{ label: "성장 관리 (임원)", onClick: () => router.push("/communities/seongjang/manage") }]),
              ...(me.role === "ADMIN" ? [{ label: "관리자 페이지", onClick: () => router.push("/admin") }] : []),
              { label: "설정", onClick: () => router.push("/settings") },
              { label: "로그아웃", onClick: () => void signOut() },
            ]}
          />
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-6">{children}</div>
    </>
  );
}
