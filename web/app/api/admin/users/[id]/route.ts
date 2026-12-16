import { z } from "zod";

import { body, fail, handler } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { deleteUser } from "@/lib/communities";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  checked: z.literal(true).optional(),
  suspended: z.boolean().optional(),
  role: z.enum(["USER", "STAFF"]).optional(),
});

/** 신규 확인, 정지·해제, 임원 지정·해제 */
export const PATCH = handler(async (req, { id }) => {
  const admin = await requireAdmin(req);
  const { checked, suspended, role } = await body(req, schema);
  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) fail(404, "사용자를 찾을 수 없습니다.");
  if (target.id === admin.id || target.role === "ADMIN") fail(400, "관리자 계정은 바꿀 수 없습니다.");
  await prisma.user.update({
    where: { id },
    data: {
      ...(checked ? { checkedAt: new Date() } : {}),
      ...(suspended !== undefined ? { suspendedAt: suspended ? new Date() : null, checkedAt: target.checkedAt ?? new Date() } : {}),
      ...(role ? { role } : {}),
    },
  });
  // 정지하면 바로 로그아웃시킨다.
  if (suspended) await prisma.session.deleteMany({ where: { userId: id } });
});

/** 회원 삭제 (되돌릴 수 없음) */
export const DELETE = handler(async (req, { id }) => {
  const admin = await requireAdmin(req);
  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) fail(404, "사용자를 찾을 수 없습니다.");
  if (target.id === admin.id || target.role === "ADMIN") fail(400, "관리자 계정은 삭제할 수 없습니다.");
  await deleteUser(id);
});
