import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { chaptersIn, parseRef, splitRefs } from "@/lib/bible";
import { KRV_BOOK_ORDER } from "@/lib/bible-books";
import { kstDayStart, todayKst } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

/** 올해 통독 현황: 올해 묵상한 본문이 걸친 장 수. 1월 1일에 새로 시작 */
export const GET = handler(async (req) => {
  const user = await requireUser(req);
  const year = todayKst().slice(0, 4);
  const rows = await prisma.post.findMany({
    where: { authorId: user.id, passageRef: { not: null }, createdAt: { gte: kstDayStart(`${year}-01-01`) } },
    select: { passageRef: true },
  });
  const read = new Set<string>();
  for (const r of rows) {
    for (const part of splitRefs(r.passageRef)) {
      const ref = part.valid ? parseRef(part.key) : null;
      if (!ref) continue;
      for (let ch = ref.chapter; ch <= (ref.endChapter ?? ref.chapter); ch++) read.add(`${ref.book}${ch}`);
    }
  }
  const count = (books: readonly string[]) => {
    let total = 0;
    let done = 0;
    for (const b of books) {
      const n = chaptersIn(b);
      total += n;
      for (let ch = 1; ch <= n; ch++) if (read.has(`${b}${ch}`)) done++;
    }
    return { read: done, total };
  };
  return { year: Number(year), ot: count(KRV_BOOK_ORDER.slice(0, 39)), nt: count(KRV_BOOK_ORDER.slice(39)) };
});
