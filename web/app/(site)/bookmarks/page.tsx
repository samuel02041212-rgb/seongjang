"use client";

import { PostCard } from "@/components/post-card";
import { useFeed } from "@/components/use-feed";
import { Empty, Loading } from "@/components/ui";

/** 북마크 목록 (웹에서만) */
export default function Bookmarks() {
  const { posts, loading, error, sentinel } = useFeed("/api/me/bookmarks");
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4">
      <h1 className="font-display text-2xl">🔖 북마크</h1>
      {loading ? <Loading /> : !posts.length ? <Empty text={error ?? "북마크한 묵상이 없어요. 글의 🔖를 누르면 여기에 모여요."} /> : null}
      {posts.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
      <div ref={sentinel} />
    </main>
  );
}
