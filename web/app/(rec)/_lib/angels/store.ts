// 게임 상태를 JSON 한 덩어리로 저장한다. 성장 스키마와 섞이지 않게 별도 테이블을 앱이 직접 만든다.
// 진행자 = 게임을 만든 사이트 회원(owner_id). 참가자는 로그인 없이 token으로 들어온다.
import { NextResponse } from "next/server";

import { currentUser, profileDone, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

import { newGame, type GameState } from "./game";

let ready: Promise<unknown> | null = null;
function ensureTable() {
  ready ??= prisma
    .$executeRawUnsafe(
      `CREATE TABLE IF NOT EXISTS angels_game (
      id text PRIMARY KEY,
      state jsonb NOT NULL,
      version integer NOT NULL DEFAULT 0,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    )
    .then(() => prisma.$executeRawUnsafe(`ALTER TABLE angels_game ADD COLUMN IF NOT EXISTS owner_id text`))
    .catch((e) => {
      ready = null;
      throw e;
    });
  return ready;
}

type Row = { state: GameState; version: number; owner_id: string | null };

export async function loadGame(id: string): Promise<Row | null> {
  await ensureTable();
  const rows = await prisma.$queryRaw<Row[]>`SELECT state, version, owner_id FROM angels_game WHERE id = ${id}`;
  return rows[0] ?? null;
}

/** 내가 만든 게임만 */
export async function listGames(ownerId: string) {
  await ensureTable();
  return prisma.$queryRaw<{ id: string; title: string; created_at: Date }[]>`
    SELECT id, state->>'title' AS title, created_at FROM angels_game WHERE owner_id = ${ownerId} ORDER BY created_at DESC`;
}

export async function createGame(title: string, ownerId: string) {
  await ensureTable();
  const id = Math.random().toString(36).slice(2, 8);
  const state = newGame(id, title || "엔젤스 플랜");
  await prisma.$executeRaw`INSERT INTO angels_game (id, state, owner_id) VALUES (${id}, ${JSON.stringify(state)}::jsonb, ${ownerId})`;
  return id;
}

export async function deleteGame(id: string, ownerId: string) {
  await ensureTable();
  await prisma.$executeRaw`DELETE FROM angels_game WHERE id = ${id} AND owner_id = ${ownerId}`;
}

// 동시 제출(추측 11명)에 대비해 version으로 낙관적 잠금, 충돌 시 다시 시도한다.
export async function mutateGame<T>(
  id: string,
  fn: (s: GameState) => T,
  ok: (r: T) => boolean,
): Promise<{ result: T; state: GameState; version: number } | null> {
  for (let i = 0; i < 15; i++) {
    const row = await loadGame(id);
    if (!row) return null;
    const s = row.state;
    const result = fn(s);
    if (!ok(result)) return { result, state: row.state, version: row.version };
    const n = await prisma.$executeRaw`
      UPDATE angels_game SET state = ${JSON.stringify(s)}::jsonb, version = version + 1, updated_at = now()
      WHERE id = ${id} AND version = ${row.version}`;
    if (n === 1) return { result, state: s, version: row.version + 1 };
    await new Promise((r) => setTimeout(r, 30 + Math.random() * 120));
  }
  throw new Error("저장 충돌이 계속됩니다. 다시 시도하세요.");
}

/** 진행자(로그인한 사이트 회원). 로그인 안 했거나 정지·프로필 미완성이면 null. 거래소도 같이 쓴다 */
export const hostUser = (req: Request) => requireUser(req).catch(() => null);

/** 게임 목록·만들기용. 진행자가 될 수 없으면 이유(need)를 담은 응답을 준다. 거래소도 같이 쓴다 */
export async function hostCheck(req: Request) {
  const user = await currentUser(req);
  const deny = (need: "login" | "suspended" | "profile", error: string, status: number) => ({
    user: null,
    res: NextResponse.json({ error, need }, { status }),
  });
  if (!user) return deny("login", "사이트에 로그인해야 진행할 수 있습니다.", 401);
  if (user.suspendedAt) return deny("suspended", "이용이 정지된 계정입니다.", 403);
  if (!profileDone(user)) return deny("profile", "프로필을 먼저 입력해야 진행할 수 있습니다.", 403);
  return { user, res: null };
}

/** 이 게임을 만든 진행자인지 */
export async function isHost(req: Request, id: string) {
  const user = await hostUser(req);
  if (!user) return false;
  return (await loadGame(id))?.owner_id === user.id;
}
