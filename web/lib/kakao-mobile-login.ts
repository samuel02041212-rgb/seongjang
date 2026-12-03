import { ADMIN_USER_EMAIL } from "@/lib/auth-constants";
import { kakaoClientId, kakaoClientSecret } from "@/lib/kakao-auth-env";
import {
  kakaoProfileFields,
  syncKakaoUserProfile,
  type KakaoOAuthProfile,
} from "@/lib/kakao-profile";
import {
  detachKakaoFromAdminIfNeeded,
  kakaoLinkedUserId,
} from "@/lib/kakao-signup";
import { signMobileJwt } from "@/lib/mobile-jwt";
import { prisma } from "@/lib/prisma";
import { isProfileComplete, profileUserSelect } from "@/lib/user-profile";

async function exchangeKakaoCode(code: string, redirectUri: string) {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: kakaoClientId(),
    client_secret: kakaoClientSecret(),
    redirect_uri: redirectUri,
    code,
  });
  const res = await fetch("https://kauth.kakao.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`kakao_token ${res.status}: ${text}`);
  }
  return (await res.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    token_type?: string;
  };
}

async function fetchKakaoProfile(accessToken: string) {
  const res = await fetch("https://kapi.kakao.com/v2/user/me", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`kakao_me ${res.status}: ${text}`);
  }
  return (await res.json()) as KakaoOAuthProfile;
}

async function upsertKakaoAccount(
  profile: KakaoOAuthProfile,
  tokens: {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    token_type?: string;
  },
) {
  const fields = kakaoProfileFields(profile);
  const providerAccountId = String(profile.id);

  const existing = await prisma.account.findUnique({
    where: {
      provider_providerAccountId: {
        provider: "kakao",
        providerAccountId,
      },
    },
    select: { userId: true, id: true },
  });

  let userId = existing?.userId;
  if (!userId) {
    try {
      const user = await prisma.user.create({
        data: {
          email: fields.email,
          name: fields.name,
          image: fields.image,
          registrationApproved: false,
          signupSource: "kakao",
          ...(fields.gender ? { gender: fields.gender } : {}),
          ...(fields.birthDate ? { birthDate: fields.birthDate } : {}),
          accounts: {
            create: {
              type: "oauth",
              provider: "kakao",
              providerAccountId,
              access_token: tokens.access_token,
              refresh_token: tokens.refresh_token ?? null,
              expires_at: tokens.expires_in
                ? Math.floor(Date.now() / 1000) + tokens.expires_in
                : null,
              token_type: tokens.token_type ?? "bearer",
            },
          },
        },
        select: { id: true },
      });
      userId = user.id;
    } catch {
      const byEmail = await prisma.user.findUnique({
        where: { email: fields.email },
        select: { id: true },
      });
      if (!byEmail) throw new Error("user_create_failed");
      await prisma.account.create({
        data: {
          userId: byEmail.id,
          type: "oauth",
          provider: "kakao",
          providerAccountId,
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token ?? null,
          expires_at: tokens.expires_in
            ? Math.floor(Date.now() / 1000) + tokens.expires_in
            : null,
          token_type: tokens.token_type ?? "bearer",
        },
      });
      userId = byEmail.id;
    }
  } else {
    await prisma.account.update({
      where: { id: existing!.id },
      data: {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token ?? null,
        expires_at: tokens.expires_in
          ? Math.floor(Date.now() / 1000) + tokens.expires_in
          : null,
        token_type: tokens.token_type ?? "bearer",
      },
    });
  }

  const account = {
    provider: "kakao",
    providerAccountId,
  };
  await detachKakaoFromAdminIfNeeded(account, {
    email: fields.email,
    name: fields.name,
    image: fields.image,
  });
  userId = await kakaoLinkedUserId(account, userId);
  await syncKakaoUserProfile(userId, profile);
  return userId;
}

export async function loginWithKakaoCode(opts: {
  code: string;
  redirectUri: string;
  remember?: boolean;
}) {
  if (!kakaoClientId() || !kakaoClientSecret()) {
    throw new Error("kakao_not_configured");
  }

  const tokens = await exchangeKakaoCode(opts.code, opts.redirectUri);
  const profile = await fetchKakaoProfile(tokens.access_token);
  const userId = await upsertKakaoAccount(profile, tokens);

  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
    select: profileUserSelect,
  });
  if (!dbUser) throw new Error("user_missing");

  const remember = opts.remember !== false;
  const payload = {
    sub: dbUser.id,
    isAdmin:
      dbUser.email === ADMIN_USER_EMAIL || Boolean(dbUser.isAdmin),
    registrationApproved: dbUser.registrationApproved,
    profileComplete: isProfileComplete(dbUser),
    remember,
  };
  const { accessToken, expiresIn } = await signMobileJwt(payload);

  return {
    accessToken,
    expiresIn,
    user: {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      image: dbUser.image,
      isAdmin: payload.isAdmin,
      registrationApproved: payload.registrationApproved,
      profileComplete: payload.profileComplete,
    },
  };
}
