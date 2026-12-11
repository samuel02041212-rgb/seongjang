"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { use, useCallback, useEffect, useState } from "react";

import { useSession } from "@/components/session";
import { Button, Empty, Loading } from "@/components/ui";
import { api, errorText } from "@/lib/client";

type Invite = {
  community: { id: string; name: string; image: string | null; description: string; memberCount: number };
  status: "member" | "pending" | "none";
};

/** 초대 링크 → 공동체 소개 + 가입 신청 */
export default function InvitePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const router = useRouter();
  const { setCommunityId } = useSession();
  const [invite, setInvite] = useState<Invite | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const load = useCallback(
    () =>
      api<Invite>(`/api/invites/${code}`)
        .then(setInvite)
        .catch((e) => setError(errorText(e))),
    [code],
  );
  useEffect(() => {
    void load();
  }, [load]);

  if (error) return <Empty text={error} />;
  if (!invite) return <Loading />;
  const { community: x, status } = invite;

  return (
    <main className="mx-auto flex max-w-md flex-col gap-5 rounded-2xl border border-line bg-surface p-6">
      <div className="flex flex-col items-center gap-2 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {x.image ? <img src={x.image} alt="" className="size-18 rounded-2xl object-cover" /> : <Image src="/logo.png" alt="" width={72} height={72} className="rounded-2xl" />}
        <h1 className="text-2xl font-bold">{x.name}</h1>
        <p className="text-muted">멤버 {x.memberCount}명</p>
      </div>
      {x.description ? <p className="whitespace-pre-wrap">{x.description}</p> : null}

      {status === "member" ? (
        <Button
          onClick={() => {
            setCommunityId(x.id);
            router.push("/");
          }}
        >
          공동체로 가기
        </Button>
      ) : status === "pending" ? (
        <p className="text-center text-muted">가입 신청을 보냈어요. 대표가 승인하면 알림으로 알려 드릴게요.</p>
      ) : (
        <>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm text-muted">대표에게 한마디 (선택)</span>
            <textarea
              maxLength={300}
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="rounded-xl border border-line bg-surface p-3 outline-none focus:border-accent"
            />
          </label>
          <Button
            onClick={() =>
              void api(`/api/invites/${code}`, "POST", { message }).then(load, (e) => alert(errorText(e)))
            }
          >
            가입 신청
          </Button>
        </>
      )}
    </main>
  );
}
