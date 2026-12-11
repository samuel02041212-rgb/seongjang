"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useMe, useSession } from "@/components/session";
import { Avatar, Button, Field } from "@/components/ui";
import { api, errorText, type Author, type NotificationType } from "@/lib/client";

const NOTIFY: [NotificationType, string][] = [
  ["COMMENT", "내 묵상에 댓글"],
  ["REPLY", "내 댓글에 답글"],
  ["LIKE", "좋아요"],
  ["PRAY", "기도"],
  ["JOIN_REQUEST", "공동체 가입 신청 (대표)"],
  ["JOIN_APPROVED", "공동체 가입 승인"],
  ["COMMUNITY_APPROVED", "공동체 개설 승인"],
];

const PROVIDER = { KAKAO: "카카오", APPLE: "Apple", EMAIL: "이메일" } as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <h2 className="mb-4 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3.5 py-1.5 text-sm ${on ? "border-accent bg-accent font-semibold text-accent-foreground" : "border-line hover:bg-accent-soft"}`}
    >
      {children}
    </button>
  );
}

export default function Settings() {
  const me = useMe();
  const { refresh, signOut } = useSession();
  const [nickname, setNickname] = useState(me.nickname ?? "");
  const [church, setChurch] = useState(me.church ?? "");
  const [gender, setGender] = useState(me.gender);
  const [birthDate, setBirthDate] = useState(me.birthDate ?? "");
  const [saved, setSaved] = useState("");
  const [blocked, setBlocked] = useState<Author[]>([]);
  const [emailForm, setEmailForm] = useState(false);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");

  const loadBlocks = () =>
    api<{ users: Author[] }>("/api/me/blocks")
      .then((r) => setBlocked(r.users))
      .catch(() => setBlocked([]));
  useEffect(() => {
    void loadBlocks();
  }, []);

  async function patch(data: object, done?: string) {
    try {
      await api("/api/me", "PATCH", data);
      await refresh();
      if (done) setSaved(done);
    } catch (e) {
      alert(errorText(e));
    }
  }

  function toggleNotify(type: NotificationType, on: boolean) {
    const muted = on ? me.mutedNotifications.filter((t) => t !== type) : [...me.mutedNotifications, type];
    void patch({ mutedNotifications: muted });
  }

  async function unlink(p: keyof typeof PROVIDER) {
    if (!confirm(`${PROVIDER[p]} 연결을 해제할까요? 이 방법으로는 더 이상 로그인할 수 없어요.`)) return;
    await api(`/api/me/login-methods?provider=${p}`, "DELETE").catch((e) => alert(errorText(e)));
    await refresh();
  }

  async function sendCode() {
    try {
      const res = await api<{ devCode?: string }>("/api/auth/email/code", "POST", { email, purpose: "signup" });
      if (res.devCode) setCode(res.devCode);
      alert(res.devCode ? `개발용 인증번호: ${res.devCode}` : "메일로 인증번호를 보냈어요.");
    } catch (e) {
      alert(errorText(e));
    }
  }

  async function linkEmail() {
    try {
      await api("/api/me/login-methods", "POST", { provider: "EMAIL", email, code, password });
      setEmailForm(false);
      await refresh();
    } catch (e) {
      alert(errorText(e));
    }
  }

  async function leave(id: string, name: string) {
    if (!confirm(`${name}에서 나갈까요? 올린 글은 남아 있어요. 다시 가입하려면 초대 링크가 필요해요.`)) return;
    await api(`/api/communities/${id}/members/${me.id}`, "DELETE").catch((e) => alert(errorText(e)));
    await refresh();
  }

  async function deleteAccount() {
    if (
      !confirm(
        "회원 탈퇴할까요?\n탈퇴하면 내 묵상·댓글·반응이 모두 삭제되고 되돌릴 수 없어요. 대표인 공동체는 가장 오래된 멤버에게 넘어갑니다.",
      )
    )
      return;
    try {
      await api("/api/me", "DELETE");
      await signOut();
    } catch (e) {
      alert(errorText(e));
    }
  }

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-5">
      <h1 className="text-xl font-bold">설정</h1>

      <Section title="프로필">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <Avatar user={me} size={48} />
            <span className="text-sm text-muted">프로필 사진은 앱에서 바꿀 수 있어요.</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="닉네임" maxLength={20} value={nickname} onChange={(e) => setNickname(e.target.value)} />
            <Field label="출석 교회" maxLength={40} value={church} onChange={(e) => setChurch(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm text-muted">성별 (선택)</span>
            <div className="flex gap-2">
              <Chip on={gender === "M"} onClick={() => setGender("M")}>
                남
              </Chip>
              <Chip on={gender === "F"} onClick={() => setGender("F")}>
                여
              </Chip>
              <Chip on={!gender} onClick={() => setGender(null)}>
                선택 안 함
              </Chip>
            </div>
          </div>
          <Field label="생년월일 (선택)" type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className="sm:max-w-60" />
          <div className="flex items-center gap-3">
            <Button onClick={() => void patch({ nickname, church, gender, birthDate: birthDate || null }, "저장했어요.")}>프로필 저장</Button>
            {saved ? <span className="text-sm text-muted">{saved}</span> : null}
          </div>
        </div>
      </Section>

      <Section title="공동체">
        <p className="mb-2 text-sm text-muted">메인 공동체 (접속하면 먼저 보여요)</p>
        <div className="mb-5 flex flex-wrap gap-2">
          {me.communities.map((x) => (
            <Chip key={x.id} on={x.id === me.mainCommunityId} onClick={() => void patch({ mainCommunityId: x.id })}>
              {x.name}
            </Chip>
          ))}
        </div>
        <div className="flex flex-col divide-y divide-line">
          {me.communities
            .filter((x) => !x.isDefault)
            .map((x) => (
              <div key={x.id} className="flex items-center gap-3 py-2.5">
                <span className="flex-1">{x.name}</span>
                {x.canManage ? (
                  <Link href={`/communities/${x.id}/manage`} className="text-sm font-semibold">
                    관리
                  </Link>
                ) : (
                  <Button kind="text" onClick={() => void leave(x.id, x.name)}>
                    나가기
                  </Button>
                )}
              </div>
            ))}
        </div>
        <Link href="/communities/apply" className="mt-3 inline-block text-sm font-semibold">
          + 새 공동체 개설 신청
        </Link>
      </Section>

      <Section title="알림">
        <div className="flex flex-col gap-3">
          {NOTIFY.map(([type, label]) => (
            <label key={type} className="flex cursor-pointer items-center justify-between">
              <span>{label}</span>
              <input
                type="checkbox"
                checked={!me.mutedNotifications.includes(type)}
                onChange={(e) => toggleNotify(type, e.target.checked)}
                className="size-5 accent-[#ffcd38]"
              />
            </label>
          ))}
        </div>
      </Section>

      <Section title="로그인 연결">
        <div className="flex flex-col divide-y divide-line">
          {me.loginMethods.map((m) => (
            <div key={m.provider} className="flex items-center py-2.5">
              <span className="flex-1">
                {PROVIDER[m.provider]}
                {m.email ? <span className="ml-2 text-sm text-muted">{m.email}</span> : null}
              </span>
              {me.loginMethods.length > 1 ? (
                <Button kind="text" onClick={() => void unlink(m.provider)}>
                  해제
                </Button>
              ) : (
                <span className="text-sm text-muted">연결됨</span>
              )}
            </div>
          ))}
        </div>
        {!me.loginMethods.some((m) => m.provider === "EMAIL") ? (
          emailForm ? (
            <div className="mt-3 flex flex-col gap-2">
              <div className="flex gap-2">
                <Field placeholder="이메일" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                <Button kind="outline" onClick={() => void sendCode()} disabled={!email.includes("@")} className="shrink-0">
                  인증번호 받기
                </Button>
              </div>
              <Field placeholder="인증번호 6자리" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} />
              <Field placeholder="비밀번호 (8자 이상)" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
              <Button onClick={() => void linkEmail()} disabled={code.length !== 6 || password.length < 8}>
                이메일 연결
              </Button>
            </div>
          ) : (
            <button type="button" onClick={() => setEmailForm(true)} className="mt-2 text-sm font-semibold">
              + 이메일 연결
            </button>
          )
        ) : null}
      </Section>

      <Section title="차단한 사용자">
        {blocked.length ? (
          <div className="flex flex-col gap-2">
            {blocked.map((u) => (
              <div key={u.id} className="flex items-center gap-3">
                <Avatar user={u} size={32} />
                <span className="flex-1">{u.nickname}</span>
                <Button kind="outline" onClick={() => void api(`/api/users/${u.id}/block`, "DELETE").then(loadBlocks)}>
                  해제
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted">없음</p>
        )}
      </Section>

      <Section title="정보">
        <div className="flex gap-5 text-sm">
          <Link href="/terms" className="hover:underline">
            이용약관
          </Link>
          <Link href="/privacy" className="hover:underline">
            개인정보처리방침
          </Link>
        </div>
      </Section>

      <div className="flex gap-2">
        <Button kind="outline" onClick={() => void signOut()}>
          로그아웃
        </Button>
        <Button kind="danger" onClick={() => void deleteAccount()}>
          회원 탈퇴
        </Button>
      </div>
    </main>
  );
}
