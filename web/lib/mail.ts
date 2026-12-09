import { fail } from "@/lib/api";

/** 메일 발송(Resend). 키가 없으면 개발 중에만 인증번호를 응답에 담아 돌려준다. */
export async function sendCodeMail(to: string, code: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (process.env.NODE_ENV === "production") fail(500, "메일 발송이 설정되지 않았습니다.");
    return { devCode: code };
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: process.env.MAIL_FROM ?? "성경나눔장소 <no-reply@sda-growth.com>",
      to,
      subject: `[성장] 인증번호 ${code}`,
      text: `성경나눔장소 인증번호는 ${code} 입니다.\n10분 안에 입력해 주세요.`,
    }),
  });
  if (!res.ok) fail(502, "메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.");
  return {};
}
