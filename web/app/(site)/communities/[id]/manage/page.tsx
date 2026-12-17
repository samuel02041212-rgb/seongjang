"use client";

import { useRouter } from "next/navigation";
import { use, useCallback, useEffect, useState } from "react";

import { useMe, useSession } from "@/components/session";
import { Avatar, Button, Empty, Field, Loading, Menu, Section } from "@/components/ui";
import { api, errorText, kstDay, todayKst, uploadImage, type Author, type Community } from "@/lib/client";

type Request = { id: string; message: string; createdAt: string; user: Author };
type DayPassage = { date: string; ref: string; label: string };
type Notice = { id: string; title: string; body: string; images: string[]; createdAt: string };

const DAYS = 14;
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

function addDays(date: string, n: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

async function fetchAll(id: string, today: string) {
  const info = await api<Community>(`/api/communities/${id}`);
  const { passages } = await api<{ passages: DayPassage[] }>(
    `/api/communities/${id}/passages?from=${today}&to=${addDays(today, DAYS - 1)}`,
  );
  if (!info.canManage) return { info, passages, requests: [], members: [], notices: [] };
  if (info.isDefault) {
    const { notices } = await api<{ notices: Notice[] }>(`/api/communities/${id}/notices`);
    return { info, passages, requests: [], members: [], notices };
  }
  const [r, m] = await Promise.all([
    api<{ requests: Request[] }>(`/api/communities/${id}/requests`),
    api<{ members: Author[] }>(`/api/communities/${id}/members`),
  ]);
  return { info, passages, requests: r.requests, members: m.members, notices: [] };
}

/** 성장 공지 쓰기·지우기 (임원·관리자) */
function Notices({ id, notices, onChange }: { id: string; notices: Notice[]; onChange: () => void }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function add(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      for (const f of [...files].slice(0, 4 - images.length)) {
        const { url } = await uploadImage(f);
        setImages((x) => [...x, url]);
      }
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  async function post() {
    setError("");
    setBusy(true);
    try {
      await api(`/api/communities/${id}/notices`, "POST", { title, body, images });
      setTitle("");
      setBody("");
      setImages([]);
      onChange();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  async function remove(n: Notice) {
    if (!confirm(`"${n.title}" 공지를 지울까요?`)) return;
    await api(`/api/notices/${n.id}`, "DELETE").catch((e) => alert(errorText(e)));
    onChange();
  }

  return (
    <Section title="공지">
      <p className="mb-3 text-sm text-muted">가장 최근 공지 하나가 홈 화면에 보여요.</p>
      <div className="flex flex-col gap-2">
        <Field placeholder="제목" maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea
          rows={3}
          maxLength={2000}
          placeholder="내용 (선택)"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="rounded-xl border border-line bg-surface px-4 py-3 outline-none placeholder:text-muted focus:border-accent"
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
        {error ? <p className="text-sm text-red-500">{error}</p> : null}
        <Button onClick={() => void post()} disabled={busy || !title.trim()} className="self-end">
          공지 올리기
        </Button>
      </div>
      {notices.length ? (
        <div className="mt-4 divide-y divide-line border-t border-line">
          {notices.map((n) => (
            <div key={n.id} className="flex items-start gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{n.title}</p>
                {n.body ? <p className="whitespace-pre-wrap text-sm text-muted">{n.body}</p> : null}
                {n.images.length ? <p className="text-xs text-muted">사진 {n.images.length}장</p> : null}
                <p className="text-xs text-muted">{kstDay(n.createdAt)}</p>
              </div>
              <Button kind="text" onClick={() => void remove(n)}>
                지우기
              </Button>
            </div>
          ))}
        </div>
      ) : null}
    </Section>
  );
}

/** 날짜 한 줄: 본문 입력·저장·지우기 */
function PassageRow({ id, date, saved, onChange }: { id: string; date: string; saved?: DayPassage; onChange: () => void }) {
  const [ref, setRef] = useState(saved?.ref ?? "");
  const [error, setError] = useState("");
  const dirty = ref.trim() !== (saved?.ref ?? "");

  async function save() {
    setError("");
    try {
      if (ref.trim()) await api(`/api/communities/${id}/passages`, "PUT", { date, ref });
      else await api(`/api/communities/${id}/passages?date=${date}`, "DELETE");
      onChange();
    } catch (e) {
      setError(errorText(e));
    }
  }

  const d = new Date(`${date}T00:00:00Z`);
  return (
    <div className="flex flex-wrap items-center gap-2 py-2">
      <span className={`w-24 text-sm ${date === todayKst() ? "font-bold" : ""}`}>
        {d.getUTCMonth() + 1}/{d.getUTCDate()} ({WEEK[d.getUTCDay()]}){date === todayKst() ? " 오늘" : ""}
      </span>
      <input
        value={ref}
        onChange={(e) => setRef(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && dirty && void save()}
        placeholder="예) 롬8:18-30"
        className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 py-1.5 outline-none focus:border-accent"
      />
      <span className="w-36 truncate text-sm text-muted">{saved?.label ?? ""}</span>
      <Button kind={dirty ? "primary" : "outline"} disabled={!dirty} onClick={() => void save()} className="py-1.5">
        {ref.trim() || !saved ? "저장" : "지우기"}
      </Button>
      {error ? <p className="w-full text-sm text-red-500">{error}</p> : null}
    </div>
  );
}

/** 공동체 관리: 정보, 날짜별 본문, 가입 신청, 초대 링크, 멤버 (성장은 본문만) */
export default function ManageCommunity({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const me = useMe();
  const { refresh } = useSession();
  const [info, setInfo] = useState<Community | null>(null);
  const [passages, setPassages] = useState<DayPassage[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [members, setMembers] = useState<Author[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const today = todayKst();

  const load = useCallback(
    () =>
      fetchAll(id, today).then(
        (d) => {
          setInfo(d.info);
          setPassages(d.passages);
          setName(d.info.name);
          setDescription(d.info.description);
          setRequests(d.requests);
          setMembers(d.members);
          setNotices(d.notices);
        },
        (e) => setError(errorText(e)),
      ),
    [id, today],
  );

  useEffect(() => {
    void load();
  }, [load]);

  async function run(fn: () => Promise<unknown>, done?: string) {
    try {
      await fn();
      if (done) alert(done);
      await load();
    } catch (e) {
      alert(errorText(e));
    }
  }

  if (error) return <Empty text={error} />;
  if (!info) return <Loading />;
  if (!info.canManage) return <Empty text="관리 권한이 없어요." />;

  const inviteUrl = info.inviteCode ? `${window.location.origin}/invite/${info.inviteCode}` : "";
  const isLeader = info.leaderId === me.id;
  const dates = Array.from({ length: DAYS }, (_, i) => addDays(today, i));

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold">{info.name} 관리</h1>
        <p className="text-muted">멤버 {info.memberCount}명</p>
      </div>

      {!info.isDefault ? (
        <Section title={`가입 신청 ${requests.length}건`}>
          {requests.length ? (
            <div className="divide-y divide-line">
              {requests.map((r) => (
                <div key={r.id} className="flex items-center gap-3 py-3">
                  <Avatar user={r.user} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{r.user.nickname}</p>
                    <p className="text-sm text-muted">{[r.user.church, r.message].filter(Boolean).join(" · ")}</p>
                  </div>
                  <Button onClick={() => void run(() => api(`/api/communities/${id}/requests/${r.id}`, "POST", { approve: true }))}>승인</Button>
                  <Button kind="outline" onClick={() => void run(() => api(`/api/communities/${id}/requests/${r.id}`, "POST", { approve: false }))}>
                    거절
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted">대기 중인 신청이 없어요.</p>
          )}
        </Section>
      ) : (
        <Notices id={id} notices={notices} onChange={() => void load()} />
      )}

      <Section title={`날짜별 본문 (앞으로 ${DAYS}일)`}>
        <p className="mb-2 text-sm text-muted">비워 두고 저장하면 그날 본문이 지워져요. 앱에서는 오늘 본문만 바꿀 수 있어요.</p>
        <div className="divide-y divide-line">
          {dates.map((date) => {
            const saved = passages.find((p) => p.date === date);
            return <PassageRow key={`${date}-${saved?.ref ?? ""}`} id={id} date={date} saved={saved} onChange={() => void load()} />;
          })}
        </div>
      </Section>

      {!info.isDefault ? (
        <>
          <Section title="초대 링크">
            <p className="mb-3 text-sm text-muted">이 링크를 받은 사람만 가입을 신청할 수 있어요.</p>
            <div className="flex flex-wrap gap-2">
              <input readOnly value={inviteUrl} className="min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 py-2 text-sm" />
              <Button
                onClick={() =>
                  void navigator.clipboard.writeText(`${info.name}에 초대합니다.\n${inviteUrl}`).then(() => setCopied(true))
                }
              >
                {copied ? "복사했어요" : "링크 복사"}
              </Button>
              <Button
                kind="outline"
                onClick={() => {
                  if (confirm("새 링크로 바꿀까요? 이전 링크로는 더 이상 신청할 수 없어요."))
                    void run(() => api(`/api/communities/${id}`, "PATCH", { resetInvite: true }));
                }}
              >
                새 링크로 바꾸기
              </Button>
            </div>
          </Section>

          <Section title={`멤버 ${members.length}명`}>
            <div className="divide-y divide-line">
              {members.map((u) => (
                <div key={u.id} className="flex items-center gap-3 py-2.5">
                  <Avatar user={u} size={32} />
                  <span className="flex-1">
                    {u.nickname}
                    {u.id === info.leaderId ? <span className="ml-2 text-sm text-muted">대표</span> : null}
                  </span>
                  {u.id !== info.leaderId ? (
                    <Menu
                      items={[
                        ...(isLeader
                          ? [
                              {
                                label: "대표 넘기기",
                                onClick: () => {
                                  if (!confirm(`${u.nickname}님에게 대표를 넘길까요?`)) return;
                                  void run(async () => {
                                    await api(`/api/communities/${id}/leader`, "POST", { userId: u.id });
                                    await refresh();
                                    router.replace("/");
                                  }, `${u.nickname}님이 새 대표가 되었어요.`);
                                },
                              },
                            ]
                          : []),
                        {
                          label: "내보내기",
                          danger: true,
                          onClick: () => {
                            if (confirm(`${u.nickname}님을 내보낼까요?`)) void run(() => api(`/api/communities/${id}/members/${u.id}`, "DELETE"));
                          },
                        },
                      ]}
                    />
                  ) : null}
                </div>
              ))}
            </div>
          </Section>

          <Section title="공동체 정보">
            <div className="flex flex-col gap-3">
              <Field label="이름" maxLength={30} value={name} onChange={(e) => setName(e.target.value)} />
              <label className="flex flex-col gap-1.5">
                <span className="text-sm text-muted">소개 (초대 링크에 보여요)</span>
                <textarea
                  maxLength={500}
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="rounded-xl border border-line bg-surface p-3 outline-none focus:border-accent"
                />
              </label>
              <Button
                className="self-start"
                disabled={!name.trim()}
                onClick={() =>
                  void run(async () => {
                    await api(`/api/communities/${id}`, "PATCH", { name, description });
                    await refresh();
                  }, "저장했어요.")
                }
              >
                정보 저장
              </Button>
            </div>
          </Section>
        </>
      ) : null}
    </main>
  );
}
