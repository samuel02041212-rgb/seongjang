import { z } from "zod";

import { body, fail, handler } from "@/lib/api";
import { checkPassword, createSession, loginResponse, normalizeEmail } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({ email: z.string(), password: z.string() });

export const POST = handler(async (req) => {
  const input = await body(req, schema);
  const method = await prisma.loginMethod.findUnique({
    where: { provider_providerId: { provider: "EMAIL", providerId: normalizeEmail(input.email) } },
  });
  if (!method?.passwordHash || !(await checkPassword(input.password, method.passwordHash))) {
    fail(401, "이메일 또는 비밀번호가 맞지 않습니다.");
  }
  return loginResponse(await createSession(method.userId));
});
