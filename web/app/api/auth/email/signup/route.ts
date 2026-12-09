import { z } from "zod";

import { body, fail, handler } from "@/lib/api";
import {
  consumeEmailCode,
  createSession,
  findOrCreateUser,
  hashPassword,
  loginResponse,
  normalizeEmail,
  passwordSchema,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  email: z.email("이메일 주소를 확인해 주세요."),
  code: z.string(),
  password: passwordSchema,
});

export const POST = handler(async (req) => {
  const input = await body(req, schema);
  const email = normalizeEmail(input.email);
  const used = await prisma.loginMethod.findUnique({
    where: { provider_providerId: { provider: "EMAIL", providerId: email } },
  });
  if (used) fail(409, "이미 가입된 이메일입니다.");
  await consumeEmailCode(email, input.code);
  const user = await findOrCreateUser("EMAIL", email, {
    passwordHash: await hashPassword(input.password),
  });
  return loginResponse(await createSession(user.id));
});
