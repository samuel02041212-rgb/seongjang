import type { User } from "@/app/generated/prisma/client";
import { body, fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { noteOut, noteSchema } from "@/lib/study-notes";

async function mine(user: User, id: string) {
  const n = await prisma.studyNote.findUnique({ where: { id } });
  if (!n || n.userId !== user.id) fail(404, "연구 노트를 찾을 수 없습니다.");
  return n;
}

export const GET = handler(async (req, { id }) => noteOut(await mine(await requireUser(req), id)));

/** 고쳐 저장 */
export const PUT = handler(async (req, { id }) => {
  const user = await requireUser(req);
  await mine(user, id);
  const data = await body(req, noteSchema);
  return noteOut(await prisma.studyNote.update({ where: { id }, data }));
});

export const DELETE = handler(async (req, { id }) => {
  const user = await requireUser(req);
  await mine(user, id);
  await prisma.studyNote.delete({ where: { id } });
});
