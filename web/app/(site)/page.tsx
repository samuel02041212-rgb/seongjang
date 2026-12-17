"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { PassageText } from "@/components/passage";
import { PhotoViewer } from "@/components/photo-viewer";
import { PostCard } from "@/components/post-card";
import { useSession } from "@/components/session";
import { useFeed } from "@/components/use-feed";
import { Empty, Loading } from "@/components/ui";
import { api, todayKst, type Community } from "@/lib/client";

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

/** `YYYY-MM-DD`를 n일 옮긴다. */
function shiftDay(day: string, n: number) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function dayLabel(day: string) {
  const d = new Date(`${day}T00:00:00Z`);
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${WEEK[d.getUTCDay()]})`;
}

export default function Home() {
  const { communityId } = useSession();
  const [info, setInfo] = useState<Community | null>(null);
  // null이면 최신순, 날짜면 그날 글만
  const [date, setDate] = useState<string | null>(null);
  const [photo, setPhoto] = useState<number | null>(null); // 공지 사진 크게 보기
  const today = todayKst();
  const q = date ? `?date=${date}` : "";
  const { posts, loading, error, sentinel } = useFeed(communityId ? `/api/communities/${communityId}/posts${q}` : null);

  useEffect(() => {
    if (!communityId) return;
    let alive = true;
    api<Community>(`/api/communities/${communityId}${q}`)
      .then((c) => alive && setInfo(c))
      .catch(() => alive && setInfo(null));
    return () => {
      alive = false;
    };
  }, [communityId, q]);

  const hasSide = !!(info?.todayPassage || info?.notice || info?.canManage);
  const passageTitle = date && date !== today ? `${dayLabel(date)} 본문` : "오늘의 본문";
  const tab = (label: string, active: boolean, onClick: () => void) => (
    <button type="button" onClick={onClick} className={`text-sm ${active ? "font-bold text-ink" : "text-muted hover:text-ink"}`}>
      {label}
    </button>
  );

  return (
    <div className={`grid gap-6 ${hasSide ? "lg:grid-cols-[minmax(0,1fr)_360px]" : ""}`}>
      <main className="mx-auto flex w-full max-w-[calc(36rem*1.3*0.95)] flex-col gap-7">
        {info?.todayPassage ? (
          <Link href={`/write?ref=${encodeURIComponent(info.todayPassage.ref)}`} className="rounded-2xl bg-accent p-4 text-accent-foreground lg:hidden">
            <span className="block text-xs font-semibold">{passageTitle}</span>
            <span className="block text-lg font-bold">📖 {info.todayPassage.label}</span>
          </Link>
        ) : null}

        <div className="-mb-3 flex min-h-8 items-center gap-4 px-1">
          {tab("최신순", !date, () => setDate(null))}
          {tab("날짜별", !!date, () => setDate(date ?? today))}
          {date ? (
            <div className="ml-auto flex items-center gap-2">
              <button type="button" aria-label="이전 날" onClick={() => setDate(shiftDay(date, -1))} className="px-2 text-lg hover:text-accent">
                ‹
              </button>
              <button type="button" onClick={() => setDate(today)} className="text-sm font-bold">
                {date === today ? "오늘" : dayLabel(date)}
              </button>
              <button
                type="button"
                aria-label="다음 날"
                disabled={date >= today}
                onClick={() => setDate(shiftDay(date, 1))}
                className="px-2 text-lg hover:text-accent disabled:opacity-30"
              >
                ›
              </button>
            </div>
          ) : null}
        </div>

        {loading ? <Loading /> : null}
        {!loading && !posts.length ? (
          <Empty text={error ?? (date ? "이 날 올라온 묵상이 없어요." : "아직 올라온 묵상이 없어요. 첫 묵상을 나눠 보세요!")} />
        ) : null}
        {posts.map((p) => (
          <PostCard key={p.id} post={p} />
        ))}
        <div ref={sentinel} />
      </main>

      <aside className={hasSide ? "hidden lg:block" : "hidden"}>
        <div className="sticky top-22 flex max-h-[calc(100vh-6rem)] flex-col gap-4 overflow-y-auto pb-6">
          {info?.todayPassage ? (
            <section className="rounded-2xl bg-accent-soft p-5">
              <p className="text-xs font-semibold text-muted">{passageTitle}</p>
              <h2 className="mb-3 text-lg font-bold">📖 {info.todayPassage.label}</h2>
              <PassageText refKey={info.todayPassage.ref} className="text-[15px]" />
              <Link
                href={`/write?ref=${encodeURIComponent(info.todayPassage.ref)}`}
                className="mt-4 block rounded-xl bg-accent py-2.5 text-center text-sm font-semibold text-accent-foreground hover:brightness-95"
              >
                이 본문으로 묵상 쓰기
              </Link>
            </section>
          ) : null}

          {info?.notice ? (
            <section className="rounded-2xl border border-line bg-surface p-4">
              <h2 className="mb-1 font-semibold">📢 {info.notice.title}</h2>
              <p className="whitespace-pre-wrap text-sm text-muted">{info.notice.body}</p>
              {info.notice.images.length ? (
                <div className="mt-3 grid grid-cols-2 gap-1">
                  {info.notice.images.map((url, i) => (
                    <button key={url} type="button" onClick={() => setPhoto(i)} className="aspect-square">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt="" className="size-full object-cover" />
                    </button>
                  ))}
                </div>
              ) : null}
            </section>
          ) : null}

          {info?.canManage ? (
            <Link href={`/communities/${info.id}/manage`} className="px-2 text-sm text-muted hover:text-ink">
              ⚙️ 공동체 관리{info.pendingCount ? ` · 가입 신청 ${info.pendingCount}건` : ""}
            </Link>
          ) : null}
        </div>
      </aside>
      {photo !== null && info?.notice ? (
        <PhotoViewer images={info.notice.images.map((url) => ({ url, width: 0, height: 0 }))} start={photo} onClose={() => setPhoto(null)} />
      ) : null}
    </div>
  );
}
