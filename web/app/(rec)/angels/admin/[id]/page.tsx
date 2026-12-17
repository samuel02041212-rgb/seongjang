"use client";

import { use, useState } from "react";

import { KINDS as KIND_IDS, MAX_ROUNDS, MIN_ROUNDS, PRESETS, estimateMinutes, type Config } from "@/app/(rec)/_lib/angels/config";
import { PHASE_LABEL, type AdminView, type PlayerView } from "@/app/(rec)/_lib/angels/game";
import { KIND_LABEL, type Kind } from "@/app/(rec)/_lib/angels/minigames";

import { Countdown, MiniResult, OfflineBar, PlayerScreen, Qr, TestBadge, post, useOrigin, usePoll } from "../../shared";

type Resp = { version: number; view: AdminView };
type Act = (body: Record<string, unknown>, confirmText?: string) => Promise<boolean>;

const btn = "rounded-lg border border-stone-300 px-3 py-1.5 text-sm hover:bg-stone-100 disabled:opacity-40";
const mainBtn = "rounded-lg bg-accent px-5 py-3 text-lg font-bold text-accent-foreground disabled:opacity-40";

export default function AdminPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const api = `/api/angels/games/${id}`;
  const { data, error, failing, accept, refresh } = usePoll<Resp>(`${api}?view=admin`);
  const [busy, setBusy] = useState(false);
  const [peek, setPeek] = useState("");

  const act: Act = async (body, confirmText) => {
    if (confirmText && !confirm(confirmText)) return false;
    setBusy(true);
    const r = await post<Resp>(api, body);
    setBusy(false);
    if (r.error) {
      alert(r.error);
      void refresh();
      return false;
    }
    accept(r);
    return true;
  };

  if (error)
    return (
      <p className="p-8">
        {error} <a className="underline" href="/angels">관리자 로그인</a>
      </p>
    );
  if (!data) return <p className="p-8 text-stone-500">불러오는 중…</p>;
  const v = data.view;

  return (
    <div className="min-h-screen bg-white text-stone-900">
      <OfflineBar show={failing} />
      <TestBadge on={v.testMode} />
      <Header v={v} act={act} busy={busy} />
      <div className="grid gap-4 p-4 lg:grid-cols-[360px_1fr_380px]">
        <PlayersPanel v={v} act={act} onPeek={setPeek} />
        <main className="flex min-w-0 flex-col gap-4">
          <Guide v={v} />
          <PhasePanel v={v} act={act} busy={busy} />
          <Logs v={v} />
        </main>
        <PlayerPeek api={api} v={v} peek={peek} setPeek={setPeek} />
      </div>
    </div>
  );
}

