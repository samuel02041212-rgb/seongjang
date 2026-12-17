"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useModeration } from "@/components/moderation";
import { PhotoViewer } from "@/components/photo-viewer";
import { useMe } from "@/components/session";
import { Avatar, Button, Chip, Dialog, Empty, Loading, Menu } from "@/components/ui";
import { api, type Author, errorText, timeAgo, uploadImage } from "@/lib/client";

const CATEGORIES = ["자유", "질문", "나눔"] as const;
type Category = (typeof CATEGORIES)[number];
type Item = {
  id: string;
  category: Category | null;
  title: string;
  body: string;
  images: string[];
  createdAt: string;
  updatedAt: string;
  author: Author;
  _count: { comments: number };
};
type Comment = { id: string; body: string; createdAt: string; author: Author };

const Tag = ({ c }: { c: Category | null }) => (c ? <span className="mr-1.5 bg-accent-soft px-1.5 py-0.5 text-xs text-ink">{c}</span> : null);

/** 글쓰기·고치기 */
function Editor({ post, onClose, onSaved }: { post: Item | null; onClose: () => void; onSaved: (p: Item) => void }) {
  const [category, setCategory] = useState<Category | null>(post?.category ?? null);
  const [title, setTitle] = useState(post?.title ?? "");
  const [body, setBody] = useState(post?.body ?? "");
  const [images, setImages] = useState<string[]>(post?.images ?? []);
  const [busy, setBusy] = useState(false);

  async function add(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      for (const f of [...files].slice(0, 4 - images.length)) {
        const { url } = await uploadImage(f);
        setImages((x) => [...x, url]);
      }
    } catch (e) {
      alert(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const data = { category, title, body, images };
      onSaved(post ? await api<Item>(`/api/board/${post.id}`, "PUT", data) : await api<Item>("/api/board", "POST", data));
    } catch (err) {
      alert(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <span className="self-center text-sm text-muted">말머리</span>
        {CATEGORIES.map((c) => (
          <Chip key={c} on={c === category} onClick={() => setCategory(c === category ? null : c)}>
            {c}
          </Chip>
        ))}
      </div>
      <input
        value={title}
        maxLength={100}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="제목"
        className="border-b border-line bg-transparent py-2 text-lg font-semibold text-ink outline-none placeholder:text-muted"
      />
      <textarea
        value={body}
        maxLength={10000}
        onChange={(e) => setBody(e.target.value)}
        placeholder="내용을 입력해 주세요."
        className="min-h-48 resize-y bg-transparent leading-relaxed text-ink outline-none placeholder:text-muted"
      />
      <div className="flex flex-wrap gap-2">
        {images.map((url) => (
          <div key={url} className="relative size-20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" className="size-full object-cover" />
            <button type="button" aria-label="사진 빼기" onClick={() => setImages(images.filter((x) => x !== url))} className="absolute right-0 top-0 bg-black/60 px-1.5 text-white">
              ✕
            </button>
          </div>
        ))}
        {images.length < 4 ? (
          <label className="flex size-20 cursor-pointer items-center justify-center border border-dashed border-line text-sm text-muted hover:bg-accent-soft">
            + 사진
            <input type="file" accept="image/*" multiple hidden onChange={(e) => void add(e.target.files)} />
          </label>
        ) : null}
      </div>
      <div className="flex justify-end gap-2">
        <Button kind="text" type="button" onClick={onClose}>
          취소
        </Button>
        <Button type="submit" disabled={busy || !title.trim() || !body.trim()}>
          {post ? "고치기" : "올리기"}
        </Button>
      </div>
    </form>
  );
}

/** 글 보기 + 댓글 */
function Detail({ id, onEdit, onChanged }: { id: string; onEdit: (p: Item) => void; onChanged: () => void }) {
  const me = useMe();
  const [data, setData] = useState<{ post: Item; comments: Comment[]; canModerate: boolean } | null>(null);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<number | null>(null);
  const mod = useModeration();
  const sending = useRef(false); // 등록을 연달아 눌러도 한 번만 올라가게

  const load = useCallback(() => api<NonNullable<typeof data>>(`/api/board/${id}`).then(setData, (e) => setError(errorText(e))), [id]);
  useEffect(() => {
    void load();
  }, [load]);

  if (error) return <Empty text={error} />;
  if (!data) return <Loading />;
  const { post, comments, canModerate } = data;
  const mine = post.author.id === me?.id;

  async function remove() {
    if (!confirm("이 글을 지울까요? 되돌릴 수 없어요.")) return;
    try {
      await api(`/api/board/${id}`, "DELETE");
      onChanged();
    } catch (e) {
      alert(errorText(e));
    }
  }

  async function comment(e: React.FormEvent) {
    e.preventDefault();
    if (sending.current) return;
    sending.current = true;
    try {
      await api(`/api/board/${id}/comments`, "POST", { text });
      setText("");
      await load();
      onChanged();
    } catch (err) {
      alert(errorText(err));
    } finally {
      sending.current = false;
    }
  }

  async function removeComment(c: Comment) {
    if (!confirm("이 댓글을 지울까요?")) return;
    try {
      await api(`/api/board/comments/${c.id}`, "DELETE");
      await load();
      onChanged();
    } catch (e) {
      alert(errorText(e));
    }
  }

  const blockThen = (u: Author) => void mod.block(u, onChanged);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Avatar user={post.author} size={36} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink">{post.author.nickname}</p>
          <p className="text-xs text-muted">
            {post.author.church ? `${post.author.church} · ` : ""}
            {timeAgo(post.createdAt)}
          </p>
        </div>
        <Menu
          items={[
            ...(mine ? [{ label: "고치기", onClick: () => onEdit(post) }] : []),
            ...(mine || canModerate ? [{ label: "삭제", onClick: () => void remove(), danger: true }] : []),
            ...(!mine
              ? [
                  { label: "신고", onClick: () => mod.report({ boardPostId: post.id }) },
                  { label: "작성자 차단", onClick: () => blockThen(post.author), danger: true },
                ]
              : []),
          ]}
        />
      </div>
      <div>
        <h2 className="text-lg font-semibold text-ink">
          <Tag c={post.category} />
          {post.title}
        </h2>
        <p className="mt-2 whitespace-pre-wrap leading-relaxed text-ink">{post.body}</p>
      </div>
      {post.images.length ? (
        <div className="grid grid-cols-2 gap-1">
          {post.images.map((url, i) => (
            <button key={url} type="button" onClick={() => setPhoto(i)} className="aspect-square">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}

      <div className="border-t border-line pt-3">
        <p className="mb-2 text-sm font-semibold text-ink">댓글 {comments.length}</p>
        <ul className="flex flex-col gap-3">
          {comments.map((c) => {
            const own = c.author.id === me?.id;
            return (
              <li key={c.id} className="flex gap-2.5">
                <Avatar user={c.author} size={28} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted">
                    <b className="text-ink">{c.author.nickname}</b> · {timeAgo(c.createdAt)}
                  </p>
                  <p className="whitespace-pre-wrap text-sm text-ink">{c.body}</p>
                </div>
                <Menu
                  items={[
                    ...(own || canModerate ? [{ label: "삭제", onClick: () => void removeComment(c), danger: true }] : []),
                    ...(!own
                      ? [
                          { label: "신고", onClick: () => mod.report({ boardCommentId: c.id }) },
                          { label: "작성자 차단", onClick: () => blockThen(c.author), danger: true },
                        ]
                      : []),
                  ]}
                />
              </li>
            );
          })}
        </ul>
        <form onSubmit={comment} className="mt-3 flex gap-2">
          <input
            value={text}
            maxLength={1000}
            onChange={(e) => setText(e.target.value)}
            placeholder="댓글 달기"
            className="min-w-0 flex-1 border border-line bg-surface px-3 py-2 text-sm text-ink outline-none"
          />
          <Button type="submit" disabled={!text.trim()}>
            등록
          </Button>
        </form>
      </div>
      {photo !== null ? <PhotoViewer images={post.images.map((url) => ({ url, width: 0, height: 0 }))} start={photo} onClose={() => setPhoto(null)} /> : null}
      {mod.dialog}
    </div>
  );
}

/** 커뮤니티 게시판 */
export default function Board() {
  const [category, setCategory] = useState<Category | null>(null);
  const [items, setItems] = useState<Item[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [editing, setEditing] = useState<Item | "new" | null>(null);

  const load = useCallback(
    (more?: string) =>
      api<{ posts: Item[]; cursor: string | null }>(
        `/api/board?${new URLSearchParams({ ...(category ? { category } : {}), ...(more ? { cursor: more } : {}) })}`,
      ).then(
        (r) => {
          setItems((x) => (more ? [...(x ?? []), ...r.posts] : r.posts));
          setCursor(r.cursor);
        },
        (e) => setError(errorText(e)),
      ),
    [category],
  );
  useEffect(() => {
    void load();
  }, [load]);

  // 신고 처리 화면 등에서 연 글 (?post=)
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("post");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (id) setOpen(id);
  }, []);

  function show(id: string | null) {
    setOpen(id);
    window.history.replaceState(null, "", id ? `?post=${id}` : window.location.pathname);
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <div className="flex items-center gap-3">
        <h1 className="flex-1 font-display text-2xl">게시판</h1>
        <Button onClick={() => setEditing("new")}>글쓰기</Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Chip on={!category} onClick={() => setCategory(null)}>
          전체
        </Chip>
        {CATEGORIES.map((c) => (
          <Chip key={c} on={c === category} onClick={() => setCategory(c)}>
            {c}
          </Chip>
        ))}
      </div>

      {error ? (
        <Empty text={error} />
      ) : !items ? (
        <Loading />
      ) : !items.length ? (
        <Empty text="아직 글이 없어요. 첫 글을 올려 보세요." />
      ) : (
        <ul className="flex flex-col divide-y divide-line border border-line bg-surface">
          {items.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => show(p.id)} className="flex w-full items-start gap-3 p-4 text-left hover:bg-accent-soft/40">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">
                    <Tag c={p.category} />
                    {p.title}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-sm text-muted">{p.body}</p>
                  <p className="mt-1 text-xs text-muted">
                    {p.author.nickname} · {timeAgo(p.createdAt)}
                    {p._count.comments ? ` · 댓글 ${p._count.comments}` : ""}
                    {p.images.length ? ` · 사진 ${p.images.length}` : ""}
                  </p>
                </div>
                {p.images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.images[0]} alt="" className="size-16 shrink-0 object-cover" />
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      )}
      {cursor ? (
        <Button kind="outline" onClick={() => void load(cursor)}>
          더 보기
        </Button>
      ) : null}

      <Dialog open={!!open} onClose={() => show(null)}>
        {open ? (
          <Detail
            key={open}
            id={open}
            onEdit={(p) => setEditing(p)}
            onChanged={() => {
              void load();
            }}
          />
        ) : null}
      </Dialog>
      <Dialog open={!!editing} onClose={() => setEditing(null)} title={editing === "new" ? "글쓰기" : "글 고치기"}>
        {editing ? (
          <Editor
            post={editing === "new" ? null : editing}
            onClose={() => setEditing(null)}
            onSaved={(p) => {
              setEditing(null);
              void load();
              show(p.id);
            }}
          />
        ) : null}
      </Dialog>
    </div>
  );
}
