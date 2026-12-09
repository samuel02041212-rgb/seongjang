import { z } from "zod";

import { body, fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { findCommunity } from "@/lib/communities";
import { prisma } from "@/lib/prisma";

/** 대표 넘기기 */
export const POST = handler(async (req, { id }) => {
  const user = await requireUser(req);
  const c = await findCommunity(id);
  if (c.isDefault || (c.leaderId !== user.id && user.role !== "ADMIN")) fail(403, "권한이 없습니다.");
  const { userId } = await body(req, z.object({ userId: z.string() }));
  const member = await prisma.membership.findUnique({
    where: { userId_communityId: { userId, communityId: id } },
  });
  if (!member) fail(400, "공동체 멤버에게만 넘길 수 있습니다.");
  await prisma.community.update({ where: { id }, data: { leaderId: userId } });
});
