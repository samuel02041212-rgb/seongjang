import { randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";
import path from "node:path";

import { put } from "@vercel/blob";

import { fail, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/**
 * 사진 1장 업로드 (form-data `file`). 앱에서 줄이고 압축해서 보낸다.
 * 운영은 Vercel Blob, 개발 중 토큰이 없으면 public/uploads 에 저장한다.
 */
export const POST = handler(async (req) => {
  const user = await requireUser(req, true);
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) fail(400, "사진이 없습니다.");
  const ext = TYPES[file.type] ?? fail(400, "JPG·PNG·WEBP 사진만 올릴 수 있습니다.");
  if (file.size > 4 * 1024 * 1024) fail(400, "사진 용량이 너무 큽니다.");
  const name = `${user.id}/${randomUUID()}.${ext}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`posts/${name}`, file, { access: "public", contentType: file.type });
    return { url: blob.url };
  }
  if (process.env.NODE_ENV === "production") fail(500, "사진 저장소가 설정되지 않았습니다.");
  const flat = name.replace("/", "-");
  await writeFile(path.join(process.cwd(), "public/uploads", flat), Buffer.from(await file.arrayBuffer()));
  // 앱 터널로 들어온 요청이면 폰에서 열 수 있게 터널 주소로 돌려준다
  const host = req.headers.get("x-forwarded-host");
  const origin = host ? `${req.headers.get("x-forwarded-proto") ?? "http"}://${host}` : new URL(req.url).origin;
  return { url: `${origin}/uploads/${flat}` };
});
