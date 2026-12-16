import { z } from "zod";

import { body, fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  postId: z.string().optional(),
  commentId: z.string().optional(),
  userId: z.string().optional(),
  boardPostId: z.string().optional(),
  boardCommentId: z.string().optional(),
  reason: z.string().trim().min(1, "신고 사유를 골라 주세요.").max(500),
});

/** 신고 접수. 관리자가 확인 후 처리한다. */
export const POST = handler(async (req) => {
  const user = await requireUser(req);
  const { userId, ...input } = await body(req, schema);
  if (!input.postId && !input.commentId && !userId && !input.boardPostId && !input.boardCommentId) fail(400, "신고 대상이 없습니다.");
  await prisma.report.create({ data: { ...input, targetUserId: userId, reporterId: user.id } });
});
