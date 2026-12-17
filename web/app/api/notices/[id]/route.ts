import { fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { requireManager, requireMember } from "@/lib/communities";
import { prisma } from "@/lib/prisma";

/** 공지 하나 (앱에서 눌러 전체 보기) */
export const GET = handler(async (req, { id }) => {
  const user = await requireUser(req);
  const notice = await prisma.notice.findUnique({
    where: { id },
    select: { id: true, communityId: true, title: true, body: true, images: true, createdAt: true },
  });
  if (!notice) fail(404, "공지를 찾을 수 없습니다.");
  await requireMember(user, notice.communityId);
  return notice;
});

export const DELETE = handler(async (req, { id }) => {
  const user = await requireUser(req);
  const notice = await prisma.notice.findUnique({ where: { id } });
  if (!notice) fail(404, "공지를 찾을 수 없습니다.");
  await requireManager(user, notice.communityId);
  await prisma.notice.delete({ where: { id } });
});
