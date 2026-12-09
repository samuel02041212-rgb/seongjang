import { auth as nextAuth } from "@/auth";
import type { Session } from "next-auth";
import { headers } from "next/headers";

import { isAdminUser } from "@/lib/auth-constants";
import { SESSION_MAX_AGE_REMEMBER, SESSION_MAX_AGE_SHORT } from "@/lib/auth-session";
import { verifyMobileJwt } from "@/lib/mobile-jwt";
import { prisma } from "@/lib/prisma";
import { isProfileComplete, profileUserSelect } from "@/lib/user-profile";

async function sessionFromBearer(): Promise<Session | null> {
  const authHeader = (await headers()).get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const payload = await verifyMobileJwt(token);
  if (!payload) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: profileUserSelect,
  });
  if (!dbUser) return null;

  const maxAge = payload.remember ? SESSION_MAX_AGE_REMEMBER : SESSION_MAX_AGE_SHORT;
  return {
    user: {
      id: dbUser.id,
      name: dbUser.name ?? undefined,
      email: dbUser.email,
      image: dbUser.image ?? undefined,
      isAdmin: isAdminUser(dbUser),
      registrationApproved: dbUser.registrationApproved,
      profileComplete: isProfileComplete(dbUser),
    },
    expires: new Date(Date.now() + maxAge * 1000).toISOString(),
  };
}

export async function auth(): Promise<Session | null> {
  const session = await nextAuth();
  if (session?.user?.id) return session;
  return sessionFromBearer();
}
