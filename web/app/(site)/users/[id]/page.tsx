"use client";

import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";

import { useModeration } from "@/components/moderation";
import { PostCard } from "@/components/post-card";
import { useMe } from "@/components/session";
import { useFeed } from "@/components/use-feed";
import { Avatar, Empty, Loading, Menu } from "@/components/ui";
import { api, type Author } from "@/lib/client";

/** 다른 사람 프로필: 내가 볼 수 있는 공개 묵상 */
export default function UserProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const me = useMe();
  const { report, block, dialog } = useModeration();
  const [user, setUser] = useState<Author | null>(null);
  const { posts, loading, error, sentinel } = useFeed(`/api/users/${id}`);

  useEffect(() => {
    let alive = true;
    api<{ user: Author }>(`/api/users/${id}`)
      .then((r) => alive && setUser(r.user))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [id]);

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4">
      {user ? (
        <section className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-5">
          <Avatar user={user} size={64} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-bold">{user.nickname}</p>
            <p className="truncate text-muted">{user.church}</p>
            {user.bio ? <p className="mt-1 text-sm">{user.bio}</p> : null}
          </div>
          {id !== me.id ? (
            <Menu
              items={[
                { label: "신고하기", onClick: () => report({ userId: id }) },
                { label: "차단", danger: true, onClick: () => void block(user, () => router.replace("/")) },
              ]}
            />
          ) : null}
        </section>
      ) : null}
      {loading ? <Loading /> : !posts.length ? <Empty text={error ?? "공개한 묵상이 없어요."} /> : null}
      {posts.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
      <div ref={sentinel} />
      {dialog}
    </main>
  );
}
