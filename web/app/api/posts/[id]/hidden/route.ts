import { fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** 문제 글 숨기기·되돌리기 (임원·관리자) */
async function setHidden(req: Request, id: string, hidden: boolean) {
  const user = await requireUser(req);
  if (user.role === "USER") fail(403, "권한이 없습니다.");
  const post = await prisma.post.findUnique({ where: { id } });
  if (!post) fail(404, "글을 찾을 수 없습니다.");
  await prisma.post.update({ where: { id }, data: { hiddenAt: hidden ? new Date() : null } });
}

export const PUT = handler((req, { id }) => setHidden(req, id, true));
export const DELETE = handler((req, { id }) => setHidden(req, id, false));
