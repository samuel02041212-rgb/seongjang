import { z } from "zod";

import { LoginProvider } from "@/app/generated/prisma/enums";
import { body, fail, handler } from "@/lib/api";
import { appleUserId } from "@/lib/apple";
import {
  consumeEmailCode,
  hashPassword,
  linkLoginMethod,
  normalizeEmail,
  passwordSchema,
  requireUser,
  signTicket,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.discriminatedUnion("provider", [
  z.object({ provider: z.literal("EMAIL"), email: z.email(), code: z.string(), password: passwordSchema }),
  z.object({ provider: z.literal("APPLE"), identityToken: z.string() }),
  z.object({ provider: z.literal("KAKAO") }),
]);

/**
 * 로그인 방법 연결.
 * 카카오는 { ticket }을 받아 /api/auth/kakao?link=ticket 으로 브라우저를 연다.
 */
export const POST = handler(async (req) => {
  const user = await requireUser(req, true);
  const input = await body(req, schema);
  if (input.provider === "KAKAO") {
    return { ticket: await signTicket({ linkUserId: user.id }, 5) };
  }
  if (input.provider === "APPLE") {
    await linkLoginMethod(user.id, "APPLE", await appleUserId(input.identityToken));
    return;
  }
  const email = normalizeEmail(input.email);
  await consumeEmailCode(email, input.code);
  await linkLoginMethod(user.id, "EMAIL", email, await hashPassword(input.password));
});

export const DELETE = handler(async (req) => {
  const user = await requireUser(req, true);
  const provider = z.enum(LoginProvider).parse(new URL(req.url).searchParams.get("provider"));
  const count = await prisma.loginMethod.count({ where: { userId: user.id } });
  if (count <= 1) fail(400, "로그인 방법이 하나는 있어야 합니다.");
  await prisma.loginMethod.deleteMany({ where: { userId: user.id, provider } });
});
