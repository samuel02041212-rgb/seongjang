import { body, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { postData, postSchema } from "@/lib/post-input";
import { postInclude, serializePosts } from "@/lib/posts";
import { prisma } from "@/lib/prisma";

export const POST = handler(async (req) => {
  const user = await requireUser(req);
  const { fields, images, communityIds } = await postData(user, await body(req, postSchema));
  const post = await prisma.post.create({
    data: {
      ...fields,
      authorId: user.id,
      images: { create: images },
      communities: { create: communityIds.map((communityId) => ({ communityId })) },
    },
    include: postInclude(user.id),
  });
  return (await serializePosts([post], user.id))[0];
});
