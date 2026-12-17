import { NextResponse } from "next/server";

import { adminAction, adminView, buyInfo, joinAction, order, playerView, screenView, type GameState, type Item } from "@/app/(rec)/_lib/exchange/game";
import { isHost, loadGame, mutateGame } from "@/app/(rec)/_lib/exchange/store";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });

const tokenOwner = (s: GameState, token: string) => (token ? s.players.find((p) => p.token === token)?.id : undefined);

// view=screen | player(token 또는 관리자의 as) | admin
export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  const url = new URL(req.url);
  const view = url.searchParams.get("view");
  const row = await loadGame(id);
  if (!row) return json({ error: "게임을 찾을 수 없습니다." }, 404);
  const s = row.state;
  const now = Date.now();

  if (view === "screen") return json({ version: row.version, view: screenView(s, now) });
  if (view === "player") {
    const as = url.searchParams.get("as");
    const pid = as && (await isHost(req, id)) ? as : tokenOwner(s, url.searchParams.get("token") ?? "");
    return json({ version: row.version, view: pid ? playerView(s, pid, now) : null, title: s.title });
  }
  if (view === "admin" || view === "backup") {
    if (!(await isHost(req, id))) return json({ error: "이 게임을 만든 진행자만 열 수 있습니다." }, 403);
    if (view === "backup") return json({ ...s, history: [] });
    return json({ version: row.version, view: adminView(s, now) });
  }
  return json({ error: "잘못된 요청입니다." }, 400);
}

export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const type = String(body.type ?? "");
  // 참가자 입장(join)은 진행자 확인이 필요 없다
  const admin = type !== "join" && (await isHost(req, id));
  const str = (k: string) => String(body[k] ?? "");

  try {
    if (type === "join") {
      const token = str("token");
      if (token.length < 16) return json({ error: "잘못된 기기 정보입니다." }, 400);
      const r = await mutateGame(id, (s) => joinAction(s, str("name"), token), (x) => !x.error);
      if (!r) return json({ error: "게임을 찾을 수 없습니다." }, 404);
      return r.result.error ? json({ error: r.result.error }, 400) : json({ ok: true });
    }

    if (type === "order" || type === "info") {
      let pid: string | undefined;
      const r = await mutateGame(
        id,
        (s, now) => {
          pid = body.as && admin ? str("as") : tokenOwner(s, str("token"));
          if (!pid) return "접속 정보가 없습니다. 다시 입장하세요.";
          return type === "order"
            ? order(s, pid, str("stock"), str("side") === "sell" ? "sell" : "buy", Number(body.qty), now)
            : buyInfo(s, pid, str("item") as Item, str("stock"), now);
        },
        (x) => !x,
      );
      if (!r) return json({ error: "게임을 찾을 수 없습니다." }, 404);
      if (r.result) return json({ error: r.result }, 400);
      return json({ version: r.version, view: playerView(r.state, pid!, r.now), title: r.state.title });
    }

    if (!admin) return json({ error: "이 게임을 만든 진행자만 할 수 있습니다." }, 403);
    const r = await mutateGame(id, (s, now) => adminAction(s, body as { type: string }, now), (x) => !x);
    if (!r) return json({ error: "게임을 찾을 수 없습니다." }, 404);
    if (r.result) return json({ error: r.result }, 400);
    return json({ version: r.version, view: adminView(r.state, r.now) });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "서버 오류" }, 500);
  }
}
