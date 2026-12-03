import { auth as nextAuth } from "@/auth";
import type { Session } from "next-auth";
import { headers } from "next/headers";

import { verifyMobileJwt } from "@/lib/mobile-jwt";
import { prisma } from "@/lib/prisma";
import { isProfileComplete, profileUserSelect } from "@/lib/user-profile";

function devBypassEnabled(): boolean {
  if (process.env.AUTH_DEV_BYPASS !== "1") return false;
  if (process.env.VERCEL === "1") return false;
  return true;
}

async function sessionFromBearer(): Promise<Session | null> {
  const h = await headers();
  const authHeader = h.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const payload = await verifyMobileJwt(token);
  if (!payload?.sub) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: profileUserSelect,
  });
  if (!dbUser) return null;

  return {
    user: {
      id: dbUser.id,
      name: dbUser.name ?? undefined,
      email: dbUser.email ?? undefined,
      image: dbUser.image ?? undefined,
      isAdmin: payload.isAdmin,
      registrationApproved: dbUser.registrationApproved,
      profileComplete: isProfileComplete(dbUser),
    },
    expires: new Date(
      Date.now() + (payload.remember ? 30 : 0.5) * 24 * 60 * 60 * 1000,
    ).toISOString(),
  };
}

export async function auth(): Promise<Session | null> {
  const session = await nextAuth();
  if (session?.user?.id) return session;

  const bearer = await sessionFromBearer();
  if (bearer?.user?.id) return bearer;

  if (!devBypassEnabled()) return null;

  try {
    const user = await prisma.user.findUnique({
      where: { email: "dev@seongjang.local" },
    });
    if (!user?.registrationApproved) return null;

    return {
      user: {
        id: user.id,
        name: user.name ?? undefined,
        email: user.email ?? undefined,
        image: user.image ?? undefined,
      },
      expires: new Date(Date.now() + 86400000 * 365).toISOString(),
    };
  } catch (e) {
    if (process.env.NODE_ENV === "development") {
      console.error("[auth] dev@seongjang.local lookup failed", e);
    }
    return null;
  }
}
