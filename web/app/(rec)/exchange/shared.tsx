"use client";

import { useEffect, useState } from "react";

import type { Item, PlayerView, ScreenView } from "@/app/(rec)/_lib/exchange/game";

export const won = (n: number) => `${Math.round(n).toLocaleString("ko-KR")}`;
export const signed = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(1)}%`;
// 한국식: 상승 빨강, 하락 파랑
export const tone = (n: number, dark = false) =>
  n > 0 ? (dark ? "text-red-400" : "text-red-600") : n < 0 ? (dark ? "text-sky-400" : "text-blue-600") : dark ? "text-stone-300" : "text-stone-500";

type Stock = ScreenView["stocks"][number];

export function Spark({ data, prev, className = "h-8 w-20" }: { data: number[]; prev: number; className?: string }) {
  if (data.length < 2) return <svg className={className} />;
  const lo = Math.min(prev, ...data);
  const hi = Math.max(prev, ...data);
  const y = (p: number) => (hi === lo ? 50 : 95 - ((p - lo) / (hi - lo)) * 90);
  const x = (i: number) => (i / 60) * 100;
  const last = data[data.length - 1];
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={className}>
      <line x1="0" x2="100" y1={y(prev)} y2={y(prev)} stroke="currentColor" strokeOpacity="0.25" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
      <polyline
        fill="none"
        stroke={last > prev ? "#e11d48" : last < prev ? "#2563eb" : "#78716c"}
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
        points={data.map((p, i) => `${x(i)},${y(p)}`).join(" ")}
      />
    </svg>
  );
}

// 서버 시각 기준 장 마감까지 남은 시간
export function Clock({ closesAt, serverNow, className }: { closesAt: number | null; serverNow: number; className?: string }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (closesAt == null) return;
    const offset = serverNow - Date.now();
    const tick = () => setLeft(Math.max(0, closesAt - (Date.now() + offset)));
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 250);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [closesAt, serverNow]);
  if (closesAt == null || left == null) return null;
  const sec = Math.ceil(left / 1000);
  return <span className={className}>{sec > 0 ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}` : "마감 대기"}</span>;
}

export function Badges({ s }: { s: Stock }) {
  return (
    <>
      {s.halted && <span className="rounded bg-amber-500 px-1 text-xs font-bold text-black">VI</span>}
      {s.limit === "up" && <span className="rounded bg-red-600 px-1 text-xs font-bold text-white">상한가</span>}
      {s.limit === "down" && <span className="rounded bg-blue-600 px-1 text-xs font-bold text-white">하한가</span>}
    </>
  );
}

// ---------- 플레이어 폰 (관리자 대리 화면에서도 사용) ----------

type Tab = "market" | "account" | "shop" | "infos";
export type OnOrder = (stock: string, side: "buy" | "sell", qty: number) => Promise<string | null>;
export type OnInfo = (item: Item, stock: string) => Promise<string | null>;

