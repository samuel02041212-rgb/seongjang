"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useCallback, useEffect, useState } from "react";

import { useModeration } from "@/components/moderation";
import { PassageText } from "@/components/passage";
import { PostCard } from "@/components/post-card";
import { useMe } from "@/components/session";
import { Avatar, Button, Empty, Loading, Menu } from "@/components/ui";
import { api, errorText, timeAgo, type Comment, type Post } from "@/lib/client";

export default function PostDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const me = useMe();
  const { report, block, dialog } = useModeration();
  const [post, setPost] = useState<Post | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState("");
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
      router.replace("/");
    } catch (e) {
      alert(errorText(e));
    }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api(`/api/posts/${id}/comments`, "POST", { body: text, parentId: replyTo?.id ?? null });
      setText("");
      setReplyTo(null);
      void load();
    } catch (err) {
      alert(errorText(err));
    }
  }

  if (error) return <Empty text={error} />;
  if (!post) return <Loading />;

  const staff = me.role !== "USER";
  const postMenu = [
    ...(post.mine
      ? [
          { label: "수정", onClick: () => router.push(`/write?edit=${post.id}`) },
          { label: "삭제", onClick: () => void remove(), danger: true },
        ]
      : [
          { label: "신고하기", onClick: () => report({ postId: post.id }) },
          { label: "작성자 차단", onClick: () => void block(post.author, () => router.replace("/")), danger: true },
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

  const top = comments.filter((x) => !x.parentId);
  const row = (cm: Comment, reply: boolean) => (
    <div key={cm.id} className={`flex gap-3 py-3 ${reply ? "pl-12" : ""}`}>
      <Link href={`/users/${cm.author.id}`}>
        <Avatar user={cm.author} size={reply ? 28 : 34} />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="text-sm">
          <Link href={`/users/${cm.author.id}`} className="font-semibold">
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

  return (
    <div className={`grid gap-6 ${post.passageRef ? "lg:grid-cols-[minmax(0,1fr)_380px]" : ""}`}>
      <main className="mx-auto w-full max-w-2xl">
        {post.hidden ? <p className="mb-3 rounded-xl bg-red-500/10 px-4 py-2.5 text-sm text-red-500">임원·관리자가 숨긴 글이에요. 작성자와 임원만 볼 수 있어요.</p> : null}
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          <PostCard post={post} full menu={postMenu} />
        </div>

        <section className="mt-6">
          <h2 className="mb-2 font-semibold">댓글 {comments.length}</h2>
          <form onSubmit={send} className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-3">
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
        </section>
      </main>

      {post.passageRef ? (
        <aside className="hidden lg:block">
          <section className="sticky top-22 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl bg-accent-soft p-5">
            <h2 className="mb-3 text-lg font-bold">📖 {post.passageLabel}</h2>
            <PassageText refKey={post.passageRef} className="text-[15px]" />
          </section>
        </aside>
      ) : null}
      {dialog}
    </div>
  );
}
