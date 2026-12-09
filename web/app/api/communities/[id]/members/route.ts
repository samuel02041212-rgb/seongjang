import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { requireMember } from "@/lib/communities";
import { authorSelect } from "@/lib/posts";
import { prisma } from "@/lib/prisma";

export const GET = handler(async (req, { id }) => {
  const user = await requireUser(req);
  await requireMember(user, id);
  const rows = await prisma.membership.findMany({
    where: { communityId: id },
    include: { user: { select: authorSelect } },
    orderBy: { joinedAt: "asc" },
    take: 500,
  });
  return { members: rows.map((m) => ({ ...m.user, joinedAt: m.joinedAt })) };
});
