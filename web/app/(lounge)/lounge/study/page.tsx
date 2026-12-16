"use client";

import { useEffect, useState } from "react";

import { Button, Empty, Field, Loading } from "@/components/ui";
import { api, errorText } from "@/lib/client";
import { KRV_BOOK_FULL_NAMES, KRV_BOOK_ORDER } from "@/lib/bible-books";

type Chapter = { label: string; chapters: number; verses: { chapter: number; verse: number; text: string }[] };
type Hit = { ref: string; label: string; text: string };

const select = "border border-line bg-surface px-3 py-2 text-ink";

/** 말씀 연구: 권·장 골라 읽기 + 단어 검색 */
export default function Study() {
  const [book, setBook] = useState<string>(KRV_BOOK_ORDER[0]);
  const [chapter, setChapter] = useState(1);
  const [mark, setMark] = useState<number | null>(null);
  const [data, setData] = useState<Chapter | null>(null);
  const [q, setQ] = useState("");
  const [result, setResult] = useState<{ q: string; total: number; hits: Hit[] } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    api<Chapter>(`/api/bible?ref=${encodeURIComponent(`${book}${chapter}`)}`).then(
      (d) => alive && setData(d),
      (e) => alive && setError(errorText(e)),
    );
    return () => {
      alive = false;
    };
  }, [book, chapter]);

  useEffect(() => {
    if (mark) document.getElementById(`v${mark}`)?.scrollIntoView({ block: "center" });
  }, [data, mark]);

  function open(b: string, c: number, v: number | null = null) {
    setBook(b);
    setChapter(c);
    setMark(v);
  }

  async function search(e: React.FormEvent) {
    e.preventDefault();
    const word = q.trim();
    if (!word) return;
    try {
      setResult({ q: word, ...(await api<{ total: number; hits: Hit[] }>(`/api/bible?q=${encodeURIComponent(word)}`)) });
    } catch (err) {
      alert(errorText(err));
    }
  }

  const bookIndex = (KRV_BOOK_ORDER as readonly string[]).indexOf(book);
  const max = data?.chapters ?? 1;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4">
      <h1 className="font-display text-2xl">말씀 연구</h1>
      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <section className="flex min-w-0 flex-col gap-4 border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="권" value={book} onChange={(e) => open(e.target.value, 1)} className={select}>
              {KRV_BOOK_ORDER.map((b, i) => (
                <option key={b} value={b}>
                  {KRV_BOOK_FULL_NAMES[i]}
                </option>
              ))}
            </select>
            <select aria-label="장" value={chapter} onChange={(e) => open(book, Number(e.target.value))} className={select}>
              {Array.from({ length: max }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {i + 1}장
                </option>
              ))}
            </select>
            <span className="flex-1" />
            <Button kind="outline" disabled={chapter <= 1 && bookIndex <= 0} onClick={() => (chapter > 1 ? open(book, chapter - 1) : open(KRV_BOOK_ORDER[bookIndex - 1], 1))}>
              ‹ 이전
            </Button>
            <Button
              kind="outline"
              disabled={chapter >= max && bookIndex >= KRV_BOOK_ORDER.length - 1}
              onClick={() => (chapter < max ? open(book, chapter + 1) : open(KRV_BOOK_ORDER[bookIndex + 1], 1))}
            >
              다음 ›
            </Button>
          </div>
          {error ? <Empty text={error} /> : !data ? <Loading /> : null}
          {data ? (
            <div>
              <h2 className="mb-3 font-display text-xl text-ink">{data.label}</h2>
              <div className="flex flex-col gap-1.5 font-serif leading-relaxed text-ink">
                {data.verses.map((v) => (
                  <p key={v.verse} id={`v${v.verse}`} className={v.verse === mark ? "bg-accent-soft" : ""}>
                    <sup className="mr-1 text-xs text-muted">{v.verse}</sup>
                    {v.text}
                  </p>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        <aside className="flex flex-col gap-3 border border-line bg-surface p-5 lg:sticky lg:top-[calc(var(--app-header-height)+15px)] lg:max-h-[calc(100vh-var(--app-header-height)-40px)]">
          <h2 className="font-semibold text-ink">단어 검색</h2>
          <form onSubmit={search} className="flex gap-2">
            <Field placeholder="예) 사랑, 믿음, 은혜" value={q} onChange={(e) => setQ(e.target.value)} />
            <Button type="submit" className="shrink-0">
              찾기
            </Button>
          </form>
          {result ? (
            <>
              <p className="text-sm text-muted">
                &quot;{result.q}&quot; {result.total.toLocaleString()}절{result.total > result.hits.length ? ` (앞 ${result.hits.length}절만 표시)` : ""}
              </p>
              <ul className="-mx-2 flex min-h-0 flex-col overflow-y-auto">
                {result.hits.map((h) => {
                  const m = h.ref.match(/^(.+?)(\d+):(\d+)$/)!;
                  return (
                    <li key={h.ref}>
                      <button type="button" onClick={() => open(m[1], Number(m[2]), Number(m[3]))} className="w-full px-2 py-2 text-left hover:bg-accent-soft">
                        <p className="text-sm font-semibold text-ink">{h.label}</p>
                        <p className="line-clamp-2 text-sm text-muted">{h.text}</p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <p className="text-sm text-muted">단어를 찾으면 그 단어가 나오는 구절을 모아 보여 줘요. 누르면 왼쪽에서 그 장을 열어요.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
