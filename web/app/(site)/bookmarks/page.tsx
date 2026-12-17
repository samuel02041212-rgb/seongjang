"use client";

import { PostsView, usePostView, ViewToggle } from "@/components/post-list";
import { useFeed } from "@/components/use-feed";
import { Empty, Loading } from "@/components/ui";

/** 북마크 목록 (웹에서만) */
export default function Bookmarks() {
  const { posts, loading, error, sentinel } = useFeed("/api/me/bookmarks");
  const [view, setView] = usePostView();
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4">
      <div className="flex items-center gap-3">
        <h1 className="flex-1 font-display text-2xl">🔖 북마크</h1>
        <ViewToggle view={view} onChange={setView} />
      </div>
      {loading ? <Loading /> : !posts.length ? <Empty text={error ?? "북마크한 묵상이 없어요. 글의 🔖를 누르면 여기에 모여요."} /> : null}
      <PostsView posts={posts} view={view} author />
      <div ref={sentinel} />
    </main>
  );
}
