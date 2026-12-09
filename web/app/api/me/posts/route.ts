import { z } from "zod";

import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { kstDayStart } from "@/lib/dates";
import { postInclude, serializePosts } from "@/lib/posts";
import { prisma } from "@/lib/prisma";

/** 나의 묵상 달력: ?month=YYYY-MM 의 내 글 전부(나만 보기 포함) */
export const GET = handler(async (req) => {
  const user = await requireUser(req);
  const month = z.string().regex(/^\d{4}-\d{2}$/).parse(new URL(req.url).searchParams.get("month"));
  const [y, m] = month.split("-").map(Number);
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  const rows = await prisma.post.findMany({
    where: {
      authorId: user.id,
      createdAt: { gte: kstDayStart(`${month}-01`), lt: kstDayStart(`${next}-01`) },
    },
    include: postInclude(user.id),
    orderBy: { createdAt: "desc" },
  });
  return { posts: await serializePosts(rows, user.id) };
});
