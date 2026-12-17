"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { useModeration } from "@/components/moderation";
import { PassageText } from "@/components/passage";
import { PostCard } from "@/components/post-card";
import { useMe } from "@/components/session";
import { Avatar, Button, Empty, Loading, Menu } from "@/components/ui";
import { api, errorText, timeAgo, type Comment, type Post } from "@/lib/client";

// 지금 팝업으로 연 글 id. 어느 화면에서든 openPost(id)로 연다.
let openId: string | null = null;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export function openPost(id: string | null) {
  openId = id;
  listeners.forEach((fn) => fn());
}

/** 팝업에서 바뀐 글을 목록에 알린다. post가 null이면 삭제, 이벤트 detail이 없으면 목록 전체 새로 고침 */
export const FEED_EVENT = "feed-changed";
const notify = (detail?: { id: string; post: Post | null }) => window.dispatchEvent(new CustomEvent(FEED_EVENT, { detail }));

type View = { passage: boolean; side: boolean }; // 본문 칸 보이기 · 댓글을 오른쪽 칸에
const VIEW_KEY = "post-view";

function PostView({
  id,
  view,
  onClose,
}: {
  id: string;
  view: View;
  onClose: (detail?: { id: string; post: Post | null }) => void;
}) {
  const router = useRouter();
  const me = useMe();
  const { report, block, dialog } = useModeration();
  const [post, setPost] = useState<Post | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState("");
  const sending = useRef(false); // 등록을 연달아 눌러도 한 번만 올라가게
  const [replyTo, setReplyTo] = useState<Comment | null>(null);

  const load = useCallback(async () => {
    try {
      const [p, cs] = await Promise.all([api<Post>(`/api/posts/${id}`), api<{ comments: Comment[] }>(`/api/posts/${id}/comments`)]);
      setPost(p);
      setComments(cs.comments);
    } catch (e) {
      setError(errorText(e));
    }
  }, [id]);

  useEffect(() => {
    let alive = true;
    Promise.all([api<Post>(`/api/posts/${id}`), api<{ comments: Comment[] }>(`/api/posts/${id}/comments`)])
      .then(([p, cs]) => {
        if (!alive) return;
        setPost(p);
        setComments(cs.comments);
      })
      .catch((e) => alive && setError(errorText(e)));
    return () => {
      alive = false;
    };
  }, [id]);

  async function remove() {
    if (!confirm("묵상을 삭제할까요? 삭제하면 되돌릴 수 없어요.")) return;
    try {
      await api(`/api/posts/${id}`, "DELETE");
      onClose({ id, post: null });
    } catch (e) {
      alert(errorText(e));
    }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (sending.current) return;
    sending.current = true;
    try {
      await api(`/api/posts/${id}/comments`, "POST", { body: text, parentId: replyTo?.id ?? null });
      setText("");
      setReplyTo(null);
      void load();
    } catch (err) {
      alert(errorText(err));
    } finally {
      sending.current = false;
    }
  }

  if (error) return <Empty text={error} />;
  if (!post) return <Loading />;

  const staff = me.role !== "USER";
  const postMenu = [
    ...(post.mine
      ? [
          {
            label: "수정",
            onClick: () => {
              onClose();
              router.push(`/write?edit=${post.id}`);
            },
          },
          { label: "삭제", onClick: () => void remove(), danger: true },
        ]
      : [
          { label: "신고하기", onClick: () => report({ postId: post.id }) },
          { label: "작성자 차단", onClick: () => void block(post.author, () => onClose(undefined)), danger: true },
        ]),
    ...(staff
      ? [
          {
            label: post.hidden ? "숨김 해제 (임원)" : "숨기기 (임원)",
            danger: !post.hidden,
            onClick: () => void api(`/api/posts/${id}/hidden`, post.hidden ? "DELETE" : "PUT").then(load, (e) => alert(errorText(e))),
          },
        ]
      : []),
  ];

  const commentMenu = (cm: Comment) => [
    { label: "답글 달기", onClick: () => setReplyTo(cm) },
    ...(cm.mine || post.mine || staff
      ? [
          {
            label: "삭제",
            danger: true,
            onClick: () => {
              if (confirm("댓글을 삭제할까요?")) void api(`/api/comments/${cm.id}`, "DELETE").then(load, (e) => alert(errorText(e)));
            },
          },
        ]
      : []),
    ...(!cm.mine
      ? [
          { label: "신고하기", onClick: () => report({ commentId: cm.id }) },
          { label: "작성자 차단", danger: true, onClick: () => void block(cm.author, () => void load()) },
        ]
      : []),
  ];

  const profile = () => onClose();
  const top = comments.filter((x) => !x.parentId).reverse(); // 최신 댓글이 위로 (답글은 원래 순서)
  const row = (cm: Comment, reply: boolean) => (
    <div key={cm.id} className={`flex gap-3 py-3 ${reply ? "pl-12" : ""}`}>
      <Link href={`/users/${cm.author.id}`} onClick={profile}>
        <Avatar user={cm.author} size={reply ? 28 : 34} />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="text-sm">
          <Link href={`/users/${cm.author.id}`} onClick={profile} className="font-semibold">
            {cm.author.nickname}
          </Link>
          <span className="ml-2 text-xs text-muted">{timeAgo(cm.createdAt)}</span>
        </p>
        <p className="whitespace-pre-wrap break-words">{cm.body}</p>
        <button type="button" onClick={() => setReplyTo(reply ? comments.find((x) => x.id === cm.parentId) ?? cm : cm)} className="mt-1 text-xs text-muted hover:text-ink">
          답글 달기
        </button>
      </div>
      <Menu items={commentMenu(cm)} />
    </div>
  );

  const commentBox = (
    <>
      <h2 className="mb-2 font-semibold">댓글 {comments.length}</h2>
          <form onSubmit={send} className="flex flex-col gap-2 border border-line bg-bg p-3">
            {replyTo ? (
              <button type="button" onClick={() => setReplyTo(null)} className="self-start text-xs text-muted">
                {replyTo.author.nickname}님에게 답글 · 취소 ✕
              </button>
            ) : null}
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={replyTo ? "답글 달기" : "댓글 달기"}
              rows={2}
              className="resize-y bg-transparent outline-none placeholder:text-muted"
            />
            <Button type="submit" disabled={!text.trim()} className="self-end px-6">
              등록
            </Button>
          </form>
          <div className="divide-y divide-line">
            {top.map((cm) => [row(cm, false), ...comments.filter((x) => x.parentId === cm.id).map((r) => row(r, true))])}
          </div>
          {!comments.length ? <Empty text="첫 댓글을 남겨 주세요." /> : null}
    </>
  );

  return (
    <div className="flex h-full">
      {post.passageValid && view.passage ? (
        <aside className="hidden w-[340px] shrink-0 overflow-y-auto border-r border-line bg-accent-soft p-6 lg:block">
          {post.passages
            .filter((x) => x.valid)
            .map((x) => (
              <div key={x.key} className="mb-6">
                <h2 className="mb-3 text-lg font-bold">📖 {x.label}</h2>
                <PassageText refKey={x.key} className="text-[15px]" />
              </div>
            ))}
        </aside>
      ) : null}

      {/* 글 칸은 넓은 화면에서 너비를 고정하고, 본문·댓글 칸은 옆에 붙었다 빠진다 */}
      <div className="min-w-0 flex-1 overflow-y-auto lg:w-[600px] lg:flex-initial">
        {post.hidden ? <p className="mx-5 mt-5 bg-red-500/10 px-4 py-2.5 text-sm text-red-500">임원·관리자가 숨긴 글이에요. 작성자와 임원만 볼 수 있어요.</p> : null}
        <PostCard post={post} full menu={postMenu} />
        {/* 댓글: 아래에 두거나, 넓은 화면에서 오른쪽 칸으로 */}
        <section className={`border-t border-line px-5 py-4 sm:px-6 ${view.side ? "lg:hidden" : ""}`}>{commentBox}</section>
      </div>

      {view.side ? (
        <aside className="hidden w-[360px] shrink-0 overflow-y-auto border-l border-line px-5 py-4 lg:block">{commentBox}</aside>
      ) : null}
      {dialog}
    </div>
  );
}

