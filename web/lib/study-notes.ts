import { z } from "zod";

import { labelOf } from "@/lib/bible";

export const noteSchema = z.object({
  ref: z.string().trim().max(30).nullable().default(null),
  title: z.string().trim().min(1, "제목을 입력해 주세요.").max(100),
  body: z.string().max(20000).default(""),
});

export const noteOut = (n: { id: string; ref: string | null; title: string; body: string; createdAt: Date; updatedAt: Date }) => ({
  id: n.id,
  ref: n.ref,
  refLabel: labelOf(n.ref),
  title: n.title,
  body: n.body,
  createdAt: n.createdAt,
  updatedAt: n.updatedAt,
});
