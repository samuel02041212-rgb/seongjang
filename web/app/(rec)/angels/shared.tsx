"use client";

import QRCode from "qrcode";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import type { Guess } from "@/app/(rec)/_lib/angels/engine";
import type { Input } from "@/app/(rec)/_lib/angels/minigames";
import { PHASE_LABEL, type PlayerView } from "@/app/(rec)/_lib/angels/game";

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

/** 진행자가 될 수 없을 때 이유별 안내 (게임 목록 API의 need) */
export function HostNeed({ need }: { need: string }) {
  const [text, href, label] =
    need === "profile"
      ? ["게임 진행은 프로필을 입력한 회원만 할 수 있어요. 프로필을 입력한 뒤 라운지 → 레크레이션에서 다시 실행해 주세요.", "/profile-setup", "프로필 입력하러 가기"]
      : need === "suspended"
        ? ["이용이 정지된 계정이라 게임을 진행할 수 없어요.", null, null]
        : ["게임 진행은 성경나눔장소 회원만 할 수 있어요. 로그인한 뒤 라운지 → 레크레이션에서 다시 실행해 주세요.", "/login", "로그인하러 가기"];
  return (
    <>
      <p className="text-stone-600">{text}</p>
      {href && (
        <a href={href} className="rounded-lg bg-accent py-2 text-center font-bold text-accent-foreground">
          {label}
        </a>
      )}
    </>
  );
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
export type OnMini = (input: Input, step: number, stage: string) => Promise<string | null>;

export function PlayerScreen({
  view,
  onGuess,
  onMini,
}: {
  view: PlayerView;
  onGuess: (g: Omit<Guess, "by">, round: number) => Promise<string | null>;
  onMini: OnMini;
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

      {view.manitto && (
        <div
          className={`rounded-xl px-4 py-3 text-center text-lg font-bold ${me.alive ? "bg-accent-soft" : "bg-stone-300 text-stone-700"}`}
        >
          {me.alive ? "생존" : "탈락 (추측은 계속할 수 있어요)"}
        </div>
      )}

      {view.manitto && (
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
      )}

      {phase === "lobby" && <Notice>입장 완료! 진행자가 시작할 때까지 기다려 주세요.</Notice>}
      {phase === "intro" && (
        <div className="rounded-xl bg-stone-100 p-4">
          <div className="mb-2 text-center text-lg font-bold">
            라운드 {round}: {view.kindLabel}
            {view.mult > 1 && <span className="ml-2 text-red-600">점수 {view.mult}배</span>}
          </div>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {view.rules?.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      )}
      {phase === "play" && !view.mini && <Notice>앞 화면을 봐 주세요.</Notice>}
      {phase === "play" && view.mini && <MiniPanel view={view} onMini={onMini} />}
      {phase === "rank" && <Notice>게임 결과를 집계하고 있습니다.</Notice>}
      {phase === "preview" && <Notice>{view.manitto ? "추측이 마감되었습니다. " : ""}결과를 계산하고 있습니다.</Notice>}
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


type MiniView = NonNullable<PlayerView["mini"]>;

export function MiniResult({ last, big }: { last: { title: string; lines: string[] } | null; big?: boolean }) {
  if (!last) return null;
  return (
    <div className={big ? "w-full" : "rounded-lg bg-stone-100 p-3 text-sm"}>
      <div className={big ? "mb-3 text-center text-4xl font-black" : "mb-1 font-bold"}>{last.title}</div>
      <ul className={big ? "grid grid-cols-1 gap-2 text-3xl md:grid-cols-2" : "space-y-0.5"}>
        {last.lines.map((l, i) => (
          <li key={i} className={big ? "rounded-xl bg-stone-800 px-5 py-2" : ""}>
            {l}
          </li>
        ))}
      </ul>
    </div>
  );
}

function MiniPanel({ view, onMini }: { view: PlayerView; onMini: OnMini }) {
  const m = view.mini!;
  if (!m.playing)
    return <Notice>탈락자는 이번 게임에 참여하지 않습니다. 응원과 훈수로 마니또 대상을 도와주세요!</Notice>;
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line p-4">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-bold">{m.label}</h2>
        <span className="text-sm text-stone-500">
          {m.stage === "team" ? "팀 고르기" : m.step > 0 ? `${m.step}판` : ""}
        </span>
      </div>
      {m.kind === "puzzle" && <PuzzlePanel m={m} onMini={onMini} />}
      {m.kind !== "stopwatch" && m.kind !== "puzzle" && m.myScore != null && (
        <div className="text-lg">
          내 {m.scoreLabel}: <b>{m.myScore}</b>
          {m.myTeam && <span className="ml-3">내 팀: <b>{m.myTeam}팀</b></span>}
        </div>
      )}
      {m.kind === "puzzle" ? null : m.open ? (
        <MiniInput key={`${m.stage}-${m.step}`} m={m} onMini={onMini} />
      ) : (
        <div className="rounded-lg bg-stone-100 px-3 py-4 text-center">
          {m.last ? "결과는 앞 화면에서도 볼 수 있어요." : "진행자가 시작할 때까지 기다려 주세요."}
        </div>
      )}
      {!m.open && <MiniResult last={m.last} />}
    </div>
  );
}

const choiceBtn = (on: boolean) =>
  `flex-1 rounded-xl border-2 px-3 py-6 text-xl font-black ${on ? "border-stone-900 bg-accent text-black" : "border-stone-300 bg-white"}`;

function MiniInput({ m, onMini }: { m: MiniView; onMini: OnMini }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState<Input>(m.myInput ?? {});
  const send = async (input: Input) => {
    setBusy(true);
    const err = await onMini(input, m.step, m.stage);
    setBusy(false);
    setMsg(err ?? "제출했습니다. 마감 전까지 바꿀 수 있어요.");
    return err;
  };
  const mine = m.myInput;

  if (m.kind === "stopwatch") return <Stopwatch m={m} send={send} msg={msg} />;

  if (m.kind === "zones" || m.kind === "dilemma") {
    const opts: [keyof Input, string, string][] =
      m.kind === "zones"
        ? [["zone", "A", "A 구역 (100점)"], ["zone", "B", "B 구역 (200점)"]]
        : m.stage === "team"
          ? [["team", "A", "A팀"], ["team", "B", "B팀"]]
          : [["act", "coop", "협력"], ["act", "betray", "배신"]];
    return (
      <div className="flex flex-col gap-2">
        <div className="flex gap-2">
          {opts.map(([k, val, label]) => (
            <button
              key={val}
              disabled={busy}
              className={choiceBtn((mine as Record<string, unknown> | null)?.[k] === val)}
              onClick={() => send({ [k]: val })}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="text-center text-sm">{msg ?? (mine ? "제출 완료. 다시 눌러 바꿀 수 있어요." : "하나를 누르세요.")}</p>
      </div>
    );
  }

  if (m.kind === "scale")
    return (
      <div className="flex flex-col gap-2">
        {(["bless", "curse"] as const).map((k) => (
          <label key={k} className="flex flex-col gap-1 text-sm font-semibold">
            {k === "bless" ? "축복 (+3점) 줄 사람" : "저주 (-3점) 줄 사람"}
            <select className={select} value={pick[k] ?? ""} onChange={(e) => setPick({ ...pick, [k]: e.target.value })}>
              <option value="">선택</option>
              {m.others
                .filter((o) => o.id !== (k === "bless" ? pick.curse : pick.bless))
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
            </select>
          </label>
        ))}
        <button
          disabled={busy || !pick.bless || !pick.curse}
          onClick={() => send({ bless: pick.bless, curse: pick.curse })}
          className="rounded-lg bg-accent py-3 text-lg font-bold text-black disabled:opacity-40"
        >
          {mine ? "다시 제출(수정)" : "제출"}
        </button>
        <p className="text-center text-sm">{msg ?? (mine ? "제출 완료" : "")}</p>
      </div>
    );

  // hilo
  const coins = m.myScore ?? 0;
  const bet = Math.min(Math.max(1, pick.bet ?? 1), Math.max(1, coins));
  if (coins <= 0) return <p className="text-center">코인이 없어 베팅할 수 없습니다.</p>;
  return (
    <div className="flex flex-col gap-3">
      <div className="text-center">
        지금 숫자 <div className="text-6xl font-black">{m.number}</div>
        <span className="text-sm text-stone-500">다음 숫자가 더 클까요, 작을까요?</span>
      </div>
      <div className="flex gap-2">
        {(["high", "low"] as const).map((d) => (
          <button key={d} className={choiceBtn(pick.dir === d)} onClick={() => setPick({ ...pick, dir: d })}>
            {d === "high" ? "HIGH ▲" : "LOW ▼"}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-center gap-3">
        <button className="h-12 w-12 rounded-full bg-stone-200 text-2xl" onClick={() => setPick({ ...pick, bet: bet - 1 })}>
          −
        </button>
        <span className="w-24 text-center text-3xl font-black">{bet}개</span>
        <button className="h-12 w-12 rounded-full bg-stone-200 text-2xl" onClick={() => setPick({ ...pick, bet: bet + 1 })}>
          +
        </button>
        <button className="rounded-lg bg-stone-200 px-3 py-2 text-sm font-bold" onClick={() => setPick({ ...pick, bet: coins })}>
          올인
        </button>
      </div>
      <button
        disabled={busy || !pick.dir}
        onClick={() => send({ dir: pick.dir, bet })}
        className="rounded-lg bg-accent py-3 text-lg font-bold text-black disabled:opacity-40"
      >
        {mine ? "다시 베팅(수정)" : "베팅"}
      </button>
      <p className="text-center text-sm">
        {msg ?? (mine ? `베팅 완료: ${mine.dir === "high" ? "HIGH" : "LOW"} ${mine.bet}개` : "")}
      </p>
    </div>
  );
}

function Stopwatch({ m, send, msg }: { m: MiniView; send: (i: Input) => Promise<string | null>; msg: string | null }) {
  const start = useRef<number | null>(null);
  const [running, setRunning] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (m.myInput) return <p className="rounded-lg bg-green-100 py-6 text-center text-lg font-bold">기록 완료! 결과는 마감 후 공개됩니다.</p>;
  return (
    <div className="flex flex-col gap-3 text-center">
      <div>
        목표 <b className="text-3xl">{(m.target / 1000).toFixed(2)}초</b>
      </div>
      <p className="text-sm text-stone-500">눈을 감고 시작을 누른 뒤, 목표 시간이 됐다고 생각할 때 정지를 누르세요. 기회는 한 번입니다.</p>
      <button
        className={`rounded-full py-16 text-4xl font-black ${running ? "bg-red-600 text-white" : "bg-accent text-black"}`}
        onClick={async () => {
          if (!running) {
            start.current = performance.now();
            setRunning(true);
            return;
          }
          const ms = performance.now() - (start.current ?? performance.now());
          setRunning(false);
          setErr(await send({ ms }));
        }}
      >
        {running ? "정지" : "시작"}
      </button>
      {(err ?? (running ? null : msg)) && <p className="text-sm">{err ?? msg}</p>}
    </div>
  );
}

const PEOPLE = ["A", "B", "C", "D", "E", "F"];

function PuzzlePanel({ m, onMini }: { m: MiniView; onMini: OnMini }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [floors, setFloors] = useState<Record<string, string>>({});
  const clues = m.clues ?? [];
  const openedNow = !!m.myInput;

  async function openClue(i: number) {
    if (!confirm(`단서 ${i + 1}을(를) 열까요? 한 판에 하나만 열 수 있어요.`)) return;
    setBusy(true);
    setMsg((await onMini({ clue: i }, m.step, m.stage)) ?? `단서 ${i + 1}을(를) 열었습니다.`);
    setBusy(false);
  }
  async function submitAnswer() {
    const used = PEOPLE.map((p) => floors[p]).filter(Boolean);
    if (used.length < 6 || new Set(used).size < 6) return setMsg("여섯 사람에게 서로 다른 층을 하나씩 정해 주세요.");
    if (!confirm(`정답은 게임 중 딱 한 번만 낼 수 있어요.\n${PEOPLE.map((p) => `${p} ${floors[p]}층`).join(", ")}\n제출할까요?`)) return;
    setBusy(true);
    const answer = Object.fromEntries(PEOPLE.map((p) => [p, Number(floors[p])]));
    setMsg((await onMini({ answer }, m.step, m.stage)) ?? "정답을 제출했습니다.");
    setBusy(false);
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm">
        1~6층 아파트에 A~F 여섯 명이 한 층에 한 명씩 삽니다. 판마다 단서를 <b>하나씩</b> 열 수 있어요. 정답은 게임 중 <b>한 번만</b>, 아무 때나 낼 수 있고, 많이 맞힐수록, 먼저 낼수록 높은 순위입니다.
      </p>
      <div className="rounded-lg bg-stone-100 px-3 py-2 text-center text-sm font-semibold">
        {m.revealed
          ? "정답이 공개되었습니다."
          : m.open
            ? openedNow
              ? "이번 판 단서를 열었어요. 다음 판을 기다리세요."
              : "지금 단서 하나를 열 수 있어요!"
            : m.step === 0
              ? "진행자가 1판을 시작하면 단서를 열 수 있어요."
              : "다음 판을 기다리는 중"}
      </div>
      <ul className="flex flex-col gap-1">
        {clues.map((t, i) => (
          <li key={i} className={`flex items-center gap-2 rounded-lg px-3 py-2 ${t ? "bg-accent-soft" : "bg-stone-100"}`}>
            <b className="w-14 shrink-0">단서 {i + 1}</b>
            {t ? (
              <span>{t}</span>
            ) : m.open && !openedNow && !m.revealed ? (
              <button disabled={busy} onClick={() => openClue(i)} className="ml-auto rounded-lg bg-stone-900 px-3 py-1 text-sm font-bold text-white">
                🔒 열기
              </button>
            ) : (
              <span className="text-stone-400">🔒</span>
            )}
          </li>
        ))}
      </ul>
      {m.myAnswer ? (
        <div className="rounded-lg bg-green-100 px-3 py-2 text-center text-sm text-green-900">
          정답 제출 완료: {PEOPLE.map((p) => `${p} ${m.myAnswer![p]}층`).join(", ")}
        </div>
      ) : m.step > 0 && !m.revealed ? (
        <div className="flex flex-col gap-2 rounded-lg border border-line p-3">
          <div className="font-bold">정답 제출 (한 번만)</div>
          <div className="grid grid-cols-3 gap-2">
            {PEOPLE.map((p) => (
              <label key={p} className="flex items-center gap-1 text-lg font-bold">
                {p}
                <select
                  value={floors[p] ?? ""}
                  onChange={(e) => setFloors({ ...floors, [p]: e.target.value })}
                  className="flex-1 rounded border border-stone-300 bg-white px-1 py-2 text-base"
                >
                  <option value="">-</option>
                  {[1, 2, 3, 4, 5, 6].map((f) => (
                    <option key={f} value={f}>
                      {f}층
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <button disabled={busy} onClick={submitAnswer} className="rounded-lg bg-accent py-3 text-lg font-bold text-black disabled:opacity-40">
            정답 제출
          </button>
        </div>
      ) : null}
      {msg && <p className="text-center text-sm">{msg}</p>}
    </div>
  );
}
