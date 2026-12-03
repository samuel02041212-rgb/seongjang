import { SignJWT, jwtVerify } from "jose";

import {
  SESSION_MAX_AGE_REMEMBER,
  SESSION_MAX_AGE_SHORT,
} from "@/lib/auth-session";

export type MobileJwtPayload = {
  sub: string;
  isAdmin: boolean;
  registrationApproved: boolean;
  profileComplete: boolean;
  remember: boolean;
};

function secretKey() {
  const secret = process.env.AUTH_SECRET?.trim();
  if (!secret) throw new Error("AUTH_SECRET missing");
  return new TextEncoder().encode(secret);
}

export async function signMobileJwt(
  payload: MobileJwtPayload,
): Promise<{ accessToken: string; expiresIn: number }> {
  const expiresIn = payload.remember
    ? SESSION_MAX_AGE_REMEMBER
    : SESSION_MAX_AGE_SHORT;
  const accessToken = await new SignJWT({
    isAdmin: payload.isAdmin,
    registrationApproved: payload.registrationApproved,
    profileComplete: payload.profileComplete,
    remember: payload.remember,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${expiresIn}s`)
    .sign(secretKey());
  return { accessToken, expiresIn };
}

export async function verifyMobileJwt(
  token: string,
): Promise<MobileJwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (!payload.sub || typeof payload.sub !== "string") return null;
    return {
      sub: payload.sub,
      isAdmin: Boolean(payload.isAdmin),
      registrationApproved: Boolean(payload.registrationApproved),
      profileComplete: Boolean(payload.profileComplete),
      remember: payload.remember !== false,
    };
  } catch {
    return null;
  }
}
