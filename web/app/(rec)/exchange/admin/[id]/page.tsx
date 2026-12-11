"use client";

import { use, useState } from "react";

import type { AdminView, PlayerView } from "@/app/(rec)/_lib/exchange/game";

import { OfflineBar, Qr, TestBadge, post, useOrigin, usePoll } from "../../../angels/shared";
import { Badges, Clock, PlayerApp, signed, tone, won } from "../../shared";

type Resp = { version: number; view: AdminView };
type Act = (body: Record<string, unknown>, confirmText?: string) => Promise<boolean>;

const btn = "rounded-lg border border-stone-300 px-3 py-1.5 text-sm hover:bg-stone-100 disabled:opacity-40";
const mainBtn = "rounded-lg bg-accent px-5 py-3 text-lg font-bold text-accent-foreground disabled:opacity-40";
const input = "rounded-lg border border-stone-300 px-2 py-1 text-sm";

export default function AdminPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const api = `/api/exchange/games/${id}`;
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
      <p className="fixed inset-0 z-40 bg-white p-8">
        {error} <a className="underline" href="/exchange">관리자 로그인</a>
      </p>
    );
  if (!data) return <p className="fixed inset-0 z-40 bg-white p-8 text-stone-500">불러오는 중…</p>;
  const v = data.view;

  return (
    <div className="fixed inset-0 z-40 overflow-auto bg-white text-stone-900">
      <OfflineBar show={failing} />
      <TestBadge on={v.testMode} />
      <Header id={id} api={api} v={v} act={act} busy={busy} />
      <div className="grid gap-4 p-4 xl:grid-cols-[1fr_400px]">
        <main className="flex min-w-0 flex-col gap-4">
          <Phase v={v} act={act} busy={busy} />
          {v.phase === "open" && <BreakingForm v={v} act={act} />}
          <Players v={v} act={act} onPeek={setPeek} />
          <Trades v={v} />
          {v.phase === "lobby" && <ScenarioEditor v={v} act={act} />}
        </main>
        <aside className="flex flex-col gap-4">
          <MarketTable v={v} />
          <Peek api={api} v={v} peek={peek} setPeek={setPeek} />
        </aside>
      </div>
    </div>
  );
}

function Header({ id, api, v, act, busy }: { id: string; api: string; v: AdminView; act: Act; busy: boolean }) {
  const origin = useOrigin();
  const joinUrl = `${origin}/exchange/play/${id}`;
  const [showQr, setShowQr] = useState(false);

  async function backup() {
    const state = await fetch(`${api}?view=backup`, { cache: "no-store" }).then((r) => r.json());
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `exchange-${id}-d${v.day}-${v.phase}-${new Date().toISOString().slice(11, 19).replace(/:/g, "")}.json`;
    a.click();
  }
  function restore() {
    const el = document.createElement("input");
    el.type = "file";
    el.accept = "application/json";
    el.onchange = async () => {
      const f = el.files?.[0];
      if (!f) return;
      try {
        await act({ type: "import", state: JSON.parse(await f.text()) }, "백업 파일로 현재 게임을 덮어쓸까요?");
      } catch {
        alert("파일을 읽을 수 없습니다.");
      }
    };
    el.click();
  }

  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-stone-200 px-4 py-3">
      <a href="/exchange" className="text-sm text-stone-500 underline">
        목록
      </a>
      <h1 className="text-xl font-bold">{v.title}</h1>
      <span className="rounded-lg bg-stone-900 px-3 py-1 font-semibold text-white">
        {v.day > 0 ? `${v.day}/${v.totalDays}일차 · ` : ""}
        {v.phaseLabel}
      </span>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <a className={btn} href={`/exchange/screen/${id}`} target="_blank">
          스크린 페이지 열기
        </a>
        <button className={btn} onClick={() => setShowQr((x) => !x)}>
          입장 QR·링크
        </button>
        <button className={btn} disabled={!v.canUndo || busy} onClick={() => act({ type: "undo" }, "한 단계 되돌릴까요? (그 뒤의 주문도 되돌아갑니다)")}>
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
        <button className={`${btn} text-red-600`} onClick={() => act({ type: "restart" }, "플레이어와 접속은 그대로 두고 자산·정보·시세를 처음으로 돌릴까요?")}>
          처음으로
        </button>
      </div>
      {showQr && (
        <div className="flex w-full items-center gap-4 rounded-lg bg-stone-100 p-3">
          <Qr text={joinUrl} size={140} />
          <div className="text-sm">
            <div className="font-semibold">플레이어 입장 링크</div>
            <div className="font-mono break-all">{joinUrl}</div>
            <div className="mt-1 font-semibold">스크린 링크</div>
            <div className="font-mono break-all">{`${origin}/exchange/screen/${id}`}</div>
          </div>
        </div>
      )}
    </header>
  );
}

