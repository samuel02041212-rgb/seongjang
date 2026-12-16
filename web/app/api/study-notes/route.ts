import { body, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { noteOut, noteSchema } from "@/lib/study-notes";

/** 내 연구 노트 목록 (?q= 제목·내용 검색) */
export const GET = handler(async (req) => {
  const user = await requireUser(req);
  const q = new URL(req.url).searchParams.get("q")?.trim();
  const notes = await prisma.studyNote.findMany({
    where: { userId: user.id, ...(q ? { OR: [{ title: { contains: q } }, { body: { contains: q } }] } : {}) },
    orderBy: { updatedAt: "desc" },
    take: 500,
  });
  return { notes: notes.map(noteOut) };
});

/** 연구 노트 새로 저장 */
export const POST = handler(async (req) => {
  const user = await requireUser(req);
  const data = await body(req, noteSchema);
  return noteOut(await prisma.studyNote.create({ data: { ...data, userId: user.id } }));
});
