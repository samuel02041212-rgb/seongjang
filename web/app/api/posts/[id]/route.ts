import { body, fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { postData, postSchema } from "@/lib/post-input";
import { findVisiblePost, postInclude, serializePosts } from "@/lib/posts";
import { prisma } from "@/lib/prisma";

export const GET = handler(async (req, { id }) => {
  const user = await requireUser(req);
  const post = await findVisiblePost(user, id);
  return (await serializePosts([post], user.id))[0];
});

/** 글 수정 (공유 범위 포함 전체를 다시 보낸다) */
export const PUT = handler(async (req, { id }) => {
  const user = await requireUser(req);
  const post = await prisma.post.findUnique({ where: { id } });
  if (!post || post.authorId !== user.id) fail(404, "글을 찾을 수 없습니다.");
  const { fields, images, communityIds } = await postData(user, await body(req, postSchema));
  const updated = await prisma.post.update({
    where: { id },
    data: {
      ...fields,
      images: { deleteMany: {}, create: images },
      communities: { deleteMany: {}, create: communityIds.map((communityId) => ({ communityId })) },
    },
    include: postInclude(user.id),
  });
  return (await serializePosts([updated], user.id))[0];
});

export const DELETE = handler(async (req, { id }) => {
  const user = await requireUser(req);
  const post = await prisma.post.findUnique({ where: { id } });
  if (!post || (post.authorId !== user.id && user.role !== "ADMIN")) fail(404, "글을 찾을 수 없습니다.");
  await prisma.post.delete({ where: { id } });
});
