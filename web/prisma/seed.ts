/**
 * 테스트 데이터. 사용자가 한 명도 없을 때만 넣는다.
 * 모든 계정 비밀번호: test1234
 */
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

import { PrismaClient, type Role } from "../app/generated/prisma/client";
import { hashPassword } from "../lib/auth";
import { DEFAULT_COMMUNITY_ID } from "../lib/communities";
import { dateOnly, todayKst } from "../lib/dates";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function main() {
  if (await prisma.user.count()) {
    console.log("사용자가 이미 있어 시드를 건너뜁니다.");
    return;
  }
  const passwordHash = await hashPassword("test1234");
  const make = (email: string, nickname: string, church: string, role: Role = "USER") =>
    prisma.user.create({
      data: {
        nickname,
        church,
        role,
        termsAgreedAt: new Date(),
        mainCommunityId: DEFAULT_COMMUNITY_ID,
        loginMethods: { create: { provider: "EMAIL", providerId: email, passwordHash } },
        memberships: { create: { communityId: DEFAULT_COMMUNITY_ID } },
      },
    });

  const admin = await make("admin@test.com", "관리자", "성장교회", "ADMIN");
  const staff = await make("staff@test.com", "성장임원", "성장교회", "STAFF");
  const leader = await make("leader@test.com", "청년부대표", "사랑교회");
  const member = await make("user1@test.com", "은혜", "사랑교회");
  const applicant = await make("user2@test.com", "소망", "믿음교회");

  const youth = await prisma.community.create({
    data: {
      name: "사랑교회 청년부",
      description: "매일 말씀을 함께 묵상하는 청년부입니다.",
      leaderId: leader.id,
      inviteCode: "youth-test",
      memberships: { create: [{ userId: leader.id }, { userId: member.id }] },
    },
  });
  await prisma.user.update({ where: { id: member.id }, data: { mainCommunityId: youth.id } });
  await prisma.joinRequest.create({
    data: { userId: applicant.id, communityId: youth.id, message: "함께 묵상하고 싶어요!" },
  });

  const today = dateOnly(todayKst());
  await prisma.dailyPassage.createMany({
    data: [
      { communityId: DEFAULT_COMMUNITY_ID, date: today, ref: "롬8:18-30", createdById: staff.id },
      { communityId: youth.id, date: today, ref: "시23", createdById: leader.id },
    ],
  });
  await prisma.notice.create({
    data: {
      communityId: DEFAULT_COMMUNITY_ID,
      authorId: staff.id,
      title: "성경나눔장소에 오신 것을 환영합니다",
      body: "매일 말씀을 묵상하고 공동체와 나눠 보세요.",
    },
  });

  const posts = [
    { author: member, body: "고난 중에도 소망이 있다는 말씀이 위로가 되었습니다.", ref: "롬8:18", to: [youth.id], img: true },
    { author: leader, body: "여호와는 나의 목자시니 내게 부족함이 없으리로다.\n오늘도 인도하심을 믿습니다.", ref: "시23:1", to: [youth.id], img: false },
    { author: admin, body: "모든 것이 합력하여 선을 이룬다는 약속을 붙잡습니다.", ref: "롬8:28", to: [], img: false },
    { author: applicant, body: "", ref: null, to: [], img: true },
    { author: member, body: "오늘은 나만 보는 기록입니다.", ref: "롬8:26", to: [], img: false, private: true },
  ];
  for (const [i, p] of posts.entries()) {
    const at = new Date(Date.now() - (posts.length - i) * 3600_000);
    const post = await prisma.post.create({
      data: {
        authorId: p.author.id,
        body: p.body,
        passageRef: p.ref,
        visibility: p.private ? "PRIVATE" : "PUBLIC",
        createdAt: at,
        updatedAt: at,
        images: p.img
          ? { create: [{ url: `https://picsum.photos/seed/seongjang${i}/1080/1350`, width: 1080, height: 1350, order: 0 }] }
          : undefined,
        communities: { create: p.to.map((communityId) => ({ communityId })) },
      },
    });
    if (i === 0) {
      await prisma.reaction.createMany({
        data: [
          { postId: post.id, userId: leader.id, type: "LIKE" },
          { postId: post.id, userId: admin.id, type: "PRAY" },
        ],
      });
      const c = await prisma.comment.create({
        data: { postId: post.id, authorId: leader.id, body: "아멘! 함께 기도할게요." },
      });
      await prisma.comment.create({
        data: { postId: post.id, authorId: member.id, parentId: c.id, body: "감사합니다 🙏" },
      });
    }
  }
  console.log("시드 완료: admin/staff/leader/user1/user2@test.com (비밀번호 test1234)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
