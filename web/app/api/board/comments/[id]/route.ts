import { fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { isStaff } from "@/lib/board";
import { prisma } from "@/lib/prisma";

/** 댓글 지우기 (쓴 사람, 임원·관리자) */
export const DELETE = handler(async (req, { id }) => {
  const user = await requireUser(req);
  const c = await prisma.boardComment.findUnique({ where: { id } });
  if (!c) fail(404, "댓글을 찾을 수 없습니다.");
  if (c.authorId !== user.id && !isStaff(user)) fail(403, "지울 수 없는 댓글입니다.");
  await prisma.boardComment.delete({ where: { id } });
});
