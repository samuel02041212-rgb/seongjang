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
};
type Application = { id: string; name: string; description: string; reason: string; createdAt: string; user: Author };
type AdminCommunity = { id: string; name: string; isDefault: boolean; leader: Author | null; memberCount: number; postCount: number; createdAt: string };

const TABS = ["?좉퇋 媛?낆옄", "?꾩껜 ?ъ슜??, "?좉퀬", "媛쒖꽕 ?좎껌", "怨듬룞泥?, "?④릿 湲"] as const;
type Tab = (typeof TABS)[number];

/** 紐⑸줉 ?섎굹瑜?遺덈윭? ?먭퀬, 諛붽씔 ???ㅼ떆 遺瑜몃떎 */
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
          {u.nickname ?? "(?꾨줈??誘몄엯??"}
          {u.role !== "USER" ? <span className="ml-2 rounded-sm bg-accent-soft px-1.5 py-0.5 text-xs">{u.role === "ADMIN" ? "愿由ъ옄" : "?꾩썝"}</span> : null}
          {u.suspendedAt ? <span className="ml-2 rounded-sm bg-red-500/10 px-1.5 py-0.5 text-xs text-red-500">?뺤?</span> : null}
        </p>
        <p className={`${details ? "[overflow-wrap:anywhere]" : "truncate"} text-sm text-muted`}>
          {[u.church, u.email ?? u.providers.join("쨌"), `媛??${kstDay(u.createdAt)}`, details ? `理쒓렐 ?묒냽 ${u.lastSeenAt ? kstDay(u.lastSeenAt) : "湲곕줉 ?놁쓬"}` : "", `臾듭긽 ${u.postCount}`, u.reportCount ? `?좉퀬 ${u.reportCount}` : ""]
            .filter(Boolean)
            .join(" 쨌 ")}
        </p>
        {details ? (
          <>
            <p className="text-sm text-muted">
              {[
                u.gender ? (u.gender === "M" ? "?? : "??) : "?깅퀎 誘몄엯??,
                u.birthDate ? `?앸뀈?붿씪 ${u.birthDate.slice(0, 10)}` : "?앸뀈?붿씪 誘몄엯??,
                u.communities.length ? `怨듬룞泥?${u.communities.join(", ")}` : "",
              ]
                .filter(Boolean)
                .join(" 쨌 ")}
            </p>
            {u.bio ? <p className="mt-1 text-sm text-ink">??u.bio}??/p> : null}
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
      <p className="mb-3 text-sm text-muted">?덈줈 媛?낇븳 ?щ엺????紐낆뵫 ?뺤씤??二쇱꽭?? 臾몄젣媛 ?덉쑝硫??뺤??⑸땲?? (?ъ슜?먭? 300紐낆? ?섎㈃ ?놁븿 湲곕뒫)</p>
      <List
        items={items}
        error={error}
        empty="?뺤씤???좉퇋 媛?낆옄媛 ?놁뼱??"
        render={(u) => (
          <UserLine key={u.id} u={u}>
            <Button onClick={() => void run(() => api(`/api/admin/users/${u.id}`, "PATCH", { checked: true }))}>?뺤씤??/Button>
            <Button kind="danger" onClick={() => void run(() => api(`/api/admin/users/${u.id}`, "PATCH", { suspended: true }), `${u.nickname ?? "???ъ슜??}?섏쓣 ?뺤??좉퉴??`)}>
              ?뺤?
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
      empty="泥섎━???좉퀬媛 ?놁뼱??"
      render={(r) => {
        const author = r.post?.author ?? r.comment?.author ?? r.targetUser;
        return (
          <div key={r.id} className="flex flex-col gap-2 p-4">
            <p className="text-sm text-muted">
              {kstDay(r.createdAt)} 쨌 {r.reporter.nickname}?섏씠 {r.post ? "湲" : r.comment ? "?볤?" : "?ъ슜??}???좉퀬 쨌 ?ъ쑀: <b className="text-ink">{r.reason}</b>
            </p>
            <div className="rounded-xl bg-accent-soft/60 p-3">
              {author ? <p className="mb-1 text-sm font-semibold">{author.nickname}</p> : null}
              {r.post || r.comment ? (
                <p className="line-clamp-4 whitespace-pre-wrap text-sm">{r.post?.body || r.comment?.body || "(?ъ쭊留??덈뒗 湲)"}</p>
              ) : r.targetUser ? (
                <p className="text-sm text-muted">{r.targetUser.church}</p>
              ) : (
                <p className="text-sm text-muted">?대? ??젣????곸씠?먯슂.</p>
              )}
              {r.post || r.comment ? (
                <Link href={`/posts/${r.post?.id ?? r.comment?.postId}`} target="_blank" className="mt-1 inline-block text-sm font-semibold">
                  ?먮Ц 蹂닿린 ??                </Link>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              {r.post || r.comment ? (
                <Button kind="danger" onClick={() => void act(r, "remove", r.post ? "??湲???④만源뚯슂?" : "???볤???吏?멸퉴??")}>
                  {r.post ? "湲 ?④린湲? : "?볤? ??젣"}
                </Button>
              ) : null}
              {author && !("suspendedAt" in author && author.suspendedAt) ? (
                <Button
                  kind="outline"
                  onClick={() =>
                    void run(async () => {
                      await api(`/api/admin/users/${author.id}`, "PATCH", { suspended: true });
                      await api(`/api/admin/reports/${r.id}`, "POST", { action: "resolve" });
                    }, `${author.nickname}?섏쓣 ?뺤??좉퉴?? 洹??щ엺??湲??紐⑤몢 ??蹂댁씠寃??쇱슂.`)
                  }
                >
                  ?묒꽦???뺤?
                </Button>
              ) : null}
              <Button kind="text" onClick={() => void act(r, "dismiss")}>
                臾몄젣?놁쓬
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
      empty="寃?좏븷 媛쒖꽕 ?좎껌???놁뼱??"
      render={(a) => (
        <div key={a.id} className="flex flex-col gap-2 p-4">
          <div className="flex items-center gap-3">
            <Avatar user={a.user} size={32} />
            <p className="flex-1 text-sm">
              <b>{a.user.nickname}</b> <span className="text-muted">쨌 {a.user.church} 쨌 {kstDay(a.createdAt)}</span>
            </p>
          </div>
          <p className="text-lg font-bold">{a.name}</p>
          {a.description ? <p className="whitespace-pre-wrap text-sm">{a.description}</p> : null}
          <p className="whitespace-pre-wrap rounded-xl bg-accent-soft/60 p-3 text-sm">
            <span className="font-semibold">媛쒖꽕 ?댁쑀</span>
            <br />
            {a.reason}
          </p>
          <div className="flex gap-2">
            <Button onClick={() => void run(() => api(`/api/admin/community-applications/${a.id}`, "POST", { approve: true }), `"${a.name}" 媛쒖꽕???뱀씤?좉퉴??`)}>?뱀씤</Button>
            <Button kind="outline" onClick={() => void run(() => api(`/api/admin/community-applications/${a.id}`, "POST", { approve: false }), "嫄곗젅?좉퉴??")}>
              嫄곗젅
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
      empty="怨듬룞泥닿? ?놁뼱??"
      render={(c) => (
        <div key={c.id} className="flex flex-wrap items-center gap-3 p-4">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{c.name}</p>
            <p className="text-sm text-muted">
              {c.isDefault ? "湲곕낯 怨듬룞泥?(紐⑤뱺 怨듦컻 臾듭긽)" : `???${c.leader?.nickname ?? "?놁쓬"} 쨌 怨듭쑀??臾듭긽 ${c.postCount}`} 쨌 硫ㅻ쾭 {c.memberCount} 쨌{" "}
              {kstDay(c.createdAt)}
            </p>
          </div>
          <Link href={`/communities/${c.id}/manage`} className="text-sm font-semibold">
            愿由?          </Link>
          {!c.isDefault ? (
            <Button kind="text" onClick={() => void run(() => api(`/api/communities/${c.id}`, "DELETE"), `"${c.name}" 怨듬룞泥대? 吏?멸퉴?? 硫ㅻ쾭쨌蹂몃Ц쨌怨듭?媛 ?④퍡 吏?뚯?怨??섎룎由????놁뼱?? (湲? ?묒꽦?먯뿉寃??⑥븘??`)}>
              ??젣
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
        <Field placeholder="?됰꽕???먮뒗 ?대찓?쇰줈 李얘린" value={q} onChange={(e) => setQ(e.target.value)} />
        <Button type="submit" className="shrink-0">
          李얘린
        </Button>
      </form>
      {!search ? (
        <div className="mb-3 flex gap-2">
          <Chip on={view === "all"} onClick={() => setView("all")}>
            ?꾩껜
          </Chip>
          <Chip on={view === "staff"} onClick={() => setView("staff")}>
            ?꾩썝쨌愿由ъ옄
          </Chip>
          <Chip on={view === "suspended"} onClick={() => setView("suspended")}>
            ?뺤????ъ슜??          </Chip>
          <Chip on={view === "inactive"} onClick={() => setView("inactive")}>
            6媛쒖썡 ?섍쾶 誘몄젒??          </Chip>
        </div>
      ) : (
        <button type="button" className="mb-3 text-sm text-muted" onClick={() => (setSearch(""), setQ(""))}>
          ??寃??吏?곌린
        </button>
      )}
      {items?.length ? <p className="mb-2 text-sm text-muted">{items.length}紐?/p> : null}
      <List
        items={items}
        error={error}
        empty="?대떦?섎뒗 ?ъ슜?먭? ?놁뼱??"
        render={(u) => (
          <UserLine key={u.id} u={u} details>
            {u.role === "ADMIN" ? null : (
              <>
                {u.role === "STAFF" ? (
                  <Button kind="outline" onClick={() => void patch(u, { role: "USER" }, `${u.nickname}?섏쓣 ?꾩썝?먯꽌 ?댁젣?좉퉴??`)}>
                    ?꾩썝 ?댁젣
                  </Button>
                ) : (
                  <Button kind="outline" onClick={() => void patch(u, { role: "STAFF" }, `${u.nickname}?섏쓣 ?꾩썝?쇰줈 吏?뺥븷源뚯슂?`)}>
                    ?꾩썝 吏??                  </Button>
                )}
                {u.suspendedAt ? (
                  <Button onClick={() => void patch(u, { suspended: false })}>?뺤? ?댁젣</Button>
                ) : (
                  <Button kind="danger" onClick={() => void patch(u, { suspended: true }, `${u.nickname}?섏쓣 ?뺤??좉퉴??`)}>
                    ?뺤?
                  </Button>
                )}
                <Button
                  kind="danger"
                  onClick={() =>
                    void run(
                      () => api(`/api/admin/users/${u.id}`, "DELETE"),
                      `${u.nickname ?? "???ъ슜??}?섏쓣 ??젣?좉퉴??\n湲쨌?볤?쨌諛섏쓳??紐⑤몢 吏?뚯?怨??섎룎由????놁뼱??`,
                    )
                  }
                >
                  ??젣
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
      <p className="text-sm text-muted">?④릿 湲? ?묒꽦?먯뿉寃뚮쭔 蹂댁뿬?? 湲???댁뼱 ??硫붾돱?먯꽌 ?④???? ???덉뼱??</p>
      {loading ? <Loading /> : !posts.length ? <Empty text={error ?? "?④릿 湲???놁뼱??"} /> : null}
      {posts.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
      <div ref={sentinel} />
    </div>
  );
}

/** 愿由ъ옄 ?섏씠吏 */
export default function Admin() {
  const me = useMe();
  const [tab, setTab] = useState<Tab>("?좉퇋 媛?낆옄");
  if (me.role !== "ADMIN") return <Empty text="愿由ъ옄留?蹂????덉뼱??" />;
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-4">
      <h1 className="font-display text-2xl">愿由ъ옄</h1>
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Chip key={t} on={tab === t} onClick={() => setTab(t)}>
            {t}
          </Chip>
        ))}
      </div>
      {tab === "?좉퇋 媛?낆옄" ? <NewUsers /> : null}
      {tab === "?좉퀬" ? <Reports /> : null}
      {tab === "媛쒖꽕 ?좎껌" ? <Applications /> : null}
      {tab === "怨듬룞泥? ? <Communities /> : null}
      {tab === "?꾩껜 ?ъ슜?? ? <Users /> : null}
      {tab === "?④릿 湲" ? <HiddenPosts /> : null}
    </main>
  );
}
