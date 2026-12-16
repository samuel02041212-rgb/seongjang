-- 마지막 접속 시각 (로그인·하루 한 번 갱신)
ALTER TABLE "User" ADD COLUMN "lastSeenAt" TIMESTAMP(3);

UPDATE "User" u SET "lastSeenAt" = s.last
FROM (SELECT "userId", MAX("lastUsedAt") AS last FROM "Session" GROUP BY "userId") s
WHERE s."userId" = u."id";
