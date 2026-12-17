import { z } from "zod";

import type { User } from "@/app/generated/prisma/client";
import { fail } from "@/lib/api";
import { splitRefs } from "@/lib/bible";
import { prisma } from "@/lib/prisma";

export const postSchema = z.object({
  title: z.string().trim().max(100, "제목은 100자까지 쓸 수 있습니다.").default(""),
  body: z.string().max(10000, "글이 너무 깁니다.").default(""),
  passageRef: z.string().trim().max(100, "본문 구절은 100자까지 쓸 수 있습니다.").nullable().default(null),
  images: z
    .array(z.object({ url: z.url(), width: z.number().int().positive(), height: z.number().int().positive() }))
    .max(10, "사진은 10장까지 올릴 수 있습니다.")
    .default([]),
  /** 연구 노트에서 올린 글. 수정할 때 빼면 원래 값을 그대로 둔다 */
  fromStudy: z.boolean().optional(),
  visibility: z.enum(["PUBLIC", "PRIVATE"]),
  /** 공개 글이 올라갈 공동체(성장 제외). 성장 피드에는 공개 글이 항상 올라간다. */
  communityIds: z.array(z.string()).default([]),
});

/** 입력 검증 후 DB에 넣을 값으로 바꾼다. */
export async function postData(user: User, input: z.infer<typeof postSchema>) {
  const body = input.body.trim();
  if (!body && !input.images.length) fail(400, "사진이나 글을 넣어 주세요.");
  // 쉼표로 나눠 형식에 맞는 구절은 `롬8:28` 형태로 맞추고, 아니면 쓴 글자 그대로 둔다.
  const parts = splitRefs(input.passageRef);
  const passageRef = parts.length ? parts.map((p) => p.key).join(", ") : null;
  let communityIds: string[] = [];
  if (input.visibility === "PUBLIC" && input.communityIds.length) {
    const mine = await prisma.membership.findMany({
      where: { userId: user.id, communityId: { in: input.communityIds }, community: { isDefault: false } },
    });
    communityIds = mine.map((m) => m.communityId);
  }
  return {
    fields: { title: input.title, body, passageRef, fromStudy: input.fromStudy, visibility: input.visibility },
    images: input.images.map((img, order) => ({ ...img, order })),
    communityIds,
  };
}
