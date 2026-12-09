import { z } from "zod";

import { body, fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { newInviteCode } from "@/lib/communities";
import { notify } from "@/lib/notify";
import { prisma } from "@/lib/prisma";

/** 개설 신청 승인(공동체 생성, 신청자가 대표) 또는 거절 */
export const POST = handler(async (req, { id }) => {
  const user = await requireUser(req);
  if (user.role !== "ADMIN") fail(403, "권한이 없습니다.");
  const { approve } = await body(req, z.object({ approve: z.boolean() }));
  const app = await prisma.communityApplication.findFirst({ where: { id, status: "PENDING" } });
  if (!app) fail(404, "처리할 신청이 없습니다.");
  if (!approve) {
    await prisma.communityApplication.update({
      where: { id },
      data: { status: "REJECTED", decidedAt: new Date() },
    });
    return;
  }
  const community = await prisma.community.create({
    data: {
      name: app.name,
      description: app.description,
      leaderId: app.userId,
      inviteCode: newInviteCode(),
      memberships: { create: { userId: app.userId } },
      application: { connect: { id } },
    },
  });
  await prisma.communityApplication.update({
    where: { id },
    data: { status: "APPROVED", decidedAt: new Date() },
  });
  await notify(app.userId, "COMMUNITY_APPROVED", null, { communityId: community.id });
  return { communityId: community.id };
});