function Phase({ v, act, busy }: { v: AdminView; act: Act; busy: boolean }) {
  const [sec, setSec] = useState(String(v.marketSec));
  const last = v.day >= v.totalDays;
  const label = {
    lobby: "1일차 시작 (뉴스 공개 · 상점 오픈)",
    pre: `${v.day}일차 장 열기`,
    open: `${v.day}일차 장 마감 · 결과 공개`,
    closed: last ? "게임 종료 · 최종 순위" : `${v.day + 1}일차로 (뉴스 공개)`,
    ended: "게임이 끝났습니다",
  }[v.phase];
  return (
    <section className="flex flex-col gap-3 rounded-xl border border-stone-200 p-4">
      <div className="flex flex-wrap items-center gap-4">
        <button
          className={mainBtn}
          disabled={busy || v.phase === "ended"}
          onClick={() =>
            act(
              { type: "next", from: v.phase },
              v.phase === "open" && v.tradable ? "아직 장 시간이 남았습니다. 지금 마감할까요? (종가는 시나리오대로 정해집니다)" : undefined,
            )
          }
        >
          {label}
        </button>
        {v.phase === "open" && (
          <span className="text-lg">
            남은 시간 <Clock closesAt={v.closesAt} serverNow={v.serverNow} className="font-mono text-2xl font-black" />
          </span>
        )}
        <span className="ml-auto flex items-center gap-2 text-sm">
          장 시간
          <input value={sec} onChange={(e) => setSec(e.target.value)} className={`${input} w-20`} disabled={v.phase === "open"} />초
          <button className={btn} disabled={v.phase === "open"} onClick={() => act({ type: "marketSec", sec: Number(sec) })}>
            적용
          </button>
        </span>
      </div>
      {v.news.length > 0 && (
        <div className="text-sm">
          <b>오늘 뉴스:</b> {v.news.join(" / ")}
        </div>
      )}
      {v.recap && (
        <div className="text-sm">
          <b>마감 해설:</b> {v.recap}
        </div>
      )}
      {v.flashes.length > 0 && (
        <div className="text-sm text-red-700">
          <b>나온 속보:</b> {v.flashes.join(" / ")}
        </div>
      )}
    </section>
  );
}

