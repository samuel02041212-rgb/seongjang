import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { findCommunity, requireMember } from "@/lib/communities";
import { nextCursor, page, postInclude, serializePosts, visiblePosts } from "@/lib/posts";
import { prisma } from "@/lib/prisma";

/** 공동체 피드. 성장은 모든 공개 글, 나머지는 그 공동체에 올린 공개 글 */
export const GET = handler(async (req, { id }) => {
  const user = await requireUser(req);
  const c = await findCommunity(id);
  await requireMember(user, id);
  const rows = await prisma.post.findMany({
    where: {
      ...(await visiblePosts(user)),
      ...(c.isDefault ? {} : { communities: { some: { communityId: id } } }),
    },
    include: postInclude(user.id),
    ...page(new URL(req.url).searchParams.get("cursor")),
  });
  return { posts: await serializePosts(rows, user.id), cursor: nextCursor(rows) };
});
