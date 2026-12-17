-- 공지에 사진 (최대 4장)
ALTER TABLE "Notice" ADD COLUMN "images" TEXT[];
UPDATE "Notice" SET "images" = '{}' WHERE "images" IS NULL;
