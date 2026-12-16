import { readFileSync } from "node:fs";
import path from "node:path";

import { KRV_BOOK_FULL_NAMES, KRV_BOOK_ORDER } from "@/lib/bible-books";

type Krv = Record<string, Record<string, Record<string, string>>>;

let krv: Krv | null = null;
function bible(): Krv {
  krv ??= JSON.parse(
    readFileSync(path.join(process.cwd(), "public/bible/krv.json"), "utf8"),
  ) as Krv;
  return krv;
}

export type BibleRef = {
  book: string;
  chapter: number;
  verse?: number;
  endChapter?: number;
  endVerse?: number;
};

function bookKey(name: string): string | null {
  const books = KRV_BOOK_ORDER as readonly string[];
  if (books.includes(name)) return name;
  const i = (KRV_BOOK_FULL_NAMES as readonly string[]).indexOf(name);
  return i >= 0 ? books[i] : null;
}

/** `롬8`, `롬8:28`, `로마서 8:28-30`, `롬8:28-9:3` */
export function parseRef(raw: string): BibleRef | null {
  const m = raw
    .trim()
    .match(/^([가-힣]+)\s*(\d+)(?:\s*:\s*(\d+)(?:\s*[-~]\s*(?:(\d+)\s*:\s*)?(\d+))?)?$/);
  if (!m) return null;
  const book = bookKey(m[1]);
  if (!book) return null;
  const ref: BibleRef = { book, chapter: Number(m[2]) };
  if (m[3]) ref.verse = Number(m[3]);
  if (m[5]) {
    ref.endChapter = m[4] ? Number(m[4]) : ref.chapter;
    ref.endVerse = Number(m[5]);
  }
  const chapter = bible()[book]?.[String(ref.chapter)];
  if (!chapter) return null;
  if (ref.verse && !chapter[String(ref.verse)]) return null;
  if (ref.endChapter != null && ref.endVerse != null) {
    const end = bible()[book]?.[String(ref.endChapter)];
    if (!end?.[String(ref.endVerse)]) return null;
    if (ref.endChapter < ref.chapter) return null;
    if (ref.endChapter === ref.chapter && ref.endVerse <= ref.verse!) {
      if (ref.endVerse < ref.verse!) return null;
      delete ref.endChapter;
      delete ref.endVerse;
    }
  }
  return ref;
}

function tail(ref: BibleRef): string {
  let s = `${ref.chapter}`;
  if (ref.verse) s += `:${ref.verse}`;
  if (ref.endVerse) {
    s += ref.endChapter !== ref.chapter ? `-${ref.endChapter}:${ref.endVerse}` : `-${ref.endVerse}`;
  }
  return s;
}

/** DB에 저장하는 형태: `롬8:28-30` */
export function refKey(ref: BibleRef): string {
  return `${ref.book}${tail(ref)}`;
}

/** 화면 표시: `로마서 8:28-30`, 장 전체는 `로마서 8장` */
export function refLabel(ref: BibleRef): string {
  const i = (KRV_BOOK_ORDER as readonly string[]).indexOf(ref.book);
  return `${KRV_BOOK_FULL_NAMES[i]} ${tail(ref)}${ref.verse ? "" : "장"}`;
}

/** 글의 본문 칸: `롬8, 창1, 예언의 신` → 구절은 정리하고 나머지는 쓴 글자 그대로 */
export function splitRefs(raw: string | null) {
  return (raw ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((text) => {
      const ref = validRef(text);
      return ref ? { key: refKey(ref), label: refLabel(ref), valid: true } : { key: text, label: text, valid: false };
    });
}

export function labelOf(key: string | null): string | null {
  if (!key) return null;
  const ref = parseRef(key);
  return ref ? refLabel(ref) : key;
}

/** 책의 장 수 */
export function chaptersIn(book: string): number {
  return Object.keys(bible()[book] ?? {}).length;
}

export type Verse = { chapter: number; verse: number; text: string };

/** 단어 검색: 성경 순서대로 최대 limit개, 전체 개수도 */
export function searchVerses(q: string, limit = 200) {
  const hits: { ref: string; label: string; text: string }[] = [];
  let total = 0;
  KRV_BOOK_ORDER.forEach((book, i) => {
    for (const [c, verses] of Object.entries(bible()[book] ?? {})) {
      for (const [v, text] of Object.entries(verses)) {
        if (!text.includes(q)) continue;
        total++;
        if (hits.length < limit) hits.push({ ref: `${book}${c}:${v}`, label: `${KRV_BOOK_FULL_NAMES[i]} ${c}:${v}`, text });
      }
    }
  });
  return { total, hits };
}

/** 형식이 맞고 실제 본문이 있는 구절만 (통독 현황·본문 보기에 쓰임) */
export function validRef(raw: string | null): BibleRef | null {
  const ref = raw ? parseRef(raw) : null;
  return ref && versesOf(ref).length ? ref : null;
}

export function versesOf(ref: BibleRef): Verse[] {
  const book = bible()[ref.book];
  const out: Verse[] = [];
  const lastChapter = ref.endChapter ?? ref.chapter;
  for (let c = ref.chapter; c <= lastChapter; c++) {
    const chapter = book[String(c)];
    if (!chapter) break;
    const verses = Object.keys(chapter).map(Number).sort((a, b) => a - b);
    for (const v of verses) {
      if (c === ref.chapter && ref.verse && v < ref.verse) continue;
      if (ref.verse && !ref.endVerse && v !== ref.verse) continue;
      if (c === lastChapter && ref.endVerse && v > ref.endVerse) continue;
      out.push({ chapter: c, verse: v, text: chapter[String(v)] });
    }
  }
  return out;
}
