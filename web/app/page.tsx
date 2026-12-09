import Image from "next/image";

/** 웹 화면은 3단계에서 새로 만든다. 그때까지 안내만 보여준다. */
export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <Image src="/logo.png" alt="성장" width={88} height={88} priority />
      <h1 className="text-2xl font-bold text-ink">성경나눔장소</h1>
      <p className="text-muted">말씀을 묵상하고 공동체와 나누는 곳</p>
      <p className="rounded-full bg-accent-soft px-4 py-2 text-sm text-ink">
        새 버전을 준비하고 있어요
      </p>
    </main>
  );
}
