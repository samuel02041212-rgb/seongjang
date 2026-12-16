import { z } from "zod";

import { body, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { boardPostFor } from "@/lib/board";
import { authorSelect } from "@/lib/posts";
import { prisma } from "@/lib/prisma";

/** 댓글 달기 */
export const POST = handler(async (req, { id }) => {
  const user = await requireUser(req);
  await boardPostFor(user, id);
  const { text } = await body(req, z.object({ text: z.string().trim().min(1, "댓글을 입력해 주세요.").max(1000) }));
  return prisma.boardComment.create({
    data: { postId: id, authorId: user.id, body: text },
    include: { author: { select: authorSelect } },
  });
});
