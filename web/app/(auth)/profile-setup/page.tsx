"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useSession } from "@/components/session";
import { Button, Field } from "@/components/ui";
import { api, errorText } from "@/lib/client";

/** 처음 한 번: 닉네임·출석 교회 + 이용약관 동의 */
export default function ProfileSetup() {
  const router = useRouter();
  const { ready, me, refresh, signOut } = useSession();
  const [nickname, setNickname] = useState("");
  const [church, setChurch] = useState("");
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready) return;
    if (!me) router.replace("/login");
    else if (me.profileDone) router.replace("/");
  }, [ready, me, router]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api("/api/me", "PATCH", { nickname, church, agreeTerms: true });
      await refresh();
    } catch (err) {
      setError(errorText(err));
    }
  }

  if (!me) return null;
  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      <div className="mb-2">
        <h1 className="text-3xl font-bold text-ink">프로필</h1>
        <p className="mt-3 text-sm text-muted">성경나눔장소에서 사용할 이름과 출석 교회를 알려 주세요.</p>
      </div>
      <Field label="닉네임" maxLength={20} value={nickname} onChange={(e) => setNickname(e.target.value)} />
      <Field label="출석 교회" maxLength={40} placeholder="예) 사랑교회" value={church} onChange={(e) => setChurch(e.target.value)} />
      <label className="flex cursor-pointer gap-3">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 size-4 accent-[#ffcd38]" />
        <span className="flex flex-col gap-1">
          <span>
            <Link href="/terms" target="_blank" className="underline">
              이용약관
            </Link>
            과{" "}
            <Link href="/privacy" target="_blank" className="underline">
              개인정보처리방침
            </Link>
            에 동의합니다.
          </span>
          <span className="text-sm text-muted">
            욕설·음란물·비방 등 부적절한 글은 허용되지 않으며, 신고되면 삭제되고 이용이 제한될 수 있습니다.
          </span>
        </span>
      </label>
      {error ? <p className="text-sm text-red-500">{error}</p> : null}
      <Button type="submit" disabled={!nickname.trim() || !church.trim() || !agree}>
        시작하기
      </Button>
      <Button kind="text" onClick={() => void signOut()}>
        다른 계정으로 로그인
      </Button>
    </form>
  );
}
