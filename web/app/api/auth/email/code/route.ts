import { z } from "zod";

import { body, fail, handler } from "@/lib/api";
import { issueEmailCode, normalizeEmail } from "@/lib/auth";
import { sendCodeMail } from "@/lib/mail";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  email: z.email("이메일 주소를 확인해 주세요."),
  purpose: z.enum(["signup", "reset"]),
});

/** 가입·연결(signup) 또는 비밀번호 재설정(reset)용 인증번호 발송 */
export const POST = handler(async (req) => {
  const input = await body(req, schema);
  const email = normalizeEmail(input.email);
  const used = await prisma.loginMethod.findUnique({
    where: { provider_providerId: { provider: "EMAIL", providerId: email } },
  });
  if (input.purpose === "signup" && used) fail(409, "이미 가입된 이메일입니다.");
  if (input.purpose === "reset" && !used) fail(404, "가입되지 않은 이메일입니다.");
  const code = await issueEmailCode(email);
  return sendCodeMail(email, code, input.purpose);
});
