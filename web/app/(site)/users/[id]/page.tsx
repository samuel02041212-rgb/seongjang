"use client";

import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";

import { useModeration } from "@/components/moderation";
import { MonthPosts } from "@/components/month-posts";
import { useMe } from "@/components/session";
import { Avatar, Menu } from "@/components/ui";
import { api, type Author } from "@/lib/client";

/** 다른 사람 프로필: 마이페이지처럼 묵상 달력 + 그달 공개 묵상 */
export default function UserProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const me = useMe();
  const { report, block, dialog } = useModeration();
  const [user, setUser] = useState<(Author & { bio?: string | null }) | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    api<{ user: Author }>(`/api/users/${id}`)
      .then((r) => alive && setUser(r.user))
      .catch(() => alive && setError("사용자를 찾을 수 없어요."));
    return () => {
      alive = false;
    };
  }, [id]);

  if (error) return <p className="py-10 text-center text-muted">{error}</p>;

  return (
    <>
      <MonthPosts
        url={(month) => `/api/users/${id}?month=${month}`}
        empty="이달에 공개한 묵상이 없어요."
        side={
          user ? (
            <div className="flex items-center gap-4">
              <Avatar user={user} size={56} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-bold">{user.nickname}</p>
                <p className="truncate text-muted">{user.church}</p>
                {user.bio ? <p className="mt-0.5 text-sm">{user.bio}</p> : null}
              </div>
              {id !== me.id ? (
                <Menu
                  items={[
                    { label: "신고하기", onClick: () => report({ userId: id }) },
                    { label: "차단", danger: true, onClick: () => void block(user, () => router.replace("/")) },
                  ]}
                />
              ) : null}
            </div>
          ) : null
        }
      />
      {dialog}
    </>
  );
}
