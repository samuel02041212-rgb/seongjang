import { randomBytes } from "node:crypto";

import type { User } from "@/app/generated/prisma/client";
import { fail } from "@/lib/api";
import { prisma } from "@/lib/prisma";

/** 모든 사용자가 속하는 기본 공동체 (마이그레이션에서 만든다) */
export const DEFAULT_COMMUNITY_ID = "seongjang";

export const newInviteCode = () => randomBytes(6).toString("base64url");

export async function findCommunity(id: string) {
  return (await prisma.community.findUnique({ where: { id } })) ?? fail(404, "공동체를 찾을 수 없습니다.");
}

export async function requireMember(user: User, communityId: string) {
  const m = await prisma.membership.findUnique({
    where: { userId_communityId: { userId: user.id, communityId } },
  });
  if (!m) fail(403, "공동체 멤버만 볼 수 있습니다.");
}

/** 대표(성장은 임원·관리자)만 */
export async function requireManager(user: User, communityId: string) {
  const c = await findCommunity(communityId);
  if (!canManage(user, c)) fail(403, "권한이 없습니다.");
  return c;
}

export const canManage = (user: User, c: { isDefault: boolean; leaderId: string | null }) =>
  c.isDefault ? user.role !== "USER" : c.leaderId === user.id || user.role === "ADMIN";
