import type { Prisma } from "@/app/generated/prisma/client";
import { handler } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** 사용자 목록. view=all(전체) | new(확인 안 한 신규) | suspended | staff | inactive(6개월 넘게 접속 안 함), q=닉네임 검색 */
export const GET = handler(async (req) => {
  await requireAdmin(req);
  const params = new URL(req.url).searchParams;
  const view = params.get("view");
  const q = params.get("q")?.trim();
  const where: Prisma.UserWhereInput = q
    ? { OR: [{ nickname: { contains: q, mode: "insensitive" } }, { loginMethods: { some: { providerId: { contains: q.toLowerCase() } } } }] }
    : view === "suspended"
      ? { suspendedAt: { not: null } }
      : view === "staff"
        ? { role: { not: "USER" } }
        : view === "all"
          ? {}
          : view === "inactive"
            ? (() => {
                const since = new Date();
                since.setMonth(since.getMonth() - 6);
                return { OR: [{ lastSeenAt: { lt: since } }, { lastSeenAt: null, createdAt: { lt: since } }] };
              })()
          : { checkedAt: null, role: "USER" };
  const users = await prisma.user.findMany({
    where,
    orderBy: { createdAt: view === "new" || !view ? "asc" : "desc" },
    take: view === "all" || view === "inactive" ? 1000 : 100,
    include: {
      loginMethods: { select: { provider: true, providerId: true } },
      memberships: { select: { community: { select: { name: true, isDefault: true } } } },
      _count: { select: { posts: true, reportedIn: true } },
    },
  });
  return {
    users: users.map((u) => ({
      id: u.id,
      nickname: u.nickname,
      church: u.church,
      image: u.image,
      bio: u.bio,
      gender: u.gender,
      birthDate: u.birthDate,
      communities: u.memberships.filter((m) => !m.community.isDefault).map((m) => m.community.name),
      role: u.role,
      email: u.loginMethods.find((m) => m.provider === "EMAIL")?.providerId ?? null,
      providers: u.loginMethods.map((m) => m.provider),
      createdAt: u.createdAt,
      lastSeenAt: u.lastSeenAt,
      checkedAt: u.checkedAt,
      suspendedAt: u.suspendedAt,
      postCount: u._count.posts,
      reportCount: u._count.reportedIn,
    })),
  };
});
