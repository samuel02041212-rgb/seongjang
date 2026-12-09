import { fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** 댓글 삭제: 쓴 사람, 글쓴이, 관리자·임원 */
export const DELETE = handler(async (req, { id }) => {
  const user = await requireUser(req);
  const comment = await prisma.comment.findUnique({ where: { id }, include: { post: true } });
  const ok = comment && (comment.authorId === user.id || comment.post.authorId === user.id || user.role !== "USER");
  if (!ok) fail(404, "댓글을 찾을 수 없습니다.");
  await prisma.comment.delete({ where: { id } });
});
