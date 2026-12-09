import { fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { authorSelect } from "@/lib/posts";
import { prisma } from "@/lib/prisma";

export const GET = handler(async (req) => {
  const user = await requireUser(req);
  if (user.role !== "ADMIN") fail(403, "권한이 없습니다.");
  const applications = await prisma.communityApplication.findMany({
    where: { status: "PENDING" },
    include: { user: { select: authorSelect } },
    orderBy: { createdAt: "asc" },
  });
  return { applications };
});
