import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { authorSelect } from "@/lib/posts";
import { prisma } from "@/lib/prisma";

export const GET = handler(async (req) => {
  const user = await requireUser(req, true);
  const rows = await prisma.block.findMany({
    where: { blockerId: user.id },
    include: { blocked: { select: authorSelect } },
    orderBy: { createdAt: "desc" },
  });
  return { users: rows.map((b) => b.blocked) };
});
