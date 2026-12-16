import { handler } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { authorSelect } from "@/lib/posts";
import { prisma } from "@/lib/prisma";

/** 처리 안 한 신고 */
export const GET = handler(async (req) => {
  await requireAdmin(req);
  const reports = await prisma.report.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "asc" },
    include: {
      reporter: { select: authorSelect },
      targetUser: { select: { ...authorSelect, suspendedAt: true } },
      post: { select: { id: true, body: true, hiddenAt: true, author: { select: authorSelect } } },
      comment: { select: { id: true, body: true, postId: true, author: { select: authorSelect } } },
      boardPost: { select: { id: true, title: true, body: true, hiddenAt: true, author: { select: authorSelect } } },
      boardComment: { select: { id: true, body: true, postId: true, author: { select: authorSelect } } },
    },
  });
  return { reports };
});
