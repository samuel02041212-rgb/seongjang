"use client";

import { useEffect, useState } from "react";

import { Button, Dialog, Empty, Field, Loading } from "@/components/ui";
import { api, errorText } from "@/lib/client";
import { KRV_BOOK_FULL_NAMES, KRV_BOOK_ORDER } from "@/lib/bible-books";

type Chapter = { label: string; chapters: number; verses: { chapter: number; verse: number; text: string }[] };
type Hit = { ref: string; label: string; text: string };
type Note = { id: string; ref: string | null; title: string; body: string };

const BOOKS = KRV_BOOK_ORDER as readonly string[];
const bookName = (b: string) => KRV_BOOK_FULL_NAMES[BOOKS.indexOf(b)];
const select = "min-w-0 border border-line bg-surface px-2 py-1.5 text-sm text-ink disabled:opacity-60";
const column = "flex min-h-[60vh] min-w-0 flex-col border border-line bg-surface xl:min-h-0";
const bar = "flex flex-wrap items-center gap-1.5 border-b border-line p-2";

/** 아직 자료가 없는 칸 (주석·원어): 저작권 확인 뒤 채운다 */
function Placeholder({ options, text }: { options: string[]; text: string }) {
  return (
    <section className={column}>
      <div className={bar}>
        {options.map((o) => (
          <select key={o} aria-label={o} disabled className={select}>
            <option>{o}</option>
          </select>
        ))}
      </div>
      <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-muted">{text}</div>
    </section>
  );
}

