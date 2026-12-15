"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { PostCard } from "@/components/post-card";
import { FEED_EVENT } from "@/components/post-modal";
import { useMe } from "@/components/session";
import { Avatar, Empty, Loading } from "@/components/ui";
import { api, kstDay, todayKst, type Post, type Reading } from "@/lib/client";

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

function Bar({ label, read, total }: { label: string; read: number; total: number }) {
  const pct = read ? Math.max(1, Math.round((read / total) * 100)) : 0;
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="w-7 text-muted">{label}</span>
      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
        <span className="block h-full bg-accent" style={{ width: `${pct}%` }} />
      </span>
      <span className="w-9 text-right text-muted">{pct}%</span>
    </div>
  );
}

function shift(month: string, by: number) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
}

/** 나: 묵상 달력 + 그달 묵상 모아보기. 날짜를 누르면 그날 글만 */
export default function MePage() {
  const me = useMe();
  const today = todayKst();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [reading, setReading] = useState<Reading | null>(null);
  const [version, setVersion] = useState(0);

  // 팝업에서 글을 지우거나 반응이 바뀌면 다시 받는다.
  useEffect(() => {
    const on = () => setVersion((v) => v + 1);
    window.addEventListener(FEED_EVENT, on);
    return () => window.removeEventListener(FEED_EVENT, on);
  }, []);

  useEffect(() => {
    let alive = true;
    api<{ posts: Post[] }>(`/api/me/posts?month=${month}`)
      .then((r) => alive && setPosts(r.posts))
      .catch(() => alive && setPosts([]));
    api<Reading>("/api/me/reading")
      .then((r) => alive && setReading(r))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [month, version]);

  const count: Record<string, number> = {};
  for (const p of posts ?? []) count[kstDay(p.createdAt)] = (count[kstDay(p.createdAt)] ?? 0) + 1;
  const shown = (posts ?? []).filter((p) => !day || kstDay(p.createdAt) === day);

  const [y, m] = month.split("-").map(Number);
  const firstWeekday = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells = [...Array<null>(firstWeekday).fill(null), ...Array.from({ length: lastDay }, (_, i) => i + 1)];

  function go(by: number) {
    setMonth(shift(month, by));
    setDay(null);
    setPosts(null);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
      <aside className="flex flex-col gap-4 lg:sticky lg:top-22 lg:self-start">
        <div className="flex items-center gap-4">
          <Avatar user={me} size={56} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-bold">{me.nickname}</p>
            <p className="truncate text-muted">{me.church}</p>
            {me.bio ? <p className="mt-0.5 text-sm">{me.bio}</p> : null}
          </div>
          <Link href="/settings" aria-label="설정" className="text-2xl">
            ⚙️
          </Link>
        </div>

        {reading ? (
          <section className="flex flex-col gap-2.5 rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-baseline justify-between">
              <h2 className="font-bold">{reading.year} 통독</h2>
              <span className="text-sm text-muted">
                {(reading.ot.read + reading.nt.read).toLocaleString()} / {(reading.ot.total + reading.nt.total).toLocaleString()}장
              </span>
            </div>
            <Bar label="구약" {...reading.ot} />
            <Bar label="신약" {...reading.nt} />
            <p className="text-xs text-muted">묵상한 본문의 장이 채워져요. 1월 1일에 새로 시작해요.</p>
          </section>
        ) : null}

        <section className="rounded-2xl border border-line bg-surface p-4">
          <div className="mb-3 flex items-center justify-between">
            <button type="button" aria-label="이전 달" onClick={() => go(-1)} className="rounded-lg px-3 py-1 text-lg hover:bg-accent-soft">
              ‹
            </button>
            <p className="font-semibold">
              {y}년 {m}월 · {Object.keys(count).length}일 묵상
            </p>
            <button
              type="button"
              aria-label="다음 달"
              onClick={() => go(1)}
              disabled={month >= today.slice(0, 7)}
              className="rounded-lg px-3 py-1 text-lg hover:bg-accent-soft disabled:opacity-30"
            >
              ›
            </button>
          </div>
          <div className="grid grid-cols-7 text-center text-xs text-muted">
            {WEEK.map((w) => (
              <span key={w} className="py-1">
                {w}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {cells.map((d, i) => {
              if (!d) return <span key={`e${i}`} />;
              const date = `${month}-${String(d).padStart(2, "0")}`;
              const done = !!count[date];
              return (
                <button
                  key={date}
                  type="button"
                  disabled={!done}
                  onClick={() => setDay(day === date ? null : date)}
                  className="flex h-11 items-center justify-center"
                >
                  <span
                    className={`flex size-9 items-center justify-center rounded-full text-sm ${done ? "bg-accent font-bold text-accent-foreground" : ""} ${date === today ? "ring-[1.5px] ring-ink" : ""} ${day === date ? "ring-2 ring-ink" : ""}`}
                  >
                    {d}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
        <p className="text-center text-sm text-muted">묵상을 올린 날을 누르면 그날 글만 보여요.</p>
      </aside>

      <main className="mx-auto flex w-full max-w-xl flex-col gap-4">
        <h1 className="font-display text-lg">
          {day ? `${Number(day.slice(5, 7))}월 ${Number(day.slice(8))}일 묵상` : `${m}월의 묵상`}
          {day ? (
            <button type="button" onClick={() => setDay(null)} className="ml-3 text-sm font-normal text-muted hover:text-ink">
              전체 보기
            </button>
          ) : null}
        </h1>
        {!posts ? <Loading /> : !shown.length ? <Empty text="이달에 올린 묵상이 없어요." /> : null}
        {shown.map((p) => (
          <PostCard key={p.id} post={p} />
        ))}
      </main>
    </div>
  );
}