export function PlayerApp({ v, onOrder, onInfo }: { v: PlayerView; onOrder: OnOrder; onInfo: OnInfo }) {
  const [tab, setTab] = useState<Tab>("market");
  const [pick, setPick] = useState<string | null>(null);
  const stock = v.stocks.find((s) => s.id === pick);
  const newInfos = v.me.infos.filter((i) => i.day === v.day).length;

  return (
    <div className="flex min-h-full flex-col bg-stone-50 text-stone-900">
      <header className="sticky top-0 z-10 bg-white px-4 pt-3 pb-2 shadow-sm">
        <div className="flex items-center justify-between text-sm">
          <b>{v.title}</b>
          <span className="flex items-center gap-2">
            {v.day > 0 && <span className="text-stone-500">{v.day}/{v.totalDays}일차</span>}
            <span className={`rounded px-2 py-0.5 font-semibold ${v.phase === "open" ? "bg-red-600 text-white" : "bg-stone-200"}`}>
              {v.phase === "open" ? "장중" : v.phaseLabel}
            </span>
            <Clock closesAt={v.closesAt} serverNow={v.serverNow} className="font-mono font-bold" />
          </span>
        </div>
        <div className="mt-1 flex items-end justify-between">
          <div>
            <div className="text-xs text-stone-500">{v.me.name} 님 총자산</div>
            <div className="text-2xl font-black">{won(v.me.total)}원</div>
          </div>
          <div className={`text-lg font-bold ${tone(v.me.pct)}`}>{signed(v.me.pct)}</div>
        </div>
        {v.flashes[0] && <div className="mt-2 truncate rounded bg-red-50 px-2 py-1 text-sm font-semibold text-red-700">{v.flashes[0]}</div>}
      </header>

      <main className="flex-1 p-3">
        {v.phase === "lobby" && <Card>곧 시작합니다. 시드머니 {won(v.me.cash)}원이 들어 있어요.</Card>}
        {(v.phase === "closed" || v.phase === "ended") && <DayResult v={v} />}
        {v.phase === "pre" && <News v={v} />}
        {tab === "market" && <Market v={v} onPick={setPick} />}
        {tab === "account" && <Account v={v} onPick={setPick} />}
        {tab === "shop" && <Shop v={v} onInfo={onInfo} onDone={() => setTab("infos")} />}
        {tab === "infos" && <Infos v={v} />}
      </main>

      <nav className="sticky bottom-0 z-10 grid grid-cols-4 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)] text-sm">
        {(
          [
            ["market", "시세"],
            ["account", "잔고"],
            ["shop", "정보 상점"],
            ["infos", `정보함${newInfos ? ` ${newInfos}` : ""}`],
          ] as [Tab, string][]
        ).map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={`py-4 font-semibold ${tab === k ? "text-stone-900" : "text-stone-400"}`}>
            {label}
          </button>
        ))}
      </nav>

      {stock && <OrderSheet v={v} s={stock} onClose={() => setPick(null)} onOrder={onOrder} />}
    </div>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mb-3 rounded-xl bg-white p-4 shadow-sm ${className}`}>{children}</div>;
}

function News({ v }: { v: PlayerView }) {
  if (!v.news.length) return null;
  return (
    <Card>
      <div className="mb-1 text-xs font-bold text-stone-500">오늘의 뉴스 · 곧 장이 열립니다</div>
      <ul className="list-disc space-y-1 pl-4 text-sm">
        {v.news.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </Card>
  );
}

function DayResult({ v }: { v: PlayerView }) {
  return (
    <Card className={v.phase === "ended" ? "border-2 border-accent" : ""}>
      <div className="text-xs font-bold text-stone-500">{v.phase === "ended" ? "최종 결과" : `${v.day}일차 장 마감`}</div>
      {v.me.rank && (
        <div className="my-1 text-xl font-black">
          {v.me.players}명 중 {v.me.rank}위
        </div>
      )}
      {v.recap && <p className="text-sm text-stone-700">{v.recap}</p>}
    </Card>
  );
}

function Market({ v, onPick }: { v: PlayerView; onPick: (id: string) => void }) {
  return (
    <ul className="overflow-hidden rounded-xl bg-white shadow-sm">
      {v.stocks.map((s) => (
        <li key={s.id} className="border-b border-stone-100 last:border-0">
          <button onClick={() => onPick(s.id)} className="flex w-full items-center gap-3 px-3 py-3 text-left active:bg-stone-100">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1 font-semibold">
                {s.name} <Badges s={s} />
              </div>
              <div className="text-xs text-stone-500">{s.sector}</div>
            </div>
            <Spark data={s.chart} prev={s.prev} />
            <div className="w-24 text-right">
              <div className={`font-bold ${tone(s.pct)}`}>{won(s.price)}</div>
              <div className={`text-xs ${tone(s.pct)}`}>{signed(s.pct)}</div>
            </div>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Account({ v, onPick }: { v: PlayerView; onPick: (id: string) => void }) {
  const invested = v.me.holdings.reduce((a, h) => a + h.value, 0);
  return (
    <>
      <Card>
        <Row k="현금" val={`${won(v.me.cash)}원`} />
        <Row k="주식 평가액" val={`${won(invested)}원`} />
        <Row k="총자산" val={`${won(v.me.total)}원`} bold />
        {v.me.coupons > 0 && <Row k="내부자 정보 쿠폰" val={`${v.me.coupons}장`} />}
      </Card>
      {v.me.holdings.length === 0 ? (
        <p className="p-4 text-center text-sm text-stone-500">보유 주식이 없습니다.</p>
      ) : (
        <ul className="overflow-hidden rounded-xl bg-white shadow-sm">
          {v.me.holdings.map((h) => (
            <li key={h.id} className="border-b border-stone-100 last:border-0">
              <button onClick={() => onPick(h.id)} className="w-full px-3 py-3 text-left">
                <div className="flex justify-between font-semibold">
                  <span>{h.name}</span>
                  <span className={tone(h.pnl)}>
                    {h.pnl > 0 ? "+" : ""}
                    {won(h.pnl)}원 ({signed(h.pct)})
                  </span>
                </div>
                <div className="mt-1 flex justify-between text-xs text-stone-500">
                  <span>
                    {h.qty}주 · 평균 {won(h.avg)}원
                  </span>
                  <span>
                    현재 {won(h.price)}원 · 평가 {won(h.value)}원
                  </span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Row({ k, val, bold }: { k: string; val: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between py-0.5 ${bold ? "font-bold" : "text-sm"}`}>
      <span className="text-stone-500">{k}</span>
      <span>{val}</span>
    </div>
  );
}

