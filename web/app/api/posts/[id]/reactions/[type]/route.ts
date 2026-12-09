import { z } from "zod";

import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { findVisiblePost, serializePosts } from "@/lib/posts";
import { prisma } from "@/lib/prisma";

const typeSchema = z.enum(["like", "pray", "bookmark"]);

async function toggle(req: Request, params: Record<string, string>, on: boolean) {
  const user = await requireUser(req);
  const type = typeSchema.parse(params.type);
  const post = await findVisiblePost(user, params.id);
  const key = { postId: post.id, userId: user.id };
  if (type === "bookmark") {
    if (on) await prisma.bookmark.upsert({ where: { postId_userId: key }, create: key, update: {} });
    else await prisma.bookmark.deleteMany({ where: key });
  } else {
    const reaction = type === "like" ? "LIKE" : "PRAY";
    const where = { postId_userId_type: { ...key, type: reaction } } as const;
    const exists = await prisma.reaction.findUnique({ where });
    if (on && !exists) {
      await prisma.reaction.create({ data: { ...key, type: reaction } });
      await notify(post.authorId, reaction, user.id, { postId: post.id });
    }
    if (!on && exists) await prisma.reaction.delete({ where });
  }
  const fresh = await findVisiblePost(user, post.id);
  const [p] = await serializePosts([fresh], user.id);
  return { likeCount: p.likeCount, prayCount: p.prayCount, liked: p.liked, prayed: p.prayed, bookmarked: p.bookmarked };
}

/** PUT: 누르기, DELETE: 취소 (like | pray | bookmark) */
export const PUT = handler((req, params) => toggle(req, params, true));
export const DELETE = handler((req, params) => toggle(req, params, false));
