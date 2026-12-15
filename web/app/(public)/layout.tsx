import Image from "next/image";
import Link from "next/link";

import { Scrollbar } from "@/components/scrollbar";
import { CONTACT_EMAIL, OPERATOR, POLICY_DATE } from "@/lib/site";

/** 로그인 없이 보는 정책 페이지 */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="square mx-auto max-w-3xl px-5 py-10">
      <header className="mb-8 flex items-center gap-4">
        <Link href="/" className="flex items-center gap-2">
          <Image src="/logo.png" alt="" width={32} height={32} className="rounded-lg" />
          <span className="font-bold">성경나눔장소</span>
        </Link>
        <span className="flex-1" />
        <nav className="flex gap-3 text-sm text-muted">
          <Link href="/terms" className="hover:text-ink">이용약관</Link>
          <Link href="/privacy" className="hover:text-ink">개인정보처리방침</Link>
          <Link href="/account-deletion" className="hover:text-ink">회원 탈퇴</Link>
        </nav>
      </header>
      <article className="policy">{children}</article>
      <footer className="mt-12 border-t border-line pt-6 text-sm text-muted">
        <p>운영: {OPERATOR}</p>
        <p>문의: {CONTACT_EMAIL || "준비 중"}</p>
        <p>시행일: {POLICY_DATE}</p>
      </footer>
      <Scrollbar />
    </div>
  );
}
