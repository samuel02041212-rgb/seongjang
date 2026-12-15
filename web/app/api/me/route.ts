import { z } from "zod";

import { NotificationType } from "@/app/generated/prisma/enums";
import { body, fail, handler } from "@/lib/api";
import { profileDone, requireUser } from "@/lib/auth";
import { canManage } from "@/lib/communities";
import { dateOnly } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export const GET = handler(async (req) => {
  const user = await requireUser(req, true);
  const [methods, memberships, unread] = await Promise.all([
    prisma.loginMethod.findMany({ where: { userId: user.id }, select: { provider: true, providerId: true } }),
    prisma.membership.findMany({
      where: { userId: user.id },
      include: { community: true },
      orderBy: { joinedAt: "asc" },
    }),
    prisma.notification.count({ where: { userId: user.id, readAt: null } }),
  ]);
  return {
    id: user.id,
    nickname: user.nickname,
    church: user.church,
    image: user.image,
    bio: user.bio,
    gender: user.gender,
    birthDate: user.birthDate?.toISOString().slice(0, 10) ?? null,
    role: user.role,
    mainCommunityId: user.mainCommunityId,
    mutedNotifications: user.mutedNotifications,
    profileDone: profileDone(user),
    loginMethods: methods.map((m) => ({
      provider: m.provider,
      email: m.provider === "EMAIL" ? m.providerId : null,
    })),
    communities: memberships.map(({ community: c }) => ({
      id: c.id,
      name: c.name,
      image: c.image,
      isDefault: c.isDefault,
      canManage: canManage(user, c),
    })),
    unreadCount: unread,
  };
});

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const patchSchema = z.object({
  nickname: z.string().trim().min(1, "닉네임을 입력해 주세요.").max(20, "닉네임은 20자까지 가능합니다.").optional(),
  church: z.string().trim().min(1, "출석 교회를 입력해 주세요.").max(40).optional(),
  image: z.url().nullable().optional(),
  bio: z.string().trim().max(60, "한 줄 소개는 60자까지 가능합니다.").optional(),
  gender: z.enum(["M", "F"]).nullable().optional(),
  birthDate: day.nullable().optional(),
  mainCommunityId: z.string().optional(),
  mutedNotifications: z.array(z.enum(NotificationType)).optional(),
  agreeTerms: z.literal(true).optional(),
});

export const PATCH = handler(async (req) => {
  const user = await requireUser(req, true);
  const { agreeTerms, birthDate, ...input } = await body(req, patchSchema);
  if (input.mainCommunityId) {
    const m = await prisma.membership.findUnique({
      where: { userId_communityId: { userId: user.id, communityId: input.mainCommunityId } },
    });
    if (!m) fail(400, "가입한 공동체만 메인으로 정할 수 있습니다.");
  }
  await prisma.user.update({
    where: { id: user.id },
    data: {
      ...input,
      ...(birthDate !== undefined ? { birthDate: birthDate ? dateOnly(birthDate) : null } : {}),
      ...(agreeTerms && !user.termsAgreedAt ? { termsAgreedAt: new Date() } : {}),
    },
  });
});

/** 회원 탈퇴: 글·댓글·반응을 모두 지운다. 대표인 공동체는 가장 오래된 멤버에게 넘긴다. */
export const DELETE = handler(async (req) => {
  const user = await requireUser(req, true);
  const leading = await prisma.community.findMany({ where: { leaderId: user.id } });
  for (const c of leading) {
    const next = await prisma.membership.findFirst({
      where: { communityId: c.id, userId: { not: user.id } },
      orderBy: { joinedAt: "asc" },
    });
    if (next) await prisma.community.update({ where: { id: c.id }, data: { leaderId: next.userId } });
    else await prisma.community.delete({ where: { id: c.id } });
  }
  await prisma.user.delete({ where: { id: user.id } });
});
