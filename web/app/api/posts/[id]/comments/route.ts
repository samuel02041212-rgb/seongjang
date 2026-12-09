import { z } from "zod";

import { body, fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { authorSelect, blockedIds, findVisiblePost } from "@/lib/posts";
import { prisma } from "@/lib/prisma";

/** 댓글 전체(오래된 순). parentId가 있으면 답글 */
export const GET = handler(async (req, { id }) => {
  const user = await requireUser(req);
  const post = await findVisiblePost(user, id);
  const rows = await prisma.comment.findMany({
    where: { postId: post.id, authorId: { notIn: await blockedIds(user.id) } },
    include: { author: { select: authorSelect } },
    orderBy: { createdAt: "asc" },
  });
  return {
    comments: rows.map((c) => ({
      id: c.id,
      parentId: c.parentId,
      body: c.body,
      createdAt: c.createdAt,
      author: c.author,
      mine: c.authorId === user.id,
    })),
  };
});

const schema = z.object({
  body: z.string().trim().min(1, "댓글을 입력해 주세요.").max(2000),
  parentId: z.string().nullable().default(null),
});

export const POST = handler(async (req, { id }) => {
  const user = await requireUser(req);
  const post = await findVisiblePost(user, id);
  const input = await body(req, schema);
  let parent = null;
  if (input.parentId) {
    parent = await prisma.comment.findFirst({ where: { id: input.parentId, postId: post.id } });
    if (!parent) fail(404, "댓글을 찾을 수 없습니다.");
    // 답글은 1단계까지: 답글에 답하면 원 댓글 아래로
    if (parent.parentId) parent = await prisma.comment.findUniqueOrThrow({ where: { id: parent.parentId } });
  }
  const comment = await prisma.comment.create({
    data: { postId: post.id, authorId: user.id, body: input.body, parentId: parent?.id },
  });
  const target = { postId: post.id, commentId: comment.id };
  if (parent) await notify(parent.authorId, "REPLY", user.id, target);
  if (parent?.authorId !== post.authorId) await notify(post.authorId, "COMMENT", user.id, target);
  return { id: comment.id };
});
