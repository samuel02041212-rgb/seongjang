"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { PostCard } from "@/components/post-card";
import { useMe } from "@/components/session";
import { useFeed } from "@/components/use-feed";
import { Avatar, Button, Chip, Empty, Field, Loading } from "@/components/ui";
import { api, errorText, kstDay, type Author } from "@/lib/client";

type AdminUser = Author & {
  role: "USER" | "STAFF" | "ADMIN";
  email: string | null;
  providers: string[];
  createdAt: string;
  lastSeenAt: string | null;
  checkedAt: string | null;
  suspendedAt: string | null;
  postCount: number;
  reportCount: number;
  bio: string | null;
  gender: "M" | "F" | null;
  birthDate: string | null;
  communities: string[];
};
type Report = {
  id: string;
  reason: string;
  createdAt: string;
  reporter: Author;
  targetUser: (Author & { suspendedAt: string | null }) | null;
  post: { id: string; body: string; hiddenAt: string | null; author: Author } | null;
  comment: { id: string; body: string; postId: string; author: Author } | null;
  boardPost: { id: string; title: string; body: string; hiddenAt: string | null; author: Author } | null;
  boardComment: { id: string; body: string; postId: string; author: Author } | null;
};

/** 신고된 글·댓글을 한 모양으로 */
function reported(r: Report) {
  if (r.post) return { kind: "글", text: r.post.body || "(사진만 있는 글)", author: r.post.author, href: `/posts/${r.post.id}`, remove: "글 숨기기" };
  if (r.comment) return { kind: "댓글", text: r.comment.body, author: r.comment.author, href: `/posts/${r.comment.postId}`, remove: "댓글 삭제" };
  if (r.boardPost)
    return { kind: "게시판 글", text: `${r.boardPost.title}\n${r.boardPost.body}`, author: r.boardPost.author, href: `/lounge/community/board?post=${r.boardPost.id}`, remove: "글 숨기기" };
  if (r.boardComment)
    return { kind: "게시판 댓글", text: r.boardComment.body, author: r.boardComment.author, href: `/lounge/community/board?post=${r.boardComment.postId}`, remove: "댓글 삭제" };
  return null;
}
type Application = { id: string; name: string; description: string; reason: string; createdAt: string; user: Author };
type AdminCommunity = { id: string; name: string; isDefault: boolean; leader: Author | null; memberCount: number; postCount: number; createdAt: string };

const TABS = ["신규 가입자", "전체 사용자", "신고", "개설 신청", "공동체", "숨긴 글"] as const;
type Tab = (typeof TABS)[number];

/** 목록 하나를 불러와 두고, 바꾼 뒤 다시 부른다 */
function useList<T>(path: string, key: string) {
  const [items, setItems] = useState<T[] | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(
    () =>
      api<Record<string, T[]>>(path).then(
        (r) => setItems(r[key]),
        (e) => setError(errorText(e)),
      ),
    [path, key],
  );
  useEffect(() => {
    void load();
  }, [load]);
  async function run(fn: () => Promise<unknown>, ask?: string) {
    if (ask && !confirm(ask)) return;
    try {
      await fn();
    } catch (e) {
      alert(errorText(e));
    }
    await load();
  }
  return { items, error, run };
}

function List<T>({ items, error, empty, render }: { items: T[] | null; error: string; empty: string; render: (x: T) => React.ReactNode }) {
  if (error) return <Empty text={error} />;
  if (!items) return <Loading />;
  if (!items.length) return <Empty text={empty} />;
  return <div className="divide-y divide-line rounded-2xl border border-line bg-surface">{items.map(render)}</div>;
}

