"use client";

import Link from "next/link";
import { useState } from "react";

import { PassageChip } from "@/components/passage";
import { PhotoViewer } from "@/components/photo-viewer";
import { openPost } from "@/components/post-modal";
import { Avatar, Menu } from "@/components/ui";
import { api, errorText, timeAgo, type Post } from "@/lib/client";

type Reactions = Pick<Post, "likeCount" | "liked" | "bookmarked">;

function Photos({ images }: { images: Post["images"] }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const first = images[0];
  // 세로 4:5 ~ 가로 1.91:1 사이로 맞춘다.
  const ratio = Math.min(Math.max(first.width / first.height, 0.8), 1.91);
  const stop = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };
  const go = (e: React.MouseEvent, d: number) => {
    stop(e);
    setIndex((i) => (i + d + images.length) % images.length);
  };
  const arrow = "absolute top-1/2 -translate-y-1/2 rounded-full bg-black/40 px-2.5 py-1 text-white hover:bg-black/60";
  return (
    <div onClick={stop}>
      <div className="relative cursor-zoom-in overflow-hidden bg-black/5" style={{ aspectRatio: ratio }} onClick={() => setOpen(true)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[index].url} alt="" className="size-full object-cover" />
        {images.length > 1 ? (
          <>
            <button type="button" aria-label="이전 사진" onClick={(e) => go(e, -1)} className={`${arrow} left-2`}>
              ‹
            </button>
            <button type="button" aria-label="다음 사진" onClick={(e) => go(e, 1)} className={`${arrow} right-2`}>
              ›
            </button>
          </>
        ) : null}
      </div>
      {images.length > 1 ? (
        <div className="flex justify-center gap-1.5 pt-2.5">
          {images.map((img, i) => (
            <button
              key={img.url}
              type="button"
              aria-label={`${i + 1}번째 사진`}
              onClick={() => setIndex(i)}
              className={`size-1.5 rounded-full ${i === index ? "bg-ink" : "bg-line"}`}
            />
          ))}
        </div>
      ) : null}
      {open ? <PhotoViewer images={images} start={index} onClose={() => setOpen(false)} /> : null}
    </div>
  );
}

const ICONS = {
  heart: "M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z",
  comment: "M4 5.5h16v11H9l-5 4v-15Z",
  bookmark: "M6.5 3.5h11v17L12 16.5l-5.5 4v-17Z",
};

function ReactionButton({ icon, label, count, active, onClick }: { icon: keyof typeof ICONS; label: string; count?: number; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
      className={`flex items-center gap-1.5 rounded-lg px-2 py-1 hover:bg-accent-soft ${active ? "text-accent" : "text-muted"}`}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
        <path d={ICONS[icon]} />
      </svg>
      {count !== undefined ? <span className={`text-sm text-ink ${active ? "font-bold" : ""}`}>{count}</span> : null}
    </button>
  );
}

type MenuItem = { label: string; onClick: () => void; danger?: boolean };

