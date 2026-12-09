import { z } from "zod";

import { body, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const POST = handler(async (req) => {
  const user = await requireUser(req, true);
  const { token } = await body(req, z.object({ token: z.string().min(1) }));
  await prisma.pushToken.upsert({
    where: { token },
    create: { token, userId: user.id },
    update: { userId: user.id },
  });
});
