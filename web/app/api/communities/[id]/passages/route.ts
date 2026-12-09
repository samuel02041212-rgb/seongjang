import { z } from "zod";

import { body, fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { labelOf, parseRef, refKey } from "@/lib/bible";
import { requireManager, requireMember } from "@/lib/communities";
import { dateOnly } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "날짜 형식이 맞지 않습니다.");

/** ?from=YYYY-MM-DD&to=YYYY-MM-DD 기간의 매일 본문 */
export const GET = handler(async (req, { id }) => {
  const user = await requireUser(req);
  await requireMember(user, id);
  const q = new URL(req.url).searchParams;
  const rows = await prisma.dailyPassage.findMany({
    where: { communityId: id, date: { gte: dateOnly(day.parse(q.get("from"))), lte: dateOnly(day.parse(q.get("to"))) } },
    orderBy: { date: "asc" },
  });
  return {
    passages: rows.map((p) => ({ date: p.date.toISOString().slice(0, 10), ref: p.ref, label: labelOf(p.ref) })),
  };
});

/** 본문 등록·변경 { date, ref } */
export const PUT = handler(async (req, { id }) => {
  const user = await requireUser(req);
  await requireManager(user, id);
  const input = await body(req, z.object({ date: day, ref: z.string() }));
  const ref = parseRef(input.ref) ?? fail(400, "성경 구절을 확인해 주세요. 예) 롬8:18-30");
  const date = dateOnly(input.date);
  const saved = await prisma.dailyPassage.upsert({
    where: { communityId_date: { communityId: id, date } },
    create: { communityId: id, date, ref: refKey(ref), createdById: user.id },
    update: { ref: refKey(ref), createdById: user.id },
  });
  return { ref: saved.ref, label: labelOf(saved.ref) };
});

export const DELETE = handler(async (req, { id }) => {
  const user = await requireUser(req);
  await requireManager(user, id);
  const date = dateOnly(day.parse(new URL(req.url).searchParams.get("date")));
  await prisma.dailyPassage.deleteMany({ where: { communityId: id, date } });
});
