import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { authorSelect, nextCursor, page } from "@/lib/posts";
import { prisma } from "@/lib/prisma";

/** 알림함 (?cursor=) */
export const GET = handler(async (req) => {
  const user = await requireUser(req, true);
  const rows = await prisma.notification.findMany({
    where: { userId: user.id },
    include: {
      actor: { select: authorSelect },
      community: { select: { id: true, name: true } },
      comment: { select: { body: true } },
    },
    ...page(new URL(req.url).searchParams.get("cursor")),
  });
  return {
    notifications: rows.map((n) => ({
      id: n.id,
      type: n.type,
      actor: n.actor,
      postId: n.postId,
      community: n.community,
      comment: n.comment?.body.slice(0, 80) ?? null,
      read: !!n.readAt,
      createdAt: n.createdAt,
    })),
    cursor: nextCursor(rows),
  };
});

/** 모두 읽음 */
export const POST = handler(async (req) => {
  const user = await requireUser(req, true);
  await prisma.notification.updateMany({
    where: { userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });
});
