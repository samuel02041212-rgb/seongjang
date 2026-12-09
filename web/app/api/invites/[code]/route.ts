import { z } from "zod";

import { body, fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { prisma } from "@/lib/prisma";

async function findByCode(code: string) {
  const c = await prisma.community.findUnique({
    where: { inviteCode: code },
    include: { _count: { select: { memberships: true } } },
  });
  if (!c || c.isDefault) fail(404, "초대 링크가 올바르지 않거나 만료되었습니다.");
  return c;
}

/** 초대 링크로 본 공동체 소개 + 내 상태 */
export const GET = handler(async (req, { code }) => {
  const user = await requireUser(req);
  const c = await findByCode(code);
  const [member, request] = await Promise.all([
    prisma.membership.findUnique({ where: { userId_communityId: { userId: user.id, communityId: c.id } } }),
    prisma.joinRequest.findUnique({ where: { userId_communityId: { userId: user.id, communityId: c.id } } }),
  ]);
  return {
    community: {
      id: c.id,
      name: c.name,
      image: c.image,
      description: c.description,
      memberCount: c._count.memberships,
    },
    status: member ? "member" : request?.status === "PENDING" ? "pending" : "none",
  };
});

/** 가입 신청 { message } */
export const POST = handler(async (req, { code }) => {
  const user = await requireUser(req);
  const c = await findByCode(code);
  const { message } = await body(req, z.object({ message: z.string().trim().max(300).default("") }));
  const member = await prisma.membership.findUnique({
    where: { userId_communityId: { userId: user.id, communityId: c.id } },
  });
  if (member) fail(409, "이미 가입한 공동체입니다.");
  await prisma.joinRequest.upsert({
    where: { userId_communityId: { userId: user.id, communityId: c.id } },
    create: { userId: user.id, communityId: c.id, message },
    update: { message, status: "PENDING", createdAt: new Date(), decidedAt: null },
  });
  if (c.leaderId) await notify(c.leaderId, "JOIN_REQUEST", user.id, { communityId: c.id });
});
