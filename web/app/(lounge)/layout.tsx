import { SessionProvider } from "@/components/session";
import { Shell } from "@/components/shell";

/** 라운지(새 탭): 말씀 연구 · 레크레이션 · 자료실 */
export default function LoungeLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <Shell lounge>{children}</Shell>
    </SessionProvider>
  );
}
