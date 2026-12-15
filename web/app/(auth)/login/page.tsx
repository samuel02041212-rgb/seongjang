"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useSession } from "@/components/session";
import { Button, Field } from "@/components/ui";
import { api, errorText, nextPath } from "@/lib/client";

export default function Login() {
  const router = useRouter();
  const { ready, me, refresh } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (ready && me) router.replace(me.profileDone ? nextPath() : "/profile-setup");
  }, [ready, me, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/auth/email/login", "POST", { email, password });
      await refresh();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="mb-2">
        <h1 className="text-3xl font-bold text-ink">로그인</h1>
        <p className="mt-3 text-sm text-ink">
          처음 오셨나요?{" "}
          <Link href="/signup" className="font-semibold underline underline-offset-4 hover:text-accent">
            계정 만들기
          </Link>
        </p>
      </div>
      <Field label="이메일" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <Field label="비밀번호" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      {error ? <p className="text-sm text-red-500">{error}</p> : null}
      <Button type="submit" disabled={!email || !password || busy} className="mt-1 py-3">
        로그인
      </Button>
      <Link href="/reset" className="text-sm text-muted underline underline-offset-4 hover:text-ink">
        비밀번호를 잊으셨나요?
      </Link>
    </form>
  );
}