/** 연구 노트: 지금 보는 본문에 붙여 바로 적고 저장 */
function NotePad({ book, chapter, note, onOpen }: { book: string; chapter: number; note: Note | null; onOpen: (n: Note | null) => void }) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [body, setBody] = useState(note?.body ?? "");
  const [ref, setRef] = useState<string | null>(note ? note.ref : `${book}${chapter}`);
  const [saved, setSaved] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  // 새 노트는 지금 보는 장을 따라간다.
  useEffect(() => {
    if (!note && !title && !body) setRef(`${book}${chapter}`);
  }, [book, chapter]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (saved) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [saved]);

  const m = ref?.match(/^([가-힣]+)(\d+)(.*)$/);
  const refLabel = m ? `${bookName(m[1]) ?? m[1]} ${m[2]}${m[3] ? m[3] : "장"}` : null;

  async function save() {
    if (!title.trim()) return setMsg("제목을 입력해 주세요.");
    setBusy(true);
    try {
      const data = { ref, title, body };
      const n = note ? await api<Note>(`/api/study-notes/${note.id}`, "PUT", data) : await api<Note>("/api/study-notes", "POST", data);
      setSaved(true);
      setMsg(`저장했어요 · ${new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" })}`);
      if (!note) onOpen(n);
    } catch (e) {
      setMsg(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  function startNew() {
    if (!saved && !confirm("저장하지 않은 내용이 있어요. 새 노트를 시작할까요?")) return;
    onOpen(null);
  }

  return (
    <section className={column}>
      <div className={bar}>
        <span className="flex-1 px-1 text-sm font-semibold text-ink">{note ? "연구 노트 수정" : "새 연구 노트"}</span>
        {note ? (
          <Button
            kind="text"
            className="!px-2 !py-1"
            onClick={() => (saved || confirm("저장하지 않은 내용은 빠진 채로 옮겨져요. 계속할까요?")) && window.open(`/write?note=${note.id}`, "_blank", "noopener")}
          >
            게시글로 올리기
          </Button>
        ) : null}
        <Button kind="text" className="!px-2 !py-1" onClick={startNew}>
          + 새 노트
        </Button>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">본문</span>
          <span className="bg-accent-soft px-2 py-0.5 text-ink">{refLabel ?? "없음"}</span>
          {ref !== `${book}${chapter}` ? (
            <button type="button" className="text-xs text-muted underline" onClick={() => (setRef(`${book}${chapter}`), setSaved(false))}>
              지금 보는 장으로
            </button>
          ) : null}
        </div>
        <input
          value={title}
          maxLength={100}
          onChange={(e) => (setTitle(e.target.value), setSaved(false))}
          placeholder="연구 제목"
          className="border-b border-line bg-transparent py-2 font-display text-lg text-ink outline-none placeholder:text-muted"
        />
        <textarea
          value={body}
          maxLength={20000}
          onChange={(e) => (setBody(e.target.value), setSaved(false))}
          placeholder="연구한 내용, 단어 뜻, 배경, 적용할 점을 자유롭게 적어 보세요."
          className="min-h-64 flex-1 resize-none bg-transparent py-1 font-serif leading-relaxed text-ink outline-none placeholder:text-muted"
        />
        <div className="flex items-center gap-3">
          <span className="flex-1 text-xs text-muted">{!saved ? "저장하지 않은 내용이 있어요" : msg}</span>
          <Button onClick={() => void save()} disabled={busy || saved}>
            저장
          </Button>
        </div>
      </div>
    </section>
  );
}

/** 말씀 연구: 본문 · 주석 · 원어 · 연구 노트 */
export default function Study() {
  const [book, setBook] = useState<string>(BOOKS[0]);
  const [chapter, setChapter] = useState(1);
  const [mark, setMark] = useState<number | null>(null);
  const [data, setData] = useState<Chapter | null>(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState<Note | null>(null);
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState("");
  const [result, setResult] = useState<{ q: string; total: number; hits: Hit[] } | null>(null);

  // 목록에서 연 노트 (?note=)
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("note");
    if (!id) return;
    api<Note>(`/api/study-notes/${id}`).then((n) => {
      setNote(n);
      const m = n.ref?.match(/^([가-힣]+)(\d+)/);
      if (m && BOOKS.includes(m[1])) {
        setBook(m[1]);
        setChapter(Number(m[2]));
      }
    }, (e) => alert(errorText(e)));
  }, []);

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

  function openNote(n: Note | null) {
    setNote(n);
    window.history.replaceState(null, "", n ? `/lounge/study?note=${n.id}` : "/lounge/study");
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

  const bookIndex = BOOKS.indexOf(book);
  const max = data?.chapters ?? 1;

  return (
    <div className="grid gap-2 xl:h-[calc(100dvh-var(--app-header-height)-40px)] xl:grid-cols-4">
      <section className={column}>
        <div className={bar}>
          <select aria-label="역본" className={select} defaultValue="krv">
            <option value="krv">개역한글</option>
            <option disabled>개역개정 (준비 중)</option>
            <option disabled>새번역 (준비 중)</option>
          </select>
          <select aria-label="권" value={book} onChange={(e) => open(e.target.value, 1)} className={select}>
            {BOOKS.map((b, i) => (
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
          <button
            type="button"
            aria-label="이전 장"
            disabled={chapter <= 1 && bookIndex <= 0}
            onClick={() => (chapter > 1 ? open(book, chapter - 1) : open(BOOKS[bookIndex - 1], 1))}
            className="px-1.5 text-accent disabled:opacity-30"
          >
            ◀
          </button>
          <button
            type="button"
            aria-label="다음 장"
            disabled={chapter >= max && bookIndex >= BOOKS.length - 1}
            onClick={() => (chapter < max ? open(book, chapter + 1) : open(BOOKS[bookIndex + 1], 1))}
            className="px-1.5 text-accent disabled:opacity-30"
          >
            ▶
          </button>
          <button type="button" onClick={() => setSearching(true)} className="border border-line px-2 py-1 text-sm text-ink hover:bg-accent-soft">
            검색
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {error ? <Empty text={error} /> : !data ? <Loading /> : null}
          {data ? (
            <div className="flex flex-col gap-1.5 font-serif leading-relaxed text-ink">
              {data.verses.map((v) => (
                <p key={v.verse} id={`v${v.verse}`} className={v.verse === mark ? "bg-accent-soft" : ""}>
                  <span className="mr-1.5 text-sm text-accent">{v.verse}</span>
                  {v.text}
                </p>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <Placeholder options={["주석 선택", "책 서론"]} text="주석은 저작권을 확인한 뒤 추가할 예정이에요." />
      <Placeholder options={["원어 성경", "원전 분해"]} text="원어(히브리어·헬라어) 분해와 단어 사전은 자료를 확인한 뒤 추가할 예정이에요." />

      <NotePad key={note?.id ?? "new"} book={book} chapter={chapter} note={note} onOpen={openNote} />

      <Dialog open={searching} onClose={() => setSearching(false)} title="단어 검색">
        <form onSubmit={search} className="mb-3 flex gap-2">
          <Field placeholder="예) 사랑, 믿음, 은혜" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
          <Button type="submit" className="shrink-0">
            찾기
          </Button>
        </form>
        {result ? (
          <>
            <p className="mb-2 text-sm text-muted">
              &quot;{result.q}&quot; {result.total.toLocaleString()}절{result.total > result.hits.length ? ` (앞 ${result.hits.length}절만 표시)` : ""}
            </p>
            <ul className="-mx-2 flex max-h-[60vh] flex-col overflow-y-auto">
              {result.hits.map((h) => {
                const m = h.ref.match(/^(.+?)(\d+):(\d+)$/)!;
                return (
                  <li key={h.ref}>
                    <button
                      type="button"
                      onClick={() => {
                        open(m[1], Number(m[2]), Number(m[3]));
                        setSearching(false);
                      }}
                      className="w-full px-2 py-2 text-left hover:bg-accent-soft"
                    >
                      <p className="text-sm font-semibold text-ink">{h.label}</p>
                      <p className="line-clamp-2 text-sm text-muted">{h.text}</p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p className="text-sm text-muted">단어가 나오는 구절을 모아 보여 줘요. 누르면 그 장을 열어요.</p>
        )}
      </Dialog>
    </div>
  );
}