function UserLine({ u, details, children }: { u: AdminUser; details?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3 p-4">
      <Link href={`/users/${u.id}`}>
        <Avatar user={u} />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          {u.nickname ?? "(프로필 미입력)"}
          {u.role !== "USER" ? <span className="ml-2 rounded-sm bg-accent-soft px-1.5 py-0.5 text-xs">{u.role === "ADMIN" ? "관리자" : "임원"}</span> : null}
          {u.suspendedAt ? <span className="ml-2 rounded-sm bg-red-500/10 px-1.5 py-0.5 text-xs text-red-500">정지</span> : null}
        </p>
        <p className={`${details ? "[overflow-wrap:anywhere]" : "truncate"} text-sm text-muted`}>
          {[u.church, u.email ?? u.providers.join("·"), `가입 ${kstDay(u.createdAt)}`, details ? `최근 접속 ${u.lastSeenAt ? kstDay(u.lastSeenAt) : "기록 없음"}` : "", `묵상 ${u.postCount}`, u.reportCount ? `신고 ${u.reportCount}` : ""]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {details ? (
          <>
            <p className="text-sm text-muted">
              {[
                u.gender ? (u.gender === "M" ? "남" : "여") : "성별 미입력",
                u.birthDate ? `생년월일 ${u.birthDate.slice(0, 10)}` : "생년월일 미입력",
                u.communities.length ? `공동체 ${u.communities.join(", ")}` : "",
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {u.bio ? <p className="mt-1 text-sm text-ink">“{u.bio}”</p> : null}
          </>
        ) : null}
      </div>
      {children}
    </div>
  );
}

function NewUsers() {
  const { items, error, run } = useList<AdminUser>("/api/admin/users?view=new", "users");
  return (
    <>
      <p className="mb-3 text-sm text-muted">새로 가입한 사람을 한 명씩 확인해 주세요. 문제가 있으면 정지합니다. (사용자가 300명쯤 되면 없앨 기능)</p>
      <List
        items={items}
        error={error}
        empty="확인할 신규 가입자가 없어요."
        render={(u) => (
          <UserLine key={u.id} u={u}>
            <Button onClick={() => void run(() => api(`/api/admin/users/${u.id}`, "PATCH", { checked: true }))}>확인함</Button>
            <Button kind="danger" onClick={() => void run(() => api(`/api/admin/users/${u.id}`, "PATCH", { suspended: true }), `${u.nickname ?? "이 사용자"}님을 정지할까요?`)}>
              정지
            </Button>
          </UserLine>
        )}
      />
    </>
  );
}

function Reports() {
  const { items, error, run } = useList<Report>("/api/admin/reports", "reports");
  const act = (r: Report, action: "remove" | "resolve" | "dismiss", ask?: string) => run(() => api(`/api/admin/reports/${r.id}`, "POST", { action }), ask);
  return (
    <List
      items={items}
      error={error}
      empty="처리할 신고가 없어요."
      render={(r) => {
        const target = reported(r);
        const author = target?.author ?? r.targetUser;
        return (
          <div key={r.id} className="flex flex-col gap-2 p-4">
            <p className="text-sm text-muted">
              {kstDay(r.createdAt)} · {r.reporter.nickname}님이 {target?.kind ?? "사용자"}을 신고 · 사유: <b className="text-ink">{r.reason}</b>
            </p>
            <div className="rounded-xl bg-accent-soft/60 p-3">
              {author ? <p className="mb-1 text-sm font-semibold">{author.nickname}</p> : null}
              {target ? (
                <p className="line-clamp-4 whitespace-pre-wrap text-sm">{target.text}</p>
              ) : r.targetUser ? (
                <p className="text-sm text-muted">{r.targetUser.church}</p>
              ) : (
                <p className="text-sm text-muted">이미 삭제된 대상이에요.</p>
              )}
              {target ? (
                <Link href={target.href} target="_blank" className="mt-1 inline-block text-sm font-semibold">
                  원문 보기 ↗
                </Link>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              {target ? (
                <Button kind="danger" onClick={() => void act(r, "remove", `이 ${target.kind}을 ${target.remove.endsWith("숨기기") ? "숨길" : "지울"}까요?`)}>
                  {target.remove}
                </Button>
              ) : null}
              {author && !("suspendedAt" in author && author.suspendedAt) ? (
                <Button
                  kind="outline"
                  onClick={() =>
                    void run(async () => {
                      await api(`/api/admin/users/${author.id}`, "PATCH", { suspended: true });
                      await api(`/api/admin/reports/${r.id}`, "POST", { action: "resolve" });
                    }, `${author.nickname}님을 정지할까요? 그 사람의 글이 모두 안 보이게 돼요.`)
                  }
                >
                  작성자 정지
                </Button>
              ) : null}
              <Button kind="text" onClick={() => void act(r, "dismiss")}>
                문제없음
              </Button>
            </div>
          </div>
        );
      }}
    />
  );
}

function Applications() {
  const { items, error, run } = useList<Application>("/api/admin/community-applications", "applications");
  return (
    <List
      items={items}
      error={error}
      empty="검토할 개설 신청이 없어요."
      render={(a) => (
        <div key={a.id} className="flex flex-col gap-2 p-4">
          <div className="flex items-center gap-3">
            <Avatar user={a.user} size={32} />
            <p className="flex-1 text-sm">
              <b>{a.user.nickname}</b> <span className="text-muted">· {a.user.church} · {kstDay(a.createdAt)}</span>
            </p>
          </div>
          <p className="text-lg font-bold">{a.name}</p>
          {a.description ? <p className="whitespace-pre-wrap text-sm">{a.description}</p> : null}
          <p className="whitespace-pre-wrap rounded-xl bg-accent-soft/60 p-3 text-sm">
            <span className="font-semibold">개설 이유</span>
            <br />
            {a.reason}
          </p>
          <div className="flex gap-2">
            <Button onClick={() => void run(() => api(`/api/admin/community-applications/${a.id}`, "POST", { approve: true }), `"${a.name}" 개설을 승인할까요?`)}>승인</Button>
            <Button kind="outline" onClick={() => void run(() => api(`/api/admin/community-applications/${a.id}`, "POST", { approve: false }), "거절할까요?")}>
              거절
            </Button>
          </div>
        </div>
      )}
    />
  );
}

function Communities() {
  const { items, error, run } = useList<AdminCommunity>("/api/admin/communities", "communities");
  return (
    <List
      items={items}
      error={error}
      empty="공동체가 없어요."
      render={(c) => (
        <div key={c.id} className="flex flex-wrap items-center gap-3 p-4">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{c.name}</p>
            <p className="text-sm text-muted">
              {c.isDefault ? "기본 공동체 (모든 공개 묵상)" : `대표 ${c.leader?.nickname ?? "없음"} · 공유된 묵상 ${c.postCount}`} · 멤버 {c.memberCount} ·{" "}
              {kstDay(c.createdAt)}
            </p>
          </div>
          <Link href={`/communities/${c.id}/manage`} className="text-sm font-semibold">
            관리
          </Link>
          {!c.isDefault ? (
            <Button kind="text" onClick={() => void run(() => api(`/api/communities/${c.id}`, "DELETE"), `"${c.name}" 공동체를 지울까요? 멤버·본문·공지가 함께 지워지고 되돌릴 수 없어요. (글은 작성자에게 남아요)`)}>
              삭제
            </Button>
          ) : null}
        </div>
      )}
    />
  );
}

function Users() {
  const [view, setView] = useState<"all" | "staff" | "suspended" | "inactive">("all");
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const path = search ? `/api/admin/users?q=${encodeURIComponent(search)}` : `/api/admin/users?view=${view}`;
  const { items, error, run } = useList<AdminUser>(path, "users");
  const patch = (u: AdminUser, data: object, ask?: string) => run(() => api(`/api/admin/users/${u.id}`, "PATCH", data), ask);
  return (
    <>
      <form
        className="mb-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(q.trim());
        }}
      >
        <Field placeholder="닉네임 또는 이메일로 찾기" value={q} onChange={(e) => setQ(e.target.value)} />
        <Button type="submit" className="shrink-0">
          찾기
        </Button>
      </form>
      {!search ? (
        <div className="mb-3 flex gap-2">
          <Chip on={view === "all"} onClick={() => setView("all")}>
            전체
          </Chip>
          <Chip on={view === "staff"} onClick={() => setView("staff")}>
            임원·관리자
          </Chip>
          <Chip on={view === "suspended"} onClick={() => setView("suspended")}>
            정지된 사용자
          </Chip>
          <Chip on={view === "inactive"} onClick={() => setView("inactive")}>
            6개월 넘게 미접속
          </Chip>
        </div>
      ) : (
        <button type="button" className="mb-3 text-sm text-muted" onClick={() => (setSearch(""), setQ(""))}>
          ← 검색 지우기
        </button>
      )}
      {items?.length ? <p className="mb-2 text-sm text-muted">{items.length}명</p> : null}
      <List
        items={items}
        error={error}
        empty="해당하는 사용자가 없어요."
        render={(u) => (
          <UserLine key={u.id} u={u} details>
            {u.role === "ADMIN" ? null : (
              <>
                {u.role === "STAFF" ? (
                  <Button kind="outline" onClick={() => void patch(u, { role: "USER" }, `${u.nickname}님을 임원에서 해제할까요?`)}>
                    임원 해제
                  </Button>
                ) : (
                  <Button kind="outline" onClick={() => void patch(u, { role: "STAFF" }, `${u.nickname}님을 임원으로 지정할까요?`)}>
                    임원 지정
                  </Button>
                )}
                {u.suspendedAt ? (
                  <Button onClick={() => void patch(u, { suspended: false })}>정지 해제</Button>
                ) : (
                  <Button kind="danger" onClick={() => void patch(u, { suspended: true }, `${u.nickname}님을 정지할까요?`)}>
                    정지
                  </Button>
                )}
                <Button
                  kind="danger"
                  onClick={() =>
                    void run(
                      () => api(`/api/admin/users/${u.id}`, "DELETE"),
                      `${u.nickname ?? "이 사용자"}님을 삭제할까요?\n글·댓글·반응이 모두 지워지고 되돌릴 수 없어요.`,
                    )
                  }
                >
                  삭제
                </Button>
              </>
            )}
          </UserLine>
        )}
      />
    </>
  );
}

function HiddenPosts() {
  const { posts, loading, error, sentinel } = useFeed("/api/admin/hidden-posts");
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <p className="text-sm text-muted">숨긴 글은 작성자에게만 보여요. 글을 열어 ⋯ 메뉴에서 숨김을 풀 수 있어요.</p>
      {loading ? <Loading /> : !posts.length ? <Empty text={error ?? "숨긴 글이 없어요."} /> : null}
      {posts.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
      <div ref={sentinel} />
    </div>
  );
}

/** 관리자 페이지 */
export default function Admin() {
  const me = useMe();
  const [tab, setTab] = useState<Tab>("신규 가입자");
  if (me.role !== "ADMIN") return <Empty text="관리자만 볼 수 있어요." />;
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-4">
      <h1 className="font-display text-2xl">관리자</h1>
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Chip key={t} on={tab === t} onClick={() => setTab(t)}>
            {t}
          </Chip>
        ))}
      </div>
      {tab === "신규 가입자" ? <NewUsers /> : null}
      {tab === "신고" ? <Reports /> : null}
      {tab === "개설 신청" ? <Applications /> : null}
      {tab === "공동체" ? <Communities /> : null}
      {tab === "전체 사용자" ? <Users /> : null}
      {tab === "숨긴 글" ? <HiddenPosts /> : null}
    </main>
  );
}
