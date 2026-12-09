import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { requireManager } from "@/lib/communities";
import { authorSelect } from "@/lib/posts";
import { prisma } from "@/lib/prisma";

/** 대기 중인 가입 신청 */
export const GET = handler(async (req, { id }) => {
  const user = await requireUser(req);
  await requireManager(user, id);
  const rows = await prisma.joinRequest.findMany({
    where: { communityId: id, status: "PENDING" },
    include: { user: { select: authorSelect } },
    orderBy: { createdAt: "asc" },
  });
  return {
    requests: rows.map((r) => ({ id: r.id, message: r.message, createdAt: r.createdAt, user: r.user })),
  };
});
