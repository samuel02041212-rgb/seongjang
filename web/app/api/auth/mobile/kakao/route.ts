import { NextResponse } from "next/server";
import { z } from "zod";

import { loginWithKakaoCode } from "@/lib/kakao-mobile-login";

const bodySchema = z.object({
  code: z.string().min(1),
  redirectUri: z.string().min(1),
  remember: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "bad_request" }, { status: 400 });
    }

    const result = await loginWithKakaoCode(parsed.data);
    return NextResponse.json(result);
  } catch (e) {
    console.error("[POST /api/auth/mobile/kakao]", e);
    const message = e instanceof Error ? e.message : "auth_failed";
    if (message === "kakao_not_configured") {
      return NextResponse.json({ error: message }, { status: 503 });
    }
    return NextResponse.json({ error: "auth_failed" }, { status: 401 });
  }
}
