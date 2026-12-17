"use client";

import { useSyncExternalStore } from "react";

import { PostCard } from "@/components/post-card";
import { openPost } from "@/components/post-modal";
import { kstDay, type Post } from "@/lib/client";

const KEY = "post-list-view";
type View = "list" | "card";

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => (listeners.add(fn), () => void listeners.delete(fn));
const read = (): View => (localStorage.getItem(KEY) === "card" ? "card" : "list");

/** 목록(제목만) / 펼쳐보기(카드) 선택. 고른 것은 기억한다 */
export function usePostView() {
  const view = useSyncExternalStore(subscribe, read, () => "list" as View);
  const change = (v: View) => {
    localStorage.setItem(KEY, v);
    listeners.forEach((fn) => fn());
  };
  return [view, change] as const;
}

export function ViewToggle({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  const btn = (v: View, label: string) => (
    <button
      type="button"
      onClick={() => onChange(v)}
      aria-pressed={view === v}
      className={`px-3 py-1 text-sm ${view === v ? "bg-accent font-semibold text-accent-foreground" : "text-muted hover:text-ink"}`}
    >
      {label}
    </button>
  );
  return (
    <div className="flex border border-line bg-surface">
      {btn("list", "목록")}
      {btn("card", "펼쳐보기")}
    </div>
  );
}

const dateLabel = (iso: string) => {
  const d = kstDay(iso);
  return `${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일`;
};

/** 글 목록: 한 줄에 제목, 아래 작게 본문 범위. 누르면 글 팝업 (author: 남의 글이 섞인 곳이면 작성자 표시) */
export function PostList({ posts, author }: { posts: Post[]; author?: boolean }) {
  if (!posts.length) return null;
  return (
    <ul className="divide-y divide-line border border-line bg-surface">
      {posts.map((p) => {
        const title = p.title || p.passageLabel || p.body.split("\n")[0] || "사진";
        const sub = p.title ? p.passageLabel : null;
        return (
          <li key={p.id}>
            <button type="button" onClick={() => openPost(p.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-accent-soft">
              <span className="w-16 shrink-0 text-xs text-muted">{dateLabel(p.createdAt)}</span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate font-semibold text-ink">{title}</span>
                {author || sub || p.fromStudy || p.visibility === "PRIVATE" ? (
                  <span className="flex min-w-0 items-center gap-2 text-xs text-muted">
                    {author ? <span className="shrink-0 text-ink">{p.author.nickname}</span> : null}
                    {p.fromStudy ? <span className="shrink-0 bg-accent-soft px-1 text-ink">📚 연구</span> : null}
                    {p.visibility === "PRIVATE" ? <span className="shrink-0">🔒 나만 보기</span> : null}
                    {sub ? <span className="truncate">📖 {sub}</span> : null}
                  </span>
                ) : null}
              </span>
              <span className="flex shrink-0 gap-2 text-xs text-muted">
                {p.likeCount ? <span>♥ {p.likeCount}</span> : null}
                {p.commentCount ? <span>💬 {p.commentCount}</span> : null}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** 보기 방식에 따라 목록 또는 카드 */
export function PostsView({ posts, view, author }: { posts: Post[]; view: View; author?: boolean }) {
  return view === "list" ? (
    <PostList posts={posts} author={author} />
  ) : (
    <>
      {posts.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
    </>
  );
}
