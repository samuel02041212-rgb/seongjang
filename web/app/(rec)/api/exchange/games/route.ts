import { NextResponse } from "next/server";

import { hostUser } from "@/app/(rec)/_lib/angels/store";
import { createGame, deleteGame, listGames } from "@/app/(rec)/_lib/exchange/store";

export const dynamic = "force-dynamic";

const unauthorized = () => NextResponse.json({ error: "사이트에 로그인해야 진행할 수 있습니다." }, { status: 401 });

export async function GET(req: Request) {
  const user = await hostUser(req);
  if (!user) return unauthorized();
  return NextResponse.json({ games: await listGames(user.id) });
}

export async function POST(req: Request) {
  const user = await hostUser(req);
  if (!user) return unauthorized();
  const body = (await req.json().catch(() => ({}))) as { title?: string; deleteId?: string };
  if (body.deleteId) {
    await deleteGame(body.deleteId, user.id);
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ id: await createGame(String(body.title ?? "").trim(), user.id) });
}