const BUY_FEE = 0.00015;
const SELL_FEE = 0.002;

function OrderSheet({ v, s, onClose, onOrder }: { v: PlayerView; s: Stock; onClose: () => void; onOrder: OnOrder }) {
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const own = v.me.holdings.find((h) => h.id === s.id);
  let max = Math.floor(v.me.cash / (s.price * (1 + BUY_FEE)));
  while (max > 0 && s.price * max + Math.floor(s.price * max * BUY_FEE) > v.me.cash) max--;
  const amount = s.price * qty;
  const can = v.tradable && !s.halted;

  async function send(side: "buy" | "sell") {
    setBusy(true);
    const err = await onOrder(s.id, side, qty);
    setBusy(false);
    setMsg(err ? { ok: false, text: err } : { ok: true, text: `${side === "buy" ? "매수" : "매도"} 체결: ${qty}주` });
  }

  return (
    <div className="fixed inset-0 z-20 flex items-end bg-black/40" onClick={onClose}>
      <div className="max-h-[92vh] w-full overflow-auto rounded-t-2xl bg-white p-4 pb-8" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-1 text-lg font-bold">
              {s.name} <Badges s={s} />
            </div>
            <div className="text-xs text-stone-500">
              {s.sector} · 전일 종가 {won(s.prev)}원
            </div>
          </div>
          <button onClick={onClose} className="px-2 text-2xl text-stone-400">
            ×
          </button>
        </div>
        <div className={`mt-2 text-3xl font-black ${tone(s.pct)}`}>
          {won(s.price)}원 <span className="text-lg">{signed(s.pct)}</span>
        </div>
        <Spark data={s.chart} prev={s.prev} className="my-3 h-36 w-full text-stone-400" />
        <div className="mb-3 rounded-lg bg-stone-100 p-3 text-sm">
          {own ? (
            <>
              보유 {own.qty}주 · 평균 {won(own.avg)}원 ·{" "}
              <span className={tone(own.pnl)}>
                {own.pnl > 0 ? "+" : ""}
                {won(own.pnl)}원
              </span>
            </>
          ) : (
            "보유하지 않은 종목입니다."
          )}
        </div>

        <div className="flex items-center gap-2">
          <button className="h-12 w-12 rounded-lg border text-xl" onClick={() => setQty((q) => Math.max(1, q - 1))}>
            −
          </button>
          <input
            type="number"
            inputMode="numeric"
            value={qty}
            min={1}
            onChange={(e) => setQty(Math.max(1, Math.floor(Number(e.target.value) || 1)))}
            className="h-12 min-w-0 flex-1 rounded-lg border text-center text-xl font-bold"
          />
          <button className="h-12 w-12 rounded-lg border text-xl" onClick={() => setQty((q) => q + 1)}>
            +
          </button>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-2 text-sm">
          {[10, 50, 100].map((n) => (
            <button key={n} className="rounded-lg border py-2" onClick={() => setQty((q) => q + n)}>
              +{n}
            </button>
          ))}
          <button className="rounded-lg border py-2" onClick={() => setQty(Math.max(1, max))}>
            최대 {max}
          </button>
        </div>
        <div className="mt-3 text-sm text-stone-600">
          <Row k="주문 금액" val={`${won(amount)}원`} />
          <Row k="매수 시 (수수료 포함)" val={`${won(amount + Math.floor(amount * BUY_FEE))}원`} />
          <Row k="매도 시 (수수료·세금 제외)" val={`${won(amount - Math.floor(amount * SELL_FEE))}원`} />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button disabled={!can || busy} onClick={() => send("sell")} className="rounded-xl bg-blue-600 py-4 text-lg font-bold text-white disabled:opacity-30">
            매도
          </button>
          <button disabled={!can || busy} onClick={() => send("buy")} className="rounded-xl bg-red-600 py-4 text-lg font-bold text-white disabled:opacity-30">
            매수
          </button>
        </div>
        {!v.tradable && <p className="mt-2 text-center text-sm text-stone-500">장이 열려 있을 때만 주문할 수 있습니다.</p>}
        {s.halted && <p className="mt-2 text-center text-sm text-amber-700">VI 발동: 잠시 뒤 다시 주문하세요.</p>}
        {msg && <p className={`mt-2 text-center font-semibold ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.text}</p>}
      </div>
    </div>
  );
}

function Shop({ v, onInfo, onDone }: { v: PlayerView; onInfo: OnInfo; onDone: () => void }) {
  const [stock, setStock] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const open = v.phase === "pre" || v.phase === "open";
  return (
    <>
      {!open && <Card className="text-sm text-stone-500">정보 상점은 장 전과 장중에만 열립니다.</Card>}
      {msg && <p className="mb-2 text-center text-sm text-red-600">{msg}</p>}
      {v.shop.map((it) => {
        const free = it.item === "insider" && v.me.coupons > 0;
        return (
          <Card key={it.item}>
            <div className="flex items-baseline justify-between">
              <b>{it.label}</b>
              <span className="font-bold">{free ? "쿠폰 사용" : `${won(it.price)}원`}</span>
            </div>
            <p className="mt-1 text-sm text-stone-600">{it.desc}</p>
            <div className="mt-1 text-xs text-stone-500">
              {it.left != null && `남은 물량 ${it.left}개 · `}오늘 내가 산 것 {it.mine}개
            </div>
            <div className="mt-2 flex gap-2">
              {it.stock && (
                <select
                  value={stock[it.item] ?? ""}
                  onChange={(e) => setStock((x) => ({ ...x, [it.item]: e.target.value }))}
                  className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-2 py-2"
                >
                  <option value="">종목 선택</option>
                  {v.stocks.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              )}
              <button
                disabled={!open || busy || (it.stock && !stock[it.item])}
                className="ml-auto rounded-lg bg-accent px-5 py-2 font-bold text-accent-foreground disabled:opacity-40"
                onClick={async () => {
                  const name = it.stock ? v.stocks.find((s) => s.id === stock[it.item])?.name : "";
                  if (!confirm(`${it.label}${name ? ` (${name})` : ""}을(를) ${free ? "쿠폰으로" : `${won(it.price)}원에`} 살까요?`)) return;
                  setBusy(true);
                  const err = await onInfo(it.item, stock[it.item] ?? "");
                  setBusy(false);
                  setMsg(err);
                  if (!err) onDone();
                }}
              >
                구매
              </button>
            </div>
          </Card>
        );
      })}
      <p className="px-2 text-xs text-stone-500">산 정보는 나만 볼 수 있습니다. 친구에게 알려 주든, 팔든, 속이든 자유!</p>
    </>
  );
}

function Infos({ v }: { v: PlayerView }) {
  if (!v.me.infos.length) return <p className="p-4 text-center text-sm text-stone-500">아직 산 정보가 없습니다.</p>;
  return (
    <>
      {v.me.infos.map((i, k) => (
        <Card key={k}>
          <div className="flex justify-between text-xs text-stone-500">
            <span>{i.title}</span>
            <span>{i.day}일차</span>
          </div>
          <div className="mt-1 font-semibold">{i.text}</div>
        </Card>
      ))}
    </>
  );
}
