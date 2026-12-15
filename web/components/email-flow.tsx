"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useSession } from "@/components/session";
import { Button, Field } from "@/components/ui";
import { api, errorText } from "@/lib/client";

/** 이메일 가입 / 비밀번호 재설정: 인증번호 → 비밀번호 */
export function EmailFlow({ reset }: { reset?: boolean }) {
  const router = useRouter();
  const { refresh } = useSession();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [auto, setAuto] = useState(false);
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function send() {
    setError("");
    try {
      const res = await api<{ devCode?: string }>("/api/auth/email/code", "POST", {
        email,
        purpose: reset ? "reset" : "signup",
      });
      setSent(true);
      setAuto(!!res.devCode);
      if (res.devCode) setCode(res.devCode);
      setMessage(res.devCode ? "지금은 메일 인증 없이 가입할 수 있어요. 비밀번호만 정해 주세요." : "메일로 인증번호를 보냈어요.");
    } catch (e) {
      setError(errorText(e));
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api(reset ? "/api/auth/email/reset" : "/api/auth/email/signup", "POST", { email, code, password });
      await refresh();
      router.replace("/");
    } catch (err) {
      setError(errorText(err));
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <h1 className="mb-2 text-3xl font-bold text-ink">{reset ? "비밀번호 재설정" : "계정 만들기"}</h1>
      <Field label="이메일" type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={sent} />
      {!sent ? (
        <Button onClick={send} disabled={!email.includes("@")}>
          다음
        </Button>
      ) : (
        <>
          {message ? <p className="text-sm text-muted">{message}</p> : null}
          {!auto ? <Field label="인증번호 6자리" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} /> : null}
          <Field
            label={reset ? "새 비밀번호 (8자 이상)" : "비밀번호 (8자 이상)"}
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button type="submit" disabled={code.length !== 6 || password.length < 8}>
            {reset ? "비밀번호 바꾸기" : "가입하기"}
          </Button>
          {!auto ? (
            <Button kind="text" onClick={send}>
              인증번호 다시 받기
            </Button>
          ) : null}
        </>
      )}
      {error ? <p className="text-sm text-red-500">{error}</p> : null}
      <Link href="/login" className="text-center text-sm text-muted hover:text-ink">
        로그인으로 돌아가기
      </Link>
    </form>
  );
}
