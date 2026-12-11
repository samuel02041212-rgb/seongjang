import Image from "next/image";
import Link from "next/link";

import { SessionProvider } from "@/components/session";

/** 로그인·가입·프로필 입력: 가운데 카드 하나 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <main className="flex min-h-screen items-center justify-center px-5 py-12">
        <div className="flex w-full max-w-sm flex-col gap-6">
          <Link href="/" className="flex flex-col items-center gap-2">
            <Image src="/logo.png" alt="" width={72} height={72} priority className="rounded-2xl" />
            <span className="text-2xl font-bold">성경나눔장소</span>
            <span className="text-sm text-muted">말씀을 묵상하고 공동체와 나누는 곳</span>
          </Link>
          {children}
        </div>
      </main>
    </SessionProvider>
  );
}
