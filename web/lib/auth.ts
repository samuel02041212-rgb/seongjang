import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

import { jwtVerify, SignJWT } from "jose";
import { NextResponse } from "next/server";
import { z } from "zod";

import type { LoginProvider, User } from "@/app/generated/prisma/client";
import { fail } from "@/lib/api";
import { DEFAULT_COMMUNITY_ID } from "@/lib/communities";
import { prisma } from "@/lib/prisma";

export const SESSION_COOKIE = "sj_session";
const SESSION_DAYS = 365;
const DAY = 24 * 60 * 60 * 1000;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

// ── 비밀번호 ──────────────────────────────────────────────
const scryptAsync = promisify(scrypt) as (pw: string, salt: string, len: number) => Promise<Buffer>;

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = await scryptAsync(password, salt, 64);
  return `${salt}:${hash.toString("hex")}`;
}

export async function checkPassword(password: string, stored: string) {
  const [salt, hex] = stored.split(":");
  const hash = await scryptAsync(password, salt, 64);
  return timingSafeEqual(hash, Buffer.from(hex, "hex"));
}

// ── 세션 ──────────────────────────────────────────────────
export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await prisma.session.create({
    data: {
      tokenHash: sha256(token),
      userId,
      expiresAt: new Date(Date.now() + SESSION_DAYS * DAY),
    },
  });
  return token;
}

function tokenOf(req: Request) {
  const bearer = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (bearer) return bearer;
  const cookie = req.headers.get("cookie") ?? "";
  return cookie.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`))?.[1] ?? null;
}

export async function currentUser(req: Request): Promise<User | null> {
  const token = tokenOf(req);
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: true },
  });
  if (!session) return null;
  const now = Date.now();
  if (session.expiresAt.getTime() < now) {
    await prisma.session.delete({ where: { id: session.id } });
    return null;
  }
  if (now - session.lastUsedAt.getTime() > DAY) {
    await prisma.session.update({
      where: { id: session.id },
      data: { lastUsedAt: new Date(now), expiresAt: new Date(now + SESSION_DAYS * DAY) },
    });
  }
  return session.user;
}

export const profileDone = (u: User) => !!(u.nickname && u.church && u.termsAgreedAt);

/** 로그인 필수. 기본으로 프로필 입력·정지 여부까지 확인한다. */
export async function requireUser(req: Request, allowIncomplete = false) {
  const user = await currentUser(req);
  if (!user) return fail(401, "로그인이 필요합니다.");
  if (user.suspendedAt) return fail(403, "이용이 정지된 계정입니다.");
  if (!allowIncomplete && !profileDone(user)) return fail(403, "프로필을 먼저 입력해 주세요.");
  return user;
}

export async function deleteSession(req: Request) {
  const token = tokenOf(req);
  if (token) await prisma.session.deleteMany({ where: { tokenHash: sha256(token) } });
}

/** 웹은 쿠키, 앱은 응답의 token을 쓴다. */
export function loginResponse(token: string) {
  const res = NextResponse.json({ token });
  setSessionCookie(res, token);
  return res;
}

export function setSessionCookie(res: NextResponse, token: string) {
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

// ── 계정 ──────────────────────────────────────────────────
export async function findOrCreateUser(
  provider: LoginProvider,
  providerId: string,
  init: { nickname?: string; image?: string; passwordHash?: string } = {},
) {
  const method = await prisma.loginMethod.findUnique({
    where: { provider_providerId: { provider, providerId } },
    include: { user: true },
  });
  if (method) return method.user;
  return prisma.user.create({
    data: {
      nickname: init.nickname?.slice(0, 20),
      image: init.image,
      mainCommunityId: DEFAULT_COMMUNITY_ID,
      loginMethods: { create: { provider, providerId, passwordHash: init.passwordHash } },
      memberships: { create: { communityId: DEFAULT_COMMUNITY_ID } },
    },
  });
}

export async function linkLoginMethod(
  userId: string,
  provider: LoginProvider,
  providerId: string,
  passwordHash?: string,
) {
  const used = await prisma.loginMethod.findFirst({
    where: { OR: [{ provider, providerId }, { userId, provider }] },
  });
  if (used?.userId === userId) fail(409, "이미 연결된 로그인 방법입니다.");
  if (used) fail(409, "다른 계정에서 사용 중인 로그인입니다.");
  await prisma.loginMethod.create({ data: { userId, provider, providerId, passwordHash } });
}

/** 로그인 후 돌아갈 곳: 앱 딥링크 또는 같은 사이트 경로만 허용 */
export function safeRedirect(url: string | null) {
  if (url && /^(seongjang|exp|exps):\/\//.test(url)) return url;
  if (url?.startsWith("/") && !url.startsWith("//")) return url;
  return "/";
}

/** 로그인 결과를 돌아갈 곳 주소에 붙인다. */
export function withParams(redirect: string, params: Record<string, string>) {
  return redirect + (redirect.includes("?") ? "&" : "?") + new URLSearchParams(params);
}

// ── 짧은 서명 토큰 (카카오 state, 연결용 티켓) ─────────────
const secret = () => new TextEncoder().encode(process.env.AUTH_SECRET ?? fail(500, "AUTH_SECRET이 없습니다."));

export async function signTicket(data: Record<string, string>, minutes = 10) {
  return new SignJWT(data)
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(`${minutes}m`)
    .sign(secret());
}

export async function readTicket(token: string) {
  const { payload } = await jwtVerify(token, secret()).catch(() => fail(400, "요청이 만료되었습니다. 다시 시도해 주세요."));
  return payload as Record<string, string>;
}

// ── 이메일 인증번호 ────────────────────────────────────────
export const passwordSchema = z.string().min(8, "비밀번호는 8자 이상이어야 합니다.").max(100);

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export async function issueEmailCode(email: string) {
  const recent = await prisma.emailCode.findFirst({
    where: { email, createdAt: { gt: new Date(Date.now() - 60_000) } },
  });
  if (recent) fail(429, "1분 뒤에 다시 요청해 주세요.");
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await prisma.emailCode.create({
    data: { email, codeHash: sha256(email + code), expiresAt: new Date(Date.now() + 10 * 60_000) },
  });
  return code;
}

export async function consumeEmailCode(email: string, code: string) {
  const row = await prisma.emailCode.findFirst({
    where: { email, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!row || row.attempts >= 5) fail(400, "인증번호를 다시 받아 주세요.");
  if (row!.codeHash !== sha256(email + code)) {
    await prisma.emailCode.update({ where: { id: row!.id }, data: { attempts: { increment: 1 } } });
    fail(400, "인증번호가 맞지 않습니다.");
  }
  await prisma.emailCode.deleteMany({ where: { email } });
}
