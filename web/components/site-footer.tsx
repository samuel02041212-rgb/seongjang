import Link from "next/link";

import { CONTACT_EMAIL } from "@/lib/site";

function InstagramIcon() {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="currentColor" aria-hidden className="shrink-0">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
    </svg>
  );
}

const Sep = () => <span className="text-line">/</span>;
const link = "transition hover:text-ink hover:underline";

/** 예전 사이트와 같은 아래쪽 정보 */
export function SiteFooter() {
  return (
    <footer className="bg-surface/80 px-4 py-5 text-center text-[11px] leading-relaxed text-muted sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col gap-2">
        <p className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1">
          <span>© 연합 성경나눔장소</span>
          <Sep />
          <a href="https://www.instagram.com/place_to_share2025/" target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1 ${link}`}>
            <InstagramIcon />
            place_to_share2025
          </a>
          <Sep />
          <a href={`mailto:${CONTACT_EMAIL}`} className={link}>
            {CONTACT_EMAIL}
          </a>
        </p>
        <p className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1">
          <Link href="/terms" className={link}>
            이용약관
          </Link>
          <Sep />
          <Link href="/privacy" className={link}>
            개인정보처리방침
          </Link>
          <Sep />
          <Link href="/account-deletion" className={link}>
            회원 탈퇴
          </Link>
        </p>
      </div>
    </footer>
  );
}
