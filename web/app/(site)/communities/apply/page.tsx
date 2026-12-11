"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Button, Field, Section } from "@/components/ui";
import { api, errorText, kstDay } from "@/lib/client";

type Application = {
  id: string;
  name: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  communityId: string | null;
  createdAt: string;
};

const STATUS = { PENDING: "검토 중", APPROVED: "승인됨", REJECTED: "거절됨" };

export default function ApplyCommunity() {
  const [apps, setApps] = useState<Application[] | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => api<{ applications: Application[] }>("/api/community-applications").then((r) => setApps(r.applications));
  useEffect(() => {
    void load();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/community-applications", "POST", { name, description, reason });
      setName("");
      setDescription("");
      setReason("");
      await load();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  const pending = apps?.some((a) => a.status === "PENDING");

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold">공동체 개설 신청</h1>
        <p className="mt-1 text-muted">교회 소그룹, 청년부, 가족처럼 함께 묵상할 공동체를 만들 수 있어요. 관리자가 확인한 뒤 승인하면 신청한 분이 대표가 됩니다.</p>
      </div>

      {apps?.length ? (
        <Section title="내 신청">
          <div className="divide-y divide-line">
            {apps.map((a) => (
              <div key={a.id} className="flex items-center gap-3 py-2.5">
                <span className="flex-1 font-semibold">{a.name}</span>
                <span className="text-sm text-muted">{kstDay(a.createdAt)}</span>
                {a.status === "APPROVED" && a.communityId ? (
                  <Link href={`/communities/${a.communityId}/manage`} className="text-sm font-semibold">
                    승인됨 · 관리하기
                  </Link>
                ) : (
                  <span className={`text-sm ${a.status === "REJECTED" ? "text-red-500" : "font-semibold"}`}>{STATUS[a.status]}</span>
                )}
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      {apps && !pending ? (
        <form onSubmit={submit} className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
          <Field label="공동체 이름" placeholder="예) 사랑교회 청년부" maxLength={30} value={name} onChange={(e) => setName(e.target.value)} />
          <label className="flex flex-col gap-1.5">
            <span className="text-sm text-muted">공동체 소개 (멤버에게 보여요)</span>
            <textarea
              rows={3}
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="rounded-xl border border-line bg-surface px-4 py-3 outline-none focus:border-accent"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm text-muted">개설 이유 (관리자만 봐요)</span>
            <textarea
              rows={4}
              maxLength={1000}
              placeholder="어떤 분들과 어떻게 묵상을 나누실지 적어 주세요."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="rounded-xl border border-line bg-surface px-4 py-3 outline-none placeholder:text-muted focus:border-accent"
            />
          </label>
          {error ? <p className="text-sm text-red-500">{error}</p> : null}
          <Button type="submit" disabled={busy || !name.trim() || !reason.trim()}>
            신청하기
          </Button>
        </form>
      ) : null}
      {pending ? <p className="text-center text-sm text-muted">검토가 끝나면 알림으로 알려 드릴게요.</p> : null}
    </main>
  );
}
