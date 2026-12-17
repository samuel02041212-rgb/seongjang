import type { Prisma, User } from "@/app/generated/prisma/client";
import { fail } from "@/lib/api";
import { splitRefs } from "@/lib/bible";
import { prisma } from "@/lib/prisma";

export const PAGE = 20;

export const nextCursor = (rows: { id: string }[]) =>
  rows.length === PAGE ? rows[rows.length - 1].id : null;

/** 나를 차단했거나 내가 차단한 사람 */
export async function blockedIds(userId: string) {
  const rows = await prisma.block.findMany({
    where: { OR: [{ blockerId: userId }, { blockedId: userId }] },
  });
  return rows.map((b) => (b.blockerId === userId ? b.blockedId : b.blockerId));
}

/** 다른 사람 글 중 내가 볼 수 있는 것 */
export async function visiblePosts(viewer: User): Promise<Prisma.PostWhereInput> {
  return {
    visibility: "PUBLIC",
    hiddenAt: null,
    authorId: { notIn: await blockedIds(viewer.id) },
    author: { suspendedAt: null },
  };
}

/**
 * 본문 칸 → passages(구절마다 key·label·valid). valid인 구절만 본문 보기·통독 현황에 쓰인다.
 * passageLabel은 카드에 한 줄로 보여 줄 때 쓴다.
 */
function passageFields(passageRef: string | null) {
  const passages = splitRefs(passageRef);
  return {
    passages,
    passageLabel: passages.map((x) => x.label).join(", ") || null,
    passageValid: passages.some((x) => x.valid),
  };
}

export const authorSelect = { id: true, nickname: true, image: true, church: true } as const;

export function postInclude(viewerId: string) {
  return {
    author: { select: authorSelect },
    images: { orderBy: { order: "asc" as const }, select: { url: true, width: true, height: true } },
    communities: { select: { communityId: true } },
    reactions: { where: { userId: viewerId }, select: { type: true } },
    bookmarks: { where: { userId: viewerId }, select: { userId: true } },
    comments: { where: { authorId: viewerId }, select: { id: true }, take: 1 },
    _count: {
      select: {
        comments: true,
        reactions: { where: { type: "LIKE" as const } },
      },
    },
  } satisfies Prisma.PostInclude;
}

type PostRow = Prisma.PostGetPayload<{ include: ReturnType<typeof postInclude> }>;

export async function serializePosts(rows: PostRow[], viewerId: string) {
  const prays = await prisma.reaction.groupBy({
    by: ["postId"],
    where: { postId: { in: rows.map((p) => p.id) }, type: "PRAY" },
    _count: true,
  });
  const prayCount = new Map(prays.map((r) => [r.postId, r._count]));
  return rows.map((p) => ({
    id: p.id,
    author: p.author,
    title: p.title,
    body: p.body,
    passageRef: p.passageRef,
    ...passageFields(p.passageRef),
    fromStudy: p.fromStudy,
    visibility: p.visibility,
    communityIds: p.communities.map((c) => c.communityId),
    images: p.images,
    createdAt: p.createdAt,
    edited: p.updatedAt.getTime() - p.createdAt.getTime() > 1000,
    likeCount: p._count.reactions,
    prayCount: prayCount.get(p.id) ?? 0,
    commentCount: p._count.comments,
    liked: p.reactions.some((r) => r.type === "LIKE"),
    prayed: p.reactions.some((r) => r.type === "PRAY"),
    bookmarked: p.bookmarks.length > 0,
    commented: p.comments.length > 0,
    mine: p.authorId === viewerId,
    hidden: !!p.hiddenAt,
  }));
}

/** 글 상세·반응·댓글용: 볼 수 없는 글이면 404 */
export async function findVisiblePost(viewer: User, postId: string) {
  const post = await prisma.post.findUnique({ where: { id: postId }, include: postInclude(viewer.id) });
  if (!post) return fail(404, "글을 찾을 수 없습니다.");
  if (post.authorId === viewer.id || viewer.role !== "USER") return post;
  const blocked = await blockedIds(viewer.id);
  if (post.visibility !== "PUBLIC" || post.hiddenAt || blocked.includes(post.authorId)) {
    return fail(404, "글을 찾을 수 없습니다.");
  }
  return post;
}

/** 커서 기반 목록 조회 공통 옵션 */
export function page(cursor: string | null) {
  return {
    orderBy: [{ createdAt: "desc" as const }, { id: "desc" as const }],
    take: PAGE,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  };
}
