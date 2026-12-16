import type { NotificationType } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";

type Target = { postId?: string; commentId?: string; communityId?: string };

const PUSH_TEXT: Record<NotificationType, string> = {
  COMMENT: "님이 내 묵상에 댓글을 남겼어요.",
  REPLY: "님이 내 댓글에 답글을 남겼어요.",
  LIKE: "님이 내 묵상을 좋아해요.",
  PRAY: "님이 내 묵상에 함께 기도해요.",
  JOIN_REQUEST: "님이 공동체 가입을 신청했어요.",
  JOIN_APPROVED: "공동체 가입이 승인되었어요.",
  COMMUNITY_APPROVED: "공동체 개설이 승인되었어요.",
};

/** 알림을 저장하고 푸시를 보낸다. 실패해도 원래 요청은 막지 않는다. */
export async function notify(
  userId: string,
  type: NotificationType,
  actorId: string | null,
  target: Target,
) {
  if (userId === actorId) return;
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { mutedNotifications: true, pushTokens: true },
    });
    if (!user || user.mutedNotifications.includes(type)) return;
    await prisma.notification.create({ data: { userId, type, actorId, ...target } });
    if (!user.pushTokens.length) return;
    const actor = actorId
      ? await prisma.user.findUnique({ where: { id: actorId }, select: { nickname: true } })
      : null;
    const body = actor ? `${actor.nickname}${PUSH_TEXT[type]}` : PUSH_TEXT[type];
    await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(
        user.pushTokens.map((t) => ({ to: t.token, title: "성경나눔장소", body, data: target })),
      ),
    });
  } catch (e) {
    console.error("notify failed", e);
  }
}
