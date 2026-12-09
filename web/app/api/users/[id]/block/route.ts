import { fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** 차단: 서로의 글·댓글이 보이지 않는다. */
export const PUT = handler(async (req, { id }) => {
  const user = await requireUser(req);
  if (id === user.id) fail(400, "자신은 차단할 수 없습니다.");
  const key = { blockerId: user.id, blockedId: id };
  await prisma.block.upsert({ where: { blockerId_blockedId: key }, create: key, update: {} });
});

export const DELETE = handler(async (req, { id }) => {
  const user = await requireUser(req);
  await prisma.block.deleteMany({ where: { blockerId: user.id, blockedId: id } });
});