function Header({ v, act, busy }: { v: AdminView; act: Act; busy: boolean }) {
  const origin = useOrigin();
  const joinUrl = `${origin}/angels/play/${v.id}`;
  const [showQr, setShowQr] = useState(false);

  function backup() {
    const blob = new Blob([JSON.stringify(v, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `angels-${v.id}-r${v.round}-${v.phase}-${new Date().toISOString().slice(11, 19).replace(/:/g, "")}.json`;
    a.click();
  }
  function restore() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json";
    input.onchange = async () => {
      const f = input.files?.[0];
      if (!f) return;
      try {
        const state = JSON.parse(await f.text());
        await act({ type: "import", state }, "백업 파일로 현재 게임을 덮어쓸까요?");
      } catch {
        alert("파일을 읽을 수 없습니다.");
      }
    };
    input.click();
  }

  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-stone-200 px-4 py-3">
      <a href="/angels" className="text-sm text-stone-500 underline">
        목록
      </a>
      <h1 className="text-xl font-bold">{v.title}</h1>
      <span className="rounded-lg bg-stone-900 px-3 py-1 font-semibold text-white">
        {v.round > 0 ? `라운드 ${v.round}/${v.rounds}${v.mult > 1 ? ` (${v.mult}배)` : ""} · ` : ""}
        {PHASE_LABEL[v.phase]}
      </span>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <a className={btn} href={`/angels/screen/${v.id}`} target="_blank">
          스크린 페이지 열기
        </a>
        <button className={btn} onClick={() => setShowQr((x) => !x)}>
          입장 QR·링크
        </button>
        <button className={btn} disabled={!v.canUndo || busy} onClick={() => act({ type: "undo" }, "한 단계 되돌릴까요? (계산 결과도 되돌아갑니다)")}>
          한 단계 되돌리기
        </button>
        <button className={btn} onClick={backup}>
          백업 내려받기
        </button>
        <button className={btn} onClick={restore}>
          백업 불러오기
        </button>
        <button className={btn} onClick={() => act({ type: "toggleTest" })}>
          테스트 모드 {v.testMode ? "끄기" : "켜기"}
        </button>
        <button
          className={btn}
          onClick={() => act({ type: "restart" }, "플레이어·역할·접속은 그대로 두고 라운드와 점수를 처음으로 돌릴까요?")}
        >
          처음으로
        </button>
        <button
          className={`${btn} text-red-600`}
          onClick={() => act({ type: "wipe" }, "모든 플레이어·역할·점수·접속 기기 연결을 지웁니다. 계속할까요?")}
        >
          전체 초기화
        </button>
      </div>
      {showQr && (
        <div className="flex w-full items-center gap-4 rounded-lg bg-stone-100 p-3">
          <Qr text={joinUrl} size={140} />
          <div className="text-sm">
            <div className="font-semibold">플레이어 입장 링크</div>
            <div className="font-mono break-all">{joinUrl}</div>
            <div className="mt-1 font-semibold">스크린 링크</div>
            <div className="font-mono break-all">{`${origin}/angels/screen/${v.id}`}</div>
          </div>
        </div>
      )}
    </header>
  );
}

function PlayersPanel({ v, act, onPeek }: { v: AdminView; act: Act; onPeek: (id: string) => void }) {
  const [name, setName] = useState("");
  const name_ = (id: string | null) => v.players.find((p) => p.id === id)?.name ?? "-";
  const lobby = v.phase === "lobby";
  return (
    <aside className="flex flex-col gap-3 rounded-xl border border-stone-200 p-3">
      <div className="flex items-baseline justify-between">
        <h2 className="font-bold">플레이어 {v.players.length}명</h2>
        <span className="text-xs text-stone-500">
          접속 {v.players.filter((p) => p.token).length} · 생존 {v.players.filter((p) => p.alive).length}
        </span>
      </div>
      {lobby && (
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await act({ type: "addPlayer", name })) setName("");
          }}
        >
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="이름 직접 추가 (폰 없는 학생)"
            className="min-w-0 flex-1 rounded-lg border border-stone-300 px-2 py-1 text-sm"
          />
          <button className={btn}>추가</button>
        </form>
      )}
      <ul className="flex flex-col gap-1">
        {v.players.map((p, i) => (
          <li key={p.id} className={`rounded-lg px-2 py-2 text-sm ${p.alive ? "bg-stone-50" : "bg-stone-200 text-stone-500"}`}>
            <div className="flex items-center gap-2">
              <span title={p.token ? "기기 연결됨" : "기기 연결 없음"}>{p.token ? "🟢" : "⚪"}</span>
              <b className="flex-1 truncate">
                {i + 1}. {p.name}
              </b>
              {!lobby && (
                <span className="font-mono">{p.alive ? `${p.score}점` : "탈락"}</span>
              )}
              {p.revived && <span className="rounded bg-purple-100 px-1 text-xs text-purple-800">부활</span>}
              {v.phase === "play" && v.miniView?.open && (
                <span className={`rounded px-1 text-xs ${v.miniSubmitted.includes(p.id) ? "bg-green-100 text-green-800" : "bg-stone-200"}`}>
                  {v.miniSubmitted.includes(p.id) ? "입력" : "미입력"}
                </span>
              )}
              {v.phase === "guess" && (
                <span className={`rounded px-1 text-xs ${v.submittedIds.includes(p.id) ? "bg-green-100 text-green-800" : "bg-stone-200"}`}>
                  {v.submittedIds.includes(p.id) ? "제출" : "미제출"}
                </span>
              )}
            </div>
            <div className="mt-1 flex items-center gap-2 text-xs text-stone-500">
              <span className="flex-1">
                {v.manitto && `마니또 대상 ${name_(p.manitto)} · 마니악 대상 ${name_(p.maniac)}`}
              </span>
              <button className="underline" onClick={() => onPeek(p.id)}>
                보기
              </button>
              {p.token && (
                <button className="underline" onClick={() => act({ type: "unbind", id: p.id }, `${p.name}의 기기 연결을 해제할까요?`)}>
                  해제
                </button>
              )}
              <button
                className="underline"
                onClick={() => {
                  const n = prompt("새 이름", p.name);
                  if (n) void act({ type: "renamePlayer", id: p.id, name: n });
                }}
              >
                이름
              </button>
              {lobby && (
                <button className="text-red-600 underline" onClick={() => act({ type: "removePlayer", id: p.id }, `${p.name}을(를) 삭제할까요?`)}>
                  삭제
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </aside>
  );
}

function PhasePanel({ v, act, busy }: { v: AdminView; act: Act; busy: boolean }) {
  const next = (extra: Record<string, unknown> = {}, confirmText?: string) =>
    act({ type: "next", from: v.phase, ...extra }, confirmText);

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-stone-200 p-4">
      {v.phase === "lobby" && <Lobby v={v} act={act} busy={busy} next={next} />}
      {v.phase === "intro" && (
        <>
          <p>
            스크린에 라운드 {v.round} <b>{v.kindLabel}</b> 규칙이 떠 있습니다. 폰에도 같은 규칙이 보여요.
          </p>
          <ul className="list-disc pl-5 text-sm text-stone-600">
            {v.rules?.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <button className={mainBtn} disabled={busy} onClick={() => next()}>
            게임 시작
          </button>
        </>
      )}
      {v.phase === "play" && <MiniControl v={v} act={act} busy={busy} next={next} />}
      {v.phase === "rank" && <RankInput v={v} busy={busy} next={next} />}
      {v.phase === "guess" && <GuessControl v={v} act={act} busy={busy} next={next} />}
      {v.phase === "preview" && (
        <>
          <p className="font-semibold">아직 스크린과 폰에는 공개되지 않았습니다. 확인 후 공개하세요. 잘못됐으면 위의 [한 단계 되돌리기].</p>
          <ResultTable r={v.pendingView} manitto={v.manitto} />
          <button className={mainBtn} disabled={busy} onClick={() => next({}, "스크린에 결과를 공개할까요?")}>
            스크린에 결과 공개
          </button>
        </>
      )}
      {v.phase === "reveal" && (
        <>
          <p>스크린에 결과가 공개되었습니다. 학생들이 점수를 메모할 시간을 주세요.</p>
          <ResultTable r={v.pendingView} manitto={v.manitto} />
          <button className={mainBtn} disabled={busy} onClick={() => next()}>
            {v.shownResult?.over ? "최종 화면으로" : `라운드 ${v.round + 1} 시작`}
          </button>
        </>
      )}
      {v.phase === "ended" && (
        <>
          <ResultTable r={v.pendingView} manitto={v.manitto} />
          {v.manitto && (
            <button className={mainBtn} disabled={busy} onClick={() => act({ type: "revealEnding" })}>
              {v.endingRevealed ? "관계도 숨기기" : "마니또·마니악 관계도 공개"}
            </button>
          )}
        </>
      )}
    </section>
  );
}

function Lobby({
  v,
  act,
  busy,
  next,
}: {
  v: AdminView;
  act: Act;
  busy: boolean;
  next: (extra?: Record<string, unknown>, c?: string) => Promise<boolean>;
}) {
  const minPlayers = v.manitto ? 3 : 2;
  return (
    <>
      <ConfigPanel c={v.config} act={act} />
      <SlideControl v={v} act={act} />
      <h2 className="font-bold">참가자</h2>
      <p className="text-sm text-stone-600">
        학생들이 스크린 QR로 입장하면 왼쪽에 이름이 뜹니다.
        {v.manitto && (v.config.autoRoles ? " 마니또·마니악 역할은 [게임 시작]을 누를 때 자동으로 배정됩니다." : " 다 입장하면 뽑기 결과(마니또 대상·마니악 대상)를 입력하세요.")}
      </p>
      <div className="flex flex-wrap gap-2">
        {v.manitto && (
          <button className={btn} onClick={() => act({ type: "randomRoles" }, "역할을 무작위로 배정할까요? (지금 입력한 내용은 덮어씁니다)")}>
            역할 무작위 배정
          </button>
        )}
        <button className={btn} onClick={() => act({ type: "addTestPlayers", count: 10 }, "연습용 가상 참가자 10명을 추가할까요? (테스트 모드도 켜집니다)").then((ok) => ok && !v.testMode && act({ type: "toggleTest" }))}>
          연습용 가상 참가자 10명
        </button>
      </div>
      {v.manitto && (
      <table className="text-sm">
        <thead className="text-left text-stone-500">
          <tr>
            <th className="py-1">이름</th>
            <th>마니또 대상 (돕는 사람)</th>
            <th>마니악 대상 (방해하는 사람)</th>
          </tr>
        </thead>
        <tbody>
          {v.players.map((p) => (
            <tr key={p.id} className="border-t border-stone-100">
              <td className="py-1 pr-2 font-semibold">{p.name}</td>
              {(["manitto", "maniac"] as const).map((key) => (
                <td key={key} className="pr-2">
                  <select
                    value={p[key] ?? ""}
                    onChange={(e) => act({ type: "setRole", id: p.id, key, value: e.target.value })}
                    className="w-full rounded border border-stone-300 px-1 py-1"
                  >
                    <option value="">-</option>
                    {v.players
                      .filter((o) => o.id !== p.id)
                      .map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name}
                        </option>
                      ))}
                  </select>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      )}
      {v.rolesErrors.length > 0 ? (
        <ul className="list-disc rounded-lg bg-red-50 py-2 pl-6 text-sm text-red-700">
          {v.rolesErrors.slice(0, 8).map((e) => (
            <li key={e}>{e}</li>
          ))}
          {v.rolesErrors.length > 8 && <li>외 {v.rolesErrors.length - 8}건</li>}
        </ul>
      ) : (
        v.manitto && !v.config.autoRoles && v.players.length >= 3 && <p className="text-sm text-green-700">역할 배정 조건을 모두 만족합니다.</p>
      )}
      <button
        className={mainBtn}
        disabled={busy || v.rolesErrors.length > 0 || v.players.length < minPlayers}
        onClick={() => next({}, `${v.players.length}명으로 게임을 시작할까요? 시작 후에는 이름 추가·구성 변경${v.manitto ? "·역할 변경" : ""}이 안 됩니다.`)}
      >
        게임 시작 (라운드 1)
      </button>
      {v.players.length < minPlayers && <p className="text-sm text-stone-500">{minPlayers}명 이상이어야 시작할 수 있어요.</p>}
    </>
  );
}

function RankInput({
  v,
  busy,
  next,
}: {
  v: AdminView;
  busy: boolean;
  next: (extra?: Record<string, unknown>, c?: string) => Promise<boolean>;
}) {
  const alive = v.players.filter((p) => p.alive);
  const [order, setOrder] = useState<string[]>(() =>
    v.suggestedRanking.length === alive.length ? v.suggestedRanking : [],
  );
  const name = (id: string) => v.players.find((p) => p.id === id)?.name;
  const left = alive.filter((p) => !order.includes(p.id));
  const done = order.length === alive.length;
  return (
    <>
      <p>
        게임 순위를 1등부터 차례로 누르세요. (생존자 {alive.length}명, 공동 순위 없음)
        {v.suggestedRanking.length === alive.length && " 게임 결과로 자동 입력했습니다. 확인만 하세요."}
      </p>
      <div className="flex flex-wrap gap-2">
        {left.map((p) => (
          <button key={p.id} className="rounded-lg bg-stone-100 px-4 py-3 text-lg font-semibold hover:bg-accent-soft" onClick={() => setOrder([...order, p.id])}>
            {p.name}
          </button>
        ))}
      </div>
      <ol className="flex flex-col gap-1">
        {order.map((id, i) => (
          <li key={id} className="flex items-center gap-3 rounded-lg bg-accent-soft px-3 py-2">
            <b className="w-12">{i === order.length - 1 && done ? "꼴찌" : `${i + 1}등`}</b>
            <span className="flex-1">{name(id)}</span>
            <button className="text-sm underline" onClick={() => setOrder(order.filter((x) => x !== id))}>
              빼기
            </button>
          </li>
        ))}
      </ol>
      <div className="flex gap-2">
        <button className={btn} onClick={() => setOrder([])}>
          다시 입력
        </button>
        {v.testMode && (
          <button className={btn} onClick={() => setOrder([...alive.map((p) => p.id)].sort(() => Math.random() - 0.5))}>
            무작위 순위
          </button>
        )}
      </div>
      <button
        className={mainBtn}
        disabled={busy || !done}
        onClick={() =>
          next(
            { ranking: order },
            `이 순위로 점수를 계산하고 ${v.manitto ? "추측 시간을 엽니다" : "결과를 미리 봅니다"}.\n${order.map((id, i) => `${i + 1}. ${name(id)}`).join("\n")}`,
          )
        }
      >
        {v.manitto ? "순위 확정 → 추측 시간 열기" : "순위 확정 → 결과 계산"}
      </button>
    </>
  );
}

function GuessControl({
  v,
  act,
  busy,
  next,
}: {
  v: AdminView;
  act: Act;
  busy: boolean;
  next: (extra?: Record<string, unknown>, c?: string) => Promise<boolean>;
}) {
  const missing = v.players.length - v.submittedIds.length;
  return (
    <>
      <div className="flex items-center gap-4">
        <span className="text-2xl font-bold">
          제출 {v.submittedIds.length} / {v.players.length}
        </span>
        <Countdown deadline={v.guessDeadline} className="font-mono text-2xl font-bold" />
      </div>
      <p className="text-sm text-stone-600">
        타이머는 스크린·폰에 보여 주기만 합니다. 마감은 아래 버튼을 눌러야 됩니다. 폰이 없는 학생은 오른쪽 플레이어 화면에서 대리 입력하세요.
      </p>
      <div className="flex flex-wrap gap-2">
        {[2, 3, 5].map((m) => (
          <button key={m} className={btn} onClick={() => act({ type: "setDeadline", minutes: m })}>
            타이머 {m}분
          </button>
        ))}
        <button className={btn} onClick={() => act({ type: "setDeadline", minutes: 0 })}>
          타이머 끄기
        </button>
        {v.testMode && (
          <button className={btn} onClick={() => act({ type: "randomGuesses" })}>
            미제출자 무작위 추측
          </button>
        )}
      </div>
      <button
        className={mainBtn}
        disabled={busy}
        onClick={() =>
          next({}, `추측을 마감하고 결과를 계산할까요?${missing ? `\n아직 ${missing}명이 제출하지 않았습니다.` : ""}`)
        }
      >
        추측 마감 → 결과 계산
      </button>
    </>
  );
}

function ResultTable({ r, manitto }: { r: AdminView["pendingView"]; manitto: boolean }) {
  if (!r) return null;
  return (
    <div className="flex flex-col gap-2">
      {r.over && (
        <div className="rounded-lg bg-accent p-3 font-bold">
          게임 종료 · {r.winner ? `우승 ${r.winner}${r.prizeSplit ? ` (마니또 ${r.winnerManitto}와 상품 반반)` : ""}` : "우승자 없음"}
        </div>
      )}
      <ol className="grid grid-cols-2 gap-1 text-sm">
        {r.standings.map((s, i) => (
          <li key={s.name} className="flex justify-between rounded bg-stone-100 px-3 py-1">
            <span>
              {i + 1}. {s.name}
            </span>
            <b>{s.score}</b>
          </li>
        ))}
      </ol>
      {manitto && (
        <div className="text-sm">
          탈락: {r.eliminated.join(", ") || "없음"} · 부활: {r.revived.join(", ") || "없음"}
        </div>
      )}
    </div>
  );
}

function Logs({ v }: { v: AdminView }) {
  const [all, setAll] = useState(false);
  const logs = all ? v.logs : v.logs.filter((l) => l.round === v.round);
  return (
    <section className="rounded-xl border border-stone-200 p-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-bold">계산 로그 (비공개)</h2>
        <button className={btn} onClick={() => setAll((x) => !x)}>
          {all ? "이번 라운드만" : "전체 라운드"}
        </button>
      </div>
      <ul className="max-h-[480px] overflow-auto font-mono text-xs leading-relaxed">
        {logs.length === 0 && <li className="text-stone-400">아직 기록이 없습니다.</li>}
        {[...logs].reverse().map((l, i) => (
          <li key={i}>
            <span className="text-stone-400">
              R{l.round}·{l.step}단계
            </span>{" "}
            {l.text}
          </li>
        ))}
      </ul>
    </section>
  );
}

function PlayerPeek({
  api,
  v,
  peek,
  setPeek,
}: {
  api: string;
  v: AdminView;
  peek: string;
  setPeek: (id: string) => void;
}) {
  const { data, refresh } = usePoll<{ version: number; view: PlayerView | null }>(
    peek ? `${api}?view=player&as=${peek}` : null,
  );
  return (
    <aside className="flex flex-col gap-2 rounded-xl border border-stone-200 p-3">
      <h2 className="font-bold">플레이어 화면 (시점 전환·대리 입력)</h2>
      <select value={peek} onChange={(e) => setPeek(e.target.value)} className="rounded-lg border border-stone-300 px-2 py-2">
        <option value="">플레이어 선택</option>
        {v.players.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      {peek && data?.view?.me.id === peek && (
        <div className="rounded-xl border-4 border-stone-800 bg-white">
          <PlayerScreen
            key={peek}
            view={data.view}
            onGuess={async (g, round) => {
              const r = await post(api, { type: "guess", as: peek, guess: g, round });
              void refresh();
              return r.error ?? null;
            }}
            onMini={async (input, step, stage) => {
              const r = await post(api, { type: "mini", as: peek, input, step, stage });
              void refresh();
              return r.error ?? null;
            }}
          />
        </div>
      )}
    </aside>
  );
}

const KINDS: [string, string][] = [
  ["stopwatch", "스톱워치"],
  ["puzzle", "아파트 단서 거래전"],
  ["zones", "풍요와 기근"],
  ["dilemma", "죄수의 딜레마"],
  ["scale", "신의 저울"],
  ["hilo", "하이로우 코인 베팅"],
];

function MiniControl({
  v,
  act,
  busy,
  next,
}: {
  v: AdminView;
  act: Act;
  busy: boolean;
  next: (extra?: Record<string, unknown>, c?: string) => Promise<boolean>;
}) {
  const m = v.miniView;
  const [sec, setSec] = useState("");
  if (!m)
    return (
      <button className={mainBtn} disabled={busy} onClick={() => next()}>
        게임 끝 → 순위 입력
      </button>
    );
  const fresh = m.step === 0 && !m.open && !m.last;
  const missing = m.total - m.submitted;
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={m.kind}
          disabled={!fresh}
          onChange={(e) => act({ type: "miniKind", kind: e.target.value })}
          className="rounded-lg border border-stone-300 px-2 py-2 text-lg font-bold"
        >
          {KINDS.map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
        <span className="text-lg">
          {m.stage === "team" ? "팀 고르기 단계" : `${m.step}판 ${m.open ? "입력 중" : m.step ? "마감됨" : "시작 전"}`}
        </span>
        {m.open && (
          <span className="text-2xl font-bold">
            입력 {m.submitted} / {m.total}
          </span>
        )}
        {m.kind === "puzzle" && <span className="text-lg">정답 제출 {m.answered}명 (8개 단서, 4판 권장)</span>}
      </div>
      {m.kind === "stopwatch" && !m.open && (
        <div className="flex items-center gap-2 text-sm">
          목표 {(m.target / 1000).toFixed(2)}초 →
          <input
            value={sec}
            onChange={(e) => setSec(e.target.value)}
            placeholder="예: 7.77"
            className="w-24 rounded border border-stone-300 px-2 py-1"
          />
          <button className={btn} onClick={() => act({ type: "miniTarget", seconds: Number(sec) })}>
            목표 바꾸기
          </button>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {m.open ? (
          <button
            className={mainBtn}
            disabled={busy}
            onClick={() =>
              act({ type: "miniClose" }, `입력을 마감하고 결과를 스크린에 보여 줄까요?${missing ? `\n아직 ${missing}명이 입력하지 않았습니다.` : ""}`)
            }
          >
            입력 마감 → 결과 보기
          </button>
        ) : (
          <button className={mainBtn} disabled={busy} onClick={() => act({ type: "miniOpen" })}>
            {m.stage === "team" ? "팀 선택 입력 열기" : `${m.step + 1}판 입력 열기`}
          </button>
        )}
        {m.open && v.testMode && (
          <button className={btn} onClick={() => act({ type: "miniRandom" })}>
            미입력자 무작위 입력
          </button>
        )}
        {m.kind === "puzzle" && m.step > 0 && !m.open && !m.revealed && (
          <button className={btn} onClick={() => act({ type: "miniReveal" }, "정답과 순위를 스크린에 공개할까요? 공개 후에는 정답을 낼 수 없습니다.")}>
            정답·순위 공개
          </button>
        )}
        {!fresh && (
          <button className={btn} onClick={() => act({ type: "miniReset" }, "이 게임의 점수를 모두 지우고 처음부터 할까요?")}>
            게임 처음부터
          </button>
        )}
      </div>
      <MiniResult last={m.last} />
      {v.miniScores.length > 0 && m.last && (
        <div>
          <div className="mb-1 text-sm font-bold">
            현재 {m.scoreLabel} 순위 (이대로 게임 순위가 자동 입력됩니다)
          </div>
          <ol className="grid grid-cols-2 gap-1 text-sm">
            {v.miniScores.map((s, i) => (
              <li key={s.id} className="flex justify-between rounded bg-stone-100 px-3 py-1">
                <span>
                  {i + 1}. {s.name}
                </span>
                <b>
                  {m.kind === "stopwatch" ? `${(s.score / 1000).toFixed(3)}초` : m.kind === "puzzle" ? (s.score < 0 ? "미제출" : `${s.score}/6`) : s.score}
                </b>
              </li>
            ))}
          </ol>
        </div>
      )}
      <button
        className={`${mainBtn} bg-stone-900 text-white`}
        disabled={busy || m.open}
        onClick={() => next({}, "게임을 끝내고 순위 입력으로 넘어갈까요?")}
      >
        게임 끝 → 순위 입력
      </button>
    </>
  );
}

// ---------- 게임 구성 (입장 단계에서만) ----------

function ConfigPanel({ c, act }: { c: Config; act: Act }) {
  const set = (patch: Partial<Config>) => act({ type: "setConfig", config: patch });
  const setKind = (i: number, k: Kind) => set({ kinds: c.kinds.map((x, j) => (j === i ? k : x)) });
  const choice = (on: boolean) => `rounded-lg border-2 px-4 py-3 text-left ${on ? "border-stone-900 bg-accent-soft" : "border-stone-200"}`;
  return (
    <div className="flex flex-col gap-4 rounded-xl bg-stone-50 p-4">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-bold">게임 구성</h2>
        <span className="text-sm text-stone-500">예상 약 {estimateMinutes(c)}분 (설명 포함)</span>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <button className={choice(!c.manitto)} onClick={() => set({ manitto: false })}>
          <b>기본 버전</b>
          <div className="text-sm text-stone-600">미니게임 순위 점수만 모아서 1위가 우승</div>
        </button>
        <button className={choice(c.manitto)} onClick={() => set({ manitto: true })}>
          <b>마니또·마니악 버전</b>
          <div className="text-sm text-stone-600">몰래 돕고 방해하는 역할 + 추측·탈락·부활 (3명 이상)</div>
        </button>
      </div>

      <div>
        <div className="mb-1 flex flex-wrap items-center gap-2 text-sm">
          <b>라운드별 미니게임</b>
          <span className="text-stone-500">추천:</span>
          {PRESETS.map((p) => (
            <button key={p.label} className={btn} onClick={() => set({ kinds: p.kinds, lastMult: p.lastMult })}>
              {p.label}
            </button>
          ))}
        </div>
        <ol className="flex flex-col gap-1">
          {c.kinds.map((k, i) => (
            <li key={i} className="flex items-center gap-2">
              <span className="w-20 text-sm font-semibold">라운드 {i + 1}</span>
              <select value={k} onChange={(e) => setKind(i, e.target.value as Kind)} className="flex-1 rounded-lg border border-stone-300 bg-white px-2 py-1.5">
                {KIND_IDS.map((x) => (
                  <option key={x} value={x}>
                    {KIND_LABEL[x]}
                  </option>
                ))}
              </select>
              {i === c.kinds.length - 1 && c.lastMult > 1 && <span className="text-sm font-bold text-red-600">{c.lastMult}배</span>}
            </li>
          ))}
        </ol>
        <div className="mt-2 flex gap-2">
          <button className={btn} disabled={c.kinds.length >= MAX_ROUNDS} onClick={() => set({ kinds: [...c.kinds, "stopwatch"] })}>
            라운드 추가
          </button>
          <button className={btn} disabled={c.kinds.length <= MIN_ROUNDS} onClick={() => set({ kinds: c.kinds.slice(0, -1) })}>
            마지막 라운드 빼기
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <label className="flex items-center gap-2">
          마지막 라운드 점수
          <select value={c.lastMult} onChange={(e) => set({ lastMult: Number(e.target.value) })} className="rounded border border-stone-300 bg-white px-2 py-1">
            {[1, 2, 3].map((n) => (
              <option key={n} value={n}>
                {n}배
              </option>
            ))}
          </select>
        </label>
        {c.kinds.includes("stopwatch") && (
          <label className="flex items-center gap-2">
            스톱워치 목표
            <input
              key={c.stopwatchSec}
              defaultValue={c.stopwatchSec}
              onBlur={(e) => Number(e.target.value) !== c.stopwatchSec && set({ stopwatchSec: Number(e.target.value) })}
              className="w-20 rounded border border-stone-300 bg-white px-2 py-1"
            />
            초
          </label>
        )}
        {c.manitto && (
          <>
            <label className="flex items-center gap-2">
              추측 시간
              <select value={c.guessMinutes} onChange={(e) => set({ guessMinutes: Number(e.target.value) })} className="rounded border border-stone-300 bg-white px-2 py-1">
                {[0, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n ? `${n}분` : "타이머 없음"}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2">
              역할 배정
              <select value={c.autoRoles ? "auto" : "manual"} onChange={(e) => set({ autoRoles: e.target.value === "auto" })} className="rounded border border-stone-300 bg-white px-2 py-1">
                <option value="auto">시작할 때 자동 랜덤</option>
                <option value="manual">진행자가 직접 (종이 뽑기 등)</option>
              </select>
            </label>
          </>
        )}
      </div>
    </div>
  );
}

function SlideControl({ v, act }: { v: AdminView; act: Act }) {
  const i = v.slide;
  const total = v.slides.length;
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-stone-200 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <b>룰 설명 슬라이드</b>
        <span className="text-sm text-stone-500">스크린에 규칙을 띄워 설명하세요. 라운드마다 미니게임 규칙은 자동으로 나와요.</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {i == null ? (
          <button className={btn} onClick={() => act({ type: "slide", index: 0 })}>
            스크린에 슬라이드 띄우기
          </button>
        ) : (
          <>
            <button className={btn} disabled={i === 0} onClick={() => act({ type: "slide", index: i - 1 })}>
              ◀ 이전
            </button>
            <span className="text-sm font-semibold">
              {i + 1} / {total} · {v.slides[i]?.title}
            </span>
            <button className={btn} disabled={i >= total - 1} onClick={() => act({ type: "slide", index: i + 1 })}>
              다음 ▶
            </button>
            <button className={btn} onClick={() => act({ type: "slide", index: null })}>
              닫고 QR 화면으로
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ---------- 지금 할 일 ----------

const STEPS_HINT: Record<Kind, string> = {
  stopwatch: "보통 3판",
  puzzle: "단서 4판 정도 열고, 정답이 모이면 [정답·순위 공개]",
  zones: "보통 3판",
  dilemma: "보통 3판 (판마다 팀 고르기 → 협력/배신)",
  scale: "보통 3판",
  hilo: "보통 5판",
};

function guide(v: AdminView): { todo: string; say?: string } {
  const m = v.miniView;
  switch (v.phase) {
    case "lobby":
      return {
        todo: "① 아래에서 게임 구성을 고르세요. ② [스크린 페이지 열기]를 프로젝터에 띄우면 QR이 나와요. ③ 다 들어오면 [룰 설명 슬라이드]로 규칙을 설명하고 [게임 시작]. 처음이면 [연습용 가상 참가자]로 혼자 끝까지 눌러 보세요.",
        say: "화면의 QR을 찍고 자기 이름으로 들어와 주세요. 한 번 들어온 폰으로만 다시 들어올 수 있어요!",
      };
    case "intro":
      return {
        todo: `스크린에 라운드 ${v.round} ${v.kindLabel} 규칙이 떠 있어요. 읽어 준 뒤 [게임 시작].`,
        say: `이번 라운드는 ${v.kindLabel}! 앞 화면 규칙을 같이 읽어 볼게요.${v.mult > 1 ? ` 이번 라운드는 점수가 ${v.mult}배예요!` : ""}`,
      };
    case "play":
      if (!m) return { todo: "[게임 끝 → 순위 입력]을 누르세요." };
      if (m.open) return { todo: `학생들이 폰으로 입력하고 있어요 (${m.submitted}/${m.total}). 다 들어오면 [입력 마감 → 결과 보기].`, say: "폰에서 입력해 주세요! 곧 마감합니다." };
      if (!m.step && !m.last) return { todo: `[${m.stage === "team" ? "팀 선택" : "1판"} 입력 열기]를 누르면 폰에 입력 화면이 떠요. ${STEPS_HINT[m.kind]}.` };
      return { todo: `결과가 스크린에 떴어요. 더 하려면 다음 판 입력을 열고, 충분하면 [게임 끝 → 순위 입력]. (${STEPS_HINT[m.kind]})` };
    case "rank":
      return { todo: "미니게임 결과로 순위가 자동으로 들어가 있어요. 확인하고 [순위 확정]." };
    case "guess":
      return {
        todo: "학생들이 폰으로 추측을 내는 시간이에요 (안 내도 돼요). 다 내거나 시간이 끝나면 [추측 마감 → 결과 계산].",
        say: "한 사람을 골라 그 사람의 마니또 대상과 마니악 대상을 둘 다 맞히면 탈락시킬 수 있어요!",
      };
    case "preview":
      return { todo: "결과가 계산됐어요. 스크린에는 아직 안 보여요. 확인하고 [스크린에 결과 공개].", say: "두구두구… 이번 라운드 결과입니다!" };
    case "reveal":
      return {
        todo: v.shownResult?.over ? "마지막 결과예요. [최종 화면으로]를 누르고 우승자를 발표하세요." : `결과를 읽어 주고${v.manitto ? " (탈락·부활자 발표)" : ""} [라운드 ${v.round + 1} 시작].`,
        say: "자기 점수를 확인하세요!",
      };
    case "ended":
      return {
        todo: v.manitto ? "우승자를 발표한 뒤 [마니또·마니악 관계도 공개]로 누가 누구를 도왔는지 보여 주세요." : "우승자를 발표하고 마무리하세요. 수고하셨어요!",
      };
  }
}

function Guide({ v }: { v: AdminView }) {
  const g = guide(v);
  return (
    <section className="rounded-xl border-2 border-accent bg-accent-soft p-4">
      <div className="text-sm font-bold">지금 할 일</div>
      <p className="mt-1">{g.todo}</p>
      {g.say && <p className="mt-2 text-sm text-stone-600">💬 멘트 예시: “{g.say}”</p>}
    </section>
  );
}
