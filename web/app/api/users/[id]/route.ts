import { fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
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

/** 다른 사람 프로필 + 공개 묵상 목록 (?cursor=) */
export const GET = handler(async (req, { id }) => {
  const viewer = await requireUser(req);
  const user = await prisma.user.findUnique({ where: { id }, select: { ...authorSelect, bio: true } });
  if (!user || (await blockedIds(viewer.id)).includes(id)) fail(404, "사용자를 찾을 수 없습니다.");
  const rows = await prisma.post.findMany({
    where: id === viewer.id ? { authorId: id, visibility: "PUBLIC" } : { ...(await visiblePosts(viewer)), authorId: id },
    include: postInclude(viewer.id),
    ...page(new URL(req.url).searchParams.get("cursor")),
  });
  return {
    user,
    posts: await serializePosts(rows, viewer.id),
    cursor: nextCursor(rows),
  };
});
