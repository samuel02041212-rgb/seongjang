"use client";

import QRCode from "qrcode";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import type { Guess } from "@/lib/angels/engine";
import { PHASE_LABEL, type PlayerView } from "@/lib/angels/game";

export async function post<T = { error?: string }>(url: string, body: unknown): Promise<T & { error?: string }> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return await res.json();
  } catch {
    return { error: "네트워크 오류입니다. 다시 시도하세요." } as T & { error?: string };
  }
}

// 2초마다 폴링. 화면으로 돌아오면 즉시 갱신하고, 더 오래된 version 응답은 버린다.
export function usePoll<T extends { version: number }>(url: string | null, ms = 2000) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [failing, setFailing] = useState(false);
  const latest = useRef(-1);
  const urlRef = useRef(url);

  const accept = useCallback((d: T) => {
    if (d.version < latest.current) return;
    latest.current = d.version;
    setData(d);
  }, []);

  const refresh = useCallback(async () => {
    if (!url) return;
    try {
      const res = await fetch(url, { cache: "no-store" });
      const j = await res.json();
      if (urlRef.current !== url) return;
      if (!res.ok) {
        setError(j.error ?? "오류");
        setFailing(false);
        return;
      }
      setError(null);
      setFailing(false);
      accept(j);
    } catch {
      setFailing(true);
    }
  }, [url, accept]);

  useEffect(() => {
    if (urlRef.current !== url) {
      urlRef.current = url;
      latest.current = -1;
    }
    const first = setTimeout(refresh, 0);
    const t = setInterval(refresh, ms);
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    window.addEventListener("online", onVisible);
    return () => {
      clearTimeout(first);
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      window.removeEventListener("online", onVisible);
    };
  }, [url, ms, refresh]);

  return { data, error, failing, refresh, accept };
}

const noSubscribe = () => () => {};
export function useOrigin() {
  return useSyncExternalStore(noSubscribe, () => window.location.origin, () => "");
}

export function Qr({ text, size = 240 }: { text: string; size?: number }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    if (text) void QRCode.toDataURL(text, { width: size * 2, margin: 1 }).then(setSrc);
  }, [text, size]);
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} width={size} height={size} alt="입장 QR" className="rounded-lg bg-white" /> : null;
}

export function TestBadge({ on }: { on: boolean }) {
  if (!on) return null;
  return (
    <div className="pointer-events-none fixed right-2 bottom-2 z-50 rounded-md bg-red-600 px-3 py-1 text-sm font-bold text-white shadow">
      테스트 모드
    </div>
  );
}

export function OfflineBar({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div className="fixed inset-x-0 top-0 z-50 bg-red-600 py-1 text-center text-sm font-semibold text-white">
      연결이 끊겼습니다. 다시 연결하는 중…
    </div>
  );
}

