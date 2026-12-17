"use client";

import { use } from "react";

import type { ScreenView } from "@/app/(rec)/_lib/angels/game";

import { Countdown, MiniResult, OfflineBar, Qr, TestBadge, useOrigin, usePoll } from "../../shared";

export default function ScreenPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error, failing } = usePoll<{ version: number; view: ScreenView }>(
    `/api/angels/games/${id}?view=screen`,
  );
  const origin = useOrigin();
  const joinUrl = origin ? `${origin}/angels/play/${id}` : "";

  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-auto bg-stone-950 text-white">
      <OfflineBar show={failing} />
      {error && <p className="m-auto text-3xl">{error}</p>}
      {data && <Body v={data.view} joinUrl={joinUrl} />}
      {data && <TestBadge on={data.view.testMode} />}
    </div>
  );
}

function Big({ children }: { children: React.ReactNode }) {
  return <div className="m-auto flex flex-col items-center gap-6 p-10 text-center">{children}</div>;
}

function RoundTitle({ v }: { v: ScreenView }) {
  return (
    <div className="flex items-center gap-4">
      <span className="text-6xl font-black">
        라운드 {v.round}
        <span className="text-4xl text-stone-400"> / {v.rounds}</span>
      </span>
      {v.mult > 1 && <span className="rounded-xl bg-red-600 px-4 py-2 text-4xl font-black">점수 {v.mult}배</span>}
    </div>
  );
}

