import { createRemoteJWKSet, jwtVerify } from "jose";

import { fail } from "@/lib/api";

const keys = createRemoteJWKSet(new URL("https://appleid.apple.com/auth/keys"));

/** 앱의 Apple 로그인 identityToken 검증 → Apple 사용자 id */
export async function appleUserId(identityToken: string) {
  const audience = (process.env.APPLE_AUDIENCES ?? "com.percent.seongjang,host.exp.Exponent").split(",");
  const { payload } = await jwtVerify(identityToken, keys, {
    issuer: "https://appleid.apple.com",
    audience,
  }).catch(() => fail(401, "Apple 로그인 정보를 확인하지 못했습니다."));
  return payload.sub ?? fail(401, "Apple 로그인 정보를 확인하지 못했습니다.");
}
