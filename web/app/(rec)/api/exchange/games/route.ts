import { NextResponse } from "next/server";

import { hostCheck } from "@/app/(rec)/_lib/angels/store";
import { createGame, deleteGame, listGames } from "@/app/(rec)/_lib/exchange/store";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { user, res } = await hostCheck(req);
  if (!user) return res;
  return NextResponse.json({ games: await listGames(user.id) });
}

export async function POST(req: Request) {
  const { user, res } = await hostCheck(req);
  if (!user) return res;
  const body = (await req.json().catch(() => ({}))) as { title?: string; deleteId?: string };
  if (body.deleteId) {
    await deleteGame(body.deleteId, user.id);
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ id: await createGame(String(body.title ?? "").trim(), user.id) });
}