function BreakingForm({ v, act }: { v: AdminView; act: Act }) {
  const [stock, setStock] = useState(v.stocks[0]?.id ?? "");
  const [pct, setPct] = useState("-15");
  const [text, setText] = useState("");
  return (
    <section className="flex flex-wrap items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm">
      <b className="text-red-700">⚡ 긴급 속보</b>
      <select value={stock} onChange={(e) => setStock(e.target.value)} className={input}>
        {v.stocks.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
      <input value={pct} onChange={(e) => setPct(e.target.value)} className={`${input} w-20`} />%
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder="[속보] 문구 (화면에 크게 뜸)" className={`${input} min-w-0 flex-1`} />
      <button
        className={`${btn} bg-white`}
        onClick={async () => {
          if (await act({ type: "breaking", stock, pct: Number(pct), text }, `${v.stocks.find((s) => s.id === stock)?.name} ${pct}% 속보를 지금 낼까요?`)) setText("");
        }}
      >
        속보 내기
      </button>
      <span className="w-full text-xs text-stone-500">지금 시세에 바로 반영되고 종가에도 남습니다. 10% 이상이면 그 종목은 VI로 잠시 거래가 멈춥니다.</span>
    </section>
  );
}

function Players({ v, act, onPeek }: { v: AdminView; act: Act; onPeek: (id: string) => void }) {
  const [name, setName] = useState("");
  const rank = new Map(v.standings.map((s, i) => [s.id, i + 1]));
  const rows = [...v.players].sort((a, b) => rank.get(a.id)! - rank.get(b.id)!);
  return (
    <section className="rounded-xl border border-stone-200 p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <h2 className="font-bold">
          플레이어 {v.players.length}명 <span className="text-sm font-normal text-stone-500">(접속 {v.players.filter((p) => p.connected).length})</span>
        </h2>
        <form
          className="ml-auto flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await act({ type: "addPlayer", name })) setName("");
          }}
        >
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="이름 직접 추가" className={input} />
          <button className={btn}>추가</button>
        </form>
        <button className={btn} onClick={() => act({ type: "addTestPlayers", count: 5 })}>
          테스트 5명
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-stone-500">
            <tr>
              <th className="p-1">순위</th>
              <th className="p-1">이름</th>
              <th className="p-1 text-right">현금</th>
              <th className="p-1 text-right">총자산</th>
              <th className="p-1 text-right">수익률</th>
              <th className="p-1">보유</th>
              <th className="p-1" />
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-t border-stone-100 align-top">
                <td className="p-1">{rank.get(p.id)}</td>
                <td className="p-1 whitespace-nowrap">
                  <span title={p.connected ? "기기 연결됨" : "기기 연결 없음"}>{p.connected ? "🟢" : "⚪"}</span> <b>{p.name}</b>
                  {p.coupons > 0 && <span className="ml-1 rounded bg-amber-100 px-1 text-xs">쿠폰 {p.coupons}</span>}
                </td>
                <td className="p-1 text-right font-mono">{won(p.cash)}</td>
                <td className="p-1 text-right font-mono">{won(p.total)}</td>
                <td className={`p-1 text-right font-mono ${tone(p.pct)}`}>{signed(p.pct)}</td>
                <td className="p-1 text-xs text-stone-600">{p.holdings.join(", ")}</td>
                <td className="p-1 whitespace-nowrap">
                  <div className="flex gap-1">
                    <button className={btn} onClick={() => onPeek(p.id)}>
                      대리
                    </button>
                    <button className={btn} onClick={() => act({ type: "coupon", id: p.id }, `${p.name}에게 내부자 정보 쿠폰 1장을 줄까요?`)}>
                      쿠폰
                    </button>
                    <button
                      className={btn}
                      onClick={() => {
                        const a = prompt(`${p.name} 현금 지급(+) 또는 차감(-) 금액`, "100000");
                        if (a) void act({ type: "cash", id: p.id, amount: Number(a.replace(/,/g, "")) });
                      }}
                    >
                      현금
                    </button>
                    <button className={btn} disabled={!p.connected} onClick={() => act({ type: "unbind", id: p.id }, `${p.name}의 기기 연결을 풀까요? (다른 폰으로 다시 입장 가능)`)}>
                      연결 해제
                    </button>
                    <button className={`${btn} text-red-600`} onClick={() => act({ type: "removePlayer", id: p.id }, `${p.name}을(를) 삭제할까요?`)}>
                      삭제
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function MarketTable({ v }: { v: AdminView }) {
  return (
    <section className="rounded-xl border border-stone-200 p-3">
      <h2 className="mb-2 font-bold">시세</h2>
      <table className="w-full text-sm">
        <tbody>
          {v.stocks.map((s) => (
            <tr key={s.id} className="border-t border-stone-100">
              <td className="p-1">
                {s.name} <Badges s={s} />
              </td>
              <td className={`p-1 text-right font-mono ${tone(s.pct)}`}>{won(s.price)}</td>
              <td className={`p-1 text-right font-mono ${tone(s.pct)}`}>{signed(s.pct)}</td>
              <td className="p-1 text-right text-xs text-stone-400">{v.scenario.days[v.day - 1]?.moves[s.id] != null && `목표 ${signed(v.scenario.days[v.day - 1].moves[s.id])}`}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1 text-xs text-stone-400">목표 = 시나리오 등락률 (속보 제외). 플레이어에게는 안 보입니다.</p>
    </section>
  );
}

function Trades({ v }: { v: AdminView }) {
  return (
    <section className="rounded-xl border border-stone-200 p-3">
      <h2 className="mb-2 font-bold">최근 체결 {v.trades.length ? `(${v.trades.length})` : ""}</h2>
      <ul className="max-h-60 overflow-auto font-mono text-xs">
        {v.trades.map((t, i) => (
          <li key={i} className="border-t border-stone-100 py-0.5">
            {new Date(t.at).toLocaleTimeString("ko-KR")} · {t.day}일차 · {t.player} ·{" "}
            <span className={t.side === "buy" ? "text-red-600" : "text-blue-600"}>{t.side === "buy" ? "매수" : "매도"}</span> {t.stock} {t.qty}주 @ {won(t.price)}
          </li>
        ))}
        {!v.trades.length && <li className="text-stone-400">아직 체결이 없습니다.</li>}
      </ul>
    </section>
  );
}

function ScenarioEditor({ v, act }: { v: AdminView; act: Act }) {
  const [text, setText] = useState(() => JSON.stringify(v.scenario, null, 2));
  const [open, setOpen] = useState(false);
  return (
    <section className="rounded-xl border border-stone-200 p-3">
      <button className="font-bold underline" onClick={() => setOpen((x) => !x)}>
        시나리오 편집 (입장 단계에서만)
      </button>
      {open && (
        <>
          <p className="my-2 text-xs text-stone-500">
            stocks: 종목(id, 이름, 업종, 시작가, 변동성) · days: 일차별 뉴스, 등락률(moves), 장중 자동 속보(breaking, tick 0~59), 찌라시(real=진짜 여부), 공시, 배당, 마감 해설
          </p>
          <textarea value={text} onChange={(e) => setText(e.target.value)} className="h-96 w-full rounded-lg border border-stone-300 p-2 font-mono text-xs" />
          <button
            className={btn}
            onClick={() => {
              try {
                void act({ type: "scenario", scenario: JSON.parse(text) }, "이 시나리오로 바꿀까요? (시세가 처음으로 돌아갑니다)");
              } catch {
                alert("JSON 형식이 올바르지 않습니다.");
              }
            }}
          >
            적용
          </button>
        </>
      )}
    </section>
  );
}

function Peek({ api, v, peek, setPeek }: { api: string; v: AdminView; peek: string; setPeek: (id: string) => void }) {
  const { data, accept, refresh } = usePoll<{ version: number; view: PlayerView | null }>(peek ? `${api}?view=player&as=${peek}` : null);
  async function send(body: Record<string, unknown>) {
    const r = await post<{ version: number; view: PlayerView | null }>(api, { ...body, as: peek });
    if (r.error) {
      void refresh();
      return r.error;
    }
    accept(r);
    return null;
  }
  return (
    <section className="rounded-xl border border-stone-200 p-3">
      <div className="mb-2 flex items-center gap-2">
        <h2 className="font-bold">대리 화면</h2>
        <select value={peek} onChange={(e) => setPeek(e.target.value)} className={`${input} ml-auto`}>
          <option value="">플레이어 선택</option>
          {v.players.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      {peek && data?.view ? (
        <div className="relative h-[640px] overflow-auto rounded-xl border-4 border-stone-800 [transform:translateZ(0)]">
          <PlayerApp
            v={data.view}
            onOrder={(stock, side, qty) => send({ type: "order", stock, side, qty })}
            onInfo={(item, stock) => send({ type: "info", item, stock })}
          />
        </div>
      ) : (
        <p className="text-sm text-stone-500">폰이 없거나 문제가 생긴 플레이어 대신 주문·정보 구매를 할 수 있습니다.</p>
      )}
    </section>
  );
}
