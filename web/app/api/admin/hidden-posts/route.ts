import { fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { nextCursor, page, postInclude, serializePosts } from "@/lib/posts";
import { prisma } from "@/lib/prisma";

/** 숨긴 글 (임원·관리자) */
export const GET = handler(async (req) => {
  const user = await requireUser(req);
  if (user.role === "USER") fail(403, "권한이 없습니다.");
  const cursor = new URL(req.url).searchParams.get("cursor");
  const rows = await prisma.post.findMany({
    where: { hiddenAt: { not: null } },
    include: postInclude(user.id),
    ...page(cursor),
  });
  return { posts: await serializePosts(rows, user.id), cursor: nextCursor(rows) };
});
