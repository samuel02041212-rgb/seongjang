import { fail } from "@/lib/api";

/**
 * 메일 발송(Resend). 키가 없으면 인증번호를 응답에 담아 돌려준다(화면이 자동으로 채움).
 * TODO(Resend 연결 후 없앨 것): 운영에서도 키가 없으면 가입이 메일 확인 없이 된다.
 * 비밀번호 찾기는 남의 계정을 가로챌 수 있어 운영에서는 막는다.
 */
export async function sendCodeMail(to: string, code: string, purpose: "signup" | "reset") {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (purpose === "reset" && process.env.NODE_ENV === "production") {
      fail(503, "비밀번호 찾기는 아직 준비 중입니다. 문의: growth0213@gmail.com");
    }
    return { devCode: code };
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: process.env.MAIL_FROM ?? "성경나눔장소 <no-reply@sdagrowth.com>",
      to,
      subject: `[성경나눔장소] 인증번호 ${code}`,
      text: `성경나눔장소 인증번호는 ${code} 입니다.\n10분 안에 입력해 주세요.`,
    }),
  });
  if (!res.ok) fail(502, "메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.");
  return {};
}