export function Countdown({ deadline, className }: { deadline: number | null; className?: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  if (!deadline) return null;
  const left = Math.max(0, Math.ceil((deadline - now) / 1000));
  return (
    <span className={className}>
      {left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : "시간 종료"}
    </span>
  );
}

const select = "w-full rounded-lg border border-line bg-white px-3 py-3 text-base text-black";

// 플레이어 폰 화면. 관리자 시점 전환에서도 그대로 쓴다.
export function PlayerScreen({
  view,
  onGuess,
}: {
  view: PlayerView;
  onGuess: (g: Omit<Guess, "by">, round: number) => Promise<string | null>;
}) {
  const [showRoles, setShowRoles] = useState(false);
  const { me, phase, round } = view;
  const name = (id: string | undefined) => view.players.find((p) => p.id === id)?.name ?? "";

  return (
    <div className="mx-auto flex max-w-md flex-col gap-4 p-4 text-stone-900">
      <div className="flex items-baseline justify-between">
        <h1 className="text-xl font-bold">{me.name}</h1>
        <span className="text-sm text-muted">
          {round > 0 ? `라운드 ${round} · ` : ""}
          {PHASE_LABEL[phase]}
        </span>
      </div>

      <div
        className={`rounded-xl px-4 py-3 text-center text-lg font-bold ${me.alive ? "bg-accent-soft" : "bg-stone-300 text-stone-700"}`}
      >
        {me.alive ? "생존" : "탈락 (추측은 계속할 수 있어요)"}
      </div>

      <button
        type="button"
        onClick={() => setShowRoles((v) => !v)}
        className="rounded-xl border border-line px-4 py-4 text-left"
      >
        {!me.manitto || phase === "lobby" ? (
          <span className="text-muted">역할은 게임이 시작되면 보입니다.</span>
        ) : showRoles ? (
          <div className="space-y-1 text-lg">
            <div>
              마니또 대상(도울 사람): <b>{me.manitto}</b>
            </div>
            <div>
              마니악 대상(방해할 사람): <b>{me.maniac}</b>
            </div>
            <div className="pt-1 text-sm text-muted">눌러서 가리기</div>
          </div>
        ) : (
          <span className="font-semibold">내 역할 보기 (눌러서 확인)</span>
        )}
      </button>

      {phase === "lobby" && <Notice>입장 완료! 진행자가 시작할 때까지 기다려 주세요.</Notice>}
      {(phase === "intro" || phase === "play") && <Notice>앞 화면을 봐 주세요.</Notice>}
      {phase === "rank" && <Notice>게임 결과를 집계하고 있습니다.</Notice>}
      {phase === "preview" && <Notice>추측이 마감되었습니다. 결과를 계산하고 있습니다.</Notice>}
      {phase === "guess" && <GuessForm key={round} view={view} onGuess={onGuess} name={name} />}
      {phase === "reveal" && view.roundNews && (
        <Notice>
          {view.roundNews.eliminatedMe && <div className="mb-2 text-xl font-bold">이번 라운드에 탈락했습니다.</div>}
          {view.roundNews.revivedMe && <div className="mb-2 text-xl font-bold">부활했습니다!</div>}
          결과는 앞 화면에서 확인하고, 내 점수를 메모지에 적어 두세요.
        </Notice>
      )}
      {phase === "ended" && view.roundNews && (
        <Notice>
          <div className="text-xl font-bold">
            {view.roundNews.winner ? `우승: ${view.roundNews.winner}` : "우승자 없음"}
          </div>
          게임이 끝났습니다. 수고했어요!
        </Notice>
      )}
    </div>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl bg-stone-100 px-4 py-6 text-center text-base text-stone-800">{children}</div>;
}

function GuessForm({
  view,
  onGuess,
  name,
}: {
  view: PlayerView;
  onGuess: (g: Omit<Guess, "by">, round: number) => Promise<string | null>;
  name: (id: string | undefined) => string;
}) {
  const [target, setTarget] = useState(view.myGuess?.target ?? "");
  const [manitto, setManitto] = useState(view.myGuess?.manitto ?? "");
  const [maniac, setManiac] = useState(view.myGuess?.maniac ?? "");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const targets = view.players.filter((p) => p.id !== view.me.id && p.alive && !view.blocked.includes(p.id));
  const roleOptions = view.players.filter((p) => p.id !== target);
  const mine = view.myGuess;

  async function submit() {
    if (!target || !manitto || !maniac) return setMsg("세 칸을 모두 골라 주세요.");
    setBusy(true);
    const err = await onGuess({ target, manitto, maniac }, view.round);
    setBusy(false);
    setMsg(err ?? "제출했습니다. 마감 전까지 고칠 수 있어요.");
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line p-4">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-bold">추측 제출</h2>
        <Countdown deadline={view.deadline} className="font-mono text-lg font-bold" />
      </div>
      {mine ? (
        <div className="rounded-lg bg-green-100 px-3 py-2 text-sm text-green-900">
          제출 완료: <b>{name(mine.target)}</b> (마니또 대상 {name(mine.manitto)}, 마니악 대상 {name(mine.maniac)})
        </div>
      ) : (
        <div className="rounded-lg bg-stone-100 px-3 py-2 text-sm text-stone-700">아직 제출하지 않았어요. (안 내도 됩니다)</div>
      )}
      <label className="text-sm font-semibold">누구의 정체를 맞힐까요?</label>
      <select
        className={select}
        value={target}
        onChange={(e) => {
          setTarget(e.target.value);
          if (e.target.value === manitto) setManitto("");
          if (e.target.value === maniac) setManiac("");
        }}
      >
        <option value="">선택</option>
        {targets.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      <label className="text-sm font-semibold">그 사람의 마니또 대상 (돕는 사람)</label>
      <select className={select} value={manitto} onChange={(e) => setManitto(e.target.value)} disabled={!target}>
        <option value="">선택</option>
        {roleOptions
          .filter((p) => p.id !== maniac)
          .map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
              {p.alive ? "" : " (탈락)"}
            </option>
          ))}
      </select>
      <label className="text-sm font-semibold">그 사람의 마니악 대상 (방해하는 사람)</label>
      <select className={select} value={maniac} onChange={(e) => setManiac(e.target.value)} disabled={!target}>
        <option value="">선택</option>
        {roleOptions
          .filter((p) => p.id !== manitto)
          .map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
              {p.alive ? "" : " (탈락)"}
            </option>
          ))}
      </select>
      <button
        type="button"
        disabled={busy}
        onClick={submit}
        className="mt-1 rounded-lg bg-accent py-3 text-lg font-bold text-accent-foreground disabled:opacity-50"
      >
        {busy ? "제출 중…" : mine ? "다시 제출(수정)" : "제출"}
      </button>
      {msg && <div className="text-center text-sm">{msg}</div>}
    </div>
  );
}
