import { z } from "zod";

import { splitRefs } from "@/lib/bible";

export const noteSchema = z.object({
  // 본문은 직접 적는다 (`롬 8, 창 1, 예언의 신`처럼 여러 개·자유 글자). 비우면 없음
  ref: z
    .string()
    .trim()
    .max(100)
    .nullable()
    .default(null)
    .transform((v) => v || null),
  title: z.string().trim().min(1, "제목을 입력해 주세요.").max(100),
  body: z.string().max(20000).default(""),
});

export const noteOut = (n: { id: string; ref: string | null; title: string; body: string; createdAt: Date; updatedAt: Date }) => ({
  id: n.id,
  ref: n.ref,
  refLabel: splitRefs(n.ref).map((r) => r.label).join(", ") || null,
  title: n.title,
  body: n.body,
  createdAt: n.createdAt,
  updatedAt: n.updatedAt,
});