/** 묵상 카드. full이면 글 상세(글 전체, 누르기 없음) */
export function PostCard({ post, full, menu = [] }: { post: Post; full?: boolean; menu?: MenuItem[] }) {
  const [r, setR] = useState<Reactions>(post);
  // 팝업에서 바뀐 글이 들어오면 반응 수를 맞춘다.
  const [seen, setSeen] = useState(post);
  if (seen !== post) {
    setSeen(post);
    setR(post);
  }

  async function toggle(type: "like" | "bookmark") {
    const on = type === "like" ? !r.liked : !r.bookmarked;
    const prev = r;
    setR({
      ...r,
      ...(type === "like" ? { liked: on, likeCount: r.likeCount + (on ? 1 : -1) } : {}),
      ...(type === "bookmark" ? { bookmarked: on } : {}),
    });
    try {
      setR(await api<Reactions>(`/api/posts/${post.id}/reactions/${type}`, on ? "PUT" : "DELETE"));
    } catch (e) {
      setR(prev);
      alert(errorText(e));
    }
  }

  const open = () => openPost(post.id);
  const meta = [post.author.church, timeAgo(post.createdAt), post.edited ? "수정됨" : null, post.visibility === "PRIVATE" ? "🔒 나만 보기" : null]
    .filter(Boolean)
    .join(" · ");

  const card = (
    <article className={full ? "" : "overflow-hidden rounded-md bg-surface"}>
      <header className="flex items-start gap-3 px-[22px] pt-[22px] sm:px-[26px]">
        {/* 제목 · 본문 범위 · 작성자 줄 사이를 고르게 (작성자 줄은 사진이 있어 조금 더 띄움) */}
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          {post.title || post.passageLabel ? (
            <h2 className="feed-post-book-title font-display text-[20px] leading-snug text-ink">{post.title || post.passageLabel}</h2>
          ) : null}
          {post.fromStudy || (!full && post.title && post.passageLabel) ? (
            <p className="feed-post-book-meta flex flex-wrap items-center gap-2 text-xs font-medium text-muted">
              {post.fromStudy ? <span className="bg-accent-soft px-1.5 py-0.5 text-ink">📚 연구</span> : null}
              {!full && post.title && post.passageLabel ? <span>📖 {post.passageLabel}</span> : null}
            </p>
          ) : null}
          <Link href={`/users/${post.author.id}`} onClick={() => openPost(null)} className="mt-1 flex min-w-0 items-center gap-2 text-xs text-muted hover:text-ink">
            <Avatar user={post.author} size={20} />
            <span className="truncate">
              <span className="font-medium text-ink">{post.author.nickname}</span> · {meta}
            </span>
          </Link>
        </div>
        <Menu items={menu} />
      </header>

      <div
        onClick={full ? undefined : open}
        className={full ? "" : "cursor-pointer"}
        role={full ? undefined : "link"}
      >
        {post.images.length ? (
          <div className="mt-4">
            <Photos images={post.images} />
          </div>
        ) : null}
        <div className="flex flex-col items-start gap-2 px-[22px] pt-4 sm:px-[26px]">
          {full && post.passages.length ? (
            <div className="flex flex-wrap gap-2">
              {post.passages.map((x) =>
                x.valid ? (
                  <PassageChip key={x.key} refKey={x.key} label={x.label} />
                ) : (
                  <span key={x.key} className="px-1 py-1 text-sm text-muted">
                    📖 {x.label}
                  </span>
                ),
              )}
            </div>
          ) : null}
          {post.body ? (
            <p
              className={`feed-post-book font-emotional w-full text-ink ${full ? "text-[16px]" : post.images.length ? "line-clamp-3" : "line-clamp-[10]"}`}
            >
              {post.body}
            </p>
          ) : null}
        </div>
      </div>

      <footer className="flex items-center gap-2 px-3 py-2.5 sm:px-4">
        <ReactionButton icon="heart" label="좋아요" count={r.likeCount} active={r.liked} onClick={() => void toggle("like")} />
        {!full ? <ReactionButton icon="comment" label="댓글" count={post.commentCount} active={post.commented} onClick={open} /> : null}
        <span className="flex-1" />
        <ReactionButton icon="bookmark" label="북마크" active={r.bookmarked} onClick={() => void toggle("bookmark")} />
      </footer>
    </article>
  );

  if (full) return card;
  // 예전 카드처럼 노란빛 테두리
  return (
    <div className="rounded-lg bg-gradient-to-br from-accent/40 via-line to-accent/20 p-[2px] shadow-[0_1px_3px_rgba(0,0,0,0.06)] transition hover:from-accent/60 hover:to-accent/40 hover:shadow-[0_4px_14px_rgba(0,0,0,0.08)] dark:from-accent/25 dark:to-accent/10">
      {card}
    </div>
  );
}
