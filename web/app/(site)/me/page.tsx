"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { MonthPosts } from "@/components/month-posts";
import { FEED_EVENT } from "@/components/post-modal";
import { useMe } from "@/components/session";
import { Avatar } from "@/components/ui";
import { api, type Reading } from "@/lib/client";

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

/** 나: 프로필 · 통독 현황 · 묵상 달력 + 그달 묵상(나만 보기 포함) */
export default function MePage() {
  const me = useMe();
  const [reading, setReading] = useState<Reading | null>(null);

  useEffect(() => {
    const load = () => void api<Reading>("/api/me/reading").then(setReading, () => {});
    load();
    window.addEventListener(FEED_EVENT, load);
    return () => window.removeEventListener(FEED_EVENT, load);
  }, []);

  return (
    <MonthPosts
      url={(month) => `/api/me/posts?month=${month}`}
      empty="이달에 올린 묵상이 없어요."
      side={
        <>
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
        </>
      }
    />
  );
}
