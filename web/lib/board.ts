import { z } from "zod";

import type { Prisma, User } from "@/app/generated/prisma/client";
import { fail } from "@/lib/api";
import { authorSelect, blockedIds } from "@/lib/posts";
import { prisma } from "@/lib/prisma";

export const BOARD_CATEGORIES = ["자유", "질문", "나눔"] as const;

export const boardSchema = z.object({
  category: z.enum(BOARD_CATEGORIES).nullable().default(null),
  title: z.string().trim().min(1, "제목을 입력해 주세요.").max(100),
  body: z.string().trim().min(1, "내용을 입력해 주세요.").max(10000),
  images: z.array(z.url()).max(4, "사진은 4장까지 올릴 수 있어요.").default([]),
});

/** 게시판에서 내가 볼 수 있는 글 */
export async function visibleBoard(viewer: User): Promise<Prisma.BoardPostWhereInput> {
  return {
    OR: [{ authorId: viewer.id }, { hiddenAt: null, authorId: { notIn: await blockedIds(viewer.id) }, author: { suspendedAt: null } }],
  };
}

export const boardInclude = {
  author: { select: authorSelect },
  _count: { select: { comments: true } },
} as const;

export async function boardPostFor(viewer: User, id: string) {
  const post = await prisma.boardPost.findFirst({ where: { id, ...(await visibleBoard(viewer)) }, include: boardInclude });
  if (!post) fail(404, "글을 찾을 수 없습니다.");
  return post;
}

export const isStaff = (u: User) => u.role !== "USER";
