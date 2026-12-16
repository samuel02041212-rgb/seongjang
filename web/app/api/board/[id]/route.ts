import { body, fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { boardPostFor, boardSchema, isStaff } from "@/lib/board";
import { authorSelect, blockedIds } from "@/lib/posts";
import { prisma } from "@/lib/prisma";

/** 글과 댓글 */
export const GET = handler(async (req, { id }) => {
  const user = await requireUser(req);
  const post = await boardPostFor(user, id);
  const comments = await prisma.boardComment.findMany({
    where: { postId: id, authorId: { notIn: await blockedIds(user.id) }, author: { suspendedAt: null } },
    orderBy: { createdAt: "asc" },
    include: { author: { select: authorSelect } },
  });
  return { post, comments, canModerate: isStaff(user) };
});

/** 고치기 (쓴 사람만) */
export const PUT = handler(async (req, { id }) => {
  const user = await requireUser(req);
  const post = await boardPostFor(user, id);
  if (post.authorId !== user.id) fail(403, "내 글만 고칠 수 있습니다.");
  const data = await body(req, boardSchema);
  return prisma.boardPost.update({ where: { id }, data });
});

/** 지우기 (쓴 사람, 임원·관리자) */
export const DELETE = handler(async (req, { id }) => {
  const user = await requireUser(req);
  const post = await boardPostFor(user, id);
  if (post.authorId !== user.id && !isStaff(user)) fail(403, "지울 수 없는 글입니다.");
  await prisma.boardPost.delete({ where: { id } });
});
