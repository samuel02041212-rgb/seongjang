import { z } from "zod";

import { body, fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { requireManager } from "@/lib/communities";
import { notify } from "@/lib/notify";
import { prisma } from "@/lib/prisma";

/** 가입 신청 승인·거절 */
export const POST = handler(async (req, { id, requestId }) => {
  const user = await requireUser(req);
  await requireManager(user, id);
  const { approve } = await body(req, z.object({ approve: z.boolean() }));
  const request = await prisma.joinRequest.findFirst({
    where: { id: requestId, communityId: id, status: "PENDING" },
  });
  if (!request) fail(404, "처리할 신청이 없습니다.");
  await prisma.$transaction([
    prisma.joinRequest.update({
      where: { id: requestId },
      data: { status: approve ? "APPROVED" : "REJECTED", decidedAt: new Date() },
    }),
    ...(approve
      ? [
          prisma.membership.upsert({
            where: { userId_communityId: { userId: request.userId, communityId: id } },
            create: { userId: request.userId, communityId: id },
            update: {},
          }),
        ]
      : []),
  ]);
  if (approve) await notify(request.userId, "JOIN_APPROVED", user.id, { communityId: id });
});
