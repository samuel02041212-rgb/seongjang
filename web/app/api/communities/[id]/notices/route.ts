import { z } from "zod";

import { body, fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { requireManager, requireMember } from "@/lib/communities";
import { prisma } from "@/lib/prisma";

export const GET = handler(async (req, { id }) => {
  const user = await requireUser(req);
  await requireMember(user, id);
  const notices = await prisma.notice.findMany({
    where: { communityId: id },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { id: true, title: true, body: true, images: true, createdAt: true },
  });
  return { notices };
});

const schema = z.object({
  title: z.string().trim().min(1, "제목을 입력해 주세요.").max(60),
  body: z.string().trim().max(2000),
  images: z.array(z.string().url()).max(4, "사진은 4장까지 올릴 수 있어요.").default([]),
});

/** 공지 작성 (출시 땐 성장만, 임원·관리자) */
export const POST = handler(async (req, { id }) => {
  const user = await requireUser(req);
  const c = await requireManager(user, id);
  if (!c.isDefault) fail(403, "공지는 기본 공동체만 쓸 수 있습니다.");
  const input = await body(req, schema);
  await prisma.notice.create({ data: { ...input, communityId: id, authorId: user.id } });
});
