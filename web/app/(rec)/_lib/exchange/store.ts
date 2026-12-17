// 엔젤스 플랜과 같은 방식: 게임 상태를 JSON 한 덩어리로 별도 테이블에 저장. 진행자 = 게임을 만든 사이트 회원(owner_id).
import { hostUser } from "@/app/(rec)/_lib/angels/store";
import { prisma } from "@/lib/prisma";

import { newGame, type GameState } from "./game";

let ready: Promise<unknown> | null = null;
function ensureTable() {
  ready ??= prisma
    .$executeRawUnsafe(
      `CREATE TABLE IF NOT EXISTS exchange_game (
      id text PRIMARY KEY,
      state jsonb NOT NULL,
      version integer NOT NULL DEFAULT 0,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    )
    .then(() => prisma.$executeRawUnsafe(`ALTER TABLE exchange_game ADD COLUMN IF NOT EXISTS owner_id text`))
    .catch((e) => {
      ready = null;
      throw e;
    });
  return ready;
}

type Row = { state: GameState; version: number; owner_id: string | null };

// 로컬 리허설용: EXCHANGE_MEMORY=1이면 DB 없이 메모리에만 저장 (서버 끄면 사라짐)
type MemRow = { state: string; version: number; created_at: Date; owner_id: string };
const mem =
  process.env.EXCHANGE_MEMORY === "1"
    ? ((globalThis as { __exchangeMem?: Map<string, MemRow> }).__exchangeMem ??= new Map())
    : null;

export async function loadGame(id: string): Promise<Row | null> {
  if (mem) {
    const r = mem.get(id);
    return r ? { state: JSON.parse(r.state), version: r.version, owner_id: r.owner_id } : null;
  }
  await ensureTable();
  const rows = await prisma.$queryRaw<Row[]>`SELECT state, version, owner_id FROM exchange_game WHERE id = ${id}`;
  return rows[0] ?? null;
}

/** 내가 만든 게임만 */
export async function listGames(ownerId: string) {
  if (mem)
    return [...mem.entries()]
      .filter(([, r]) => r.owner_id === ownerId)
      .map(([id, r]) => ({ id, title: (JSON.parse(r.state) as GameState).title, created_at: r.created_at }))
      .reverse();
  await ensureTable();
  return prisma.$queryRaw<{ id: string; title: string; created_at: Date }[]>`
    SELECT id, state->>'title' AS title, created_at FROM exchange_game WHERE owner_id = ${ownerId} ORDER BY created_at DESC`;
}

export async function createGame(title: string, ownerId: string) {
  if (!mem) await ensureTable();
  const id = Math.random().toString(36).slice(2, 8);
  const state = newGame(id, title || "천국 거래소");
  if (mem) return (mem.set(id, { state: JSON.stringify(state), version: 0, created_at: new Date(), owner_id: ownerId }), id);
  await prisma.$executeRaw`INSERT INTO exchange_game (id, state, owner_id) VALUES (${id}, ${JSON.stringify(state)}::jsonb, ${ownerId})`;
  return id;
}

export async function deleteGame(id: string, ownerId: string) {
  if (mem) return void (mem.get(id)?.owner_id === ownerId && mem.delete(id));
  await ensureTable();
  await prisma.$executeRaw`DELETE FROM exchange_game WHERE id = ${id} AND owner_id = ${ownerId}`;
}

/** 이 게임을 만든 진행자인지 */
export async function isHost(req: Request, id: string) {
  const user = await hostUser(req);
  if (!user) return false;
  return (await loadGame(id))?.owner_id === user.id;
}

// 장중 주문이 몰리므로 version 낙관적 잠금 + 재시도. now는 시도할 때마다 새로 잰다.
export async function mutateGame<T>(
  id: string,
  fn: (s: GameState, now: number) => T,
  ok: (r: T) => boolean,
): Promise<{ result: T; state: GameState; version: number; now: number } | null> {
  for (let i = 0; i < 30; i++) {
    const row = await loadGame(id);
    if (!row) return null;
    const s = row.state;
    const now = Date.now();
    const result = fn(s, now);
    if (!ok(result)) return { result, state: row.state, version: row.version, now };
    if (mem) {
      mem.set(id, { ...mem.get(id)!, state: JSON.stringify(s), version: row.version + 1 });
      return { result, state: s, version: row.version + 1, now };
    }
    const n = await prisma.$executeRaw`
      UPDATE exchange_game SET state = ${JSON.stringify(s)}::jsonb, version = version + 1, updated_at = now()
      WHERE id = ${id} AND version = ${row.version}`;
    if (n === 1) return { result, state: s, version: row.version + 1, now };
    await new Promise((r) => setTimeout(r, 20 + Math.random() * 150));
  }
  throw new Error("주문이 몰려 저장하지 못했습니다. 다시 시도하세요.");
}
