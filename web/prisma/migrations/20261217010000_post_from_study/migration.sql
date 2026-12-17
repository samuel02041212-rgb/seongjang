-- 연구 노트에서 올린 글 표시
ALTER TABLE "Post" ADD COLUMN "fromStudy" BOOLEAN NOT NULL DEFAULT false;
