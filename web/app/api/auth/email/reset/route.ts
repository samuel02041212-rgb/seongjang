import { z } from "zod";

import { body, fail, handler } from "@/lib/api";
import {
  consumeEmailCode,
  createSession,
  hashPassword,
  loginResponse,
  normalizeEmail,
  passwordSchema,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({ email: z.string(), code: z.string(), password: passwordSchema });

/** 비밀번호 재설정: 다른 기기 로그인은 모두 끊는다. */
export const POST = handler(async (req) => {
  const input = await body(req, schema);
  const email = normalizeEmail(input.email);
  const method = await prisma.loginMethod.findUnique({
    where: { provider_providerId: { provider: "EMAIL", providerId: email } },
  });
  if (!method) fail(404, "가입되지 않은 이메일입니다.");
  await consumeEmailCode(email, input.code);
  await prisma.$transaction([
    prisma.loginMethod.update({
      where: { id: method.id },
      data: { passwordHash: await hashPassword(input.password) },
    }),
    prisma.session.deleteMany({ where: { userId: method.userId } }),
  ]);
  return loginResponse(await createSession(method.userId));
});
