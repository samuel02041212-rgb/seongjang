import { NextResponse } from "next/server";

import { handler } from "@/lib/api";
import { deleteSession, SESSION_COOKIE } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** 로그아웃. 앱은 pushToken을 같이 보내 이 기기 푸시를 끊는다. */
export const POST = handler(async (req) => {
  const { pushToken } = (await req.json().catch(() => ({}))) as { pushToken?: string };
  if (pushToken) await prisma.pushToken.deleteMany({ where: { token: pushToken } });
  await deleteSession(req);
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
});
