import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { HomeClient } from "@/components/home/home-client";
import { auth } from "@/lib/server-auth";

export const metadata: Metadata = {
  title: "홈 — 성경나눔장소",
};

export default async function HomePage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=%2Fhome");
  }

  return <HomeClient />;
}
