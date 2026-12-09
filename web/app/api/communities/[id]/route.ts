import { z } from "zod";

import { body, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { labelOf } from "@/lib/bible";
import { canManage, findCommunity, newInviteCode, requireManager, requireMember } from "@/lib/communities";
import { dateOnly, todayKst } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export const GET = handler(async (req, { id }) => {
  const user = await requireUser(req);
  const c = await findCommunity(id);
  await requireMember(user, id);
  const manager = canManage(user, c);
  const [memberCount, passage, notice, pendingCount] = await Promise.all([
    prisma.membership.count({ where: { communityId: id } }),
    prisma.dailyPassage.findUnique({
      where: { communityId_date: { communityId: id, date: dateOnly(todayKst()) } },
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
    notice: notice && { id: notice.id, title: notice.title, body: notice.body, createdAt: notice.createdAt },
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
