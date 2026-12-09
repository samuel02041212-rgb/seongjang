import { NextResponse } from "next/server";

import { fail, handler } from "@/lib/api";
import { readTicket, safeRedirect, signTicket } from "@/lib/auth";

/**
 * 카카오 로그인 시작. 앱은 브라우저로 이 주소를 연다.
 * ?redirect= 로그인 후 돌아갈 곳, ?link= 계정 연결 티켓
 */
export const GET = handler(async (req) => {
  const url = new URL(req.url);
  const clientId = process.env.AUTH_KAKAO_ID ?? fail(500, "카카오 로그인이 설정되지 않았습니다.");
  const link = url.searchParams.get("link");
  const state = await signTicket({
    redirect: safeRedirect(url.searchParams.get("redirect")),
    linkUserId: link ? (await readTicket(link)).linkUserId ?? "" : "",
  });
  const kakao = new URL("https://kauth.kakao.com/oauth/authorize");
  kakao.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${url.origin}/api/auth/callback/kakao`,
    response_type: "code",
    state,
  }).toString();
  return NextResponse.redirect(kakao);
});
