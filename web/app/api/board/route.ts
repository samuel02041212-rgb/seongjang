import { body, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { boardInclude, boardSchema, visibleBoard } from "@/lib/board";
import { nextCursor, PAGE } from "@/lib/posts";
import { prisma } from "@/lib/prisma";

/** 게시판 목록 (?category=&cursor=) */
export const GET = handler(async (req) => {
  const user = await requireUser(req);
  const params = new URL(req.url).searchParams;
  const category = params.get("category");
  const cursor = params.get("cursor");
  const posts = await prisma.boardPost.findMany({
    where: { ...(await visibleBoard(user)), ...(category ? { category } : {}) },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: PAGE,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    include: boardInclude,
  });
  return { posts, cursor: nextCursor(posts) };
});

/** 글쓰기 */
export const POST = handler(async (req) => {
  const user = await requireUser(req);
  const data = await body(req, boardSchema);
  return prisma.boardPost.create({ data: { ...data, authorId: user.id }, include: boardInclude });
});
