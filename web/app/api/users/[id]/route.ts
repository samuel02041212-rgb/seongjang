import { z } from "zod";

import { fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { kstDayStart } from "@/lib/dates";
import {
  authorSelect,
  blockedIds,
  nextCursor,
  page,
  postInclude,
  serializePosts,
  visiblePosts,
} from "@/lib/posts";
import { prisma } from "@/lib/prisma";

/** 다른 사람 프로필 + 공개 묵상 목록 (?cursor=, 또는 ?month=YYYY-MM 이면 그달 전부) */
export const GET = handler(async (req, { id }) => {
  const viewer = await requireUser(req);
  const user = await prisma.user.findUnique({ where: { id }, select: { ...authorSelect, bio: true } });
  if (!user || (await blockedIds(viewer.id)).includes(id)) fail(404, "사용자를 찾을 수 없습니다.");
  const params = new URL(req.url).searchParams;
  const where = id === viewer.id ? { authorId: id, visibility: "PUBLIC" as const } : { ...(await visiblePosts(viewer)), authorId: id };
  const monthParam = params.get("month");
  if (monthParam) {
    const month = z.string().regex(/^\d{4}-\d{2}$/).parse(monthParam);
    const [y, m] = month.split("-").map(Number);
    const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
    const rows = await prisma.post.findMany({
      where: { ...where, createdAt: { gte: kstDayStart(`${month}-01`), lt: kstDayStart(`${next}-01`) } },
      include: postInclude(viewer.id),
      orderBy: { createdAt: "desc" },
    });
    return { user, posts: await serializePosts(rows, viewer.id) };
  }
  const rows = await prisma.post.findMany({
    where,
    include: postInclude(viewer.id),
    ...page(params.get("cursor")),
  });
  return {
    user,
    posts: await serializePosts(rows, viewer.id),
    cursor: nextCursor(rows),
  };
});
