import { z } from "zod";

import { body, handler } from "@/lib/api";
import { appleUserId } from "@/lib/apple";
import { createSession, findOrCreateUser, loginResponse } from "@/lib/auth";

const schema = z.object({ identityToken: z.string(), nickname: z.string().optional() });

export const POST = handler(async (req) => {
  const input = await body(req, schema);
  const user = await findOrCreateUser("APPLE", await appleUserId(input.identityToken), {
    nickname: input.nickname,
  });
  return loginResponse(await createSession(user.id));
});
