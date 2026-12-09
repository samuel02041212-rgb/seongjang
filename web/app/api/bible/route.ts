import { fail, handler } from "@/lib/api";
import { parseRef, refKey, refLabel, versesOf } from "@/lib/bible";

/** ?ref=롬8:28-30 → 개역한글 본문 */
export const GET = handler(async (req) => {
  const raw = new URL(req.url).searchParams.get("ref") ?? "";
  const ref = parseRef(raw) ?? fail(404, "성경 구절을 찾을 수 없습니다.");
  return { ref: refKey(ref), label: refLabel(ref), verses: versesOf(ref) };
});
