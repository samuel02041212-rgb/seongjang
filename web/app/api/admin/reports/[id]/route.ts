import { z } from "zod";

import { body, fail, handler } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * 신고 처리
 * - remove: 글은 숨기고 댓글은 지운다. 같은 대상의 다른 신고도 함께 처리됨으로 바꾼다.
 * - resolve: 처리함 (예: 사용자를 정지한 뒤)
 * - dismiss: 문제없음
 */
export const POST = handler(async (req, { id }) => {
  await requireAdmin(req);
  const { action } = await body(req, z.object({ action: z.enum(["remove", "resolve", "dismiss"]) }));
  const report = await prisma.report.findFirst({ where: { id, status: "PENDING" } });
  if (!report) fail(404, "처리할 신고가 없습니다.");
  const handled = { handledAt: new Date() };
  if (action !== "remove") {
    await prisma.report.update({
      where: { id },
      data: { ...handled, status: action === "resolve" ? "RESOLVED" : "DISMISSED" },
    });
    return;
  }
  if (report.postId) {
    await prisma.report.updateMany({ where: { postId: report.postId, status: "PENDING" }, data: { ...handled, status: "RESOLVED" } });
    await prisma.post.update({ where: { id: report.postId }, data: { hiddenAt: new Date() } });
  } else if (report.commentId) {
    await prisma.report.updateMany({ where: { commentId: report.commentId, status: "PENDING" }, data: { ...handled, status: "RESOLVED" } });
    await prisma.comment.delete({ where: { id: report.commentId } });
  } else if (report.boardPostId) {
    await prisma.report.updateMany({ where: { boardPostId: report.boardPostId, status: "PENDING" }, data: { ...handled, status: "RESOLVED" } });
    await prisma.boardPost.update({ where: { id: report.boardPostId }, data: { hiddenAt: new Date() } });
  } else if (report.boardCommentId) {
    await prisma.report.updateMany({ where: { boardCommentId: report.boardCommentId, status: "PENDING" }, data: { ...handled, status: "RESOLVED" } });
    await prisma.boardComment.delete({ where: { id: report.boardCommentId } });
  } else {
    fail(400, "사용자 신고는 정지 후 '처리함'으로 닫아 주세요.");
  }
});
