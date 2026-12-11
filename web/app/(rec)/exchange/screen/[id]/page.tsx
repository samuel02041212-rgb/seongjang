"use client";

import { use } from "react";

import type { ScreenView } from "@/app/(rec)/_lib/exchange/game";

import { OfflineBar, Qr, TestBadge, useOrigin, usePoll } from "../../../angels/shared";
import { Badges, Clock, Spark, signed, tone, won } from "../../shared";

export default function ScreenPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error, failing } = usePoll<{ version: number; view: ScreenView }>(`/api/exchange/games/${id}?view=screen`);
  const origin = useOrigin();
  const joinUrl = origin ? `${origin}/exchange/play/${id}` : "";
  const v = data?.view;

  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-auto bg-stone-950 text-white">
      <OfflineBar show={failing} />
      {error && <p className="m-auto text-3xl">{error}</p>}
      {v && (v.phase === "lobby" ? <Lobby v={v} joinUrl={joinUrl} /> : <Board v={v} joinUrl={joinUrl} />)}
      {v && <TestBadge on={v.testMode} />}
    </div>
  );
}

function Lobby({ v, joinUrl }: { v: ScreenView; joinUrl: string }) {
  return (
    <div className="m-auto flex flex-col items-center gap-6 p-10 text-center">
      <h1 className="text-7xl font-black">{v.title}</h1>
      <p className="text-3xl text-stone-300">시드머니 1,000만 원 · {v.totalDays}거래일 · 수익률 1위를 노려라</p>
      <Qr text={joinUrl} size={320} />
      <p className="font-mono text-xl text-stone-400">{joinUrl}</p>
      <div className="flex max-w-5xl flex-wrap justify-center gap-3">
        {v.joined.map((p) => (
          <span key={p.name} className={`rounded-full px-4 py-2 text-2xl ${p.connected ? "bg-accent text-black" : "bg-stone-700 text-stone-300"}`}>
            {p.name}
          </span>
        ))}
      </div>
      <p className="text-xl text-stone-400">입장 {v.joined.filter((p) => p.connected).length}명</p>
    </div>
  );
}

function Board({ v, joinUrl }: { v: ScreenView; joinUrl: string }) {
  const done = v.phase === "closed" || v.phase === "ended";
  return (
    <div className="flex min-h-full flex-col gap-4 p-6">
      <header className="flex items-center gap-6">
        <h1 className="text-4xl font-black">{v.title}</h1>
        <span className="text-3xl text-stone-300">
          {v.day}/{v.totalDays}일차
        </span>
        <span className={`rounded-xl px-4 py-1 text-3xl font-bold ${v.phase === "open" ? "bg-red-600" : "bg-stone-700"}`}>
          {v.phase === "open" ? "장중" : v.phaseLabel}
        </span>
        <Clock closesAt={v.closesAt} serverNow={v.serverNow} className="ml-auto font-mono text-6xl font-black text-accent" />
        {v.phase === "pre" && (
          <div className="ml-auto flex items-center gap-3 text-lg text-stone-400">
            <Qr text={joinUrl} size={90} /> 재입장
          </div>
        )}
      </header>

      {v.phase === "pre" && (
        <section className="rounded-2xl bg-stone-900 p-6">
          <div className="mb-3 text-2xl font-bold text-accent">📰 오늘의 뉴스 · 정보 상점 오픈</div>
          <ul className="space-y-3 text-4xl font-bold">
            {v.news.map((n) => (
              <li key={n}>· {n}</li>
            ))}
          </ul>
        </section>
      )}

      {v.phase === "ended" ? (
        <Final v={v} />
      ) : (
        <div className={`grid flex-1 gap-4 ${done ? "grid-cols-[minmax(0,1fr)_420px]" : "grid-cols-[minmax(0,1fr)]"}`}>
          <Tiles v={v} />
          {done && (
            <aside className="flex flex-col gap-4">
              <div className="rounded-2xl bg-stone-900 p-5">
                <div className="mb-2 text-2xl font-bold text-accent">수익률 TOP 5</div>
                <Ranks rows={v.top ?? []} />
              </div>
              {v.recap && <p className="rounded-2xl bg-stone-900 p-5 text-2xl leading-relaxed">{v.recap}</p>}
            </aside>
          )}
        </div>
      )}

      {v.phase === "open" && v.flashes[0] && (
        <div className="animate-pulse rounded-xl bg-red-700 px-6 py-3 text-4xl font-black">{v.flashes[0]}</div>
      )}
    </div>
  );
}

function Tiles({ v }: { v: ScreenView }) {
  const stocks = v.phase === "closed" ? [...v.stocks].sort((a, b) => b.pct - a.pct) : v.stocks;
  return (
    <div className="grid grid-cols-2 gap-3 self-start [&>*]:min-w-0">
      {stocks.map((s) => (
        <div key={s.id} className="flex items-center gap-4 rounded-xl bg-stone-900 px-5 py-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 truncate text-3xl font-bold">
              {s.name} <Badges s={s} />
            </div>
            <div className="text-lg text-stone-400">{s.sector}</div>
          </div>
          <Spark data={s.chart} prev={s.prev} className="h-14 w-32 text-stone-500" />
          <div className="w-48 text-right">
            <div className={`text-3xl font-black ${tone(s.pct, true)}`}>{won(s.price)}</div>
            <div className={`text-2xl font-bold ${tone(s.pct, true)}`}>
              {s.pct > 0 ? "▲" : s.pct < 0 ? "▼" : ""} {signed(s.pct)}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function Ranks({ rows, big }: { rows: NonNullable<ScreenView["top"]>; big?: boolean }) {
  return (
    <ol className={`flex flex-col gap-2 ${big ? "text-4xl" : "text-2xl"}`}>
      {rows.map((r, i) => (
        <li key={r.id} className="flex items-center justify-between rounded-lg bg-stone-800 px-4 py-2">
          <span>
            <b className="mr-3 inline-block w-10 text-accent">{i + 1}</b>
            {r.name}
          </span>
          <span className={`font-bold ${tone(r.pct, true)}`}>{signed(r.pct)}</span>
        </li>
      ))}
    </ol>
  );
}

function Final({ v }: { v: ScreenView }) {
  const top = v.top ?? [];
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      {top[0] && (
        <div className="rounded-2xl bg-accent p-6 text-center text-black">
          <div className="text-3xl font-bold">최종 수익률 1위</div>
          <div className="text-8xl font-black">{top[0].name}</div>
          <div className="mt-2 text-3xl">
            {won(top[0].total)}원 ({signed(top[0].pct)})
          </div>
        </div>
      )}
      <Ranks rows={top} big />
      {v.recap && <p className="text-center text-2xl text-stone-300">{v.recap}</p>}
    </div>
  );
}
