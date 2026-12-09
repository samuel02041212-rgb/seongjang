import { NextResponse } from "next/server";
import { z } from "zod";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function fail(status: number, message: string): never {
  throw new ApiError(status, message);
}

type Params = Record<string, string>;

/** 라우트 핸들러 공통 처리: 반환값은 JSON으로, 에러는 `{ error }`로 */
export function handler(
  fn: (req: Request, params: Params) => Promise<unknown>,
) {
  return async (req: Request, ctx: { params: Promise<Params> }) => {
    try {
      const data = await fn(req, await ctx.params);
      if (data instanceof Response) return data;
      return NextResponse.json(data ?? { ok: true });
    } catch (e) {
      if (e instanceof ApiError) {
        return NextResponse.json({ error: e.message }, { status: e.status });
      }
      if (e instanceof z.ZodError) {
        return NextResponse.json(
          { error: e.issues[0]?.message ?? "입력값을 확인해 주세요." },
          { status: 400 },
        );
      }
      console.error(e);
      return NextResponse.json(
        { error: "잠시 후 다시 시도해 주세요." },
        { status: 500 },
      );
    }
  };
}

export async function body<T extends z.ZodType>(req: Request, schema: T) {
  const raw = await req.json().catch(() => fail(400, "잘못된 요청입니다."));
  return schema.parse(raw) as z.infer<T>;
}
