import { z } from "zod";

import { body, fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { RESOURCE_CATEGORIES } from "@/lib/resources";

/** 자료실 목록 (?category=) */
export const GET = handler(async (req) => {
  const user = await requireUser(req);
  const category = new URL(req.url).searchParams.get("category");
  const items = await prisma.resource.findMany({
    where: category ? { category } : {},
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  return { canEdit: user.role !== "USER", items };
});

const schema = z.object({
  category: z.enum(RESOURCE_CATEGORIES),
  title: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).default(""),
  url: z.string().trim().url().max(1000).refine((u) => /^https?:\/\//.test(u), "http(s) 주소만 올릴 수 있습니다."),
});

/** 자료 올리기 (임원·관리자) */
export const POST = handler(async (req) => {
  const user = await requireUser(req);
  if (user.role === "USER") fail(403, "임원·관리자만 올릴 수 있습니다.");
  const data = await body(req, schema);
  return prisma.resource.create({ data: { ...data, userId: user.id } });
});
