import { z } from "zod";

import { body, fail, handler } from "@/lib/api";
import { requireAdmin, requireUser } from "@/lib/auth";
import { labelOf } from "@/lib/bible";
import {
  canManage,
  DEFAULT_COMMUNITY_ID,
  findCommunity,
  newInviteCode,
  requireManager,
  requireMember,
} from "@/lib/communities";
import { dateOnly, todayKst } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export const GET = handler(async (req, { id }) => {
  const user = await requireUser(req);
  const c = await findCommunity(id);
  await requireMember(user, id);
  const manager = canManage(user, c);
  // ?date=YYYY-MM-DD 이면 그날 본문 (기본은 오늘)
  const date = new URL(req.url).searchParams.get("date");
  const day = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayKst();
  const [memberCount, passage, notice, pendingCount] = await Promise.all([
    prisma.membership.count({ where: { communityId: id } }),
    prisma.dailyPassage.findUnique({
      where: { communityId_date: { communityId: id, date: dateOnly(day) } },
    }),
    prisma.notice.findFirst({ where: { communityId: id }, orderBy: { createdAt: "desc" } }),
    manager ? prisma.joinRequest.count({ where: { communityId: id, status: "PENDING" } }) : 0,
  ]);
  return {
    id: c.id,
    name: c.name,
    image: c.image,
    description: c.description,
    isDefault: c.isDefault,
    leaderId: c.leaderId,
    canManage: manager,
    memberCount,
    todayPassage: passage ? { ref: passage.ref, label: labelOf(passage.ref) } : null,
    notice: notice && { id: notice.id, title: notice.title, body: notice.body, images: notice.images, createdAt: notice.createdAt },
    pendingCount,
    inviteCode: manager && !c.isDefault ? c.inviteCode : null,
  };
});

const patchSchema = z.object({
  name: z.string().trim().min(1).max(30).optional(),
  description: z.string().trim().max(500).optional(),
  image: z.url().nullable().optional(),
  resetInvite: z.literal(true).optional(),
});

export const PATCH = handler(async (req, { id }) => {
  const user = await requireUser(req);
  await requireManager(user, id);
  const { resetInvite, ...data } = await body(req, patchSchema);
  await prisma.community.update({
    where: { id },
    data: { ...data, ...(resetInvite ? { inviteCode: newInviteCode() } : {}) },
  });
});

/** 공동체 삭제 (관리자, 성장 제외). 글은 남고 이 공동체 공유만 사라진다. */
export const DELETE = handler(async (req, { id }) => {
  await requireAdmin(req);
  const c = await findCommunity(id);
  if (c.isDefault) fail(400, "기본 공동체는 지울 수 없습니다.");
  await prisma.user.updateMany({ where: { mainCommunityId: id }, data: { mainCommunityId: DEFAULT_COMMUNITY_ID } });
  await prisma.community.delete({ where: { id } });
});
