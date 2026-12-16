"use client";

import { useCallback, useEffect, useState } from "react";

import { Button, Chip, Dialog, Empty, Field, Loading } from "@/components/ui";
import { api, errorText, kstDay } from "@/lib/client";
import { RESOURCE_CATEGORIES } from "@/lib/resources";

type Item = { id: string; category: string; title: string; description: string; url: string; createdAt: string };
type Category = (typeof RESOURCE_CATEGORIES)[number];

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/** 자료 올리기 (임원·관리자) */
function AddDialog({ open, onClose, onAdded, initial }: { open: boolean; onClose: () => void; onAdded: () => void; initial: Category }) {
  const [category, setCategory] = useState<Category>(initial);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/resources", "POST", { category, title, url, description });
      setTitle("");
      setUrl("");
      setDescription("");
      onAdded();
      onClose();
    } catch (err) {
      alert(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title="자료 올리기">
      <form onSubmit={save} className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {RESOURCE_CATEGORIES.map((c) => (
            <Chip key={c} on={c === category} onClick={() => setCategory(c)}>
              {c}
            </Chip>
          ))}
        </div>
        <Field label="제목" maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} />
        <Field label="링크 (유튜브, 구글 드라이브, 문서 주소 등)" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} />
        <Field label="설명 (선택)" maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} />
        <Button type="submit" disabled={busy || !title.trim() || !url.trim()}>
          올리기
        </Button>
      </form>
    </Dialog>
  );
}

/** 자료실: 분류별 링크 모음 */
export default function Library() {
  const [category, setCategory] = useState<Category | null>(null);
  const [data, setData] = useState<{ canEdit: boolean; items: Item[] } | null>(null);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);

  const load = useCallback(
    () =>
      api<{ canEdit: boolean; items: Item[] }>(`/api/resources${category ? `?category=${encodeURIComponent(category)}` : ""}`).then(setData, (e) =>
        setError(errorText(e)),
      ),
    [category],
  );
  useEffect(() => {
    void load();
  }, [load]);

  async function remove(x: Item) {
    if (!confirm(`"${x.title}" 자료를 지울까요?`)) return;
    try {
      await api(`/api/resources/${x.id}`, "DELETE");
      await load();
    } catch (e) {
      alert(errorText(e));
    }
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4">
      <div className="flex items-center gap-3">
        <h1 className="flex-1 font-display text-2xl">자료실</h1>
        {data?.canEdit ? <Button onClick={() => setAdding(true)}>+ 자료 올리기</Button> : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <Chip on={!category} onClick={() => setCategory(null)}>
          전체
        </Chip>
        {RESOURCE_CATEGORIES.map((c) => (
          <Chip key={c} on={c === category} onClick={() => setCategory(c)}>
            {c}
          </Chip>
        ))}
      </div>
      {error ? (
        <Empty text={error} />
      ) : !data ? (
        <Loading />
      ) : !data.items.length ? (
        <Empty text={data.canEdit ? "아직 자료가 없어요. 첫 자료를 올려 보세요." : "아직 올라온 자료가 없어요."} />
      ) : (
        <ul className="flex flex-col divide-y divide-line border border-line bg-surface">
          {data.items.map((x) => (
            <li key={x.id} className="flex items-start gap-3 p-4">
              <a href={x.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 hover:opacity-80">
                <p className="text-xs text-muted">
                  {x.category} · {kstDay(x.createdAt)}
                </p>
                <p className="font-semibold text-ink">{x.title} ↗</p>
                {x.description ? <p className="mt-1 whitespace-pre-wrap text-sm text-ink">{x.description}</p> : null}
                <p className="mt-1 truncate text-xs text-muted">{hostOf(x.url)}</p>
              </a>
              {data.canEdit ? (
                <Button kind="text" onClick={() => void remove(x)}>
                  삭제
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <AddDialog key={category ?? "all"} open={adding} onClose={() => setAdding(false)} onAdded={() => void load()} initial={category ?? "기타"} />
    </div>
  );
}