/** 팝업 위쪽 보기 버튼. 켜져 있으면 진하게 */
function ViewButton({ on, label, onClick, children }: { on: boolean; label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={on}
      onClick={onClick}
      className={`flex size-9 items-center justify-center hover:text-ink ${on ? "text-ink" : "text-muted/60"}`}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
        {children}
      </svg>
    </button>
  );
}

/** 글 상세 팝업. 로그인한 화면 틀(Shell)에 한 번만 둔다. */
export function PostModal() {
  const id = useSyncExternalStore(
    subscribe,
    () => openId,
    () => null,
  );
  // 팝업 보기 방식. 고른 대로 다음에도 연다.
  const [view, setView] = useState<View>(() => {
    try {
      return { passage: true, side: false, ...JSON.parse(localStorage.getItem(VIEW_KEY) ?? "{}") };
    } catch {
      return { passage: true, side: false };
    }
  });
  const toggle = (key: keyof View) =>
    setView((v) => {
      const next = { ...v, [key]: !v[key] };
      localStorage.setItem(VIEW_KEY, JSON.stringify(next));
      return next;
    });

  const close = useCallback(
    (detail?: { id: string; post: Post | null }) => {
      const was = openId;
      openPost(null);
      if (!was) return;
      if (detail) return notify(detail);
      // 반응·댓글 수가 바뀌었을 수 있어 그 글만 새로 받아 목록에 반영한다.
      void api<Post>(`/api/posts/${was}`).then(
        (post) => notify({ id: was, post }),
        () => notify(),
      );
    },
    [],
  );

  useEffect(() => {
    if (!id) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", esc);
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", esc);
      html.style.overflow = prev;
    };
  }, [id, close]);

  if (!id) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 sm:p-6" onClick={() => close()}>
      <div
        role="dialog"
        aria-modal
        className="flex h-full w-full max-w-full flex-col overflow-hidden bg-surface shadow-2xl sm:h-[min(860px,100%)] lg:w-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-end gap-1 border-b border-line px-3 py-1.5">
          <div className="hidden items-center gap-1 lg:flex">
            <ViewButton on={view.passage} onClick={() => toggle("passage")} label={view.passage ? "본문 숨기기" : "본문 보기"}>
              <path d="M2 5.5C4.5 4 7.5 4 12 6c4.5-2 7.5-2 10-.5V19c-2.5-1.5-5.5-1.5-10 .5-4.5-2-7.5-2-10-.5z" />
              <path d="M12 6v13.5" />
            </ViewButton>
            <ViewButton on={view.side} onClick={() => toggle("side")} label={view.side ? "댓글을 글 아래로" : "댓글을 오른쪽 칸으로"}>
              <rect x="3" y="4" width="18" height="16" rx="1" />
              <path d="M15 4v16" />
            </ViewButton>
            <span className="mx-1 h-5 w-px bg-line" />
          </div>
          <button type="button" aria-label="닫기" onClick={() => close()} className="flex size-9 items-center justify-center text-muted hover:text-ink">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <div className="min-h-0 flex-1">
          <PostView key={id} id={id} view={view} onClose={close} />
        </div>
      </div>
    </div>
  );
}
