import { z } from "zod";

import { body, fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** 내 공동체 개설 신청 목록 */
export const GET = handler(async (req) => {
  const user = await requireUser(req);
  const applications = await prisma.communityApplication.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });
  return { applications };
});

const schema = z.object({
  name: z.string().trim().min(1, "공동체 이름을 입력해 주세요.").max(30),
  description: z.string().trim().max(500),
  reason: z.string().trim().min(1, "개설 이유를 입력해 주세요.").max(1000),
});

/** 공동체 개설 신청 (관리자 승인 후 신청자가 대표가 된다) */
export const POST = handler(async (req) => {
  const user = await requireUser(req);
  const input = await body(req, schema);
  const pending = await prisma.communityApplication.count({ where: { userId: user.id, status: "PENDING" } });
  if (pending) fail(409, "검토 중인 신청이 있습니다.");
  await prisma.communityApplication.create({ data: { userId: user.id, ...input } });
});
