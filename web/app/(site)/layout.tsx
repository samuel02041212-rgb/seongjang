import { SessionProvider } from "@/components/session";
import { Shell } from "@/components/shell";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <Shell>{children}</Shell>
    </SessionProvider>
  );
}
