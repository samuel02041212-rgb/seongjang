import { fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** 자료 지우기 (임원·관리자) */
export const DELETE = handler(async (req, { id }) => {
  const user = await requireUser(req);
  if (user.role === "USER") fail(403, "임원·관리자만 지울 수 있습니다.");
  const { count } = await prisma.resource.deleteMany({ where: { id } });
  if (!count) fail(404, "자료를 찾을 수 없습니다.");
});
