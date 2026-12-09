import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { nextCursor, page, postInclude, serializePosts, visiblePosts } from "@/lib/posts";
import { prisma } from "@/lib/prisma";

export const GET = handler(async (req) => {
  const user = await requireUser(req);
  const cursor = new URL(req.url).searchParams.get("cursor");
  const rows = await prisma.post.findMany({
    where: {
      bookmarks: { some: { userId: user.id } },
      OR: [{ authorId: user.id }, await visiblePosts(user)],
    },
    include: postInclude(user.id),
    ...page(cursor),
  });
  return { posts: await serializePosts(rows, user.id), cursor: nextCursor(rows) };
});
