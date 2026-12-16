"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { PostModal } from "@/components/post-modal";
import { Scrollbar } from "@/components/scrollbar";
import { useSession } from "@/components/session";
import { Loading } from "@/components/ui";

const icon = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const FeedIcon = () => (
  <svg {...icon}>
    <path d="M3 11l9-8 9 8" />
    <path d="M5 10v10h14V10" />
  </svg>
);
const BookHeartIcon = () => (
  <svg {...icon}>
    <path d="M4 4h12a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3V4z" />
    <path d="M9.5 9.2a1.7 1.7 0 0 1 2.4 0l.1.1.1-.1a1.7 1.7 0 1 1 2.4 2.4L12 14l-2.5-2.4a1.7 1.7 0 0 1 0-2.4z" />
  </svg>
);
const UserIcon = () => (
  <svg {...icon}>
    <circle cx="12" cy="8" r="3.6" />
    <path d="M4 20c0-3.6 3.6-6.4 8-6.4s8 2.8 8 6.4" />
  </svg>
);
const BookmarkIcon = () => (
  <svg {...icon}>
    <path d="M6 3h12v18l-6-4-6 4V3z" />
  </svg>
);
const BellIcon = () => (
  <svg {...icon}>
    <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.7 21a2 2 0 0 1-3.4 0" />
  </svg>
);
const ShieldIcon = () => (
  <svg {...icon}>
    <path d="M12 3l8 3v6c0 4.6-3.4 8.4-8 9-4.6-.6-8-4.4-8-9V6l8-3z" />
    <path d="M9 12l2 2 4-4" />
  </svg>
);
const BookOpenIcon = () => (
  <svg {...icon}>
    <path d="M3 5.5C5.5 4 9 4 12 6c3-2 6.5-2 9-.5V19c-2.5-1.5-6-1.5-9 .5-3-2-6.5-2-9-.5V5.5z" />
    <path d="M12 6v13.5" />
  </svg>
);
const ListIcon = () => (
  <svg {...icon}>
    <path d="M9 6h11M9 12h11M9 18h11" />
    <path d="M4 6h.01M4 12h.01M4 18h.01" strokeWidth={2.4} />
  </svg>
);
const FolderIcon = () => (
  <svg {...icon}>
    <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z" />
  </svg>
);
const ChatIcon = () => (
  <svg {...icon}>
    <path d="M4 5h16v11H9l-5 4z" />
    <path d="M8 9.5h8M8 12.5h5" />
  </svg>
);
const WingIcon = () => (
  <svg {...icon}>
    <path d="M12 19C8 19 4 15.5 3 9c3 .5 5.5 2 7 4-1-3-1-6 0-8 2.5 2 3.5 5 3 9 1.5-2 4-3.5 8-4-1 6.5-5 10-9 10z" />
  </svg>
);
const ChartIcon = () => (
  <svg {...icon}>
    <path d="M3 20h18" />
    <path d="M5 15l4-4 3 3 7-7" />
    <path d="M15 7h4v4" />
  </svg>
);
const LoungeIcon = () => (
  <svg {...icon}>
    <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
  </svg>
);
const MenuIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
    <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
const MoonIcon = () => (
  <svg {...icon} width={20} height={20}>
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
);
const SunIcon = () => (
  <svg {...icon} width={20} height={20}>
    <circle cx="12" cy="12" r="3.8" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.5 1.5M17.6 17.6l1.5 1.5M2 12h2M20 12h2M4.9 19.1l1.5-1.5M17.6 6.4l1.5-1.5" />
  </svg>
);
const SwitchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M16 3h5v5M21 3l-7 7M8 21H3v-5M3 16l7-7" />
  </svg>
);

function useOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && close();
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open, close]);
  return ref;
}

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
    <div className="flex items-center gap-3 bg-accent px-4 py-2 text-sm text-accent-foreground">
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

function HeaderClock() {
  const [label, setLabel] = useState("");
  useEffect(() => {
    const tick = () =>
      setLabel(
        new Date().toLocaleString("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" }),
      );
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <p className="pointer-events-none absolute left-1/2 top-1/2 hidden max-w-[20rem] -translate-x-1/2 -translate-y-1/2 truncate text-center text-sm text-muted md:block">
      {label}
    </p>
  );
}

