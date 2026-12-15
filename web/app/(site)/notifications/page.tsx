"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { openPost } from "@/components/post-modal";
import { useSession } from "@/components/session";
import { Avatar, Empty, Loading } from "@/components/ui";
import { api, errorText, timeAgo, type Author, type NotificationType } from "@/lib/client";

type Item = {
  id: string;
  type: NotificationType;
  actor: Author | null;
  postId: string | null;
  community: { id: string; name: string } | null;
  comment: string | null;
  read: boolean;
  createdAt: string;
};

function message(n: Item) {
  const who = n.actor?.nickname ?? "";
  switch (n.type) {
    case "COMMENT":
      return `${who}님이 댓글을 남겼어요: ${n.comment ?? ""}`;
    case "REPLY":
      return `${who}님이 답글을 남겼어요: ${n.comment ?? ""}`;
    case "LIKE":
      return `${who}님이 내 묵상을 좋아해요.`;
    case "PRAY":
      return `${who}님이 내 묵상에 함께 기도해요.`;
    case "JOIN_REQUEST":
      return `${who}님이 ${n.community?.name ?? ""} 가입을 신청했어요.`;
    case "JOIN_APPROVED":
      return `${n.community?.name ?? ""} 가입이 승인되었어요.`;
    case "COMMUNITY_APPROVED":
      return `${n.community?.name ?? ""} 공동체 개설이 승인되었어요. 이제 대표로 관리할 수 있어요.`;
  }
}

export default function Notifications() {
  const router = useRouter();
  const { refresh, setCommunityId } = useSession();
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ notifications: Item[] }>("/api/notifications")
      .then((r) => {
        setItems(r.notifications);
        return api("/api/notifications", "POST").then(refresh);
      })
      .catch((e) => setError(errorText(e)));
  }, [refresh]);

  async function open(n: Item) {
    if (n.postId) return openPost(n.postId);
    if (!n.community) return;
    if (n.type === "JOIN_REQUEST" || n.type === "COMMUNITY_APPROVED") return router.push(`/communities/${n.community.id}/manage`);
    // 가입 승인: 그 공동체 홈으로. 메인으로 할지 묻는다.
    await refresh();
    setCommunityId(n.community.id);
    if (confirm(`${n.community.name}을(를) 메인 공동체로 할까요? 접속하면 먼저 보여요.`)) {
      await api("/api/me", "PATCH", { mainCommunityId: n.community.id }).catch(() => {});
      await refresh();
    }
    router.push("/");
  }

  if (error) return <Empty text={error} />;
  if (!items) return <Loading />;
  return (
    <main className="mx-auto max-w-xl">
      <h1 className="mb-4 font-display text-xl">알림</h1>
      {!items.length ? <Empty text="받은 알림이 없어요." /> : null}
      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        {items.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => void open(n)}
            className={`flex w-full gap-3 border-b border-line p-4 text-left last:border-0 hover:bg-accent-soft/60 ${n.read ? "" : "bg-accent-soft"}`}
          >
            {n.actor ? <Avatar user={n.actor} size={36} /> : <span className="w-9 shrink-0" />}
            <span className="min-w-0 flex-1">
              <span className="line-clamp-3 text-sm">{message(n)}</span>
              <span className="text-xs text-muted">{timeAgo(n.createdAt)}</span>
            </span>
          </button>
        ))}
      </div>
    </main>
  );
}
