import type { Metadata } from "next";

import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = { title: "회원 탈퇴 안내 · 성경나눔장소" };

export default function AccountDeletionPage() {
  return (
    <>
      <h1>회원 탈퇴 안내</h1>
      <p>성경나눔장소 계정과 모든 데이터는 아래 방법으로 언제든 직접 삭제할 수 있습니다.</p>

      <h2>앱에서</h2>
      <ol>
        <li>앱을 열고 로그인합니다.</li>
        <li>아래 <strong>나</strong> 탭 → 오른쪽 위 ⚙️ <strong>설정</strong>으로 들어갑니다.</li>
        <li>맨 아래 <strong>회원 탈퇴</strong>를 누르고 확인합니다.</li>
      </ol>

      <h2>웹에서</h2>
      <ol>
        <li>
          <a href="/login?next=%2Fsettings">sdagrowth.com에 로그인</a>합니다.
        </li>
        <li>오른쪽 위 프로필 → <strong>설정</strong>으로 들어갑니다.</li>
        <li>맨 아래 <strong>회원 탈퇴</strong>를 누르고 확인합니다.</li>
      </ol>

      <h2>삭제되는 것</h2>
      <ul>
        <li>계정 정보(이메일·Apple 로그인 정보, 닉네임, 교회, 프로필 사진, 성별, 생년월일)</li>
        <li>내가 쓴 글·사진·댓글, 누른 반응·북마크, 알림, 공동체 가입 정보</li>
      </ul>
      <p>
        탈퇴하면 <strong>바로 삭제되며 되돌릴 수 없습니다.</strong> 따로 보관하는 정보는 없습니다. 내가 대표인 공동체는 가장 오래된
        멤버에게 대표가 넘어가고, 멤버가 없으면 공동체도 삭제됩니다.
      </p>

      {CONTACT_EMAIL ? (
        <>
          <h2>로그인할 수 없을 때</h2>
          <p>
            가입한 이메일로 <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>에 탈퇴를 요청하면 확인 후 7일 안에 삭제합니다.
          </p>
        </>
      ) : null}
    </>
  );
}
