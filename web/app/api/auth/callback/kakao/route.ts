import { NextResponse } from "next/server";

import { ApiError } from "@/lib/api";
import {
  createSession,
  findOrCreateUser,
  linkLoginMethod,
  readTicket,
  setSessionCookie,
  withParams,
} from "@/lib/auth";

type KakaoUser = {
  id: number;
  kakao_account?: { profile?: { nickname?: string; profile_image_url?: string } };
};

async function kakaoUser(code: string, origin: string): Promise<KakaoUser> {
  const tokenRes = await fetch("https://kauth.kakao.com/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: process.env.AUTH_KAKAO_ID ?? "",
      client_secret: process.env.AUTH_KAKAO_SECRET ?? "",
      redirect_uri: `${origin}/api/auth/callback/kakao`,
      code,
    }),
  });
  const token = (await tokenRes.json()) as { access_token?: string };
  if (!token.access_token) throw new ApiError(400, "카카오 로그인에 실패했습니다.");
  const meRes = await fetch("https://kapi.kakao.com/v2/user/me", {
    headers: { authorization: `Bearer ${token.access_token}` },
  });
  if (!meRes.ok) throw new ApiError(400, "카카오 정보를 가져오지 못했습니다.");
  return meRes.json();
}

/** 카카오 → 이 주소 → (앱) redirect?token=... / (웹) 쿠키 설정 후 redirect */
export async function GET(req: Request) {
  const url = new URL(req.url);
  let redirect = "/";
  try {
    const state = await readTicket(url.searchParams.get("state") ?? "");
    redirect = state.redirect;
    const code = url.searchParams.get("code");
    if (!code) throw new ApiError(400, "카카오 로그인이 취소되었습니다.");
    const kakao = await kakaoUser(code, url.origin);
    const providerId = String(kakao.id);

    if (state.linkUserId) {
      await linkLoginMethod(state.linkUserId, "KAKAO", providerId);
      return NextResponse.redirect(new URL(withParams(redirect, { linked: "kakao" }), url));
    }

    const profile = kakao.kakao_account?.profile;
    const user = await findOrCreateUser("KAKAO", providerId, {
      nickname: profile?.nickname,
      image: profile?.profile_image_url,
    });
    const token = await createSession(user.id);
    const web = redirect.startsWith("/");
    const res = NextResponse.redirect(new URL(web ? redirect : withParams(redirect, { token }), url));
    if (web) setSessionCookie(res, token);
    return res;
  } catch (e) {
    const error = e instanceof ApiError ? e.message : "로그인에 실패했습니다.";
    if (!(e instanceof ApiError)) console.error(e);
    return NextResponse.redirect(new URL(withParams(redirect, { error }), url));
  }
}