function Rules({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="flex w-full max-w-5xl flex-col gap-5 text-left">
      <h2 className="text-center text-6xl font-black text-accent">{title}</h2>
      <ul className="flex flex-col gap-4 text-4xl leading-snug">
        {lines.map((t) => (
          <li key={t} className="rounded-2xl bg-stone-800 px-6 py-4">
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Body({ v, joinUrl }: { v: ScreenView; joinUrl: string }) {
  switch (v.phase) {
    case "lobby":
      if (v.slide)
        return (
          <Big>
            <Rules title={v.slide.title} lines={v.slide.lines} />
            <p className="text-2xl text-stone-500">
              {v.slide.index + 1} / {v.slide.total}
            </p>
          </Big>
        );
      return (
        <Big>
          <h1 className="text-6xl font-black">{v.title}</h1>
          <Qr text={joinUrl} size={320} />
          <p className="text-2xl text-stone-300">QR을 찍고 내 이름(코드)으로 입장하세요</p>
          <p className="font-mono text-xl text-stone-400">{joinUrl}</p>
          <div className="flex max-w-5xl flex-wrap justify-center gap-3">
            {v.joined.map((p) => (
              <span
                key={p.name}
                className={`rounded-full px-4 py-2 text-2xl ${p.connected ? "bg-accent text-black" : "bg-stone-700 text-stone-300"}`}
              >
                {p.name}
              </span>
            ))}
          </div>
          <p className="text-xl text-stone-400">입장 {v.joined.filter((p) => p.connected).length}명</p>
        </Big>
      );
    case "intro":
      return (
        <Big>
          <RoundTitle v={v} />
          {v.rules && v.kindLabel ? <Rules title={v.kindLabel} lines={v.rules} /> : <p className="text-4xl text-stone-300">게임 설명</p>}
          <div className="mt-6 flex items-center gap-4 text-xl text-stone-400">
            <Qr text={joinUrl} size={120} />
            재접속은 처음 연 브라우저로
          </div>
        </Big>
      );
    case "play": {
      const m = v.mini;
      if (!m || (m.step === 0 && !m.open && !m.last))
        return (
          <Big>
            <RoundTitle v={v} />
            <p className="text-5xl font-black text-accent">{m?.label ?? "게임 진행 중"}</p>
          </Big>
        );
      return (
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-6 p-8">
          <div className="flex items-baseline gap-4">
            <span className="text-5xl font-black text-accent">{m.label}</span>
            <span className="text-3xl text-stone-300">{m.stage === "team" ? "팀 고르기" : `${m.step}판`}</span>
          </div>
          {m.open ? (
            <>
              {m.kind === "stopwatch" && <div className="text-8xl font-black">목표 {(m.target / 1000).toFixed(2)}초</div>}
              {m.kind === "hilo" && (
                <div className="text-center">
                  <div className="text-3xl text-stone-300">지금 숫자</div>
                  <div className="text-[10rem] leading-none font-black">{m.number}</div>
                </div>
              )}
              {m.kind === "puzzle" ? (
                <>
                  <p className="max-w-4xl text-center text-3xl leading-relaxed">
                    1~6층 아파트에 A~F 여섯 명이 한 층에 한 명씩 삽니다. 단서는 판마다 하나씩!
                  </p>
                  <p className="text-5xl font-bold">폰에서 단서를 하나 여세요</p>
                  <p className="text-4xl text-stone-300">
                    단서 연 사람 {m.submitted} / {m.total}명 · 정답 제출 {m.answered}명
                  </p>
                </>
              ) : (
                <>
                  <p className="text-5xl font-bold">폰에서 입력하세요</p>
                  <p className="text-4xl text-stone-300">
                    입력 {m.submitted} / {m.total}명
                  </p>
                </>
              )}
            </>
          ) : (
            <MiniResult last={m.last} big />
          )}
          {m.board && (
            <div className="w-full">
              <div className="mb-2 text-2xl text-stone-400">현재 {m.scoreLabel}</div>
              <div className="flex flex-wrap gap-2 text-2xl">
                {m.board.map((b) => (
                  <span key={b.name} className="rounded-lg bg-stone-800 px-4 py-2">
                    {b.name} <b className="text-accent">{b.score}</b>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }
    case "rank":
    case "preview":
      return (
        <Big>
          <RoundTitle v={v} />
          <p className="text-4xl text-stone-300">결과 집계 중…</p>
        </Big>
      );
    case "guess":
      return (
        <Big>
          <RoundTitle v={v} />
          <p className="text-5xl font-bold">추측 시간</p>
          <Countdown deadline={v.deadline} className="font-mono text-9xl font-black text-accent" />
          <p className="text-4xl text-stone-300">
            제출 {v.submitted} / {v.total}명
          </p>
          <p className="text-2xl text-stone-400">폰에서 추측을 제출하세요 (안 내도 됩니다)</p>
        </Big>
      );
    case "reveal":
    case "ended":
      return <Result v={v} />;
  }
}

function Result({ v }: { v: ScreenView }) {
  const r = v.result;
  if (!r) return null;
  const showWinner = v.phase === "ended" || r.over;
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-8">
      {showWinner && (
        <div className="rounded-2xl bg-accent p-6 text-center text-black">
          {r.winner ? (
            <>
              <div className="text-3xl font-bold">최종 우승</div>
              <div className="text-7xl font-black">{r.winner}</div>
              {v.manitto && (
                <div className="mt-2 text-2xl">
                  {r.prizeSplit ? `마니또 ${r.winnerManitto} 생존 → 상품을 반씩 나눕니다` : "우승자의 마니또는 탈락 상태입니다"}
                </div>
              )}
            </>
          ) : (
            <div className="text-5xl font-black">생존자 0명, 우승자 없음</div>
          )}
        </div>
      )}
      {v.phase === "ended" && v.ending ? (
        <Ending rows={v.ending} />
      ) : (
        <>
          <div className="text-center text-5xl font-black">라운드 {r.round} 결과</div>
          <div className="flex gap-6">
            <ol className="grid flex-1 grid-cols-1 gap-2 text-3xl md:grid-cols-2">
              {r.standings.map((s, i) => (
                <li key={s.name} className="flex justify-between rounded-xl bg-stone-800 px-6 py-3">
                  <span>
                    <b className="mr-4 inline-block w-12 text-accent">{i + 1}</b>
                    {s.name}
                  </span>
                  <b>{s.score}</b>
                </li>
              ))}
            </ol>
          </div>
          {v.manitto && <div className="flex flex-wrap gap-6 text-3xl">
            <div className="flex-1 rounded-xl bg-stone-800 p-4">
              <div className="mb-2 text-xl text-stone-400">이번 라운드 탈락</div>
              {r.eliminated.length ? r.eliminated.join(", ") : "없음"}
            </div>
            <div className="flex-1 rounded-xl bg-stone-800 p-4">
              <div className="mb-2 text-xl text-stone-400">이번 라운드 부활</div>
              {r.revived.length ? r.revived.join(", ") : "없음"}
            </div>
          </div>}
          {!r.over && <p className="text-center text-2xl text-stone-400">내 점수를 메모지에 적어 두세요</p>}
        </>
      )}
    </div>
  );
}

function Ending({ rows }: { rows: NonNullable<ScreenView["ending"]> }) {
  return (
    <div>
      <div className="mb-4 text-center text-5xl font-black">마니또 · 마니악 공개</div>
      <table className="w-full text-3xl">
        <thead className="text-xl text-stone-400">
          <tr>
            <th className="p-2 text-left">이름</th>
            <th className="p-2 text-left">마니또 대상 (도운 사람)</th>
            <th className="p-2 text-left">마니악 대상 (방해한 사람)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name} className="border-t border-stone-700">
              <td className="p-2 font-bold">{r.name}</td>
              <td className="p-2">{r.manitto}</td>
              <td className="p-2">{r.maniac}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