function ThemeButton() {
  const [dark, setDark] = useState(() => typeof document !== "undefined" && document.documentElement.classList.contains("dark"));
  return (
    <button
      type="button"
      onClick={() => {
        document.documentElement.classList.toggle("dark", !dark);
        localStorage.setItem("theme", dark ? "light" : "dark");
        setDark(!dark);
      }}
      className="flex size-10 items-center justify-center rounded-xl text-ink transition-colors hover:text-accent"
      aria-label={dark ? "라이트 모드" : "다크 모드"}
    >
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}

/** 로고(또는 공동체 사진)를 누르면 공동체 바꾸기 */
function CommunityPicker() {
  const router = useRouter();
  const { me, communityId, setCommunityId } = useSession();
  const [open, setOpen] = useState(false);
  const ref = useOutside(open, () => setOpen(false));
  const current = me?.communities.find((c) => c.id === communityId);
  return (
    <div ref={ref} className="relative z-10 flex min-w-0 items-center">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="공동체 바꾸기" className="group/switch flex min-w-0 items-center gap-2.5 rounded-xl">
        <span className="relative shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={current?.image ?? "/logo.png"} alt="" className="size-[calc(3rem*0.8)] rounded-xl object-cover" />
          <span className="absolute inset-0 flex items-center justify-center rounded-xl bg-ink/50 text-white opacity-0 transition-opacity group-hover/switch:opacity-100">
            <SwitchIcon />
          </span>
        </span>
        <span className="truncate font-display text-base text-ink sm:text-lg">{current?.name ?? "성경나눔장소"}</span>
      </button>
      {open ? (
        <div className="absolute left-0 top-full mt-2 w-64 overflow-hidden rounded-lg border border-line bg-surface py-1 shadow-lg">
          {me?.communities.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setCommunityId(c.id);
                setOpen(false);
                router.push("/");
              }}
              className={`flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-accent-soft ${c.id === communityId ? "font-semibold" : ""}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.image ?? "/logo.png"} alt="" className="size-7 rounded-lg object-cover" />
              <span className="flex-1 truncate">{c.name}</span>            </button>
          ))}
          <Link href="/communities/apply" onClick={() => setOpen(false)} className="block border-t border-line px-3 py-2 text-xs text-muted hover:bg-accent-soft">
            + 새 공동체 개설 신청
          </Link>
        </div>
      ) : null}
    </div>
  );
}

export const LOUNGE = [
  {
    href: "/lounge/study",
    label: "말씀 연구",
    tabs: [
      { href: "/lounge/study", label: "말씀 연구", icon: <BookOpenIcon /> },
      { href: "/lounge/study/notes", label: "내 연구 목록", icon: <ListIcon /> },
    ],
  },
  {
    href: "/lounge/rec",
    label: "레크레이션",
    tabs: [
      { href: "/lounge/rec/angels", label: "엔젤스 플랜", icon: <WingIcon /> },
      { href: "/lounge/rec/exchange", label: "천국 거래소", icon: <ChartIcon /> },
    ],
  },
  {
    href: "/lounge/community",
    label: "커뮤니티",
    tabs: [
      { href: "/lounge/community/library", label: "자료실", icon: <FolderIcon /> },
      { href: "/lounge/community/board", label: "게시판", icon: <ChatIcon /> },
    ],
  },
];

/** 라운지: 로고를 누르면 말씀 연구·레크레이션·커뮤니티 바꾸기 */
function LoungePicker() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useOutside(open, () => setOpen(false));
  const current = LOUNGE.find((x) => pathname.startsWith(x.href));
  return (
    <div ref={ref} className="relative z-10 flex min-w-0 items-center">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="라운지 바꾸기" className="group/switch flex min-w-0 items-center gap-2.5 rounded-xl">
        <span className="relative shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" className="size-[calc(3rem*0.8)] rounded-xl object-cover" />
          <span className="absolute inset-0 flex items-center justify-center rounded-xl bg-ink/50 text-white opacity-0 transition-opacity group-hover/switch:opacity-100">
            <SwitchIcon />
          </span>
        </span>
        <span className="truncate font-display text-base text-ink sm:text-lg">{current?.label ?? "라운지"}</span>
      </button>
      {open ? (
        <div className="absolute left-0 top-full mt-2 w-56 overflow-hidden rounded-lg border border-line bg-surface py-1 shadow-lg">
          {LOUNGE.map((x) => (
            <button
              key={x.href}
              type="button"
              onClick={() => {
                setOpen(false);
                router.push(x.href);
              }}
              className={`block w-full px-3 py-2 text-left text-sm hover:bg-accent-soft ${x === current ? "font-semibold" : ""}`}
            >
              {x.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

const navBtn ="group/navbtn relative flex size-11 items-center justify-center rounded-xl transition hover:bg-accent-soft hover:text-accent-foreground";

function NavTip({ label }: { label: string }) {
  return (
    <span className="pointer-events-none absolute left-full top-1/2 z-50 ml-2 hidden -translate-y-1/2 whitespace-nowrap rounded-md border border-line bg-surface px-3 py-1 text-sm font-medium text-ink opacity-0 shadow-md transition-opacity duration-150 group-hover/navbtn:opacity-100 lg:block">
      {label}
    </span>
  );
}

function Badge({ n }: { n: number }) {
  if (!n) return null;
  return (
    <span className="absolute -right-0.5 -top-0.5 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-[#e0245e] px-1 text-[10px] font-bold leading-none text-white">
      {n > 9 ? "9+" : n}
    </span>
  );
}

/** ☰ 메뉴: 설정·관리·로그아웃 */
function MoreMenu({ up }: { up?: boolean }) {
  const router = useRouter();
  const { me, signOut } = useSession();
  const [open, setOpen] = useState(false);
  const ref = useOutside(open, () => setOpen(false));
  const items: [string, () => void][] = [["설정", () => router.push("/settings")]];
  if (me?.role !== "USER") items.push(["성경나눔장소 관리 (임원)", () => router.push("/communities/seongjang/manage")]);
  if (me?.role === "ADMIN") items.push(["관리자 페이지", () => router.push("/admin")]);
  items.push(["공동체 개설 신청", () => router.push("/communities/apply")], ["로그아웃", () => void signOut()]);
  return (
    <div ref={ref} className="relative flex justify-center">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" aria-label="메뉴" className={`${navBtn} text-ink`}>
        <MenuIcon />
      </button>
      {open ? (
        <div
          role="menu"
          className={`absolute z-50 w-40 overflow-hidden rounded-lg border border-line bg-surface py-0.5 shadow-lg ${up ? "bottom-full right-0 mb-2" : "bottom-0 left-full ml-2"}`}
        >
          {items.map(([label, run]) => (
            <button
              key={label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                run();
              }}
              className="block w-full px-3 py-2 text-left text-xs font-medium text-ink hover:bg-accent-soft"
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** 라운지를 새 탭으로 여는 버튼 */
function LoungeLink() {
  return (
    <a href="/lounge" target="_blank" rel="noopener" aria-label="라운지 (새 탭)" className={`${navBtn} text-ink`}>
      <LoungeIcon />
      <NavTip label="라운지 (새 탭)" />
    </a>
  );
}

/** 로그인한 화면의 틀: 위쪽 머리글 + 왼쪽 아이콘 메뉴(넓은 화면) / 아래쪽 메뉴(좁은 화면).
 *  lounge면 로고에서 라운지 메뉴를 바꾸고, 왼쪽 메뉴는 비워 둔다. */
export function Shell({ children, lounge }: { children: React.ReactNode; lounge?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const { ready, me, refresh } = useSession();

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

  const loungeTabs = LOUNGE.find((x) => pathname.startsWith(x.href))?.tabs ?? [];
  const nav: { href: string; label: string; icon: React.ReactNode; badge?: number }[] = lounge ? loungeTabs : [
    { href: "/", label: "게시글", icon: <FeedIcon /> },
    { href: "/write", label: "말씀묵상", icon: <BookHeartIcon /> },
    { href: "/me", label: "마이페이지", icon: <UserIcon /> },
    { href: "/bookmarks", label: "북마크", icon: <BookmarkIcon /> },
    { href: "/notifications", label: "알림", icon: <BellIcon />, badge: me.unreadCount },
    ...(me.role === "ADMIN" ? [{ href: "/admin", label: "관리자", icon: <ShieldIcon /> }] : []),
  ];
  const active = (href: string) => (href === "/" || lounge ? pathname === href : pathname.startsWith(href));

  return (
    <div className="square relative min-h-screen bg-bg pb-24 pt-[var(--app-header-height)] lg:pb-12">
      <header data-scroll-top className="fixed inset-x-0 top-0 z-40 bg-surface/95 backdrop-blur-md">
        <div className="relative flex h-[var(--app-header-height)] w-full items-center justify-between gap-3 px-4 sm:px-6">
          {lounge ? <LoungePicker /> : <CommunityPicker />}
          <HeaderClock />
          <div className="relative z-10 flex shrink-0 items-center gap-1">
            <ThemeButton />
          </div>
        </div>
      </header>
      <AppNotice />

      <aside className="fixed bottom-0 left-0 top-[var(--app-header-height)] z-30 hidden w-16 flex-col items-center py-4 lg:flex">
        <span className="flex-1" />
        <nav className="flex flex-col items-center gap-2">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} aria-label={n.label} className={`${navBtn} ${active(n.href) ? "bg-accent-soft text-accent-foreground" : "text-ink"}`}>
              {n.icon}
              <Badge n={n.badge ?? 0} />
              <NavTip label={n.label} />
            </Link>
          ))}
        </nav>
        <span className="flex-1" />
        {lounge ? null : <LoungeLink />}
        <div className="mt-2">
          <MoreMenu />
        </div>
      </aside>

      <nav data-scroll-bottom className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-line bg-surface/95 px-2 py-1.5 backdrop-blur-md lg:hidden">
        {nav.slice(0, 5).map((n) => (
          <Link key={n.href} href={n.href} aria-label={n.label} className={`${navBtn} ${active(n.href) ? "text-accent" : "text-ink"}`}>
            {n.icon}
            <Badge n={n.badge ?? 0} />
          </Link>
        ))}
        {lounge ? <span className="flex-1" /> : <LoungeLink />}
        <MoreMenu up />
      </nav>

      <main className={`mx-auto w-full px-3 pt-[15px] sm:px-4 lg:pl-20 ${lounge ? "max-w-[1920px]" : "max-w-6xl"}`}>{children}</main>
      <PostModal />
      <Scrollbar />
    </div>
  );
}
