import { fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { DEFAULT_COMMUNITY_ID, findCommunity, requireManager } from "@/lib/communities";
import { prisma } from "@/lib/prisma";

/** 공동체 나가기(본인) 또는 내보내기(대표) */
export const DELETE = handler(async (req, { id, userId }) => {
  const user = await requireUser(req);
  const c = await findCommunity(id);
  if (c.isDefault) fail(400, "성장 공동체에서는 나갈 수 없습니다.");
  if (userId !== user.id) await requireManager(user, id);
  if (c.leaderId === userId) fail(400, "대표는 대표를 넘긴 뒤에 나갈 수 있습니다.");
  await prisma.$transaction([
    prisma.membership.deleteMany({ where: { userId, communityId: id } }),
    prisma.user.updateMany({
      where: { id: userId, mainCommunityId: id },
      data: { mainCommunityId: DEFAULT_COMMUNITY_ID },
    }),
  ]);
});
