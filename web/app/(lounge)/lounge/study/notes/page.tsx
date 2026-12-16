"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Button, Empty, Field, Loading } from "@/components/ui";
import { api, errorText, kstDay } from "@/lib/client";

type Note = { id: string; refLabel: string | null; title: string; body: string; updatedAt: string };

/** 내 연구 목록 */
export default function Notes() {
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(
    () =>
      api<{ notes: Note[] }>(`/api/study-notes${search ? `?q=${encodeURIComponent(search)}` : ""}`).then(
        (r) => setNotes(r.notes),
        (e) => setError(errorText(e)),
      ),
    [search],
  );
  useEffect(() => {
    void load();
  }, [load]);

  async function remove(n: Note) {
    if (!confirm(`"${n.title}" 노트를 지울까요? 되돌릴 수 없어요.`)) return;
    try {
      await api(`/api/study-notes/${n.id}`, "DELETE");
      await load();
    } catch (e) {
      alert(errorText(e));
    }
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4">
      <div className="flex items-center gap-3">
        <h1 className="flex-1 font-display text-2xl">내 연구 목록</h1>
        <Link href="/lounge/study" className="text-sm text-muted underline">
          + 새 연구
        </Link>
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(q.trim());
        }}
      >
        <Field placeholder="제목이나 내용으로 찾기" value={q} onChange={(e) => setQ(e.target.value)} />
        <Button type="submit" className="shrink-0">
          찾기
        </Button>
      </form>
      {error ? (
        <Empty text={error} />
      ) : !notes ? (
        <Loading />
      ) : !notes.length ? (
        <Empty text={search ? "찾는 노트가 없어요." : "아직 저장한 연구가 없어요. 말씀 연구에서 노트를 써 보세요."} />
      ) : (
        <ul className="flex flex-col divide-y divide-line border border-line bg-surface">
          {notes.map((n) => (
            <li key={n.id} className="flex items-start gap-3 p-4">
              <Link href={`/lounge/study?note=${n.id}`} className="min-w-0 flex-1 hover:opacity-80">
                <p className="text-xs text-muted">
                  {n.refLabel ? `${n.refLabel} · ` : ""}
                  {kstDay(n.updatedAt)}
                </p>
                <p className="font-semibold text-ink">{n.title}</p>
                {n.body ? <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-sm text-muted">{n.body}</p> : null}
              </Link>
              <Button kind="text" onClick={() => void remove(n)}>
                삭제
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
