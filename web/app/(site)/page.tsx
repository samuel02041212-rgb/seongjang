"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { PassageText } from "@/components/passage";
import { PostCard } from "@/components/post-card";
import { useSession } from "@/components/session";
import { useFeed } from "@/components/use-feed";
import { Empty, Loading } from "@/components/ui";
import { api, type Community } from "@/lib/client";

export default function Home() {
  const { communityId } = useSession();
  const [info, setInfo] = useState<Community | null>(null);
  const { posts, loading, error, sentinel } = useFeed(communityId ? `/api/communities/${communityId}/posts` : null);

  useEffect(() => {
    if (!communityId) return;
    let alive = true;
    api<Community>(`/api/communities/${communityId}`)
      .then((c) => alive && setInfo(c))
      .catch(() => alive && setInfo(null));
    return () => {
      alive = false;
    };
  }, [communityId]);

  const hasSide = !!(info?.todayPassage || info?.notice || info?.canManage);

  return (
    <div className={`grid gap-6 ${hasSide ? "lg:grid-cols-[minmax(0,1fr)_360px]" : ""}`}>
      <main className="mx-auto flex w-full max-w-[calc(36rem*1.3*0.95)] flex-col gap-7">
        {info?.todayPassage ? (
          <Link href={`/write?ref=${encodeURIComponent(info.todayPassage.ref)}`} className="rounded-2xl bg-accent p-4 text-accent-foreground lg:hidden">
            <span className="block text-xs font-semibold">오늘의 본문</span>
            <span className="block text-lg font-bold">📖 {info.todayPassage.label}</span>
          </Link>
        ) : null}

        {loading ? <Loading /> : null}
        {!loading && !posts.length ? <Empty text={error ?? "아직 올라온 묵상이 없어요. 첫 묵상을 나눠 보세요!"} /> : null}
        {posts.map((p) => (
          <PostCard key={p.id} post={p} />
        ))}
        <div ref={sentinel} />
      </main>

      <aside className={hasSide ? "hidden lg:block" : "hidden"}>
        <div className="sticky top-22 flex max-h-[calc(100vh-6rem)] flex-col gap-4 overflow-y-auto pb-6">
          {info?.todayPassage ? (
            <section className="rounded-2xl bg-accent-soft p-5">
              <p className="text-xs font-semibold text-muted">오늘의 본문</p>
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
            </section>
          ) : null}

          {info?.canManage ? (
            <Link href={`/communities/${info.id}/manage`} className="px-2 text-sm text-muted hover:text-ink">
              ⚙️ 공동체 관리{info.pendingCount ? ` · 가입 신청 ${info.pendingCount}건` : ""}
            </Link>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
