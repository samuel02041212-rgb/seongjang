import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { findCommunity, requireMember } from "@/lib/communities";
import { kstDayRange } from "@/lib/dates";
import { nextCursor, page, postInclude, serializePosts, visiblePosts } from "@/lib/posts";
import { prisma } from "@/lib/prisma";

/** 공동체 피드. 성장은 모든 공개 글, 나머지는 그 공동체에 올린 공개 글. ?date=YYYY-MM-DD 이면 그날 글만 */
export const GET = handler(async (req, { id }) => {
  const user = await requireUser(req);
  const c = await findCommunity(id);
  await requireMember(user, id);
  const params = new URL(req.url).searchParams;
  const day = kstDayRange(params.get("date"));
  const rows = await prisma.post.findMany({
    where: {
      ...(await visiblePosts(user)),
      ...(c.isDefault ? {} : { communities: { some: { communityId: id } } }),
      ...(day ? { createdAt: day } : {}),
    },
    include: postInclude(user.id),
    ...page(params.get("cursor")),
  });
  return { posts: await serializePosts(rows, user.id), cursor: nextCursor(rows) };
});
