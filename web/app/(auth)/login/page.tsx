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
    <form onSubmit={submit} className="flex flex-col gap-3">
      <Field placeholder="이메일" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <Field
        placeholder="비밀번호"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {error ? <p className="text-sm text-red-500">{error}</p> : null}
      <Button type="submit" disabled={!email || !password || busy} className="py-3">
        로그인
      </Button>
      <div className="flex justify-center gap-6 text-sm">
        <Link href="/signup" className="font-semibold">
          이메일로 가입
        </Link>
        <Link href="/reset" className="text-muted hover:text-ink">
          비밀번호 찾기
        </Link>
      </div>
    </form>
  );
}
