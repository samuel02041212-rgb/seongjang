import { fail, handler } from "@/lib/api";
import { chaptersIn, parseRef, refKey, refLabel, searchVerses, versesOf } from "@/lib/bible";

/** ?ref=롬8:28-30 → 개역한글 본문 (chapters: 그 책의 장 수). ?q=단어 → 단어 검색 */
export const GET = handler(async (req) => {
  const params = new URL(req.url).searchParams;
  const q = params.get("q")?.trim();
  if (q) {
    if (q.length < 2) fail(400, "두 글자 이상 입력해 주세요.");
    return searchVerses(q);
  }
  const ref = parseRef(params.get("ref") ?? "") ?? fail(404, "성경 구절을 찾을 수 없습니다.");
  return { ref: refKey(ref), label: refLabel(ref), chapters: chaptersIn(ref.book), verses: versesOf(ref) };
});
