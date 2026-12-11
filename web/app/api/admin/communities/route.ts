import { handler } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { authorSelect } from "@/lib/posts";
import { prisma } from "@/lib/prisma";

/** 모든 공동체 */
export const GET = handler(async (req) => {
  await requireAdmin(req);
  const communities = await prisma.community.findMany({
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    include: { leader: { select: authorSelect }, _count: { select: { memberships: true, posts: true } } },
  });
  return {
    communities: communities.map((c) => ({
      id: c.id,
      name: c.name,
      isDefault: c.isDefault,
      leader: c.leader,
      memberCount: c._count.memberships,
      postCount: c._count.posts,
      createdAt: c.createdAt,
    })),
  };
});
