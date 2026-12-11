import type { Metadata } from "next";

import { CONTACT_EMAIL, OPERATOR } from "@/lib/site";

export const metadata: Metadata = { title: "개인정보처리방침 · 성경나눔장소" };

export default function PrivacyPage() {
  return (
    <>
      <h1>개인정보처리방침</h1>
      <p>
        {OPERATOR}(이하 &quot;운영자&quot;)는 성경나눔장소 서비스를 운영하는 데 꼭 필요한 개인정보만 모으고, 아래와 같이 처리합니다.
      </p>

      <h2>1. 모으는 정보와 목적</h2>
      <table>
        <thead>
          <tr>
            <th>항목</th>
            <th>목적</th>
            <th>필수 여부</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>이메일 주소, 비밀번호(암호화하여 저장)</td>
            <td>이메일 가입·로그인, 인증번호 발송</td>
            <td>이메일로 가입할 때 필수</td>
          </tr>
          <tr>
            <td>Apple 계정 고유 식별자</td>
            <td>Apple 로그인</td>
            <td>Apple로 가입할 때 필수</td>
          </tr>
          <tr>
            <td>닉네임, 출석 교회</td>
            <td>다른 회원에게 작성자 표시</td>
            <td>필수</td>
          </tr>
          <tr>
            <td>프로필 사진, 성별, 생년월일</td>
            <td>프로필 표시</td>
            <td>선택</td>
          </tr>
          <tr>
            <td>회원이 올린 글·사진·댓글·반응·북마크</td>
            <td>서비스 제공</td>
            <td>회원이 올린 경우</td>
          </tr>
          <tr>
            <td>공동체 가입·개설 신청 내용</td>
            <td>공동체 가입·개설 처리</td>
            <td>신청한 경우</td>
          </tr>
          <tr>
            <td>신고·차단 기록</td>
            <td>부적절한 글 처리, 차단한 사람의 글 숨기기</td>
            <td>신고·차단한 경우</td>
          </tr>
          <tr>
            <td>푸시 알림 토큰, 로그인 세션 정보</td>
            <td>알림 보내기, 로그인 유지</td>
            <td>앱 이용 시</td>
          </tr>
        </tbody>
      </table>
      <p>광고나 마케팅에는 개인정보를 쓰지 않으며, 다른 회사에 팔거나 제공하지 않습니다.</p>

      <h2>2. 보관 기간</h2>
      <ul>
        <li>회원이 탈퇴하면 계정 정보와 그 회원의 글·사진·댓글·반응을 바로 삭제합니다.</li>
        <li>이메일 인증번호는 확인이 끝나거나 시간이 지나면 지웁니다.</li>
        <li>법령에서 보관을 요구하는 정보가 있으면 그 기간 동안만 보관합니다.</li>
      </ul>

      <h2>3. 처리를 맡기는 곳과 국외 이전</h2>
      <p>서비스 운영을 위해 아래 업체의 서버에 정보를 저장하거나 처리를 맡깁니다. 서버는 미국에 있으며, 서비스를 이용하는 동안 네트워크를 통해 전송됩니다.</p>
      <table>
        <thead>
          <tr>
            <th>업체</th>
            <th>맡기는 일</th>
            <th>위치</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Vercel Inc.</td>
            <td>웹사이트·서버 운영, 사진 저장</td>
            <td>미국</td>
          </tr>
          <tr>
            <td>Neon Inc. (Databricks)</td>
            <td>데이터베이스 저장</td>
            <td>미국</td>
          </tr>
          <tr>
            <td>Resend Inc.</td>
            <td>인증번호 이메일 발송</td>
            <td>미국</td>
          </tr>
          <tr>
            <td>650 Industries, Inc. (Expo)</td>
            <td>앱 푸시 알림 전달</td>
            <td>미국</td>
          </tr>
        </tbody>
      </table>
      <p>국외 이전을 원하지 않으면 탈퇴할 수 있으며, 이 경우 서비스를 이용할 수 없습니다.</p>

      <h2>4. 회원의 권리</h2>
      <ul>
        <li>설정에서 언제든 내 프로필을 보거나 고칠 수 있습니다.</li>
        <li>글과 댓글은 직접 지울 수 있습니다.</li>
        <li>
          설정의 &quot;회원 탈퇴&quot;로 모든 정보를 지울 수 있습니다. 방법은 <a href="/account-deletion">회원 탈퇴 안내</a>에 있습니다.
        </li>
        <li>알림은 설정에서 항목별로 끌 수 있습니다.</li>
      </ul>

      <h2>5. 안전하게 지키는 방법</h2>
      <ul>
        <li>비밀번호와 로그인 세션은 암호화(해시)해서 저장합니다.</li>
        <li>모든 통신은 HTTPS로 암호화합니다.</li>
        <li>데이터베이스는 운영자만 접근할 수 있습니다.</li>
      </ul>

      <h2>6. 만 14세 미만</h2>
      <p>만 14세 미만은 가입할 수 없습니다.</p>

      <h2>7. 개인정보 보호책임자</h2>
      <p>
        {OPERATOR} · 문의: {CONTACT_EMAIL || "준비 중"}
      </p>
      <p>개인정보 침해에 대한 상담은 개인정보침해신고센터(privacy.kisa.or.kr, 국번 없이 118)에도 할 수 있습니다.</p>

      <h2>8. 변경</h2>
      <p>이 방침을 바꾸면 시행일 7일 전부터 서비스 안에서 알립니다.</p>
    </>
  );
}
