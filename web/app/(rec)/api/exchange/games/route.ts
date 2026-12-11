import { NextResponse } from "next/server";

import { isAdmin } from "@/app/(rec)/_lib/angels/store";
import { createGame, deleteGame, listGames } from "@/app/(rec)/_lib/exchange/store";

export const dynamic = "force-dynamic";

const unauthorized = () => NextResponse.json({ error: "관리자 로그인이 필요합니다." }, { status: 401 });

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  return NextResponse.json({ games: await listGames() });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const body = (await req.json().catch(() => ({}))) as { title?: string; deleteId?: string };
  if (body.deleteId) {
    await deleteGame(body.deleteId);
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ id: await createGame(String(body.title ?? "").trim()) });
}
